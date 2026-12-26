// @ts-nocheck — Supabase Edge Function (Deno)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { argon2id } from "https://esm.sh/@noble/hashes@1.6.1/argon2";
import { buildCorsHeaders, handleCorsPreflight } from "../_shared/cors.ts";

const SESSION_COOKIE_NAME = "qf_admin_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours
const MAX_FAILED_LOGIN_LOCKOUT = 5;
const LOCKOUT_MINUTES = 15;
const IP_RATE_LIMIT_MAX = 10;
const IP_RATE_LIMIT_WINDOW_MIN = 15;

function getServiceClient() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function toBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

function fromBase64(str: string): Uint8Array {
  const bin = atob(str);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toBase64Url(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function constantTimeEqual(a: Uint8Array | string, b: Uint8Array | string): boolean {
  const bytesA = typeof a === "string" ? new TextEncoder().encode(a) : a;
  const bytesB = typeof b === "string" ? new TextEncoder().encode(b) : b;
  if (bytesA.length !== bytesB.length) return false;
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) diff |= bytesA[i] ^ bytesB[i];
  return diff === 0;
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hashPasswordArgon2id(password: string): string {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const t = 2;
  const m = 65536;
  const p = 1;
  const hash = argon2id(password, salt, { t, m, p, dkLen: 32 });
  return `$argon2id$v=19$m=${m},t=${t},p=${p}$${toBase64(salt)}$${toBase64(hash)}`;
}

function verifyPasswordArgon2id(password: string, phc: string): boolean {
  try {
    const parts = phc.split("$");
    if (parts.length !== 6 || parts[1] !== "argon2id") return false;
    const paramsStr = parts[3];
    const params: Record<string, number> = {};
    for (const kv of paramsStr.split(",")) {
      const [k, v] = kv.split("=");
      params[k] = Number(v);
    }
    const salt = fromBase64(parts[4]);
    const expected = fromBase64(parts[5]);
    const derived = argon2id(password, salt, {
      m: params.m || 65536,
      t: params.t || 2,
      p: params.p || 1,
      dkLen: expected.length,
    });
    return constantTimeEqual(derived, expected);
  } catch {
    return false;
  }
}

function parseCookies(req: Request): Record<string, string> {
  const raw = req.headers.get("Cookie") || "";
  const out: Record<string, string> = {};
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
  return xff.split(",")[0].trim();
}

function buildCookieHeader(req: Request, token: string, maxAgeSeconds: number): string {
  const proto = req.headers.get("x-forwarded-proto") || "";
  const host = req.headers.get("host") || "";
  const origin = req.headers.get("origin") || "";
  const referer = req.headers.get("referer") || "";
  const isLocal =
    host.includes("localhost") ||
    host.includes("127.0.0.1") ||
    origin.startsWith("http://localhost") ||
    referer.startsWith("http://localhost");
  const isHttps = !isLocal && (proto === "https" || origin.startsWith("https://") || referer.startsWith("https://") || host.includes("supabase.co"));
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "Path=/",
    `Max-Age=${maxAgeSeconds}`,
    isHttps ? "SameSite=Lax; Secure" : "SameSite=Lax",
  ];
  return parts.join("; ");
}

function jsonResp(req: Request, status: number, body: unknown, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...buildCorsHeaders(req),
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function getTimezoneDayKey(dateIso: string | Date, timeZone: string): string {
  try {
    const d = typeof dateIso === "string" ? new Date(dateIso) : dateIso;
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  } catch {
    const d = typeof dateIso === "string" ? new Date(dateIso) : dateIso;
    return d.toISOString().slice(0, 10);
  }
}

function resolveDateRange(url: URL, timeZone: string): { fromIso: string; toIso: string; days: number } {
  const range = url.searchParams.get("range") || "30d";
  const customFrom = url.searchParams.get("from");
  const customTo = url.searchParams.get("to");
  const now = new Date();
  let days = 30;
  if (range === "7d") days = 7;
  else if (range === "90d") days = 90;
  else if (range === "custom" && customFrom) {
    const fromDate = new Date(customFrom);
    const toDate = customTo ? new Date(customTo + "T23:59:59.999Z") : now;
    if (!Number.isNaN(fromDate.getTime()) && !Number.isNaN(toDate.getTime())) {
      const diff = Math.max(1, Math.min(365, Math.ceil((toDate.getTime() - fromDate.getTime()) / 86400000)));
      return { fromIso: fromDate.toISOString(), toIso: toDate.toISOString(), days: diff };
    }
  }
  const from = new Date(now.getTime() - days * 86400000);
  // Touch timeZone so validated
  getTimezoneDayKey(now, timeZone);
  return { fromIso: from.toISOString(), toIso: now.toISOString(), days };
}

async function listAllAuthUsers(supabase: ReturnType<typeof createClient>) {
  const users: {
    id: string;
    email: string | null;
    created_at: string;
    last_sign_in_at: string | null;
    email_confirmed_at: string | null;
    app_metadata: Record<string, unknown>;
    user_metadata: Record<string, unknown>;
  }[] = [];
  let page = 1;
  while (page <= 20) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data?.users?.length) break;
    for (const u of data.users) {
      users.push({
        id: u.id,
        email: u.email ?? null,
        created_at: u.created_at,
        last_sign_in_at: u.last_sign_in_at ?? null,
        email_confirmed_at: u.email_confirmed_at ?? null,
        app_metadata: u.app_metadata || {},
        user_metadata: u.user_metadata || {},
      });
    }
    if (data.users.length < 200) break;
    page++;
  }
  return users;
}

