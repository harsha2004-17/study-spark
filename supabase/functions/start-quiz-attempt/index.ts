// @ts-nocheck — Supabase Edge Function (Deno)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handleCorsPreflight } from "../_shared/cors.ts";
import { requireAuth } from "../_shared/auth.ts";
import { okResponse, errorResponse } from "../_shared/errors.ts";

function stripOptionPrefix(opt: string): string {
  return opt.replace(/^[A-Da-d1-4][.)]\s*/, "").trim();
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
    const quizId = typeof body?.quizId === "string" ? body.quizId.trim() : "";
    const forceNew = Boolean(body?.forceNew);
    const requestedAttemptId = typeof body?.attemptId === "string" ? body.attemptId.trim() : "";
    const shareToken = typeof body?.shareToken === "string" ? body.shareToken.trim() : "";

    if (!quizId && !shareToken) {
      return errorResponse(req, "VALIDATION_ERROR", "quizId or shareToken is required.", requestId, 400);
    }

    let resolvedQuizId = quizId;
    let shareLink: {
      id: string;
      quiz_id: string;
      created_by: string;
      is_enabled: boolean;
      expires_at: string | null;
      max_participants: number | null;
      allow_multiple_attempts: boolean;
      allow_template_reuse: boolean;
      show_results_after_submit: boolean;
    } | null = null;

    if (shareToken) {
      const { data: linkRow, error: linkErr } = await ctx.supabase
        .from("quiz_share_links")
        .select("*")
        .eq("share_token", shareToken)
        .maybeSingle();

      if (linkErr || !linkRow) {
        return errorResponse(req, "NOT_FOUND", "Shared quiz link not found.", requestId, 404);
      }
      if (!linkRow.is_enabled) {
        return errorResponse(req, "SHARE_DISABLED", "This shared quiz link has been disabled by its creator.", requestId, 403);
      }
      if (linkRow.expires_at && new Date(linkRow.expires_at).getTime() <= Date.now()) {
        return errorResponse(req, "SHARE_EXPIRED", "This shared quiz link has expired.", requestId, 410);
      }
      if (!linkRow.allow_template_reuse && linkRow.created_by !== ctx.userId) {
        return errorResponse(req, "SHARE_DISABLED", "Template reuse is disabled for this shared quiz.", requestId, 403);
      }
      shareLink = linkRow;
      resolvedQuizId = linkRow.quiz_id;
    }

    // Load quiz
    const { data: quiz, error: quizErr } = await ctx.supabase
      .from("quizzes")
      .select("id, user_id, title, description, subject, mode, exam_type, difficulty, question_count, time_limit_minutes, time_limit_seconds, source_type, topic_name, status")
      .eq("id", resolvedQuizId)
      .single();

    if (quizErr || !quiz) {
      return errorResponse(req, "NOT_FOUND", "Quiz not found.", requestId, 404);
    }

    // Check authorization: owner, valid shareToken, or user has an existing attempt on this quiz
    let existingUserAttemptForQuiz: Record<string, unknown> | null = null;
    if (quiz.user_id !== ctx.userId && !shareLink) {
      const { data: participantAttempt } = await ctx.supabase
        .from("quiz_attempts")
        .select("id, share_link_id")
        .eq("quiz_id", resolvedQuizId)
        .eq("user_id", ctx.userId)
        .limit(1)
        .maybeSingle();

      if (!participantAttempt) {
        return errorResponse(req, "FORBIDDEN", "You do not have access to this quiz.", requestId, 403);
      }
      existingUserAttemptForQuiz = participantAttempt;
    }

    // If a specific completed/graded attemptId is requested for historical review, return frozen snapshot safely
    if (requestedAttemptId) {
      const { data: completedAttempt } = await ctx.supabase
        .from("quiz_attempts")
        .select("*")
        .eq("id", requestedAttemptId)
        .eq("quiz_id", resolvedQuizId)
        .eq("user_id", ctx.userId)
        .eq("status", "graded")
        .maybeSingle();

      if (completedAttempt) {
        // Check if this attempt came from a share link that hides results after submit
        let resultsHidden = false;
        if (completedAttempt.share_link_id && quiz.user_id !== ctx.userId) {
          const { data: attemptLink } = await ctx.supabase
            .from("quiz_share_links")
            .select("show_results_after_submit")
            .eq("id", completedAttempt.share_link_id)
            .maybeSingle();
          if (attemptLink && attemptLink.show_results_after_submit === false) {
            resultsHidden = true;
          }
        }

        const { data: savedRows } = await ctx.supabase
          .from("attempt_answers")
          .select("question_id, answer, is_flagged, client_revision, answered_at, time_spent_seconds")
          .eq("attempt_id", completedAttempt.id)
          .eq("user_id", ctx.userId);

        const { data: sources } = await ctx.supabase
          .from("scraped_sources")
          .select("url, domain, title")
          .eq("quiz_id", resolvedQuizId);

        // Prefer frozen historical snapshots!
        const { data: snapshotRows } = await ctx.supabase
          .from("attempt_question_snapshots")
          .select("*")
          .eq("attempt_id", completedAttempt.id)
          .order("order_index", { ascending: true });

        let fullQuestions: Record<string, unknown>[] = [];
        if (snapshotRows && snapshotRows.length > 0) {
          fullQuestions = snapshotRows.map((s) => ({
            id: s.question_id || s.id,
            snapshot_id: s.id,
            order_index: s.order_index,
            points: Number(s.marks ?? 1),
            marks: Number(s.marks ?? 1),
            negative_marks: Number(s.negative_marks ?? 0),
            question_type: s.question_type,
            question_text: s.question_text,
            options: Array.isArray(s.options) ? s.options.map((o: string) => stripOptionPrefix(String(o))) : null,
            ...(resultsHidden
              ? {}
              : {
                  correct_answer: stripOptionPrefix(String(s.correct_answer || "")),
                  explanation: s.explanation ?? null,
                }),
            difficulty: s.difficulty,
            topic_tag: s.topic_tag ?? null,
            source_info: s.source_info ?? null,
            user_answer: s.user_answer ?? "",
            is_correct: resultsHidden ? null : s.is_correct,
            marks_awarded: resultsHidden ? null : Number(s.marks_awarded ?? 0),
            time_spent_seconds: s.time_spent_seconds ?? null,
          }));
        } else {
          const { data: qqRows } = await ctx.supabase
            .from("quiz_questions")
            .select(`
              order_index,
              points,
              question:questions(
                id, question_type, question_text, options, correct_answer, explanation,
                difficulty, topic_tag, exam_relevance, marks, negative_marks, chapter, source_chunk_id, document_chunk_id
              )
            `)
            .eq("quiz_id", resolvedQuizId)
            .order("order_index", { ascending: true });

          fullQuestions = (qqRows || [])
            .map((row) => {
              const q = Array.isArray(row.question) ? row.question[0] : row.question;
              if (!q) return null;
              return {
                id: q.id,
                order_index: row.order_index,
                points: Number(q.marks ?? row.points ?? 1),
                marks: Number(q.marks ?? row.points ?? 1),
                negative_marks: Number(q.negative_marks ?? 0),
                question_type: q.question_type,
                question_text: q.question_text,
                options: Array.isArray(q.options) ? q.options.map((o: string) => stripOptionPrefix(String(o))) : null,
                ...(resultsHidden
                  ? {}
                  : {
                      correct_answer: stripOptionPrefix(String(q.correct_answer || "")),
                      explanation: q.explanation ?? null,
                    }),
                difficulty: q.difficulty,
                topic_tag: q.topic_tag ?? null,
                exam_relevance: q.exam_relevance ?? null,
                source_chunk_id: q.source_chunk_id ?? null,
                document_chunk_id: q.document_chunk_id ?? null,
              };
            })
            .filter(Boolean) as Record<string, unknown>[];
        }

        return okResponse(
          req,
          {
            quiz: {
              id: quiz.id,
              title: quiz.title,
              description: quiz.description,
              subject: quiz.subject,
              mode: quiz.mode === "exam" ? "exam" : "practice",
              exam_type: quiz.exam_type,
              difficulty: quiz.difficulty,
              question_count: fullQuestions.length,
              time_limit_minutes: quiz.time_limit_minutes,
              time_limit_seconds: quiz.time_limit_seconds,
              source_type: quiz.source_type,
              topic_name: quiz.topic_name,
            },
            attempt: {
              id: completedAttempt.id,
              status: completedAttempt.status,
              current_index: completedAttempt.current_index ?? 0,
              started_at: completedAttempt.started_at,
              deadline_at: completedAttempt.deadline_at,
              submitted_at: completedAttempt.submitted_at,
              completed_at: completedAttempt.completed_at,
              duration_seconds: completedAttempt.duration_seconds,
              score: resultsHidden ? null : completedAttempt.score,
              max_score: resultsHidden ? null : completedAttempt.max_score,
              feedback: resultsHidden ? null : completedAttempt.feedback,
              results_hidden: resultsHidden,
              server_now: new Date().toISOString(),
              total_questions: fullQuestions.length,
            },
            questions: fullQuestions,
            savedAnswers: savedRows || [],
            sources: sources || [],
          },
          requestId
        );
      }
    }

    // Load ordered quiz questions for active attempt
    const { data: qqRows, error: qqErr } = await ctx.supabase
      .from("quiz_questions")
      .select(`
        order_index,
        points,
        question:questions(
          id,
          question_type,
          question_text,
          options,
          correct_answer,
          explanation,
          difficulty,
          topic_tag,
          exam_relevance,
          chapter,
          marks,
          negative_marks,
          source_chunk_id,
          document_chunk_id
        )
      `)
      .eq("quiz_id", resolvedQuizId)
      .order("order_index", { ascending: true });

    if (qqErr || !qqRows || qqRows.length === 0) {
      return errorResponse(req, "NOT_FOUND", "No questions found for this quiz.", requestId, 404);
    }

    const { data: sources } = await ctx.supabase
      .from("scraped_sources")
      .select("url, domain, title")
      .eq("quiz_id", resolvedQuizId);

    // Check for an existing in_progress attempt unless forceNew is requested
    let attempt = null;
    if (!forceNew) {
      const { data: existing } = await ctx.supabase
        .from("quiz_attempts")
        .select("*")
        .eq("quiz_id", resolvedQuizId)
        .eq("user_id", ctx.userId)
        .eq("status", "in_progress")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existing) {
        if (existing.deadline_at && new Date(existing.deadline_at).getTime() <= Date.now()) {
          await ctx.supabase
            .from("quiz_attempts")
            .update({ status: "expired" })
            .eq("id", existing.id);
        } else {
          attempt = existing;
        }
      }
    }

    // Enforce share-link limits before creating a brand-new attempt
    if (!attempt && shareLink) {
      if (!shareLink.allow_multiple_attempts) {
        const { count: userPriorCount } = await ctx.supabase
          .from("quiz_attempts")
          .select("id", { count: "exact", head: true })
          .eq("share_link_id", shareLink.id)
          .eq("user_id", ctx.userId)
          .in("status", ["submitted", "graded", "expired"]);

        if ((userPriorCount ?? 0) > 0) {
          return errorResponse(
            req,
            "MULTIPLE_ATTEMPTS_DISABLED",
            "You have already completed this shared quiz. Multiple attempts are disabled.",
            requestId,
            403
          );
        }
      }

      if (shareLink.max_participants) {
        const { data: participantRows } = await ctx.supabase
          .from("quiz_attempts")
          .select("user_id")
          .eq("share_link_id", shareLink.id);

        const uniqueParticipants = new Set((participantRows || []).map((r) => r.user_id));
        if (!uniqueParticipants.has(ctx.userId) && uniqueParticipants.size >= shareLink.max_participants) {
          return errorResponse(
            req,
            "PARTICIPANT_LIMIT_REACHED",
            "This shared quiz has reached its maximum number of participants.",
            requestId,
            403
          );
        }
      }
    } else if (!attempt && quiz.user_id !== ctx.userId && existingUserAttemptForQuiz) {
      return errorResponse(
        req,
        "SHARE_LINK_REQUIRED",
        "Please start a new attempt from the original shared quiz link.",
        requestId,
        403
      );
    }

    const totalMarks = qqRows.reduce((sum, row) => {
      const q = Array.isArray(row.question) ? row.question[0] : row.question;
      return sum + Number(q?.marks ?? row.points ?? 1);
    }, 0);

    if (!attempt) {
      const now = new Date();
      const timeLimitSeconds =
        quiz.time_limit_seconds ??
        (quiz.time_limit_minutes ? quiz.time_limit_minutes * 60 : null);

      const deadlineAt =
        quiz.mode === "exam" && timeLimitSeconds
          ? new Date(now.getTime() + timeLimitSeconds * 1000).toISOString()
          : null;

      const { data: created, error: createErr } = await ctx.supabase
        .from("quiz_attempts")
        .insert({
          user_id: ctx.userId,
          quiz_id: resolvedQuizId,
          share_link_id: shareLink?.id ?? null,
          status: "in_progress",
          current_index: 0,
          started_at: now.toISOString(),
          deadline_at: deadlineAt,
          total_questions: qqRows.length,
          max_score: totalMarks,
          answers: {},
        })
        .select("*")
        .single();

      if (createErr) {
        if ((createErr as { code?: string }).code === "23505") {
          const { data: raced } = await ctx.supabase
            .from("quiz_attempts")
            .select("*")
            .eq("quiz_id", resolvedQuizId)
            .eq("user_id", ctx.userId)
            .eq("status", "in_progress")
            .order("started_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (raced) {
            attempt = raced;
          } else {
            throw createErr;
          }
        } else {
          throw createErr;
        }
      } else if (!created) {
        throw new Error("Failed to create attempt");
      } else {
        attempt = created;

        // Freeze historical question snapshots at attempt start time
        const snapshotPayload = qqRows
          .map((row) => {
            const q = Array.isArray(row.question) ? row.question[0] : row.question;
            if (!q) return null;
            return {
              attempt_id: attempt.id,
              question_id: q.id,
              order_index: row.order_index,
              question_type: q.question_type,
              question_text: q.question_text,
              options: q.options ?? null,
              correct_answer: String(q.correct_answer || ""),
              explanation: q.explanation ?? null,
              difficulty: q.difficulty ?? null,
              topic_tag: q.topic_tag ?? null,
              marks: Number(q.marks ?? row.points ?? 1),
              negative_marks: Number(q.negative_marks ?? 0),
              source_info: {
                chapter: q.chapter ?? null,
                exam_relevance: q.exam_relevance ?? null,
                topic_tag: q.topic_tag ?? null,
              },
            };
          })
          .filter(Boolean);

        if (snapshotPayload.length > 0) {
          await ctx.supabase
            .from("attempt_question_snapshots")
            .upsert(snapshotPayload, { onConflict: "attempt_id,order_index" });
        }

        // Log share attempt_started event if started via share link
        if (shareLink) {
          await ctx.supabase.from("quiz_share_events").insert({
            share_link_id: shareLink.id,
            quiz_id: resolvedQuizId,
            user_id: ctx.userId,
            attempt_id: attempt.id,
            event_type: "attempt_started",
          });
        }
      }
    }

    // Load saved answers for this attempt (supports resume)
    const { data: savedRows } = await ctx.supabase
      .from("attempt_answers")
      .select("question_id, answer, is_flagged, client_revision, answered_at, time_spent_seconds")
      .eq("attempt_id", attempt.id)
      .eq("user_id", ctx.userId);

    const answeredSet = new Set(
      (savedRows || [])
        .filter((r) => r.answer !== null && r.answer !== undefined && String(r.answer).trim() !== "")
        .map((r) => r.question_id)
    );

    const isPractice = quiz.mode !== "exam";
    const sanitizedQuestions = qqRows
      .map((row) => {
        const q = Array.isArray(row.question) ? row.question[0] : row.question;
        if (!q) return null;
        const includePracticeSolution = isPractice && answeredSet.has(q.id);
        return {
          id: q.id,
          order_index: row.order_index,
          points: Number(q.marks ?? row.points ?? 1),
          marks: Number(q.marks ?? row.points ?? 1),
          negative_marks: Number(q.negative_marks ?? 0),
          question_type: q.question_type,
          question_text: q.question_text,
          options: Array.isArray(q.options) ? q.options.map((o: string) => stripOptionPrefix(String(o))) : null,
          ...(includePracticeSolution
            ? {
                correct_answer: stripOptionPrefix(String(q.correct_answer || "")),
                explanation: q.explanation ?? null,
              }
            : {}),
          difficulty: q.difficulty,
          topic_tag: q.topic_tag ?? null,
          exam_relevance: q.exam_relevance ?? null,
          source_chunk_id: q.source_chunk_id ?? null,
          document_chunk_id: q.document_chunk_id ?? null,
        };
      })
      .filter(Boolean);

    return okResponse(
      req,
      {
        quiz: {
          id: quiz.id,
          title: quiz.title,
          description: quiz.description,
          subject: quiz.subject,
          mode: quiz.mode === "exam" ? "exam" : "practice",
          exam_type: quiz.exam_type,
          difficulty: quiz.difficulty,
          question_count: sanitizedQuestions.length,
          time_limit_minutes: quiz.time_limit_minutes,
          time_limit_seconds: quiz.time_limit_seconds,
          source_type: quiz.source_type,
          topic_name: quiz.topic_name,
        },
        attempt: {
          id: attempt.id,
          status: attempt.status,
          current_index: attempt.current_index ?? 0,
          started_at: attempt.started_at,
          deadline_at: attempt.deadline_at,
          share_link_id: attempt.share_link_id ?? null,
          server_now: new Date().toISOString(),
          total_questions: sanitizedQuestions.length,
        },
        questions: sanitizedQuestions,
        savedAnswers: savedRows || [],
        sources: sources || [],
      },
      requestId
    );
  } catch (err) {
    console.error(`[${requestId}] start-quiz-attempt error:`, err instanceof Error ? err.message : "unknown");
    return errorResponse(req, "INTERNAL_ERROR", "Unable to start quiz attempt.", requestId, 500);
  }
});
