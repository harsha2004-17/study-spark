// @ts-nocheck — Supabase Edge Function (Deno)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleCorsPreflight } from "../_shared/cors.ts";
import { requireAuth } from "../_shared/auth.ts";
import { okResponse, errorResponse } from "../_shared/errors.ts";
import { callAiWithFallback, logAiTelemetry } from "../_shared/ai.ts";

const MAX_PAGES = 10;
const MAX_IMAGE_CHARS = 4_500_000; // ~3.3 MB base64 per image
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

interface OcrPageInput {
  pageNumber: number;
  mimeType: string;
  base64Data: string;
}

serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  const requestId = crypto.randomUUID();

  try {
    const { ctx, error: authErr } = await requireAuth(req);
    if (!ctx) {
      return errorResponse(req, "UNAUTHENTICATED", authErr || "Unauthorized", requestId, 401);
    }

    const body = await req.json().catch(() => null);
    const pages: OcrPageInput[] = Array.isArray(body?.pages) ? body.pages : [];

    if (pages.length === 0) {
      return errorResponse(req, "VALIDATION_ERROR", "At least one image page is required.", requestId, 400);
    }
    if (pages.length > MAX_PAGES) {
      return errorResponse(req, "PAYLOAD_TOO_LARGE", `Maximum ${MAX_PAGES} OCR pages allowed per request.`, requestId, 413);
    }

    for (const p of pages) {
      if (!ALLOWED_MIME.has(p.mimeType)) {
        return errorResponse(req, "VALIDATION_ERROR", `Unsupported image MIME type: ${p.mimeType}`, requestId, 400);
      }
      if (typeof p.base64Data !== "string" || p.base64Data.length === 0 || p.base64Data.length > MAX_IMAGE_CHARS) {
        return errorResponse(req, "PAYLOAD_TOO_LARGE", `Page ${p.pageNumber} exceeds maximum image payload size.`, requestId, 413);
      }
    }

    const results: { pageNumber: number; text: string }[] = [];
    const warnings: string[] = [];

    for (const page of pages) {
      try {
        const aiRes = await callAiWithFallback<string>({
          temperature: 0.1,
          timeoutMs: 25000,
          messages: [
            {
              role: "system",
              content:
                "You are an accurate OCR engine. Extract all readable text from the image preserving layout, headings, lists, and formulas. Do not summarize or add commentary. If no readable text is present, return an empty string.",
            },
            {
              role: "user",
              content: [
                { type: "text", text: `Extract all readable text from page ${page.pageNumber}.` },
                {
                  type: "image_url",
                  image_url: { url: `data:${page.mimeType};base64,${page.base64Data}` },
                },
              ],
            },
          ],
        });
        const text = aiRes.rawText;
        await logAiTelemetry({
          supabase: ctx.supabase,
          userId: ctx.userId,
          operationType: "ocr_extract",
          status: "success",
          requestedModel: aiRes.requestedModel,
          actualModel: aiRes.actualModel,
          provider: aiRes.provider,
          fallbackUsed: aiRes.fallbackUsed,
          attemptCount: aiRes.attemptCount,
          totalDurationMs: aiRes.durationMs,
          inputTokens: aiRes.inputTokens,
          outputTokens: aiRes.outputTokens,
          attempts: aiRes.attempts,
        });

        const cleaned = text.trim();
        if (cleaned) {
          results.push({ pageNumber: page.pageNumber, text: cleaned });
        } else {
          warnings.push(`Page ${page.pageNumber}: no readable text detected.`);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "OCR error";
        if (msg.includes("abort")) {
          return errorResponse(req, "OCR_TIMEOUT", `OCR timed out on page ${page.pageNumber}.`, requestId, 504);
        }
        warnings.push(`Page ${page.pageNumber}: OCR failed (${msg}).`);
      }
    }

    if (results.length === 0) {
      return errorResponse(req, "EXTRACTION_FAILED", "No readable text could be extracted from the provided pages.", requestId, 422);
    }

    return okResponse(req, { pages: results, warnings }, requestId);
  } catch (err) {
    console.error(`[${requestId}] ocr-extract error:`, err instanceof Error ? err.message : "unknown");
    return errorResponse(req, "INTERNAL_ERROR", "OCR processing failed.", requestId, 500);
  }
});
