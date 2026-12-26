-- Phase 1.3: Secure quizzes, attempts, normalized attempt_answers, and review/feedback tables

-- Quizzes enhancements
ALTER TABLE public.quizzes
    ADD COLUMN IF NOT EXISTS difficulty TEXT NOT NULL DEFAULT 'mixed' CHECK (difficulty IN ('easy', 'medium', 'hard', 'mixed')),
    ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'ready' CHECK (status IN ('generating', 'ready', 'failed', 'archived')),
    ADD COLUMN IF NOT EXISTS time_limit_seconds INTEGER,
    ADD COLUMN IF NOT EXISTS generation_version INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Backfill time_limit_seconds from time_limit_minutes where present
UPDATE public.quizzes
SET time_limit_seconds = time_limit_minutes * 60
WHERE time_limit_minutes IS NOT NULL AND time_limit_seconds IS NULL;

DROP TRIGGER IF EXISTS update_quizzes_updated_at ON public.quizzes;
CREATE TRIGGER update_quizzes_updated_at
    BEFORE UPDATE ON public.quizzes
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Questions enhancements
ALTER TABLE public.questions
    ADD COLUMN IF NOT EXISTS owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS document_chunk_id UUID REFERENCES public.document_chunks(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS topic_tag TEXT,
    ADD COLUMN IF NOT EXISTS evidence_quote TEXT,
    ADD COLUMN IF NOT EXISTS validation_status TEXT NOT NULL DEFAULT 'valid' CHECK (validation_status IN ('valid', 'needs_review', 'rejected'));

ALTER TABLE public.quiz_questions
    ADD COLUMN IF NOT EXISTS points NUMERIC NOT NULL DEFAULT 1 CHECK (points > 0);

-- Quiz attempts enhancements for authoritative server deadlines & resume
ALTER TABLE public.quiz_attempts
    ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'graded', 'expired', 'abandoned')),
    ADD COLUMN IF NOT EXISTS current_index INTEGER NOT NULL DEFAULT 0 CHECK (current_index >= 0),
    ADD COLUMN IF NOT EXISTS deadline_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS max_score NUMERIC,
    ADD COLUMN IF NOT EXISTS correct_count INTEGER,
    ADD COLUMN IF NOT EXISTS answered_count INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS grading_version INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Backfill completed legacy attempts to 'graded'
UPDATE public.quiz_attempts
SET
    status = 'graded',
    submitted_at = COALESCE(submitted_at, completed_at),
    max_score = COALESCE(max_score, total_questions),
    correct_count = COALESCE(correct_count, score)
WHERE completed_at IS NOT NULL AND status = 'in_progress';

CREATE INDEX IF NOT EXISTS quiz_attempts_user_quiz_status_idx
    ON public.quiz_attempts (user_id, quiz_id, status);

DROP TRIGGER IF EXISTS update_quiz_attempts_updated_at ON public.quiz_attempts;
CREATE TRIGGER update_quiz_attempts_updated_at
    BEFORE UPDATE ON public.quiz_attempts
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Normalized attempt_answers for concurrency-safe autosave
CREATE TABLE IF NOT EXISTS public.attempt_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES public.quiz_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    answer JSONB,
    is_flagged BOOLEAN NOT NULL DEFAULT false,
    answered_at TIMESTAMPTZ,
    client_revision INTEGER NOT NULL DEFAULT 0 CHECK (client_revision >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS attempt_answers_attempt_idx
    ON public.attempt_answers (attempt_id);

ALTER TABLE public.attempt_answers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own attempt answers" ON public.attempt_answers;
CREATE POLICY "Users can view their own attempt answers"
    ON public.attempt_answers FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can upsert answers for their active attempts" ON public.attempt_answers;
CREATE POLICY "Users can upsert answers for their active attempts"
    ON public.attempt_answers FOR INSERT
    WITH CHECK (
        auth.uid() = user_id
        AND EXISTS (
            SELECT 1 FROM public.quiz_attempts qa
            WHERE qa.id = attempt_answers.attempt_id
            AND qa.user_id = auth.uid()
            AND qa.status = 'in_progress'
        )
    );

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
    );

DROP TRIGGER IF EXISTS update_attempt_answers_updated_at ON public.attempt_answers;
CREATE TRIGGER update_attempt_answers_updated_at
    BEFORE UPDATE ON public.attempt_answers
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Question bookmarks
CREATE TABLE IF NOT EXISTS public.question_bookmarks (
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, question_id)
);

ALTER TABLE public.question_bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own bookmarks" ON public.question_bookmarks;
CREATE POLICY "Users can select their own bookmarks"
    ON public.question_bookmarks FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own bookmarks"
    ON public.question_bookmarks FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own bookmarks"
    ON public.question_bookmarks FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own bookmarks"
    ON public.question_bookmarks FOR DELETE
    USING (auth.uid() = user_id);

-- Spaced repetition cards (SM-2 v1)
CREATE TABLE IF NOT EXISTS public.spaced_repetition_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    ease_factor NUMERIC NOT NULL DEFAULT 2.5 CHECK (ease_factor >= 1.3),
    interval_days INTEGER NOT NULL DEFAULT 0 CHECK (interval_days >= 0),
    repetitions INTEGER NOT NULL DEFAULT 0 CHECK (repetitions >= 0),
    next_review_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_reviewed_at TIMESTAMPTZ,
    last_rating TEXT CHECK (last_rating IS NULL OR last_rating IN ('again', 'hard', 'good', 'easy')),
    algorithm_version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, question_id)
);

CREATE INDEX IF NOT EXISTS spaced_repetition_due_idx
    ON public.spaced_repetition_cards (user_id, next_review_at);

ALTER TABLE public.spaced_repetition_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select their own review cards"
    ON public.spaced_repetition_cards FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own review cards"
    ON public.spaced_repetition_cards FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own review cards"
    ON public.spaced_repetition_cards FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own review cards"
    ON public.spaced_repetition_cards FOR DELETE
    USING (auth.uid() = user_id);

DROP TRIGGER IF EXISTS update_spaced_repetition_updated_at ON public.spaced_repetition_cards;
CREATE TRIGGER update_spaced_repetition_updated_at
    BEFORE UPDATE ON public.spaced_repetition_cards
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- User feedback table (database-first persistence before email notification)
CREATE TABLE IF NOT EXISTS public.user_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    feedback_type TEXT NOT NULL DEFAULT 'general',
    rating INTEGER CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
    comment TEXT NOT NULL,
    route TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own feedback"
    ON public.user_feedback FOR SELECT
    USING (auth.uid() = user_id);

-- Tighten scraped_sources and scraped_chunks insert policies (remove WITH CHECK (true))
DROP POLICY IF EXISTS "scraped_sources_service_insert" ON public.scraped_sources;
CREATE POLICY "scraped_sources_owner_insert"
    ON public.scraped_sources FOR INSERT
    WITH CHECK (
        quiz_id IN (SELECT id FROM public.quizzes WHERE user_id = auth.uid())
    );

DROP POLICY IF EXISTS "scraped_chunks_service_insert" ON public.scraped_chunks;
CREATE POLICY "scraped_chunks_owner_insert"
    ON public.scraped_chunks FOR INSERT
    WITH CHECK (
        quiz_id IN (SELECT id FROM public.quizzes WHERE user_id = auth.uid())
    );
