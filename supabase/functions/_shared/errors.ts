// @ts-nocheck — Supabase Edge Function shared module (Deno)
import { buildCorsHeaders } from "./cors.ts";

export type ErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  | "DUPLICATE_DOCUMENT"
  | "EXTRACTION_FAILED"
  | "OCR_TIMEOUT"
  | "ANALYSIS_FAILED"
  | "GENERATION_FAILED"
  | "GENERATION_INVALID_OUTPUT"
  | "ATTEMPT_ALREADY_SUBMITTED"
  | "ATTEMPT_EXPIRED"
  | "ANSWER_CONFLICT"
  | "PROVIDER_UNAVAILABLE"
  | "SHARE_DISABLED"
  | "SHARE_EXPIRED"
  | "MULTIPLE_ATTEMPTS_DISABLED"
  | "PARTICIPANT_LIMIT_REACHED"
  | "SHARE_LINK_REQUIRED"
  | "INTERNAL_ERROR";

export function okResponse<T>(req: Request, data: T, requestId: string, status = 200): Response {
  return new Response(
    JSON.stringify({ data, error: null, request_id: requestId }),
    {
      status,
      headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" },
    }
  );
}

export function errorResponse(
  req: Request,
  code: ErrorCode,
  message: string,
  requestId: string,
  status = 400
): Response {
  return new Response(
    JSON.stringify({
      data: null,
      error: { code, message },
      request_id: requestId,
    }),
    {
      status,
      headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" },
    }
  );
}
