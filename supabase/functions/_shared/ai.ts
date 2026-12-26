// @ts-nocheck — Shared AI orchestration module (compatible with Deno Edge Functions & Node/Vitest)

export type FailureCategory =
  | "auth_error"
  | "model_unavailable"
  | "invalid_request"
  | "rate_limit"
  | "provider_outage"
  | "timeout"
  | "empty_response"
  | "invalid_json"
  | "schema_validation_failed"
  | "network_error";

export interface AiCompletionOptions {
  messages: { role: string; content: unknown }[];
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  responseFormatJson?: boolean;
}

export interface AiAttemptRecord {
  model: string;
  provider: string;
  attempt: number;
  status: "success" | "failed";
  failureCategory?: FailureCategory;
  httpStatus?: number;
  durationMs: number;
  inputTokens?: number | null;
  outputTokens?: number | null;
}

export interface AiFallbackResult<T = string> {
  data: T;
  rawText: string;
  requestedModel: string;
  actualModel: string;
  provider: string;
  attemptedModels: string[];
  attemptCount: number;
  fallbackUsed: boolean;
  failureCategory: FailureCategory | null;
  durationMs: number;
  inputTokens: number | null;
  outputTokens: number | null;
  attempts: AiAttemptRecord[];
}

export interface ModelEndpointConfig {
  rawModel: string;
  provider: string;
  modelId: string;
  url: string;
  apiKey: string;
}

function readEnv(key: string): string {
  const denoEnv = (globalThis as { Deno?: { env?: { get: (k: string) => string | undefined } } }).Deno?.env;
  if (denoEnv) return denoEnv.get(key) || "";
  if (typeof process !== "undefined" && process.env) return process.env[key] || "";
  return "";
}

export function parseConfiguredModels(envOverride?: Record<string, string | undefined>): string[] {
  const rawList =
    envOverride?.AI_MODELS ??
    readEnv("AI_MODELS") ??
    "";
  const singleModel =
    envOverride?.AI_MODEL ??
    readEnv("AI_MODEL") ??
    "";

  const source = rawList.trim() ? rawList : (singleModel.trim() || "gpt-4o-mini");
  const seen = new Set<string>();
  const parsed: string[] = [];

  for (const entry of source.split(",")) {
    const cleaned = entry.trim();
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    parsed.push(cleaned);
  }

  return parsed;
}

function normalizeCompletionsUrl(base: string): string {
  const trimmed = base.trim();
  if (!trimmed) return "";
  return trimmed.endsWith("/chat/completions")
    ? trimmed
    : trimmed.replace(/\/$/, "") + "/chat/completions";
}

function resolveEndpointForModel(
  rawModel: string,
  envOverride?: Record<string, string | undefined>
): ModelEndpointConfig | null {
  const get = (k: string) => envOverride?.[k] ?? readEnv(k);
  const slashIdx = rawModel.indexOf("/");
  const provider = slashIdx > 0 ? rawModel.slice(0, slashIdx).toLowerCase() : "default";

  const defaultBase = get("AI_BASE_URL") || get("AI_GATEWAY_URL");
  const defaultKey = get("AI_API_KEY") || get("OPENAI_API_KEY");

  // Support optional per-provider base URLs and keys while keeping unified gateway compatibility
  const providerBaseMap: Record<string, string> = {
    openai: get("OPENAI_BASE_URL") || defaultBase || "https://api.openai.com/v1",
    openrouter: get("OPENROUTER_BASE_URL") || defaultBase || "https://openrouter.ai/api/v1",
    groq: get("GROQ_BASE_URL") || defaultBase || "https://api.groq.com/openai/v1",
    together: get("TOGETHER_BASE_URL") || defaultBase || "https://api.together.xyz/v1",
    google: get("GEMINI_OPENAI_BASE_URL") || defaultBase,
  };

  const providerKeyMap: Record<string, string> = {
    openai: get("OPENAI_API_KEY") || defaultKey,
    openrouter: get("OPENROUTER_API_KEY") || defaultKey,
    groq: get("GROQ_API_KEY") || defaultKey,
    together: get("TOGETHER_API_KEY") || defaultKey,
    google: get("GEMINI_API_KEY") || defaultKey,
  };

  const base = providerBaseMap[provider] || defaultBase;
  const apiKey = providerKeyMap[provider] || defaultKey;
  if (!base || !apiKey) return null;

  // If using an aggregator gateway (AI_BASE_URL / openrouter), keep full provider/model string
  const isUnifiedGateway = Boolean(defaultBase) && base === defaultBase;
  const modelId = isUnifiedGateway || provider === "default"
    ? rawModel
    : rawModel.slice(slashIdx + 1);

  return {
    rawModel,
    provider,
    modelId,
    url: normalizeCompletionsUrl(base),
    apiKey,
  };
}

