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
    const clientAnswers = body?.answers && typeof body.answers === "object" ? body.answers : null;

    if (!attemptId) {
      return errorResponse(req, "VALIDATION_ERROR", "attemptId is required.", requestId, 400);
    }

    const { data: attempt, error: attemptErr } = await ctx.supabase
      .from("quiz_attempts")
      .select("*")
      .eq("id", attemptId)
      .single();

    if (attemptErr || !attempt) {
      return errorResponse(req, "NOT_FOUND", "Attempt not found.", requestId, 404);
    }
    if (attempt.user_id !== ctx.userId) {
      return errorResponse(req, "FORBIDDEN", "You do not have access to this attempt.", requestId, 403);
    }

    // Check share link visibility rules if attempt came from a shared link
    let resultsHidden = false;
    if (attempt.share_link_id) {
      const { data: shareLink } = await ctx.supabase
        .from("quiz_share_links")
        .select("created_by, show_results_after_submit")
        .eq("id", attempt.share_link_id)
        .maybeSingle();
      if (shareLink && shareLink.created_by !== ctx.userId && shareLink.show_results_after_submit === false) {
        resultsHidden = true;
      }
    }

    // Idempotent: if already graded, return stored result
    if (attempt.status === "graded" && attempt.feedback) {
      return okResponse(
        req,
        {
          attemptId: attempt.id,
          status: attempt.status,
          score: resultsHidden ? null : attempt.score,
          maxScore: resultsHidden ? null : (attempt.max_score ?? attempt.total_questions),
          totalQuestions: attempt.total_questions,
          durationSeconds: attempt.duration_seconds,
          resultsHidden,
          feedback: resultsHidden ? null : attempt.feedback,
        },
        requestId
      );
    }

    // Atomic transition lock
    const claimNowIso = new Date().toISOString();
    const { data: claimedAttempt } = await ctx.supabase
      .from("quiz_attempts")
      .update({
        status: "submitted",
        submitted_at: attempt.submitted_at ?? claimNowIso,
      })
      .eq("id", attemptId)
      .eq("user_id", ctx.userId)
      .in("status", ["in_progress", "expired"])
      .select("id")
      .maybeSingle();

    if (!claimedAttempt) {
      const { data: latestAttempt } = await ctx.supabase
        .from("quiz_attempts")
        .select("*")
        .eq("id", attemptId)
        .eq("user_id", ctx.userId)
        .maybeSingle();

      if (latestAttempt?.status === "graded" && latestAttempt.feedback) {
        return okResponse(
          req,
          {
            attemptId: latestAttempt.id,
            status: latestAttempt.status,
            score: resultsHidden ? null : latestAttempt.score,
            maxScore: resultsHidden ? null : (latestAttempt.max_score ?? latestAttempt.total_questions),
            totalQuestions: latestAttempt.total_questions,
            durationSeconds: latestAttempt.duration_seconds,
            resultsHidden,
            feedback: resultsHidden ? null : latestAttempt.feedback,
          },
          requestId
        );
      }

      return errorResponse(req, "ATTEMPT_ALREADY_SUBMITTED", "Attempt is already being submitted.", requestId, 409);
    }

    // Prefer frozen attempt_question_snapshots if they exist at attempt start; fallback to quiz_questions
    const { data: existingSnapshots } = await ctx.supabase
      .from("attempt_question_snapshots")
      .select("*")
      .eq("attempt_id", attemptId)
      .order("order_index", { ascending: true });

    let gradingItems: {
      questionId: string;
      orderIndex: number;
      questionType: string;
      questionText: string;
      options: unknown;
      correctAnswer: string;
      explanation: string | null;
      difficulty: string | null;
      topicTag: string | null;
      marks: number;
      negativeMarks: number;
      sourceInfo: Record<string, unknown> | null;
    }[] = [];

    if (existingSnapshots && existingSnapshots.length > 0) {
      gradingItems = existingSnapshots.map((s) => ({
        questionId: s.question_id || s.id,
        orderIndex: s.order_index,
        questionType: s.question_type,
        questionText: s.question_text,
        options: s.options,
        correctAnswer: String(s.correct_answer || ""),
        explanation: s.explanation ?? null,
        difficulty: s.difficulty ?? null,
        topicTag: s.topic_tag ?? null,
        marks: Number(s.marks ?? 1),
        negativeMarks: Number(s.negative_marks ?? 0),
        sourceInfo: (s.source_info as Record<string, unknown>) ?? null,
      }));
    } else {
      const { data: qqRows, error: qqErr } = await ctx.supabase
        .from("quiz_questions")
        .select(`
          order_index,
          points,
          question:questions(
            id, question_type, question_text, options, correct_answer, explanation,
            difficulty, topic_tag, chapter, exam_relevance, marks, negative_marks, knowledge_unit_id
          )
        `)
        .eq("quiz_id", attempt.quiz_id)
        .order("order_index", { ascending: true });

      if (qqErr || !qqRows || qqRows.length === 0) {
        return errorResponse(req, "NOT_FOUND", "Quiz questions not found.", requestId, 404);
      }

      gradingItems = qqRows
        .map((row) => {
          const q = Array.isArray(row.question) ? row.question[0] : row.question;
          if (!q) return null;
          return {
            questionId: q.id,
            orderIndex: row.order_index,
            questionType: q.question_type,
            questionText: q.question_text,
            options: q.options ?? null,
            correctAnswer: String(q.correct_answer || ""),
            explanation: q.explanation ?? null,
            difficulty: q.difficulty ?? null,
            topicTag: q.topic_tag ?? null,
            marks: Number(q.marks ?? row.points ?? 1),
            negativeMarks: Number(q.negative_marks ?? 0),
            sourceInfo: {
              chapter: q.chapter ?? null,
              exam_relevance: q.exam_relevance ?? null,
              topic_tag: q.topic_tag ?? null,
            },
          };
        })
        .filter(Boolean);
    }

    // Load saved answers & per-question time from attempt_answers
    const { data: savedRows } = await ctx.supabase
      .from("attempt_answers")
      .select("question_id, answer, time_spent_seconds")
      .eq("attempt_id", attemptId)
      .eq("user_id", ctx.userId);

    const answerMap: Record<string, string> = {};
    const timeMap: Record<string, number | null> = {};
    for (const row of savedRows || []) {
      if (row.answer !== null && row.answer !== undefined) {
        answerMap[row.question_id] = String(row.answer);
      }
      timeMap[row.question_id] = typeof row.time_spent_seconds === "number" ? row.time_spent_seconds : null;
    }

    if (clientAnswers && attempt.status === "in_progress") {
      const withinDeadline =
        !attempt.deadline_at ||
        new Date(attempt.deadline_at).getTime() >= Date.now() - 15000;

      if (withinDeadline) {
        for (const [qId, val] of Object.entries(clientAnswers)) {
          if (val !== null && val !== undefined && String(val).trim() !== "") {
            answerMap[qId] = String(val);
          }
        }
      }
    }

    let correctCount = 0;
    let answeredCount = 0;
    let totalMarksObtained = 0;
    let maxPossibleMarks = 0;
    const topicStats: Record<string, { correct: number; total: number }> = {};
    const questionFeedback: {
      question_id: string;
      correct: boolean;
      user_answer: string;
      correct_answer: string;
      explanation: string | null;
      topic_tag: string | null;
      marks_awarded: number;
    }[] = [];
    const snapshotUpserts: Record<string, unknown>[] = [];

    for (const item of gradingItems) {
      const userAns = (answerMap[item.questionId] ?? "").trim();
      const isAnswered = userAns !== "";
      if (isAnswered) answeredCount++;

      const cleanCorrect = item.correctAnswer.replace(/^[A-Da-d1-4][.)]\s*/, "").trim();
      const isCorrect = isAnswered && normalizeAnswer(userAns) === normalizeAnswer(cleanCorrect);
      if (isCorrect) correctCount++;

      maxPossibleMarks += item.marks;
      const marksAwarded = !isAnswered ? 0 : isCorrect ? item.marks : -item.negativeMarks;
      totalMarksObtained += marksAwarded;

      const topic = item.topicTag || "General";
      if (!topicStats[topic]) topicStats[topic] = { correct: 0, total: 0 };
      topicStats[topic].total++;
      if (isCorrect) topicStats[topic].correct++;

      questionFeedback.push({
        question_id: item.questionId,
        correct: isCorrect,
        user_answer: userAns,
        correct_answer: cleanCorrect,
        explanation: item.explanation,
        topic_tag: item.topicTag,
        marks_awarded: marksAwarded,
      });

      snapshotUpserts.push({
        attempt_id: attemptId,
        question_id: item.questionId,
        order_index: item.orderIndex,
        question_type: item.questionType,
        question_text: item.questionText,
        options: item.options,
        correct_answer: cleanCorrect,
        explanation: item.explanation,
        difficulty: item.difficulty,
        topic_tag: item.topicTag,
        marks: item.marks,
        negative_marks: item.negativeMarks,
        source_info: item.sourceInfo,
        user_answer: userAns,
        is_correct: isAnswered ? isCorrect : null,
        marks_awarded: marksAwarded,
        time_spent_seconds: timeMap[item.questionId] ?? null,
      });
    }

    const total = gradingItems.length;
    const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    const weakTopics: string[] = [];
    const strongTopics: string[] = [];
    for (const [topic, stat] of Object.entries(topicStats)) {
      if (topic === "General" || stat.total < 2) continue;
      const pct = (stat.correct / stat.total) * 100;
      if (pct < 60) weakTopics.push(topic);
      else if (pct >= 80) strongTopics.push(topic);
    }

    const suggestions: string[] = [];
    if (percentage >= 85) {
      suggestions.push("Strong performance! Consider trying Exam Mode or a higher difficulty level.");
    } else if (percentage >= 60) {
      suggestions.push("Good foundation. Review the missed questions and add them to your spaced repetition queue.");
    } else {
      suggestions.push("Review the source material chunks for missed concepts and practice again.");
    }
    if (weakTopics.length > 0) {
      suggestions.push(`Focus next on: ${weakTopics.join(", ")}.`);
    }

    const feedback = {
      score: correctCount,
      total,
      marks_obtained: Number(totalMarksObtained.toFixed(2)),
      max_marks: Number(maxPossibleMarks.toFixed(2)),
      percentage,
      weak_topics: weakTopics,
      strong_topics: strongTopics,
      suggestions,
      question_feedback: questionFeedback,
    };

    const nowIso = new Date().toISOString();
    const durationSeconds = attempt.started_at
      ? Math.max(0, Math.round((new Date(nowIso).getTime() - new Date(attempt.started_at).getTime()) / 1000))
      : 0;

    // Persist graded snapshots
    if (snapshotUpserts.length > 0) {
      await ctx.supabase
        .from("attempt_question_snapshots")
        .upsert(snapshotUpserts, { onConflict: "attempt_id,order_index" });
    }

    const { error: updateErr } = await ctx.supabase
      .from("quiz_attempts")
      .update({
        status: "graded",
        submitted_at: attempt.submitted_at ?? nowIso,
        completed_at: nowIso,
        duration_seconds: durationSeconds,
        score: correctCount,
        max_score: maxPossibleMarks || total,
        correct_count: correctCount,
        answered_count: answeredCount,
        total_questions: total,
        answers: answerMap,
        feedback,
        grading_version: 2,
      })
      .eq("id", attemptId)
      .eq("user_id", ctx.userId);

    if (updateErr) {
      throw updateErr;
    }

    // Record share completion event if attempt came from a share link
    if (attempt.share_link_id) {
      await ctx.supabase.from("quiz_share_events").insert({
        share_link_id: attempt.share_link_id,
        quiz_id: attempt.quiz_id,
        user_id: ctx.userId,
        attempt_id: attemptId,
        event_type: "attempt_completed",
        metadata: { score: correctCount, total, percentage, durationSeconds },
      });
    }

    // Best-effort streak update on profiles
    try {
      const { data: profile } = await ctx.supabase
        .from("profiles")
        .select("current_streak, longest_streak, last_study_date, timezone")
        .eq("id", ctx.userId)
        .single();

      if (profile) {
        const todayStr = new Date().toISOString().slice(0, 10);
        if (profile.last_study_date !== todayStr) {
          const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
          const nextStreak = profile.last_study_date === yesterday ? (profile.current_streak || 0) + 1 : 1;
          const nextLongest = Math.max(profile.longest_streak || 0, nextStreak);
          await ctx.supabase
            .from("profiles")
            .update({
              current_streak: nextStreak,
              longest_streak: nextLongest,
              last_study_date: todayStr,
            })
            .eq("id", ctx.userId);
        }
      }
    } catch (streakErr) {
      console.warn(`[${requestId}] streak update skipped:`, streakErr);
    }

    return okResponse(
      req,
      {
        attemptId,
        status: "graded",
        score: resultsHidden ? null : correctCount,
        maxScore: resultsHidden ? null : (maxPossibleMarks || total),
        totalQuestions: total,
        durationSeconds,
        resultsHidden,
        feedback: resultsHidden ? null : feedback,
      },
      requestId
    );
  } catch (err) {
    console.error(`[${requestId}] submit-quiz-attempt error:`, err instanceof Error ? err.message : "unknown");
    return errorResponse(req, "INTERNAL_ERROR", "Unable to grade quiz attempt.", requestId, 500);
  }
});
