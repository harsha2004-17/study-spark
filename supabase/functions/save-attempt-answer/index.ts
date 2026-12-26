// @ts-nocheck — Supabase Edge Function (Deno)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleCorsPreflight } from "../_shared/cors.ts";
import { requireAuth } from "../_shared/auth.ts";
import { okResponse, errorResponse } from "../_shared/errors.ts";

function normalizeAnswer(val: unknown): string {
  return String(val ?? "")
    .replace(/^[A-Da-d1-4][.)]\s*/, "")
    .trim()
    .toLowerCase();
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
    const attemptId = typeof body?.attemptId === "string" ? body.attemptId.trim() : "";
    const questionId = typeof body?.questionId === "string" ? body.questionId.trim() : "";
    const answer = body?.answer ?? null;
    const isFlagged = typeof body?.isFlagged === "boolean" ? body.isFlagged : undefined;
    const currentIndex = typeof body?.currentIndex === "number" ? body.currentIndex : undefined;
    const clientRevision = typeof body?.clientRevision === "number" ? body.clientRevision : 0;
    const revealPracticeFeedback = Boolean(body?.revealPracticeFeedback);
    const timeSpentSeconds =
      typeof body?.timeSpentSeconds === "number" && Number.isFinite(body.timeSpentSeconds) && body.timeSpentSeconds >= 0
        ? Math.min(86400, Math.round(body.timeSpentSeconds))
        : undefined;

    if (!attemptId || !questionId) {
      return errorResponse(req, "VALIDATION_ERROR", "attemptId and questionId are required.", requestId, 400);
    }

    // Verify attempt ownership and state
    const { data: attempt, error: attemptErr } = await ctx.supabase
      .from("quiz_attempts")
      .select("id, user_id, quiz_id, status, deadline_at")
      .eq("id", attemptId)
      .single();

    if (attemptErr || !attempt) {
      return errorResponse(req, "NOT_FOUND", "Attempt not found.", requestId, 404);
    }
    if (attempt.user_id !== ctx.userId) {
      return errorResponse(req, "FORBIDDEN", "You do not have access to this attempt.", requestId, 403);
    }
    if (attempt.status !== "in_progress") {
      return errorResponse(req, "ATTEMPT_ALREADY_SUBMITTED", "This attempt is no longer active.", requestId, 409);
    }
    if (attempt.deadline_at && new Date(attempt.deadline_at).getTime() < Date.now() - 5000) {
      return errorResponse(req, "ATTEMPT_EXPIRED", "The exam deadline has passed.", requestId, 409);
    }

    // Verify question belongs to the attempt's quiz
    const { data: qq, error: qqErr } = await ctx.supabase
      .from("quiz_questions")
      .select("question_id")
      .eq("quiz_id", attempt.quiz_id)
      .eq("question_id", questionId)
      .maybeSingle();

    if (qqErr || !qq) {
      return errorResponse(req, "VALIDATION_ERROR", "Question does not belong to this quiz.", requestId, 400);
    }

    // Check monotonic client_revision
    const { data: existingAnswer } = await ctx.supabase
      .from("attempt_answers")
      .select("id, client_revision, is_flagged, answer, time_spent_seconds")
      .eq("attempt_id", attemptId)
      .eq("question_id", questionId)
      .maybeSingle();

    if (existingAnswer && clientRevision > 0 && clientRevision < existingAnswer.client_revision) {
      return errorResponse(req, "ANSWER_CONFLICT", "Stale answer revision ignored.", requestId, 409);
    }

    const nextRevision = Math.max(clientRevision, (existingAnswer?.client_revision ?? 0) + 1);
    const nextAnswer = answer !== undefined ? answer : (existingAnswer?.answer ?? null);
    const nextFlagged = isFlagged !== undefined ? isFlagged : (existingAnswer?.is_flagged ?? false);
    const nextTimeSpent = timeSpentSeconds !== undefined ? timeSpentSeconds : (existingAnswer?.time_spent_seconds ?? null);

    const { error: upsertErr } = await ctx.supabase
      .from("attempt_answers")
      .upsert(
        {
          attempt_id: attemptId,
          question_id: questionId,
          user_id: ctx.userId,
          answer: nextAnswer,
          is_flagged: nextFlagged,
          answered_at: nextAnswer !== null && String(nextAnswer).trim() !== "" ? new Date().toISOString() : null,
          client_revision: nextRevision,
          ...(nextTimeSpent !== null ? { time_spent_seconds: nextTimeSpent } : {}),
        },
        { onConflict: "attempt_id,question_id" }
      );

    if (upsertErr) {
      throw upsertErr;
    }

    if (typeof currentIndex === "number" && currentIndex >= 0) {
      await ctx.supabase
        .from("quiz_attempts")
        .update({ current_index: currentIndex })
        .eq("id", attemptId);
    }

    let practiceFeedback = null;
    if (revealPracticeFeedback) {
      const { data: quiz } = await ctx.supabase
        .from("quizzes")
        .select("mode")
        .eq("id", attempt.quiz_id)
        .single();

      // ONLY reveal feedback immediately in practice mode — never in exam mode
      if (quiz?.mode === "practice") {
        const { data: q } = await ctx.supabase
          .from("questions")
          .select("correct_answer, explanation")
          .eq("id", questionId)
          .single();

        if (q) {
          const cleanCorrect = String(q.correct_answer || "").replace(/^[A-Da-d1-4][.)]\s*/, "").trim();
          const isCorrect = normalizeAnswer(nextAnswer) === normalizeAnswer(cleanCorrect);
          practiceFeedback = {
            isCorrect,
            correctAnswer: cleanCorrect,
            explanation: q.explanation ?? null,
          };
        }
      }
    }

    return okResponse(
      req,
      {
        attemptId,
        questionId,
        revision: nextRevision,
        savedAt: new Date().toISOString(),
        practiceFeedback,
      },
      requestId
    );
  } catch (err) {
    console.error(`[${requestId}] save-attempt-answer error:`, err instanceof Error ? err.message : "unknown");
    return errorResponse(req, "INTERNAL_ERROR", "Unable to save answer.", requestId, 500);
  }
});
