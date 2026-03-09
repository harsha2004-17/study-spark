-- Fix: Topic quiz questions were invisible to users due to RLS policies
-- requiring knowledge_unit_id to join through knowledge_units → documents.
-- Topic quiz questions have knowledge_unit_id = NULL, so the JOIN always failed.
-- This adds an alternative path: quiz_questions → quizzes → user ownership.

-- Drop old restrictive policies
DROP POLICY IF EXISTS "Users can view questions from their documents" ON public.questions;
DROP POLICY IF EXISTS "Users can insert questions to their documents" ON public.questions;

-- New SELECT policy: document-based OR topic-quiz-based ownership
CREATE POLICY "Users can view their questions"
    ON public.questions FOR SELECT
    USING (
        -- Original path: knowledge_units → documents
        EXISTS (
            SELECT 1 FROM public.knowledge_units ku
            JOIN public.documents d ON d.id = ku.document_id
            WHERE ku.id = questions.knowledge_unit_id
            AND d.user_id = auth.uid()
        )
        OR
        -- Topic quiz path: quiz_questions → quizzes
        EXISTS (
            SELECT 1 FROM public.quiz_questions qq
            JOIN public.quizzes qz ON qz.id = qq.quiz_id
            WHERE qq.question_id = questions.id
            AND qz.user_id = auth.uid()
        )
    );

-- New INSERT policy: allow document-based & topic quiz inserts
CREATE POLICY "Users can insert questions"
    ON public.questions FOR INSERT
    WITH CHECK (
        -- Topic quiz questions (knowledge_unit_id is null, inserted by service role)
        knowledge_unit_id IS NULL
        OR
        -- Document-based questions
        EXISTS (
            SELECT 1 FROM public.knowledge_units ku
            JOIN public.documents d ON d.id = ku.document_id
            WHERE ku.id = questions.knowledge_unit_id
            AND d.user_id = auth.uid()
        )
    );
