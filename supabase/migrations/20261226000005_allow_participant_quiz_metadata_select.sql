-- Allow participants who have an attempt on a shared quiz to read that quiz's non-sensitive metadata (title, subject, mode, time_limit_minutes)
DROP POLICY IF EXISTS "Participants can view attended quiz metadata" ON public.quizzes;
CREATE POLICY "Participants can view attended quiz metadata"
    ON public.quizzes FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.quiz_attempts qa
            WHERE qa.quiz_id = quizzes.id
            AND qa.user_id = auth.uid()
        )
    );
