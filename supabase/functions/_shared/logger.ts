// @ts-nocheck — Supabase Edge Function shared module (Deno)
export type EdgeLogSeverity = "info" | "warn" | "error";

const REDACT_KEYS = /password|token|secret|authorization|apikey|api_key|cookie|credential|content_text|raw_text/i;

function scrubMeta(meta: unknown, depth = 0): unknown {
  if (depth > 3 || meta === null || meta === undefined) return meta;
  if (typeof meta === "string") return meta.length > 300 ? `${meta.slice(0, 300)}...` : meta;
  if (typeof meta !== "object") return meta;
  if (Array.isArray(meta)) return meta.slice(0, 10).map((item) => scrubMeta(item, depth + 1));

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta as Record<string, unknown>)) {
    out[k] = REDACT_KEYS.test(k) ? "[REDACTED]" : scrubMeta(v, depth + 1);
  }
  return out;
}

export function edgeLog(
  severity: EdgeLogSeverity,
  module: string,
  category: string,
  requestId: string,
  message: string,
  meta?: Record<string, unknown>
): void {
  const entry = JSON.stringify({
    timestamp: new Date().toISOString(),
    severity,
    module,
    category,
    request_id: requestId,
    message,
    ...(meta ? { meta: scrubMeta(meta) } : {}),
  });

  if (severity === "error") console.error(entry);
  else if (severity === "warn") console.warn(entry);
  else console.log(entry);
}