export function getAiConfig(envOverride?: Record<string, string | undefined>) {
  const models = parseConfiguredModels(envOverride);
  for (const m of models) {
    const ep = resolveEndpointForModel(m, envOverride);
    if (ep) return { url: ep.url, apiKey: ep.apiKey, model: ep.modelId, models };
  }
  return null;
}

export function classifyHttpFailure(status: number): {
  category: FailureCategory;
  retrySameModel: boolean;
} {
  if (status === 401 || status === 403) {
    return { category: "auth_error", retrySameModel: false };
  }
  if (status === 404 || status === 410) {
    return { category: "model_unavailable", retrySameModel: false };
  }
  if (status === 400 || status === 422) {
    return { category: "invalid_request", retrySameModel: false };
  }
  if (status === 429) {
    return { category: "rate_limit", retrySameModel: true };
  }
  if (status >= 500 && status <= 504) {
    return { category: "provider_outage", retrySameModel: true };
  }
  return { category: "provider_outage", retrySameModel: false };
}

export function extractJsonFromAiText<T>(raw: string): T {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const arrayMatch = candidate.match(/\[[\s\S]*\]/);
    if (arrayMatch) return JSON.parse(arrayMatch[0]) as T;
    const objMatch = candidate.match(/\{[\s\S]*\}/);
    if (objMatch) return JSON.parse(objMatch[0]) as T;
    throw new Error("INVALID_JSON");
  }
}

export interface FallbackExecutionOptions<T> extends AiCompletionOptions {
  maxRetriesPerModel?: number;
  envOverride?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  validate?: (rawContent: string) => T;
}

