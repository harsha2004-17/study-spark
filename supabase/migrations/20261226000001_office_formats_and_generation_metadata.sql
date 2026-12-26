-- Migration: Support Office formats (pptx, xlsx), AI generation fallback metadata, and question editing
-- Addresses: Office ingestion, multi-model fallback tracking, and question metadata/editing

-- 1. Expand documents.source_format check constraint to include pptx and xlsx
ALTER TABLE public.documents
    DROP CONSTRAINT IF EXISTS documents_source_format_check;

ALTER TABLE public.documents
    ADD CONSTRAINT documents_source_format_check
    CHECK (source_format IN ('pdf', 'docx', 'pptx', 'xlsx', 'txt', 'md', 'image', 'paste', 'web'));

-- 2. Store AI generation & model fallback metadata on quizzes
ALTER TABLE public.quizzes
    ADD COLUMN IF NOT EXISTS generation_metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 3. Extend questions with language, marks, negative_marks, chapter, tags
ALTER TABLE public.questions
    ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'English',
    ADD COLUMN IF NOT EXISTS marks NUMERIC NOT NULL DEFAULT 1 CHECK (marks > 0),
    ADD COLUMN IF NOT EXISTS negative_marks NUMERIC NOT NULL DEFAULT 0 CHECK (negative_marks >= 0),
    ADD COLUMN IF NOT EXISTS chapter TEXT,
    ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}';

-- 4. Allow question owners to update their own generated questions
DROP POLICY IF EXISTS "Users can update their own questions" ON public.questions;
CREATE POLICY "Users can update their own questions"
    ON public.questions FOR UPDATE
    USING (
        owner_user_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.quiz_questions qq
            JOIN public.quizzes qz ON qz.id = qq.quiz_id
            WHERE qq.question_id = questions.id
            AND qz.user_id = auth.uid()
        )
    )
    WITH CHECK (
        owner_user_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.quiz_questions qq
            JOIN public.quizzes qz ON qz.id = qq.quiz_id
            WHERE qq.question_id = questions.id
            AND qz.user_id = auth.uid()
        )
    );
