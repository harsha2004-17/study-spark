// @ts-ignore - Deno runtime import (works in Supabase Edge Functions)
// @deno-types="https://deno.land/std@0.168.0/http/server.ts"
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
// @ts-ignore - Deno runtime import (works in Supabase Edge Functions)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Type declaration for Deno global (Supabase Edge Function runtime)
declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
};


const allowedOrigins = new Set([
  "https://quizforge.in",
  "http://localhost:5173",
  "http://localhost:4173",
  "http://localhost:8080",
]);

function buildCorsHeaders(req: Request) {
  const origin = req.headers.get("Origin") || "";
  const allowOrigin = allowedOrigins.has(origin) ? origin : "*";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Max-Age": "86400",
  };
}

type QueryType =
  | "General Question"
  | "Technical Issue"
  | "Feature Request"
  | "Exam Preparation Help"
  | "Other";

const allowedQueryTypes: QueryType[] = [
  "General Question",
  "Technical Issue",
  "Feature Request",
  "Exam Preparation Help",
  "Other",
];

function jsonResponse(corsHeaders: Record<string, string>, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function toSafeText(input: unknown, maxLen: number) {
  const str = typeof input === "string" ? input : "";
  const trimmed = str.trim();
  const withoutControls = trimmed.replace(/[\u0000-\u001F\u007F]/g, " ");
  return withoutControls.slice(0, maxLen);
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getClientIp(req: Request) {
  const cf = req.headers.get("cf-connecting-ip");
  if (cf) return cf;

  const forwarded = req.headers.get("x-forwarded-for");
  if (!forwarded) return null;

  const first = forwarded.split(",")[0]?.trim();
  return first || null;
}

async function sendWithResend(params: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  text: string;
}) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: params.from,
      to: [params.to],
      subject: params.subject,
      text: params.text,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Email delivery failed (${res.status}): ${errText}`);
  }
}

serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(corsHeaders, { error: "Method not allowed" }, 405);
  }

  try {
    const body = await req.json().catch(() => null);

    const fullName = toSafeText(body?.fullName, 120);
    const emailRaw = toSafeText(body?.email, 254);
    const email = emailRaw.toLowerCase();
    const queryType = toSafeText(body?.queryType, 40) as QueryType;
    const message = toSafeText(body?.message, 4000);

    if (!fullName) return jsonResponse(corsHeaders, { error: "Please enter your full name." }, 400);
    if (!email || !isValidEmail(email)) return jsonResponse(corsHeaders, { error: "Please enter a valid email address." }, 400);
    if (!allowedQueryTypes.includes(queryType)) return jsonResponse(corsHeaders, { error: "Please select a query type." }, 400);
    if (!message) return jsonResponse(corsHeaders, { error: "Please enter your message." }, 400);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const ip = getClientIp(req);
    const userAgent = toSafeText(req.headers.get("user-agent"), 256);

    const RATE_LIMIT_WINDOW_SECONDS = 30;

    const rateLimitQuery = supabase
      .from("support_queries")
      .select("id, created_at")
      .order("created_at", { ascending: false })
      .limit(1);

    if (ip) {
      rateLimitQuery.eq("ip", ip);
    } else {
      rateLimitQuery.eq("email", email);
    }

    const { data: recent, error: recentErr } = await rateLimitQuery;

    if (recentErr) {
      console.error("Rate limit check failed:", recentErr);
    } else if (recent && recent[0]?.created_at) {
      const last = new Date(recent[0].created_at as string).getTime();
      const now = Date.now();
      if (now - last < RATE_LIMIT_WINDOW_SECONDS * 1000) {
        return jsonResponse(corsHeaders, { error: "Please wait a moment before sending another message." }, 429);
      }
    }

    const submittedAt = new Date().toISOString();

    const { error: insertErr } = await supabase.from("support_queries").insert({
      full_name: fullName,
      email,
      query_type: queryType,
      message,
      ip,
      user_agent: userAgent,
    });

    if (insertErr) {
      console.error("Support query insert failed:", insertErr);
      return jsonResponse(corsHeaders, { error: "Something went wrong. Please try again later." }, 500);
    }

    const to = Deno.env.get("SUPPORT_TO_EMAIL") || "your-email@example.com";
    const resendKey = Deno.env.get("RESEND_API_KEY");
    const fromEmail = Deno.env.get("SUPPORT_FROM_EMAIL") || "QuizForge Support <your-email@example.com>";

    // Email is optional - if RESEND_API_KEY is not set, just save to DB
    if (!resendKey) {
      console.warn("RESEND_API_KEY not configured - query saved to database but email not sent");
      return jsonResponse(corsHeaders, { success: true, message: "Your message has been received. We'll get back to you soon!" });
    }

    const subject = `QuizForge User Query – ${queryType}`;
    const text = [
      `Full Name: ${fullName}`,
      `Email: ${email}`,
      `Query Type: ${queryType}`,
      `Submitted At: ${submittedAt}`,
      ip ? `IP: ${ip}` : null,
      userAgent ? `User Agent: ${userAgent}` : null,
      "",
      "Message:",
      message,
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await sendWithResend({
        apiKey: resendKey,
        from: fromEmail,
        to,
        subject,
        text,
      });
    } catch (emailError) {
      console.error("Email send failed (query still saved):", emailError);
      // Still return success since the query was saved
    }

    return jsonResponse(corsHeaders, { success: true });
  } catch (error) {
    console.error("contact-support error:", error);
    return jsonResponse(corsHeaders, { error: "Something went wrong. Please try again later." }, 500);
  }
});