export async function callAiWithFallback<T = string>(
  opts: FallbackExecutionOptions<T>
): Promise<AiFallbackResult<T>> {
  const envModels = parseConfiguredModels(opts.envOverride);
  const endpoints = envModels
    .map((m) => resolveEndpointForModel(m, opts.envOverride))
    .filter((ep): ep is ModelEndpointConfig => ep !== null);

  if (endpoints.length === 0) {
    throw new Error("AI_NOT_CONFIGURED");
  }

  const envMaxRetries = Number(opts.envOverride?.AI_MAX_RETRIES ?? readEnv("AI_MAX_RETRIES") ?? "2");
  const maxRetries = Math.min(3, Math.max(0, opts.maxRetriesPerModel ?? (Number.isFinite(envMaxRetries) ? envMaxRetries : 2)));

  const envTimeout = Number(opts.envOverride?.AI_TIMEOUT_MS ?? readEnv("AI_TIMEOUT_MS") ?? "25000");
  const timeoutMs = Math.min(60000, Math.max(2000, opts.timeoutMs ?? (Number.isFinite(envTimeout) ? envTimeout : 25000)));

  const fetchFn = opts.fetchImpl ?? fetch;
  const startedAt = Date.now();
  const attempts: AiAttemptRecord[] = [];
  const attemptedModels: string[] = [];
  let lastCategory: FailureCategory | null = null;
  let lastErrorMessage = "All configured AI models failed.";

  for (const ep of endpoints) {
    attemptedModels.push(ep.rawModel);

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const attemptStart = Date.now();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const body: Record<string, unknown> = {
          model: ep.modelId,
          messages: opts.messages,
          temperature: opts.temperature ?? 0.3,
        };
        if (opts.maxTokens) body.max_tokens = opts.maxTokens;
        if (opts.responseFormatJson) body.response_format = { type: "json_object" };

        const res = await fetchFn(ep.url, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${ep.apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        clearTimeout(timer);

        if (!res.ok) {
          const { category, retrySameModel } = classifyHttpFailure(res.status);
          lastCategory = category;
          lastErrorMessage = `Model ${ep.rawModel} failed with HTTP ${res.status} (${category})`;
          attempts.push({
            model: ep.rawModel,
            provider: ep.provider,
            attempt: attempt + 1,
            status: "failed",
            failureCategory: category,
            httpStatus: res.status,
            durationMs: Date.now() - attemptStart,
          });

          if (retrySameModel && attempt < maxRetries) {
            const backoff = 400 * Math.pow(2, attempt) + Math.floor(Math.random() * 200);
            await new Promise((r) => setTimeout(r, backoff));
            continue;
          }
          break; // Switch to next model
        }

        const json = await res.json();
        const content = json?.choices?.[0]?.message?.content;
        const inputTokens = typeof json?.usage?.prompt_tokens === "number" ? json.usage.prompt_tokens : null;
        const outputTokens = typeof json?.usage?.completion_tokens === "number" ? json.usage.completion_tokens : null;
        if (typeof content !== "string" || !content.trim()) {
          lastCategory = "empty_response";
          lastErrorMessage = `Model ${ep.rawModel} returned an empty response`;
          attempts.push({
            model: ep.rawModel,
            provider: ep.provider,
            attempt: attempt + 1,
            status: "failed",
            failureCategory: "empty_response",
            durationMs: Date.now() - attemptStart,
            inputTokens,
            outputTokens,
          });
          break; // Switch to next model
        }

        let validated: T;
        try {
          validated = opts.validate ? opts.validate(content) : (content as unknown as T);
        } catch (valErr) {
          const msg = valErr instanceof Error ? valErr.message : "";
          const cat: FailureCategory =
            msg.includes("JSON") || valErr instanceof SyntaxError
              ? "invalid_json"
              : "schema_validation_failed";
          lastCategory = cat;
          lastErrorMessage = `Model ${ep.rawModel} returned invalid output (${cat})`;
          attempts.push({
            model: ep.rawModel,
            provider: ep.provider,
            attempt: attempt + 1,
            status: "failed",
            failureCategory: cat,
            durationMs: Date.now() - attemptStart,
            inputTokens,
            outputTokens,
          });
          break; // Switch to next model
        }

        attempts.push({
          model: ep.rawModel,
          provider: ep.provider,
          attempt: attempt + 1,
          status: "success",
          durationMs: Date.now() - attemptStart,
          inputTokens,
          outputTokens,
        });

        return {
          data: validated,
          rawText: content,
          requestedModel: endpoints[0].rawModel,
          actualModel: ep.rawModel,
          provider: ep.provider,
          attemptedModels,
          attemptCount: attempts.length,
          fallbackUsed: ep.rawModel !== endpoints[0].rawModel,
          failureCategory: null,
          durationMs: Date.now() - startedAt,
          inputTokens,
          outputTokens,
          attempts,
        };
      } catch (err) {
        clearTimeout(timer);
        const isAbort = err instanceof Error && err.name === "AbortError";
        const cat: FailureCategory = isAbort ? "timeout" : "network_error";
        lastCategory = cat;
        lastErrorMessage = isAbort
          ? `Model ${ep.rawModel} timed out after ${timeoutMs}ms`
          : `Model ${ep.rawModel} network error`;
        attempts.push({
          model: ep.rawModel,
          provider: ep.provider,
          attempt: attempt + 1,
          status: "failed",
          failureCategory: cat,
          durationMs: Date.now() - attemptStart,
        });

        if (attempt < maxRetries) {
          const backoff = 400 * Math.pow(2, attempt) + Math.floor(Math.random() * 200);
          await new Promise((r) => setTimeout(r, backoff));
          continue;
        }
        break; // Switch to next model
      }
    }
  }

  const finalErr = new Error(lastErrorMessage) as Error & {
    failureCategory?: FailureCategory | null;
    attemptedModels?: string[];
    attempts?: AiAttemptRecord[];
  };
  finalErr.failureCategory = lastCategory;
  finalErr.attemptedModels = attemptedModels;
  finalErr.attempts = attempts;
  throw finalErr;
}

