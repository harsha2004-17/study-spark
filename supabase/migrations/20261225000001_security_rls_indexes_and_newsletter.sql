-- Migration: Security hardening, RLS fixes, concurrency guards, indexes, and newsletter persistence
-- Addresses: QF-DB-001, QF-SEC-003, QF-SEC-004, QF-SEC-007, QF-EXAM-004, QF-DB-004, QF-FE-002

-- 1. QF-DB-001: Allow authenticated users to insert their own document_jobs (used by create_document_with_chunks RPC)
DROP POLICY IF EXISTS "Users can insert their own document jobs" ON public.document_jobs;
CREATE POLICY "Users can insert their own document jobs"
    ON public.document_jobs FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- 2. QF-SEC-003: Prevent client-side tampering of quiz_attempts grading/deadline/status columns
CREATE OR REPLACE FUNCTION public.protect_quiz_attempt_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Allow service_role (Edge Functions) or postgres superuser to update any column
    IF COALESCE(auth.role(), '') IN ('service_role', 'supabase_admin') OR current_user = 'postgres' THEN
        RETURN NEW;
    END IF;

    -- For regular authenticated users, block mutations to authoritative exam/grading fields
    IF NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.quiz_id IS DISTINCT FROM OLD.quiz_id
       OR NEW.started_at IS DISTINCT FROM OLD.started_at
       OR NEW.completed_at IS DISTINCT FROM OLD.completed_at
       OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at
       OR NEW.deadline_at IS DISTINCT FROM OLD.deadline_at
       OR NEW.status IS DISTINCT FROM OLD.status
       OR NEW.score IS DISTINCT FROM OLD.score
       OR NEW.max_score IS DISTINCT FROM OLD.max_score
       OR NEW.correct_count IS DISTINCT FROM OLD.correct_count
       OR NEW.total_questions IS DISTINCT FROM OLD.total_questions
       OR NEW.feedback IS DISTINCT FROM OLD.feedback
       OR NEW.grading_version IS DISTINCT FROM OLD.grading_version THEN
        RAISE EXCEPTION 'FORBIDDEN: grading and deadline fields can only be modified by the server'
            USING ERRCODE = '42501';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_quiz_attempt_columns ON public.quiz_attempts;
CREATE TRIGGER trg_protect_quiz_attempt_columns
    BEFORE UPDATE ON public.quiz_attempts
    FOR EACH ROW
    EXECUTE FUNCTION public.protect_quiz_attempt_columns();

-- 3. QF-SEC-004: Tighten questions INSERT policy (require owner_user_id = auth.uid() when knowledge_unit_id IS NULL)
DROP POLICY IF EXISTS "Users can insert questions" ON public.questions;
CREATE POLICY "Users can insert questions"
    ON public.questions FOR INSERT
    WITH CHECK (
        (
            knowledge_unit_id IS NULL
            AND owner_user_id = auth.uid()
        )
        OR
        EXISTS (
            SELECT 1 FROM public.knowledge_units ku
            JOIN public.documents d ON d.id = ku.document_id
            WHERE ku.id = questions.knowledge_unit_id
            AND d.user_id = auth.uid()
        )
    );

-- 4. QF-SEC-007: Add explicit WITH CHECK clauses to all UPDATE policies
DROP POLICY IF EXISTS "Users can update their own documents" ON public.documents;
CREATE POLICY "Users can update their own documents"
    ON public.documents FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own quizzes" ON public.quizzes;
CREATE POLICY "Users can update their own quizzes"
    ON public.quizzes FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own quiz attempts" ON public.quiz_attempts;
CREATE POLICY "Users can update their own quiz attempts"
    ON public.quiz_attempts FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update answers for their active attempts" ON public.attempt_answers;
CREATE POLICY "Users can update answers for their active attempts"
    ON public.attempt_answers FOR UPDATE
    USING (
        auth.uid() = user_id
        AND EXISTS (
            SELECT 1 FROM public.quiz_attempts qa
            WHERE qa.id = attempt_answers.attempt_id
            AND qa.user_id = auth.uid()
            AND qa.status = 'in_progress'
        )
    )
    WITH CHECK (
        auth.uid() = user_id
        AND EXISTS (
            SELECT 1 FROM public.quiz_attempts qa
            WHERE qa.id = attempt_answers.attempt_id
            AND qa.user_id = auth.uid()
            AND qa.status = 'in_progress'
        )
    );

DROP POLICY IF EXISTS "Users can update their own bookmarks" ON public.question_bookmarks;
CREATE POLICY "Users can update their own bookmarks"
    ON public.question_bookmarks FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own review cards" ON public.spaced_repetition_cards;
