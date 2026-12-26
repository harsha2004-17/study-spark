// @ts-nocheck — Supabase Edge Function shared module (Deno)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export interface AuthContext {
  userId: string;
  email: string | null;
  supabase: ReturnType<typeof createClient>;
}

export async function requireAuth(req: Request): Promise<{ ctx: AuthContext | null; error: string | null }> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceKey) {
    return { ctx: null, error: "Server configuration missing" };
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { ctx: null, error: "Missing or invalid authorization header" };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return { ctx: null, error: "Empty bearer token" };
  }

  const supabase = createClient(supabaseUrl, serviceKey);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user?.id) {
    return { ctx: null, error: "Invalid or expired session" };
  }

  return {
    ctx: {
      userId: data.user.id,
      email: data.user.email ?? null,
      supabase,
    },
    error: null,
  };
}
