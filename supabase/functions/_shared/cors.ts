// @ts-nocheck — Supabase Edge Function shared module (Deno)
const ALLOWED_ORIGINS = new Set([
  "https://quizforge.in",
  "https://www.quizforge.in",
  "http://localhost:5173",
  "http://localhost:4173",
  "http://localhost:8080",
  "http://localhost:8888",
]);

export function buildCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") || "";
  const isNetlifyPreview = /^https:\/\/[a-z0-9-]+--[a-z0-9-]+\.netlify\.app$/i.test(origin);
  const allowOrigin = ALLOWED_ORIGINS.has(origin) || isNetlifyPreview ? origin : "https://quizforge.in";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Credentials": "true",
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version, x-admin-csrf, x-admin-bootstrap-secret",
    "Access-Control-Max-Age": "86400",
  };
}

export function handleCorsPreflight(req: Request): Response | null {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: buildCorsHeaders(req) });
  }
  return null;
}
