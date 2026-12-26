// @ts-nocheck — Supabase Edge Function (Deno)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { handleCorsPreflight } from "../_shared/cors.ts";
import { requireAuth } from "../_shared/auth.ts";
import { okResponse, errorResponse } from "../_shared/errors.ts";
import { edgeLog } from "../_shared/logger.ts";

function generateShareToken(): string {
  const bytes = new Uint8Array(15);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function getServiceClient() {
  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return createClient(url, key);
}

serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  const requestId = crypto.randomUUID();

  try {
    const body = await req.json().catch(() => null);
    const action = typeof body?.action === "string" ? body.action.trim() : "";

    // 1. Public resolve (no auth required)
    if (action === "resolve") {
      const shareToken = typeof body?.shareToken === "string" ? body.shareToken.trim() : "";
      const visitorFingerprint = typeof body?.visitorFingerprint === "string" ? body.visitorFingerprint.slice(0, 128) : null;
      const trackVisit = body?.trackVisit !== false;

      if (!shareToken || shareToken.length < 8) {
        return errorResponse(req, "VALIDATION_ERROR", "Valid shareToken is required.", requestId, 400);
      }

      const supabase = getServiceClient();
      const { data: link, error: linkErr } = await supabase
        .from("quiz_share_links")
        .select("*")
        .eq("share_token", shareToken)
        .maybeSingle();

      if (linkErr || !link) {
        return errorResponse(req, "NOT_FOUND", "Shared quiz link not found.", requestId, 404);
      }

      const { data: quiz, error: quizErr } = await supabase
        .from("quizzes")
        .select("id, user_id, title, description, subject, mode, exam_type, difficulty, question_count, time_limit_minutes, time_limit_seconds, topic_name, created_at")
        .eq("id", link.quiz_id)
        .maybeSingle();

      if (quizErr || !quiz) {
        return errorResponse(req, "NOT_FOUND", "Quiz template no longer exists.", requestId, 404);
      }

      const { data: creatorProfile } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", quiz.user_id)
        .maybeSingle();

      const { data: participantRows } = await supabase
        .from("quiz_attempts")
        .select("user_id")
        .eq("share_link_id", link.id);
      const participantCount = new Set((participantRows || []).map((r) => r.user_id)).size;

      const isExpired = Boolean(link.expires_at && new Date(link.expires_at).getTime() <= Date.now());
      const isFull = Boolean(link.max_participants && participantCount >= link.max_participants);

      let availability: "active" | "disabled" | "expired" | "full" = "active";
      if (!link.is_enabled || !link.allow_template_reuse) availability = "disabled";
      else if (isExpired) availability = "expired";
      else if (isFull) availability = "full";

      if (trackVisit && availability === "active") {
        await supabase
          .from("quiz_share_links")
          .update({ visit_count: (link.visit_count || 0) + 1 })
          .eq("id", link.id);

        await supabase.from("quiz_share_events").insert({
          share_link_id: link.id,
          quiz_id: quiz.id,
          event_type: "visit",
          visitor_fingerprint: visitorFingerprint,
        });
      }

      return okResponse(
        req,
        {
          availability,
          share: {
            share_token: link.share_token,
            access_mode: link.access_mode,
            expires_at: link.expires_at,
            max_participants: link.max_participants,
            participant_count: participantCount,
            allow_multiple_attempts: link.allow_multiple_attempts,
            allow_template_reuse: link.allow_template_reuse,
            show_results_after_submit: link.show_results_after_submit,
          },
          quiz: {
            id: quiz.id,
            title: quiz.title,
            description: quiz.description,
            subject: quiz.subject || quiz.topic_name || (quiz.exam_type && quiz.exam_type !== "general" ? quiz.exam_type.toUpperCase() : "General"),
            mode: quiz.mode === "exam" ? "exam" : "practice",
            exam_type: quiz.exam_type,
            difficulty: quiz.difficulty || "mixed",
            question_count: quiz.question_count || 0,
            time_limit_minutes: quiz.time_limit_minutes,
            time_limit_seconds: quiz.time_limit_seconds,
            creator_name: creatorProfile?.display_name || "QuizForge Scholar",
            created_at: quiz.created_at,
          },
        },
        requestId
      );
    }

    // All remaining actions require authentication
    const { ctx, error: authErr } = await requireAuth(req);
    if (!ctx) {
      return errorResponse(req, "UNAUTHENTICATED", authErr || "Unauthorized", requestId, 401);
    }

    // 2. Track registration / auth arrival originating from share link
    if (action === "track_signup") {
      const shareToken = typeof body?.shareToken === "string" ? body.shareToken.trim() : "";
      const isNewUser = Boolean(body?.isNewUser);
      if (!shareToken) {
        return errorResponse(req, "VALIDATION_ERROR", "shareToken is required.", requestId, 400);
      }

      const { data: link } = await ctx.supabase
        .from("quiz_share_links")
        .select("id, quiz_id")
        .eq("share_token", shareToken)
        .maybeSingle();

      if (!link) {
        return okResponse(req, { tracked: false }, requestId);
      }

      if (isNewUser) {
        const { data: existingEvent } = await ctx.supabase
          .from("quiz_share_events")
          .select("id")
          .eq("share_link_id", link.id)
          .eq("user_id", ctx.userId)
          .eq("event_type", "signup_from_share")
          .maybeSingle();

        if (!existingEvent) {
          await ctx.supabase.from("quiz_share_events").insert({
            share_link_id: link.id,
            quiz_id: link.quiz_id,
            user_id: ctx.userId,
            event_type: "signup_from_share",
          });
        }
      }

      return okResponse(req, { tracked: true }, requestId);
    }

    // 3. Create or fetch share link for a quiz owned by the authenticated user
    if (action === "create") {
      const quizId = typeof body?.quizId === "string" ? body.quizId.trim() : "";
      if (!quizId) {
        return errorResponse(req, "VALIDATION_ERROR", "quizId is required.", requestId, 400);
      }

      const { data: quiz, error: quizErr } = await ctx.supabase
        .from("quizzes")
        .select("id, user_id, title")
        .eq("id", quizId)
        .maybeSingle();

      if (quizErr || !quiz) {
        return errorResponse(req, "NOT_FOUND", "Quiz not found.", requestId, 404);
      }
      if (quiz.user_id !== ctx.userId) {
        return errorResponse(req, "FORBIDDEN", "Only the quiz owner can create share links.", requestId, 403);
      }

      // Reuse existing link if present unless forceNew is passed
      if (!body?.forceNew) {
        const { data: existing } = await ctx.supabase
          .from("quiz_share_links")
          .select("*")
          .eq("quiz_id", quizId)
          .eq("created_by", ctx.userId)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (existing) {
          return okResponse(req, { shareLink: existing }, requestId);
        }
      }

      const shareToken = generateShareToken();
      const accessMode = body?.accessMode === "public" ? "public" : "link_only";
      const expiresAt = typeof body?.expiresAt === "string" && body.expiresAt ? body.expiresAt : null;
      const maxParticipants =
        typeof body?.maxParticipants === "number" && body.maxParticipants > 0
          ? Math.round(body.maxParticipants)
          : null;

      const { data: created, error: createErr } = await ctx.supabase
        .from("quiz_share_links")
        .insert({
          quiz_id: quizId,
          created_by: ctx.userId,
          share_token: shareToken,
          is_enabled: body?.isEnabled !== false,
          access_mode: accessMode,
          expires_at: expiresAt,
          max_participants: maxParticipants,
          allow_multiple_attempts: body?.allowMultipleAttempts !== false,
          allow_template_reuse: body?.allowTemplateReuse !== false,
          show_results_after_submit: body?.showResultsAfterSubmit !== false,
        })
        .select("*")
        .single();

      if (createErr || !created) {
        throw createErr || new Error("Failed to create share link");
      }

      await ctx.supabase.from("quiz_share_events").insert({
        share_link_id: created.id,
        quiz_id: quizId,
        user_id: ctx.userId,
        event_type: "created",
      });

      return okResponse(req, { shareLink: created }, requestId);
    }

    // 4. Update share link settings
    if (action === "update") {
      const shareLinkId = typeof body?.shareLinkId === "string" ? body.shareLinkId.trim() : "";
      if (!shareLinkId) {
        return errorResponse(req, "VALIDATION_ERROR", "shareLinkId is required.", requestId, 400);
      }

      const { data: existing } = await ctx.supabase
        .from("quiz_share_links")
        .select("id, created_by")
        .eq("id", shareLinkId)
        .maybeSingle();

      if (!existing) {
        return errorResponse(req, "NOT_FOUND", "Share link not found.", requestId, 404);
      }
      if (existing.created_by !== ctx.userId) {
        return errorResponse(req, "FORBIDDEN", "Forbidden.", requestId, 403);
      }

      const patch: Record<string, unknown> = {};
      if (typeof body?.isEnabled === "boolean") patch.is_enabled = body.isEnabled;
      if (body?.accessMode === "public" || body?.accessMode === "link_only") patch.access_mode = body.accessMode;
      if (body?.expiresAt !== undefined) patch.expires_at = body.expiresAt || null;
      if (body?.maxParticipants !== undefined) {
        patch.max_participants =
          typeof body.maxParticipants === "number" && body.maxParticipants > 0
            ? Math.round(body.maxParticipants)
            : null;
      }
      if (typeof body?.allowMultipleAttempts === "boolean") patch.allow_multiple_attempts = body.allowMultipleAttempts;
      if (typeof body?.allowTemplateReuse === "boolean") patch.allow_template_reuse = body.allowTemplateReuse;
      if (typeof body?.showResultsAfterSubmit === "boolean") patch.show_results_after_submit = body.showResultsAfterSubmit;

      const { data: updated, error: updateErr } = await ctx.supabase
        .from("quiz_share_links")
        .update(patch)
        .eq("id", shareLinkId)
        .select("*")
        .single();

      if (updateErr) throw updateErr;
      return okResponse(req, { shareLink: updated }, requestId);
    }

    // 5. List share links & aggregated share analytics for owner (optionally filtered by quizId)
    if (action === "analytics") {
      const quizId = typeof body?.quizId === "string" ? body.quizId.trim() : "";

      let query = ctx.supabase
        .from("quiz_share_links")
        .select("*")
        .eq("created_by", ctx.userId)
        .order("created_at", { ascending: false });

      if (quizId) query = query.eq("quiz_id", quizId);
      const { data: links, error: linksErr } = await query;
      if (linksErr) throw linksErr;

      const linkIds = (links || []).map((l) => l.id);
      let events: { share_link_id: string; event_type: string; user_id: string | null }[] = [];
      if (linkIds.length > 0) {
        const { data: evRows } = await ctx.supabase
          .from("quiz_share_events")
          .select("share_link_id, event_type, user_id")
          .in("share_link_id", linkIds);
        events = evRows || [];
      }

      const enriched = (links || []).map((l) => {
        const lEvents = events.filter((e) => e.share_link_id === l.id);
        return {
          ...l,
          stats: {
            visits: l.visit_count ?? lEvents.filter((e) => e.event_type === "visit").length,
            signups: lEvents.filter((e) => e.event_type === "signup_from_share").length,
            attemptsStarted: lEvents.filter((e) => e.event_type === "attempt_started").length,
            attemptsCompleted: lEvents.filter((e) => e.event_type === "attempt_completed").length,
          },
        };
      });

      return okResponse(req, { links: enriched }, requestId);
    }

    return errorResponse(req, "VALIDATION_ERROR", "Unsupported action.", requestId, 400);
  } catch (err) {
    edgeLog("error", "quiz-share", "internal_error", requestId, err instanceof Error ? err.message : "unknown");
    return errorResponse(req, "INTERNAL_ERROR", "Unable to process quiz share request.", requestId, 500);
  }
});
