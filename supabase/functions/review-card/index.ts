// @ts-nocheck — Supabase Edge Function (Deno)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleCorsPreflight } from "../_shared/cors.ts";
import { requireAuth } from "../_shared/auth.ts";
import { okResponse, errorResponse } from "../_shared/errors.ts";

type Rating = "again" | "hard" | "good" | "easy";

const QUALITY_MAP: Record<Rating, number> = {
  again: 1,
  hard: 3,
  good: 4,
  easy: 5,
};

export function computeNextSm2(
  easeFactor: number,
  intervalDays: number,
  repetitions: number,
  rating: Rating
) {
  const q = QUALITY_MAP[rating];
  let nextEase = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (nextEase < 1.3) nextEase = 1.3;
  nextEase = Math.round(nextEase * 100) / 100;

  let nextReps = repetitions;
  let nextInterval = intervalDays;

  if (q < 3) {
    nextReps = 0;
    nextInterval = 1;
  } else {
    nextReps += 1;
    if (nextReps === 1) nextInterval = 1;
    else if (nextReps === 2) nextInterval = 6;
    else nextInterval = Math.min(365, Math.round(intervalDays * nextEase));
    if (rating === "hard") nextInterval = Math.max(1, Math.round(nextInterval * 0.8));
    if (rating === "easy") nextInterval = Math.min(365, Math.round(nextInterval * 1.3));
  }

  return {
    easeFactor: nextEase,
    intervalDays: nextInterval,
    repetitions: nextReps,
    nextReviewAt: new Date(Date.now() + nextInterval * 86400000).toISOString(),
  };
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
    const cardId = typeof body?.cardId === "string" ? body.cardId.trim() : "";
    const rating = body?.rating as Rating;

    if (!cardId || !["again", "hard", "good", "easy"].includes(rating)) {
      return errorResponse(req, "VALIDATION_ERROR", "cardId and valid rating (again|hard|good|easy) are required.", requestId, 400);
    }

    const { data: card, error: cardErr } = await ctx.supabase
      .from("spaced_repetition_cards")
      .select("*")
      .eq("id", cardId)
      .single();

    if (cardErr || !card) {
      return errorResponse(req, "NOT_FOUND", "Review card not found.", requestId, 404);
    }
    if (card.user_id !== ctx.userId) {
      return errorResponse(req, "FORBIDDEN", "You do not have access to this card.", requestId, 403);
    }

    const next = computeNextSm2(
      Number(card.ease_factor || 2.5),
      Number(card.interval_days || 0),
      Number(card.repetitions || 0),
      rating
    );

    const { data: updated, error: updErr } = await ctx.supabase
      .from("spaced_repetition_cards")
      .update({
        ease_factor: next.easeFactor,
        interval_days: next.intervalDays,
        repetitions: next.repetitions,
        next_review_at: next.nextReviewAt,
        last_reviewed_at: new Date().toISOString(),
        last_rating: rating,
      })
      .eq("id", cardId)
      .select("*")
      .single();

    if (updErr) throw updErr;

    return okResponse(req, { card: updated }, requestId);
  } catch (err) {
    console.error(`[${requestId}] review-card error:`, err instanceof Error ? err.message : "unknown");
    return errorResponse(req, "INTERNAL_ERROR", "Unable to schedule review card.", requestId, 500);
  }
});