CREATE POLICY "Users can update their own review cards"
    ON public.spaced_repetition_cards FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 5. QF-EXAM-004: Prevent duplicate active in_progress attempts for the same user & quiz
-- First, safely mark any duplicate older in_progress attempts as 'abandoned' so index creation cannot fail
WITH ranked_attempts AS (
    SELECT id,
           ROW_NUMBER() OVER (PARTITION BY user_id, quiz_id ORDER BY started_at DESC, id DESC) AS rn
    FROM public.quiz_attempts
    WHERE status = 'in_progress'
)
UPDATE public.quiz_attempts qa
SET status = 'abandoned'
FROM ranked_attempts ra
WHERE qa.id = ra.id AND ra.rn > 1;

CREATE UNIQUE INDEX IF NOT EXISTS quiz_attempts_one_active_uidx
    ON public.quiz_attempts (user_id, quiz_id)
    WHERE status = 'in_progress';

-- 6. QF-DB-004: Add missing FK/RLS indexes for query scalability
CREATE INDEX IF NOT EXISTS knowledge_units_document_id_idx ON public.knowledge_units (document_id);
CREATE INDEX IF NOT EXISTS knowledge_units_chunk_id_idx ON public.knowledge_units (chunk_id);
CREATE INDEX IF NOT EXISTS questions_knowledge_unit_id_idx ON public.questions (knowledge_unit_id);
CREATE INDEX IF NOT EXISTS questions_owner_user_id_idx ON public.questions (owner_user_id);
CREATE INDEX IF NOT EXISTS questions_document_chunk_id_idx ON public.questions (document_chunk_id);
CREATE INDEX IF NOT EXISTS questions_source_chunk_id_idx ON public.questions (source_chunk_id);
CREATE INDEX IF NOT EXISTS quiz_questions_question_id_idx ON public.quiz_questions (question_id);
CREATE INDEX IF NOT EXISTS quizzes_user_created_idx ON public.quizzes (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS quizzes_document_id_idx ON public.quizzes (document_id);
CREATE INDEX IF NOT EXISTS quiz_attempts_quiz_id_idx ON public.quiz_attempts (quiz_id);
CREATE INDEX IF NOT EXISTS document_jobs_status_next_attempt_idx ON public.document_jobs (status, next_attempt_at);
CREATE INDEX IF NOT EXISTS attempt_answers_question_id_idx ON public.attempt_answers (question_id);
CREATE INDEX IF NOT EXISTS attempt_answers_user_id_idx ON public.attempt_answers (user_id);
CREATE INDEX IF NOT EXISTS spaced_repetition_cards_question_id_idx ON public.spaced_repetition_cards (question_id);
CREATE INDEX IF NOT EXISTS question_bookmarks_question_id_idx ON public.question_bookmarks (question_id);

-- Clean up orphaned topic-quiz questions when a quiz is deleted
CREATE OR REPLACE FUNCTION public.cleanup_orphaned_topic_questions()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    DELETE FROM public.questions q
    WHERE q.id = OLD.question_id
      AND q.knowledge_unit_id IS NULL
      AND NOT EXISTS (
          SELECT 1 FROM public.quiz_questions qq
          WHERE qq.question_id = OLD.question_id
      );
    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_cleanup_orphaned_topic_questions ON public.quiz_questions;
CREATE TRIGGER trg_cleanup_orphaned_topic_questions
    AFTER DELETE ON public.quiz_questions
    FOR EACH ROW
    EXECUTE FUNCTION public.cleanup_orphaned_topic_questions();

-- 7. QF-FE-002: Persist blog newsletter subscriptions
CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL UNIQUE,
    source TEXT DEFAULT 'blog',
    subscribed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can subscribe to newsletter" ON public.newsletter_subscribers;
CREATE POLICY "Anyone can subscribe to newsletter"
    ON public.newsletter_subscribers FOR INSERT
    WITH CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');

-- 8. Harden SECURITY DEFINER and trigger functions flagged by Supabase Security Advisors
ALTER FUNCTION public.update_updated_at_column() SET search_path = public;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.protect_quiz_attempt_columns() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.cleanup_orphaned_topic_questions() FROM PUBLIC, anon, authenticated;
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public' AND p.proname = 'publish_paper'
    ) THEN
        ALTER FUNCTION public.publish_paper(uuid) SET search_path = public;
        REVOKE EXECUTE ON FUNCTION public.publish_paper(uuid) FROM PUBLIC, anon, authenticated;
    END IF;
END $$;