export async function callAiCompletion(opts: AiCompletionOptions): Promise<string> {
  const result = await callAiWithFallback<string>(opts);
  return result.rawText;
}

export interface LogAiTelemetryParams {
  supabase: { from: (table: string) => { insert: (rows: unknown) => { select: (cols: string) => { single: () => Promise<{ data: { id: string } | null }> } } & Promise<unknown> } };
  userId?: string | null;
  generationJobId?: string | null;
  documentId?: string | null;
  quizId?: string | null;
  operationType: "generate_quiz" | "generate_topic_quiz" | "analyse_document" | "explain_question" | "ocr_extract";
  status: "success" | "failed";
  requestedModel?: string | null;
  actualModel?: string | null;
  provider?: string | null;
  fallbackUsed?: boolean;
  attemptCount?: number;
  failureCategory?: string | null;
  totalDurationMs?: number;
  inputTokens?: number | null;
  outputTokens?: number | null;
  attempts?: AiAttemptRecord[];
}

export async function logAiTelemetry(params: LogAiTelemetryParams): Promise<void> {
  try {
    const attemptList = Array.isArray(params.attempts) ? params.attempts : [];
    const reqModel = params.requestedModel || attemptList[0]?.model || "unknown";
    const actModel = params.actualModel || attemptList[attemptList.length - 1]?.model || reqModel;
    const provider = params.provider || attemptList[attemptList.length - 1]?.provider || "default";

    const { data: reqRow } = await params.supabase
      .from("ai_generation_requests")
      .insert({
        user_id: params.userId ?? null,
        generation_job_id: params.generationJobId ?? null,
        document_id: params.documentId ?? null,
        quiz_id: params.quizId ?? null,
        operation_type: params.operationType,
        provider,
        requested_model: reqModel,
        actual_model: actModel,
        status: params.status,
        fallback_used: Boolean(params.fallbackUsed),
        attempt_count: Math.max(1, params.attemptCount ?? attemptList.length ?? 1),
        failure_category: params.failureCategory ?? null,
        total_duration_ms: Math.max(0, Math.round(params.totalDurationMs ?? 0)),
        input_tokens: params.inputTokens ?? null,
        output_tokens: params.outputTokens ?? null,
      })
      .select("id")
      .single();

    if (reqRow?.id && attemptList.length > 0) {
      const logRows = attemptList.map((a) => ({
        request_id: reqRow.id,
        user_id: params.userId ?? null,
        generation_job_id: params.generationJobId ?? null,
        operation_type: params.operationType,
        provider: a.provider || provider,
        requested_model: reqModel,
        actual_model: a.model,
        attempt_number: a.attempt,
        status: a.status,
        error_category: a.failureCategory ?? null,
        http_status: a.httpStatus ?? null,
        input_tokens: a.inputTokens ?? null,
        output_tokens: a.outputTokens ?? null,
        latency_ms: Math.max(0, Math.round(a.durationMs || 0)),
      }));
      await params.supabase.from("ai_usage_logs").insert(logRows);
    }
  } catch (err) {
    console.warn("AI telemetry log failed (non-fatal):", err instanceof Error ? err.message : err);
  }
}