async function validateAdminSession(req: Request, supabase: ReturnType<typeof createClient>) {
  const cookies = parseCookies(req);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;
  const tokenHash = await sha256Hex(rawToken);
  const { data: session } = await supabase
    .from("admin_sessions")
    .select("id, credential_id, csrf_token, expires_at, revoked_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (!session || session.revoked_at) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) return null;

  await supabase
    .from("admin_sessions")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("id", session.id);

  return session;
}

async function writeAuditLog(
  supabase: ReturnType<typeof createClient>,
  sessionId: string | null,
  action: string,
  req: Request,
  targetType?: string,
  targetId?: string,
  metadata: Record<string, unknown> = {}
) {
  try {
    await supabase.from("admin_audit_logs").insert({
      session_id: sessionId,
      action,
      target_type: targetType ?? null,
      target_id: targetId ?? null,
      ip_address: getClientIp(req),
      metadata,
    });
  } catch {
    // non-fatal
  }
}

serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  const supabase = getServiceClient();
  const url = new URL(req.url);
  // Extract sub-path after /admin-api or /api/admin
  let path = url.pathname;
  const markerA = path.indexOf("/admin-api");
  const markerB = path.indexOf("/api/admin");
  if (markerA >= 0) path = path.slice(markerA + "/admin-api".length);
  else if (markerB >= 0) path = path.slice(markerB + "/api/admin".length);
  if (!path || path === "/") path = "/status";

  try {
    /* ─── 1. STATUS ─── */
    if (req.method === "GET" && path === "/status") {
      const { count } = await supabase
        .from("admin_credentials")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true);

      const needsBootstrap = (count ?? 0) === 0;
      const session = needsBootstrap ? null : await validateAdminSession(req, supabase);
      let passwordUpdatedAt: string | null = null;
      let lastLoginAt: string | null = null;
      if (session) {
        const { data: cred } = await supabase
          .from("admin_credentials")
          .select("password_updated_at, last_login_at")
          .eq("id", session.credential_id)
          .maybeSingle();
        passwordUpdatedAt = cred?.password_updated_at ?? null;
        lastLoginAt = cred?.last_login_at ?? null;
      }

      return jsonResp(req, 200, {
        needsBootstrap,
        authenticated: Boolean(session),
        csrfToken: session?.csrf_token ?? null,
        expiresAt: session?.expires_at ?? null,
        passwordUpdatedAt,
        lastLoginAt,
      });
    }

    /* ─── 2. ONE-TIME BOOTSTRAP ─── */
    if (req.method === "POST" && path === "/bootstrap") {
      const bootstrapSecret = Deno.env.get("ADMIN_BOOTSTRAP_SECRET") || "";
      const providedSecret = req.headers.get("X-Admin-Bootstrap-Secret") || "";
      if (!bootstrapSecret) {
        return jsonResp(req, 503, { error: "ADMIN_BOOTSTRAP_SECRET is not configured in server secrets." });
      }
      if (!providedSecret || !constantTimeEqual(providedSecret, bootstrapSecret)) {
        await writeAuditLog(supabase, null, "admin_bootstrap_rejected", req, "admin_credentials");
        return jsonResp(req, 403, { error: "Invalid bootstrap secret." });
      }

      const { count } = await supabase
        .from("admin_credentials")
        .select("id", { count: "exact", head: true });
      if ((count ?? 0) > 0) {
        return jsonResp(req, 409, { error: "Admin credentials already initialized. Use password rotation instead." });
      }

      const body = await req.json().catch(() => null);
      const password = typeof body?.password === "string" ? body.password : "";
      if (password.length < 12) {
        return jsonResp(req, 400, { error: "Admin password must be at least 12 characters long." });
      }

      const passwordHash = hashPasswordArgon2id(password);
      const { data: created, error: insErr } = await supabase
        .from("admin_credentials")
        .insert({ label: "primary", password_hash: passwordHash, is_active: true })
        .select("id")
        .single();

      if (insErr || !created) {
        return jsonResp(req, 500, { error: "Failed to initialize admin credentials." });
      }

      await writeAuditLog(supabase, null, "admin_bootstrapped", req, "admin_credentials", created.id);
      return jsonResp(req, 201, { success: true });
    }

    /* ─── 3. LOGIN (RATE-LIMITED + LOCKOUT + ARGON2ID + HTTP-ONLY COOKIE) ─── */
    if (req.method === "POST" && path === "/login") {
      const clientIp = getClientIp(req);
      const ipHash = await sha256Hex(clientIp);
      const windowStart = new Date(Date.now() - IP_RATE_LIMIT_WINDOW_MIN * 60000).toISOString();

      const { count: recentIpFailures } = await supabase
        .from("admin_login_attempts")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .eq("success", false)
        .gte("attempted_at", windowStart);

      if ((recentIpFailures ?? 0) >= IP_RATE_LIMIT_MAX) {
        return jsonResp(req, 429, { error: "Too many failed login attempts. Please wait 15 minutes." });
      }

      const { data: cred } = await supabase
        .from("admin_credentials")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (!cred) {
        return jsonResp(req, 409, { error: "Admin password has not been initialized yet.", needsBootstrap: true });
      }

      if (cred.locked_until && new Date(cred.locked_until).getTime() > Date.now()) {
        return jsonResp(req, 423, { error: "Admin login is temporarily locked due to repeated failed attempts." });
      }

      const body = await req.json().catch(() => null);
      const password = typeof body?.password === "string" ? body.password : "";
      if (!password) {
        return jsonResp(req, 400, { error: "Password is required." });
      }

      const valid = verifyPasswordArgon2id(password, cred.password_hash);
      await supabase.from("admin_login_attempts").insert({ ip_hash: ipHash, success: valid });

      if (!valid) {
        const nextFailed = (cred.failed_attempts || 0) + 1;
        const lockUntil =
          nextFailed >= MAX_FAILED_LOGIN_LOCKOUT
            ? new Date(Date.now() + LOCKOUT_MINUTES * 60000).toISOString()
            : null;
        await supabase
          .from("admin_credentials")
          .update({ failed_attempts: nextFailed, locked_until: lockUntil })
          .eq("id", cred.id);

        await writeAuditLog(supabase, null, "admin_login_failed", req, "admin_credentials", cred.id, {
          failed_attempts: nextFailed,
        });
        return jsonResp(req, 401, { error: "Invalid administrator password." });
      }

      await supabase
        .from("admin_credentials")
        .update({ failed_attempts: 0, locked_until: null, last_login_at: new Date().toISOString() })
        .eq("id", cred.id);

      const rawBytes = new Uint8Array(32);
      crypto.getRandomValues(rawBytes);
      const rawToken = toBase64Url(rawBytes);
      const tokenHash = await sha256Hex(rawToken);
      const csrfBytes = new Uint8Array(24);
      crypto.getRandomValues(csrfBytes);
      const csrfToken = toBase64Url(csrfBytes);
      const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

      const { data: sess, error: sessErr } = await supabase
        .from("admin_sessions")
        .insert({
          credential_id: cred.id,
          token_hash: tokenHash,
          csrf_token: csrfToken,
          ip_address: clientIp,
          user_agent: (req.headers.get("user-agent") || "").slice(0, 300),
          expires_at: expiresAt,
        })
        .select("id")
        .single();

      if (sessErr || !sess) {
        return jsonResp(req, 500, { error: "Failed to create admin session." });
      }

      await writeAuditLog(supabase, sess.id, "admin_login_success", req, "admin_sessions", sess.id);

      return jsonResp(
        req,
        200,
        { authenticated: true, csrfToken, expiresAt },
        { "Set-Cookie": buildCookieHeader(req, rawToken, SESSION_TTL_SECONDS) }
      );
    }

    /* ─── ALL ROUTES BELOW REQUIRE VALID ADMIN SESSION ─── */
    const session = await validateAdminSession(req, supabase);
    if (!session) {
      return jsonResp(req, 401, { error: "Admin authentication required." });
    }

    // Enforce CSRF token on all mutating requests
    if (req.method !== "GET" && req.method !== "HEAD") {
      const providedCsrf = req.headers.get("X-Admin-CSRF") || "";
      if (!providedCsrf || !constantTimeEqual(providedCsrf, session.csrf_token)) {
        return jsonResp(req, 403, { error: "Invalid or missing CSRF token." });
      }
    }

    /* ─── 4. LOGOUT & REVOKE ─── */
    if (req.method === "POST" && path === "/logout") {
      await supabase
        .from("admin_sessions")
        .update({ revoked_at: new Date().toISOString() })
        .eq("id", session.id);

      await writeAuditLog(supabase, session.id, "admin_logout", req, "admin_sessions", session.id);
      return jsonResp(
        req,
        200,
        { success: true },
        { "Set-Cookie": buildCookieHeader(req, "", 0) }
      );
    }

    /* ─── 5. ROTATE PASSWORD ─── */
    if (req.method === "POST" && path === "/rotate-password") {
      const body = await req.json().catch(() => null);
      const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
      const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";

      if (newPassword.length < 12) {
        return jsonResp(req, 400, { error: "New password must be at least 12 characters long." });
      }

      const { data: cred } = await supabase
        .from("admin_credentials")
        .select("*")
        .eq("id", session.credential_id)
        .single();

      if (!cred || !verifyPasswordArgon2id(currentPassword, cred.password_hash)) {
        return jsonResp(req, 401, { error: "Current password is incorrect." });
      }

      const nextHash = hashPasswordArgon2id(newPassword);
      await supabase
        .from("admin_credentials")
        .update({ password_hash: nextHash, password_updated_at: new Date().toISOString() })
        .eq("id", cred.id);

      // Revoke all other active sessions
      await supabase
        .from("admin_sessions")
        .update({ revoked_at: new Date().toISOString() })
        .eq("credential_id", cred.id)
        .neq("id", session.id)
        .is("revoked_at", null);

      await writeAuditLog(supabase, session.id, "admin_password_rotated", req, "admin_credentials", cred.id);
      return jsonResp(req, 200, { success: true });
    }

    /* ─── 6. REVOKE ALL OTHER SESSIONS ─── */
    if (req.method === "POST" && path === "/revoke-sessions") {
      await supabase
        .from("admin_sessions")
        .update({ revoked_at: new Date().toISOString() })
        .eq("credential_id", session.credential_id)
        .neq("id", session.id)
        .is("revoked_at", null);

      await writeAuditLog(supabase, session.id, "admin_sessions_revoked", req, "admin_sessions");
      return jsonResp(req, 200, { success: true });
    }

    /* ─── 7. OVERVIEW DASHBOARD AGGREGATION ─── */
    if (req.method === "GET" && path === "/overview") {
      const timeZone = url.searchParams.get("tz") || "UTC";
      const { fromIso, toIso, days } = resolveDateRange(url, timeZone);
      const todayKey = getTimezoneDayKey(new Date(), timeZone);
      const nowMs = Date.now();
      const weekAgoIso = new Date(nowMs - 7 * 86400000).toISOString();
      const monthAgoIso = new Date(nowMs - 30 * 86400000).toISOString();

      const [
        authUsers,
        quizzesRes,
        attemptsRes,
        aiReqRes,
        aiLogsRes,
        shareLinksRes,
        shareEventsRes,
      ] = await Promise.all([
        listAllAuthUsers(supabase),
        supabase.from("quizzes").select("id, user_id, title, subject, topic_name, exam_type, mode, question_count, is_template, status, created_at").order("created_at", { ascending: false }).limit(5000),
        supabase.from("quiz_attempts").select("id, user_id, quiz_id, status, score, max_score, total_questions, duration_seconds, started_at, completed_at, submitted_at, share_link_id").order("started_at", { ascending: false }).limit(10000),
        supabase.from("ai_generation_requests").select("id, user_id, operation_type, provider, requested_model, actual_model, status, fallback_used, attempt_count, failure_category, total_duration_ms, input_tokens, output_tokens, estimated_cost_usd, created_at").order("created_at", { ascending: false }).limit(5000),
        supabase.from("ai_usage_logs").select("id, request_id, provider, actual_model, status, error_category, latency_ms, created_at").order("created_at", { ascending: false }).limit(10000),
        supabase.from("quiz_share_links").select("id, quiz_id, created_by, visit_count, is_enabled, created_at").limit(2000),
        supabase.from("quiz_share_events").select("id, share_link_id, quiz_id, user_id, event_type, created_at").order("created_at", { ascending: false }).limit(5000),
      ]);

      const quizzes = quizzesRes.data || [];
      const attempts = attemptsRes.data || [];
      const aiReqs = aiReqRes.data || [];
      const aiLogs = aiLogsRes.data || [];
      const shareLinks = shareLinksRes.data || [];
      const shareEvents = shareEventsRes.data || [];

      const quizById = new Map(quizzes.map((q) => [q.id, q]));
      const userById = new Map(authUsers.map((u) => [u.id, u]));

      // Users stats
      const newSignupsToday = authUsers.filter((u) => getTimezoneDayKey(u.created_at, timeZone) === todayKey).length;
      const newSignupsWeek = authUsers.filter((u) => u.created_at >= weekAgoIso).length;
      const newSignupsMonth = authUsers.filter((u) => u.created_at >= monthAgoIso).length;

      // Active users (DAU/WAU/MAU) defined consistently via attempt start/completion or sign-in
      const activeDaySet = new Set<string>();
      const activeWeekSet = new Set<string>();
      const activeMonthSet = new Set<string>();
      for (const a of attempts) {
        const ts = a.completed_at || a.started_at;
        if (!ts) continue;
        if (getTimezoneDayKey(ts, timeZone) === todayKey) activeDaySet.add(a.user_id);
        if (ts >= weekAgoIso) activeWeekSet.add(a.user_id);
        if (ts >= monthAgoIso) activeMonthSet.add(a.user_id);
      }
      for (const u of authUsers) {
        if (!u.last_sign_in_at) continue;
        if (getTimezoneDayKey(u.last_sign_in_at, timeZone) === todayKey) activeDaySet.add(u.id);
        if (u.last_sign_in_at >= weekAgoIso) activeWeekSet.add(u.id);
        if (u.last_sign_in_at >= monthAgoIso) activeMonthSet.add(u.id);
      }

      // Quizzes & Attempts
      const totalTemplates = quizzes.filter((q) => q.is_template !== false).length;
      const completedAttempts = attempts.filter((a) => a.status === "graded");
      const inProgressAttempts = attempts.filter((a) => a.status === "in_progress");

      // Today's activity (using configured timezone)
      const attemptsStartedToday = attempts.filter((a) => a.started_at && getTimezoneDayKey(a.started_at, timeZone) === todayKey);
      const completionsToday = completedAttempts.filter((a) => a.completed_at && getTimezoneDayKey(a.completed_at, timeZone) === todayKey);
      const uniqueAttendeesToday = new Set(attemptsStartedToday.map((a) => a.user_id)).size;
      const avgTimeTodaySec =
        completionsToday.length > 0
          ? Math.round(
              completionsToday.reduce((s, a) => s + (a.duration_seconds ?? 0), 0) / completionsToday.length
            )
          : 0;

      // Performance metrics
      const validDurationCompletions = completedAttempts.filter((a) => typeof a.duration_seconds === "number");
      const avgCompletionTimeSec =
        validDurationCompletions.length > 0
          ? Math.round(
              validDurationCompletions.reduce((s, a) => s + (a.duration_seconds || 0), 0) /
                validDurationCompletions.length
            )
          : 0;
      const totalCorrect = completedAttempts.reduce((s, a) => s + (a.score ?? 0), 0);
      const totalQs = completedAttempts.reduce((s, a) => s + (a.total_questions ?? 0), 0);
      const avgAccuracy = totalQs > 0 ? Number(((totalCorrect / totalQs) * 100).toFixed(2)) : 0;
      const avgScorePct =
        completedAttempts.length > 0
          ? Number(
              (
                completedAttempts.reduce(
                  (s, a) => s + ((a.score ?? 0) / Math.max(1, a.total_questions ?? 1)) * 100,
                  0
                ) / completedAttempts.length
              ).toFixed(2)
            )
          : 0;
      const completionRate =
        attempts.length > 0 ? Number(((completedAttempts.length / attempts.length) * 100).toFixed(2)) : 0;

      // AI Usage (logical requests vs provider attempts)
      const aiCallsToday = aiReqs.filter((r) => getTimezoneDayKey(r.created_at, timeZone) === todayKey).length;
      const aiSuccess = aiReqs.filter((r) => r.status === "success").length;
      const aiFailed = aiReqs.filter((r) => r.status === "failed").length;
      const aiAvgResponseMs =
        aiReqs.length > 0
          ? Math.round(aiReqs.reduce((s, r) => s + (r.total_duration_ms || 0), 0) / aiReqs.length)
          : 0;

      const modelCounts = new Map<string, number>();
      for (const r of aiReqs) {
        const m = r.actual_model || r.requested_model || "unknown";
        modelCounts.set(m, (modelCounts.get(m) || 0) + 1);
      }
      const topModels = Array.from(modelCounts.entries())
        .map(([model, count]) => ({ model, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Build daily chart buckets across selected date range
      const dayBuckets = new Map<
        string,
        {
          date: string;
          signups: number;
          attempts: number;
          completions: number;
          abandoned: number;
          uniqueUsers: Set<string>;
          aiRequests: number;
          aiProviderAttempts: number;
        }
      >();
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000);
        const key = getTimezoneDayKey(d, timeZone);
        if (!dayBuckets.has(key)) {
          dayBuckets.set(key, {
            date: key,
            signups: 0,
            attempts: 0,
            completions: 0,
            abandoned: 0,
            uniqueUsers: new Set(),
            aiRequests: 0,
            aiProviderAttempts: 0,
          });
        }
      }

      for (const u of authUsers) {
        if (u.created_at < fromIso || u.created_at > toIso) continue;
        const k = getTimezoneDayKey(u.created_at, timeZone);
        const b = dayBuckets.get(k);
        if (b) b.signups++;
      }
      for (const a of attempts) {
        if (a.started_at && a.started_at >= fromIso && a.started_at <= toIso) {
          const k = getTimezoneDayKey(a.started_at, timeZone);
          const b = dayBuckets.get(k);
          if (b) {
            b.attempts++;
            b.uniqueUsers.add(a.user_id);
            if (a.status === "abandoned" || a.status === "expired") b.abandoned++;
          }
        }
        if (a.completed_at && a.completed_at >= fromIso && a.completed_at <= toIso) {
          const k = getTimezoneDayKey(a.completed_at, timeZone);
          const b = dayBuckets.get(k);
          if (b) b.completions++;
        }
      }
      for (const r of aiReqs) {
        if (r.created_at >= fromIso && r.created_at <= toIso) {
          const k = getTimezoneDayKey(r.created_at, timeZone);
          const b = dayBuckets.get(k);
          if (b) b.aiRequests++;
        }
      }
      for (const l of aiLogs) {
        if (l.created_at >= fromIso && l.created_at <= toIso) {
          const k = getTimezoneDayKey(l.created_at, timeZone);
          const b = dayBuckets.get(k);
          if (b) b.aiProviderAttempts++;
        }
      }

      const timeseries = Array.from(dayBuckets.values()).map((b) => ({
        date: b.date,
        signups: b.signups,
        attempts: b.attempts,
        completions: b.completions,
        abandoned: b.abandoned,
        uniqueAttendees: b.uniqueUsers.size,
        aiRequests: b.aiRequests,
        aiProviderAttempts: b.aiProviderAttempts,
      }));

      // Quiz performance leaderboard + subject popularity
      const quizAgg = new Map<
        string,
        {
          id: string;
          title: string;
          subject: string;
          attempts: number;
          completions: number;
          totalCorrect: number;
          totalQuestions: number;
        }
      >();
      const subjectCounts = new Map<string, number>();

      for (const a of attempts) {
        const q = quizById.get(a.quiz_id);
        if (!q) continue;
        const subj = q.subject || q.topic_name || (q.exam_type && q.exam_type !== "general" ? q.exam_type.toUpperCase() : "General");
        subjectCounts.set(subj, (subjectCounts.get(subj) || 0) + 1);
        const cur = quizAgg.get(q.id) || {
          id: q.id,
          title: q.title,
          subject: subj,
          attempts: 0,
          completions: 0,
          totalCorrect: 0,
          totalQuestions: 0,
        };
        cur.attempts++;
        if (a.status === "graded") {
          cur.completions++;
          cur.totalCorrect += a.score ?? 0;
          cur.totalQuestions += a.total_questions ?? 0;
        }
        quizAgg.set(q.id, cur);
      }

      const quizPerformance = Array.from(quizAgg.values()).map((item) => ({
        id: item.id,
        title: item.title,
        subject: item.subject,
        attempts: item.attempts,
        completions: item.completions,
        completionRate: item.attempts > 0 ? Math.round((item.completions / item.attempts) * 100) : 0,
        avgScorePct:
          item.totalQuestions > 0 ? Math.round((item.totalCorrect / item.totalQuestions) * 100) : 0,
      }));

      const popularSubjects = Array.from(subjectCounts.entries())
        .map(([subject, count]) => ({ subject, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8);

      // Engagement metrics
      const attemptsByUser = new Map<string, number>();
      for (const a of attempts) {
        attemptsByUser.set(a.user_id, (attemptsByUser.get(a.user_id) || 0) + 1);
      }
      const returningUsers = Array.from(attemptsByUser.values()).filter((c) => c >= 2).length;
      const avgQuizzesPerUser =
        authUsers.length > 0 ? Number((attempts.length / authUsers.length).toFixed(2)) : 0;

      // Recent activity feed
      const feed: {
        id: string;
        type: string;
        title: string;
        detail: string;
        timestamp: string;
        href?: string;
      }[] = [];

      for (const u of authUsers.slice(0, 10)) {
        feed.push({
          id: `user-${u.id}`,
          type: "signup",
          title: "New User Registered",
          detail: u.email || u.id,
          timestamp: u.created_at,
          href: `/admin/users?userId=${u.id}`,
        });
      }
      for (const q of quizzes.slice(0, 10)) {
        feed.push({
          id: `quiz-${q.id}`,
          type: "quiz_created",
          title: "Quiz Created",
          detail: q.title,
          timestamp: q.created_at,
          href: `/admin/quizzes`,
        });
      }
      for (const a of attempts.slice(0, 15)) {
        const q = quizById.get(a.quiz_id);
        const u = userById.get(a.user_id);
        feed.push({
          id: `attempt-${a.id}`,
          type: a.status === "graded" ? "attempt_completed" : "attempt_started",
          title: a.status === "graded" ? "Quiz Completed" : "Quiz Started",
          detail: `${u?.email || "User"} · ${q?.title || "Quiz"}${
            a.status === "graded" ? ` (${a.score ?? 0}/${a.total_questions ?? 0})` : ""
          }`,
          timestamp: a.completed_at || a.started_at,
          href: `/admin/attempts?attemptId=${a.id}`,
        });
      }
      for (const r of aiReqs.slice(0, 10)) {
        feed.push({
          id: `ai-${r.id}`,
          type: r.status === "failed" ? "ai_failed" : "ai_success",
          title: r.status === "failed" ? "AI Request Failed" : "AI Generation",
          detail: `${r.operation_type} via ${r.actual_model || r.requested_model} (${r.total_duration_ms}ms)`,
          timestamp: r.created_at,
          href: `/admin/ai-usage`,
        });
      }
      for (const se of shareEvents.slice(0, 10)) {
        const q = quizById.get(se.quiz_id);
        feed.push({
          id: `share-${se.id}`,
          type: "share_event",
          title: `Share: ${se.event_type.replace(/_/g, " ")}`,
          detail: q?.title || se.quiz_id,
          timestamp: se.created_at,
          href: `/admin/shares`,
        });
      }

      feed.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      return jsonResp(req, 200, {
        timezone: timeZone,
        generatedAt: new Date().toISOString(),
        users: {
          total: authUsers.length,
          activeUsers: activeMonthSet.size,
          dau: activeDaySet.size,
          wau: activeWeekSet.size,
          mau: activeMonthSet.size,
          newSignupsToday,
          newSignupsWeek,
          newSignupsMonth,
          returningUsers,
          avgQuizzesPerUser,
          recentRegistrations: authUsers
            .slice()
            .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
            .slice(0, 8)
            .map((u) => ({ id: u.id, email: u.email, created_at: u.created_at })),
        },
        quizzes: {
          totalTemplates,
          totalCreated: quizzes.length,
          totalAttempts: attempts.length,
          completedAttempts: completedAttempts.length,
          inProgressAttempts: inProgressAttempts.length,
          shareLinksCount: shareLinks.length,
        },
        today: {
          quizzesAttended: attemptsStartedToday.length,
          uniqueUsers: uniqueAttendeesToday,
          completions: completionsToday.length,
          avgTimeSeconds: avgTimeTodaySec,
        },
        ai: {
          totalRequests: aiReqs.length,
          callsToday: aiCallsToday,
          successfulRequests: aiSuccess,
          failedRequests: aiFailed,
          totalModelAttempts: aiLogs.length,
          avgResponseMs: aiAvgResponseMs,
          topModels,
        },
        performance: {
          avgCompletionTimeSeconds: avgCompletionTimeSec,
          avgScorePct,
          avgAccuracy,
          completionRate,
          avgAiResponseMs: aiAvgResponseMs,
        },
        timeseries,
        quizPerformance: {
          mostAttended: quizPerformance.slice().sort((a, b) => b.attempts - a.attempts).slice(0, 6),
          mostCompleted: quizPerformance.slice().sort((a, b) => b.completions - a.completions).slice(0, 6),
          highestAvgScore: quizPerformance
            .filter((q) => q.completions > 0)
            .sort((a, b) => b.avgScorePct - a.avgScorePct)
            .slice(0, 6),
          lowestAvgScore: quizPerformance
            .filter((q) => q.completions > 0)
            .sort((a, b) => a.avgScorePct - b.avgScorePct)
            .slice(0, 6),
          popularSubjects,
        },
        recentActivity: feed.slice(0, 25),
      });
    }

    /* ─── 8. USERS LIST & USER DETAIL ─── */
    if (req.method === "GET" && path === "/users") {
      const search = (url.searchParams.get("search") || "").trim().toLowerCase();
      const page = Math.max(1, Number(url.searchParams.get("page") || 1));
      const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") || 20)));

      const [authUsers, profilesRes, attemptsRes] = await Promise.all([
        listAllAuthUsers(supabase),
        supabase.from("profiles").select("id, display_name, target_exam, current_streak, last_study_date"),
        supabase.from("quiz_attempts").select("user_id, status, started_at, completed_at"),
      ]);

      const profMap = new Map((profilesRes.data || []).map((p) => [p.id, p]));
      const attMap = new Map<string, { attended: number; completed: number; lastActive: string | null }>();
      for (const a of attemptsRes.data || []) {
        const cur = attMap.get(a.user_id) || { attended: 0, completed: 0, lastActive: null };
        cur.attended++;
        if (a.status === "graded") cur.completed++;
        const ts = a.completed_at || a.started_at;
        if (ts && (!cur.lastActive || ts > cur.lastActive)) cur.lastActive = ts;
        attMap.set(a.user_id, cur);
      }

      let rows = authUsers.map((u) => {
        const p = profMap.get(u.id);
        const st = attMap.get(u.id) || { attended: 0, completed: 0, lastActive: null };
        const lastActivity = st.lastActive || u.last_sign_in_at || u.created_at;
        return {
          id: u.id,
          email: u.email,
          displayName: p?.display_name || (u.user_metadata?.full_name as string) || null,
          targetExam: p?.target_exam || null,
          currentStreak: p?.current_streak ?? 0,
          createdAt: u.created_at,
          lastActivity,
          emailConfirmed: Boolean(u.email_confirmed_at),
          quizzesAttended: st.attended,
          quizzesCompleted: st.completed,
        };
      });

      if (search) {
        rows = rows.filter(
          (r) =>
            (r.email || "").toLowerCase().includes(search) ||
            (r.displayName || "").toLowerCase().includes(search) ||
            r.id.toLowerCase().includes(search)
        );
      }
      rows.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const total = rows.length;
      const items = rows.slice((page - 1) * pageSize, page * pageSize);
      return jsonResp(req, 200, { total, page, pageSize, items });
    }

    if (req.method === "GET" && path.startsWith("/users/")) {
      const userId = path.slice("/users/".length).trim();
      const [userRes, profileRes, quizzesRes, attemptsRes] = await Promise.all([
        supabase.auth.admin.getUserById(userId),
        supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
        supabase.from("quizzes").select("id, title, subject, mode, question_count, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(50),
        supabase.from("quiz_attempts").select("id, quiz_id, status, score, total_questions, duration_seconds, started_at, completed_at").eq("user_id", userId).order("started_at", { ascending: false }).limit(100),
      ]);

      if (userRes.error || !userRes.data?.user) {
        return jsonResp(req, 404, { error: "User not found." });
      }
      const u = userRes.data.user;
      const quizIds = Array.from(new Set((attemptsRes.data || []).map((a) => a.quiz_id)));
      const { data: attemptQuizzes } = quizIds.length
        ? await supabase.from("quizzes").select("id, title").in("id", quizIds)
        : { data: [] };
      const qTitleMap = new Map((attemptQuizzes || []).map((q) => [q.id, q.title]));

      return jsonResp(req, 200, {
        user: {
          id: u.id,
          email: u.email,
          createdAt: u.created_at,
          lastSignInAt: u.last_sign_in_at,
          emailConfirmedAt: u.email_confirmed_at,
          profile: profileRes.data || null,
        },
        quizzesCreated: quizzesRes.data || [],
        attempts: (attemptsRes.data || []).map((a) => ({
          ...a,
          quizTitle: qTitleMap.get(a.quiz_id) || "Quiz",
        })),
      });
    }

    /* ─── 9. QUIZZES MANAGEMENT ─── */
    if (req.method === "GET" && path === "/quizzes") {
      const search = (url.searchParams.get("search") || "").trim().toLowerCase();
      const modeFilter = url.searchParams.get("mode") || "all";
      const page = Math.max(1, Number(url.searchParams.get("page") || 1));
      const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") || 20)));

      const [quizzesRes, attemptsRes, authUsers] = await Promise.all([
        supabase.from("quizzes").select("*").order("created_at", { ascending: false }).limit(5000),
        supabase.from("quiz_attempts").select("quiz_id, status").limit(10000),
        listAllAuthUsers(supabase),
      ]);

      const userEmailMap = new Map(authUsers.map((u) => [u.id, u.email || u.id]));
      const attStats = new Map<string, { total: number; completed: number }>();
      for (const a of attemptsRes.data || []) {
        const cur = attStats.get(a.quiz_id) || { total: 0, completed: 0 };
        cur.total++;
        if (a.status === "graded") cur.completed++;
        attStats.set(a.quiz_id, cur);
      }

      let rows = (quizzesRes.data || []).map((q) => {
        const st = attStats.get(q.id) || { total: 0, completed: 0 };
        return {
          id: q.id,
          title: q.title,
          creatorEmail: userEmailMap.get(q.user_id) || q.user_id,
          subject: q.subject || q.topic_name || (q.exam_type !== "general" ? String(q.exam_type).toUpperCase() : "General"),
          mode: q.mode,
          questionCount: q.question_count ?? 0,
          createdAt: q.created_at,
          totalAttempts: st.total,
          completedAttempts: st.completed,
          completionRate: st.total > 0 ? Math.round((st.completed / st.total) * 100) : 0,
          status: q.status,
        };
      });

      if (modeFilter !== "all") {
        rows = rows.filter((r) => r.mode === modeFilter);
      }
      if (search) {
        rows = rows.filter(
          (r) =>
            r.title.toLowerCase().includes(search) ||
            r.subject.toLowerCase().includes(search) ||
            r.creatorEmail.toLowerCase().includes(search)
        );
      }

      const total = rows.length;
      const items = rows.slice((page - 1) * pageSize, page * pageSize);
      return jsonResp(req, 200, { total, page, pageSize, items });
    }

    /* ─── 10. ATTEMPTS LIST & HISTORICAL ATTEMPT DETAIL ─── */
    if (req.method === "GET" && path === "/attempts") {
      const search = (url.searchParams.get("search") || "").trim().toLowerCase();
      const statusFilter = url.searchParams.get("status") || "all";
      const page = Math.max(1, Number(url.searchParams.get("page") || 1));
      const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") || 20)));

      const [attemptsRes, quizzesRes, authUsers] = await Promise.all([
        supabase.from("quiz_attempts").select("id, user_id, quiz_id, status, score, max_score, total_questions, duration_seconds, started_at, submitted_at, completed_at").order("started_at", { ascending: false }).limit(5000),
        supabase.from("quizzes").select("id, title"),
        listAllAuthUsers(supabase),
      ]);

      const quizMap = new Map((quizzesRes.data || []).map((q) => [q.id, q.title]));
      const userMap = new Map(authUsers.map((u) => [u.id, u.email || u.id]));

      let rows = (attemptsRes.data || []).map((a) => {
        const total = a.total_questions ?? 0;
        const score = a.score ?? 0;
        const accuracy = total > 0 && a.status === "graded" ? Number(((score / total) * 100).toFixed(1)) : null;
        return {
          id: a.id,
          userId: a.user_id,
          userEmail: userMap.get(a.user_id) || a.user_id,
          quizId: a.quiz_id,
          quizTitle: quizMap.get(a.quiz_id) || "Quiz",
          startedAt: a.started_at,
          submittedAt: a.submitted_at || a.completed_at,
          durationSeconds: a.duration_seconds,
          score: a.score,
          totalQuestions: a.total_questions,
          accuracy,
          status: a.status,
        };
      });

      if (statusFilter !== "all") rows = rows.filter((r) => r.status === statusFilter);
      if (search) {
        rows = rows.filter(
          (r) => r.quizTitle.toLowerCase().includes(search) || r.userEmail.toLowerCase().includes(search)
        );
      }

      const total = rows.length;
      const items = rows.slice((page - 1) * pageSize, page * pageSize);
      return jsonResp(req, 200, { total, page, pageSize, items });
    }

    if (req.method === "GET" && path.startsWith("/attempts/")) {
      const attemptId = path.slice("/attempts/".length).trim();
      const { data: attempt } = await supabase
        .from("quiz_attempts")
        .select("*")
        .eq("id", attemptId)
        .maybeSingle();

      if (!attempt) return jsonResp(req, 404, { error: "Attempt not found." });

      const [quizRes, userRes, snapshotsRes] = await Promise.all([
        supabase.from("quizzes").select("id, title, subject, mode").eq("id", attempt.quiz_id).maybeSingle(),
        supabase.auth.admin.getUserById(attempt.user_id),
        supabase.from("attempt_question_snapshots").select("*").eq("attempt_id", attemptId).order("order_index", { ascending: true }),
      ]);

      return jsonResp(req, 200, {
        attempt,
        quiz: quizRes.data || null,
        userEmail: userRes.data?.user?.email || attempt.user_id,
        snapshots: snapshotsRes.data || [],
      });
    }

    /* ─── 11. QUESTION BANK ─── */
    if (req.method === "GET" && path === "/questions") {
      const search = (url.searchParams.get("search") || "").trim().toLowerCase();
      const difficulty = url.searchParams.get("difficulty") || "all";
      const qType = url.searchParams.get("type") || "all";
      const page = Math.max(1, Number(url.searchParams.get("page") || 1));
      const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") || 20)));

      const { data: questions } = await supabase
        .from("questions")
        .select("id, question_type, question_text, difficulty, topic_tag, marks, negative_marks, validation_status, language, created_at")
        .order("created_at", { ascending: false })
        .limit(3000);

      let rows = questions || [];
      if (difficulty !== "all") rows = rows.filter((q) => q.difficulty === difficulty);
      if (qType !== "all") rows = rows.filter((q) => q.question_type === qType);
      if (search) {
        rows = rows.filter(
          (q) =>
            q.question_text.toLowerCase().includes(search) ||
            (q.topic_tag || "").toLowerCase().includes(search)
        );
      }

      const total = rows.length;
      const items = rows.slice((page - 1) * pageSize, page * pageSize);
      return jsonResp(req, 200, { total, page, pageSize, items });
    }

    /* ─── 12. AI USAGE ANALYTICS ─── */
    if (req.method === "GET" && path === "/ai-usage") {
      const timeZone = url.searchParams.get("tz") || "UTC";
      const { fromIso, toIso, days } = resolveDateRange(url, timeZone);

      const [reqsRes, logsRes] = await Promise.all([
        supabase.from("ai_generation_requests").select("*").gte("created_at", fromIso).lte("created_at", toIso).order("created_at", { ascending: false }).limit(5000),
        supabase.from("ai_usage_logs").select("*").gte("created_at", fromIso).lte("created_at", toIso).order("created_at", { ascending: false }).limit(10000),
      ]);

      const reqs = reqsRes.data || [];
      const logs = logsRes.data || [];

      const byProvider = new Map<string, { provider: string; requests: number; attempts: number; failures: number }>();
      const byModel = new Map<string, { model: string; provider: string; attempts: number; successes: number; failures: number; totalLatency: number }>();
      const dayMap = new Map<string, { date: string; logicalRequests: number; providerAttempts: number; failures: number }>();

      for (let i = days - 1; i >= 0; i--) {
        const key = getTimezoneDayKey(new Date(Date.now() - i * 86400000), timeZone);
        if (!dayMap.has(key)) dayMap.set(key, { date: key, logicalRequests: 0, providerAttempts: 0, failures: 0 });
      }

      let fallbackCount = 0;
      let totalDuration = 0;
      let totalInputTokens = 0;
      let totalOutputTokens = 0;
      let hasTokenData = false;

      for (const r of reqs) {
        if (r.fallback_used) fallbackCount++;
        totalDuration += r.total_duration_ms || 0;
        if (typeof r.input_tokens === "number") { totalInputTokens += r.input_tokens; hasTokenData = true; }
        if (typeof r.output_tokens === "number") { totalOutputTokens += r.output_tokens; hasTokenData = true; }
        const pKey = r.provider || "default";
        const pCur = byProvider.get(pKey) || { provider: pKey, requests: 0, attempts: 0, failures: 0 };
        pCur.requests++;
        byProvider.set(pKey, pCur);

        const dKey = getTimezoneDayKey(r.created_at, timeZone);
        const dCur = dayMap.get(dKey);
        if (dCur) {
          dCur.logicalRequests++;
          if (r.status === "failed") dCur.failures++;
        }
      }

      for (const l of logs) {
        const pKey = l.provider || "default";
        const pCur = byProvider.get(pKey) || { provider: pKey, requests: 0, attempts: 0, failures: 0 };
        pCur.attempts++;
        if (l.status === "failed") pCur.failures++;
        byProvider.set(pKey, pCur);

        const mCur = byModel.get(l.actual_model) || {
          model: l.actual_model,
          provider: pKey,
          attempts: 0,
          successes: 0,
          failures: 0,
          totalLatency: 0,
        };
        mCur.attempts++;
        if (l.status === "success") mCur.successes++;
        else mCur.failures++;
        mCur.totalLatency += l.latency_ms || 0;
        byModel.set(l.actual_model, mCur);

        const dKey = getTimezoneDayKey(l.created_at, timeZone);
        const dCur = dayMap.get(dKey);
        if (dCur) dCur.providerAttempts++;
      }

      return jsonResp(req, 200, {
        summary: {
          logicalRequests: reqs.length,
          successfulRequests: reqs.filter((r) => r.status === "success").length,
          failedRequests: reqs.filter((r) => r.status === "failed").length,
          providerAttempts: logs.length,
          fallbackCount,
          fallbackRatePct: reqs.length > 0 ? Number(((fallbackCount / reqs.length) * 100).toFixed(1)) : 0,
          avgResponseMs: reqs.length > 0 ? Math.round(totalDuration / reqs.length) : 0,
          inputTokens: hasTokenData ? totalInputTokens : null,
          outputTokens: hasTokenData ? totalOutputTokens : null,
          estimatedCostAvailable: false,
        },
        dailySeries: Array.from(dayMap.values()),
        byProvider: Array.from(byProvider.values()),
        byModel: Array.from(byModel.values()).map((m) => ({
          ...m,
          avgLatencyMs: m.attempts > 0 ? Math.round(m.totalLatency / m.attempts) : 0,
          failureRatePct: m.attempts > 0 ? Number(((m.failures / m.attempts) * 100).toFixed(1)) : 0,
        })),
        recentLogs: logs.slice(0, 50),
        recentRequests: reqs.slice(0, 30),
      });
    }

    /* ─── 13. SHARED QUIZZES ─── */
    if (req.method === "GET" && path === "/shares") {
      const [linksRes, eventsRes, quizzesRes, authUsers] = await Promise.all([
        supabase.from("quiz_share_links").select("*").order("created_at", { ascending: false }).limit(500),
        supabase.from("quiz_share_events").select("share_link_id, event_type").limit(5000),
        supabase.from("quizzes").select("id, title"),
        listAllAuthUsers(supabase),
      ]);

      const quizMap = new Map((quizzesRes.data || []).map((q) => [q.id, q.title]));
      const userMap = new Map(authUsers.map((u) => [u.id, u.email || u.id]));
      const evMap = new Map<string, { signups: number; started: number; completed: number }>();

      for (const e of eventsRes.data || []) {
        const cur = evMap.get(e.share_link_id) || { signups: 0, started: 0, completed: 0 };
        if (e.event_type === "signup_from_share") cur.signups++;
        if (e.event_type === "attempt_started") cur.started++;
        if (e.event_type === "attempt_completed") cur.completed++;
        evMap.set(e.share_link_id, cur);
      }

      const items = (linksRes.data || []).map((l) => {
        const st = evMap.get(l.id) || { signups: 0, started: 0, completed: 0 };
        return {
          ...l,
          quizTitle: quizMap.get(l.quiz_id) || "Quiz",
          creatorEmail: userMap.get(l.created_by) || l.created_by,
          signups: st.signups,
          attemptsStarted: st.started,
          attemptsCompleted: st.completed,
        };
      });

      return jsonResp(req, 200, { items });
    }

    if (req.method === "POST" && path === "/shares/toggle") {
      const body = await req.json().catch(() => null);
      const id = typeof body?.id === "string" ? body.id.trim() : "";
      const isEnabled = Boolean(body?.isEnabled);
      if (!id) return jsonResp(req, 400, { error: "id is required." });

      const { error: updErr } = await supabase
        .from("quiz_share_links")
        .update({ is_enabled: isEnabled })
        .eq("id", id);

      if (updErr) return jsonResp(req, 500, { error: "Failed to update share link." });
      await writeAuditLog(supabase, session.id, "admin_toggle_share_link", req, "quiz_share_links", id, { isEnabled });
      return jsonResp(req, 200, { success: true });
    }

    /* ─── 14. ACTIVITY & AUDIT LOGS ─── */
    if (req.method === "GET" && path === "/activity") {
      const [auditRes, aiFailsRes, docJobsRes] = await Promise.all([
        supabase.from("admin_audit_logs").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("ai_generation_requests").select("*").eq("status", "failed").order("created_at", { ascending: false }).limit(50),
        supabase.from("document_jobs").select("*").order("created_at", { ascending: false }).limit(50),
      ]);

      return jsonResp(req, 200, {
        auditLogs: auditRes.data || [],
        failedAiRequests: aiFailsRes.data || [],
        recentDocumentJobs: docJobsRes.data || [],
      });
    }

    /* ─── 15. SYSTEM HEALTH ─── */
    if (req.method === "GET" && path === "/system") {
      const [docsCount, quizzesCount, attemptsCount, snapshotsCount, activeSessRes] = await Promise.all([
        supabase.from("documents").select("id", { count: "exact", head: true }),
        supabase.from("quizzes").select("id", { count: "exact", head: true }),
        supabase.from("quiz_attempts").select("id", { count: "exact", head: true }),
        supabase.from("attempt_question_snapshots").select("id", { count: "exact", head: true }),
        supabase.from("admin_sessions").select("id, ip_address, user_agent, created_at, last_seen_at, expires_at").is("revoked_at", null).gt("expires_at", new Date().toISOString()).order("last_seen_at", { ascending: false }),
      ]);

      return jsonResp(req, 200, {
        databaseOk: !docsCount.error,
        checkedAt: new Date().toISOString(),
        tableCounts: {
          documents: docsCount.count ?? 0,
          quizzes: quizzesCount.count ?? 0,
          attempts: attemptsCount.count ?? 0,
          attemptSnapshots: snapshotsCount.count ?? 0,
        },
        envReadiness: {
          aiConfigured: Boolean(Deno.env.get("AI_API_KEY") || Deno.env.get("OPENAI_API_KEY") || Deno.env.get("OPENROUTER_API_KEY")),
          bootstrapSecretConfigured: Boolean(Deno.env.get("ADMIN_BOOTSTRAP_SECRET")),
          serpApiConfigured: Boolean(Deno.env.get("SERPAPI_KEY") || Deno.env.get("SERPAPI_API_KEY")),
        },
        activeAdminSessions: (activeSessRes.data || []).map((s) => ({
          ...s,
          isCurrent: s.id === session.id,
        })),
      });
    }

    return jsonResp(req, 404, { error: "Admin endpoint not found." });
  } catch (err) {
    console.error("admin-api error:", err instanceof Error ? err.message : err);
    return jsonResp(req, 500, { error: "Internal admin server error." });
  }
});
