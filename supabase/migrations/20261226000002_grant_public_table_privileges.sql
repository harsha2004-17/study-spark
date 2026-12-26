-- Migration: Restore missing PostgreSQL schema & table GRANTs for anon, authenticated, and service_role
-- Fixes: "permission denied for table documents" (and all other public tables) when RLS is enabled

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Service role gets full privileges on all tables, sequences, and routines
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- Authenticated users get table-level DML privileges; RLS policies enforce per-user ownership
GRANT SELECT, INSERT, UPDATE, DELETE ON
    public.profiles,
    public.documents,
    public.document_chunks,
    public.document_jobs,
    public.knowledge_units,
    public.questions,
    public.quizzes,
    public.quiz_questions,
    public.quiz_attempts,
    public.attempt_answers,
    public.question_bookmarks,
    public.spaced_repetition_cards,
    public.scraped_sources,
    public.scraped_chunks,
    public.user_feedback,
    public.paper_attempts,
    public.paper_answers
TO authenticated;

GRANT SELECT ON public.exams, public.papers, public.paper_questions TO anon, authenticated;
GRANT INSERT ON public.newsletter_subscribers TO anon, authenticated;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_document_with_chunks(TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER, INTEGER, INTEGER, JSONB) TO authenticated;
