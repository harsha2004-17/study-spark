-- Migration: Attended Quiz Analytics Snapshots, Shareable Quiz Templates, Admin Auth/Audit, and AI Usage Telemetry

-- =========================================================
-- 1. ENHANCE QUIZZES, ATTEMPTS & ATTEMPT ANSWERS
-- =========================================================
ALTER TABLE public.quizzes
    ADD COLUMN IF NOT EXISTS subject TEXT,
    ADD COLUMN IF NOT EXISTS is_template BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.attempt_answers
    ADD COLUMN IF NOT EXISTS time_spent_seconds INTEGER CHECK (time_spent_seconds IS NULL OR time_spent_seconds >= 0);

-- =========================================================
-- 2. QUIZ TEMPLATE SHARING TABLES
-- =========================================================
CREATE TABLE IF NOT EXISTS public.quiz_share_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    share_token TEXT NOT NULL UNIQUE,
    is_enabled BOOLEAN NOT NULL DEFAULT true,
    access_mode TEXT NOT NULL DEFAULT 'link_only' CHECK (access_mode IN ('public', 'link_only')),
    expires_at TIMESTAMPTZ,
    max_participants INTEGER CHECK (max_participants IS NULL OR max_participants > 0),
    allow_multiple_attempts BOOLEAN NOT NULL DEFAULT true,
    allow_template_reuse BOOLEAN NOT NULL DEFAULT true,
    show_results_after_submit BOOLEAN NOT NULL DEFAULT true,
    visit_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS quiz_share_links_quiz_idx ON public.quiz_share_links (quiz_id);
CREATE INDEX IF NOT EXISTS quiz_share_links_creator_idx ON public.quiz_share_links (created_by, created_at DESC);
CREATE INDEX IF NOT EXISTS quiz_share_links_token_idx ON public.quiz_share_links (share_token);

DROP TRIGGER IF EXISTS update_quiz_share_links_updated_at ON public.quiz_share_links;
CREATE TRIGGER update_quiz_share_links_updated_at
    BEFORE UPDATE ON public.quiz_share_links
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.quiz_share_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Creators can view own share links" ON public.quiz_share_links;
CREATE POLICY "Creators can view own share links"
    ON public.quiz_share_links FOR SELECT
    USING (auth.uid() = created_by);

DROP POLICY IF EXISTS "Creators can insert own share links" ON public.quiz_share_links;
CREATE POLICY "Creators can insert own share links"
    ON public.quiz_share_links FOR INSERT
    WITH CHECK (
        auth.uid() = created_by
        AND EXISTS (SELECT 1 FROM public.quizzes q WHERE q.id = quiz_id AND q.user_id = auth.uid())
    );

DROP POLICY IF EXISTS "Creators can update own share links" ON public.quiz_share_links;
CREATE POLICY "Creators can update own share links"
    ON public.quiz_share_links FOR UPDATE
    USING (auth.uid() = created_by)
    WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Creators can delete own share links" ON public.quiz_share_links;
CREATE POLICY "Creators can delete own share links"
    ON public.quiz_share_links FOR DELETE
    USING (auth.uid() = created_by);

-- Link quiz_attempts back to share_link_id and store duration_seconds
ALTER TABLE public.quiz_attempts
    ADD COLUMN IF NOT EXISTS duration_seconds INTEGER CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
    ADD COLUMN IF NOT EXISTS share_link_id UUID REFERENCES public.quiz_share_links(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS quiz_attempts_share_link_idx ON public.quiz_attempts (share_link_id) WHERE share_link_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS quiz_attempts_user_started_idx ON public.quiz_attempts (user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS quiz_attempts_completed_idx ON public.quiz_attempts (completed_at DESC) WHERE completed_at IS NOT NULL;

-- Backfill duration_seconds for existing completed attempts
UPDATE public.quiz_attempts
SET duration_seconds = GREATEST(0, EXTRACT(EPOCH FROM (COALESCE(completed_at, submitted_at) - started_at))::INTEGER)
WHERE duration_seconds IS NULL AND started_at IS NOT NULL AND COALESCE(completed_at, submitted_at) IS NOT NULL;

-- Share events tracking table
CREATE TABLE IF NOT EXISTS public.quiz_share_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    share_link_id UUID NOT NULL REFERENCES public.quiz_share_links(id) ON DELETE CASCADE,
    quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    attempt_id UUID REFERENCES public.quiz_attempts(id) ON DELETE SET NULL,
    event_type TEXT NOT NULL CHECK (event_type IN ('created', 'visit', 'signup_from_share', 'attempt_started', 'attempt_completed')),
    visitor_fingerprint TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS quiz_share_events_link_idx ON public.quiz_share_events (share_link_id, event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS quiz_share_events_quiz_idx ON public.quiz_share_events (quiz_id, created_at DESC);

ALTER TABLE public.quiz_share_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Creators can view events for own share links" ON public.quiz_share_events;
CREATE POLICY "Creators can view events for own share links"
    ON public.quiz_share_events FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.quiz_share_links qsl
            WHERE qsl.id = quiz_share_events.share_link_id
            AND qsl.created_by = auth.uid()
        )
    );

-- =========================================================
-- 3. HISTORICAL ATTEMPT QUESTION SNAPSHOTS
-- =========================================================
CREATE TABLE IF NOT EXISTS public.attempt_question_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES public.quiz_attempts(id) ON DELETE CASCADE,
    question_id UUID REFERENCES public.questions(id) ON DELETE SET NULL,
    order_index INTEGER NOT NULL,
    question_type TEXT NOT NULL,
    question_text TEXT NOT NULL,
    options JSONB,
    correct_answer TEXT NOT NULL,
    explanation TEXT,
    difficulty TEXT,
    topic_tag TEXT,
    marks NUMERIC NOT NULL DEFAULT 1,
    negative_marks NUMERIC NOT NULL DEFAULT 0,
    source_info JSONB,
    user_answer TEXT,
    is_correct BOOLEAN,
    marks_awarded NUMERIC NOT NULL DEFAULT 0,
    time_spent_seconds INTEGER CHECK (time_spent_seconds IS NULL OR time_spent_seconds >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (attempt_id, order_index)
);

CREATE INDEX IF NOT EXISTS attempt_question_snapshots_attempt_idx
    ON public.attempt_question_snapshots (attempt_id, order_index);

ALTER TABLE public.attempt_question_snapshots ENABLE ROW LEVEL SECURITY;

-- Only allow reading snapshots directly once the attempt is graded (prevents leaking correct_answer mid-exam)
DROP POLICY IF EXISTS "Users can view snapshots of own graded attempts" ON public.attempt_question_snapshots;
CREATE POLICY "Users can view snapshots of own graded attempts"
    ON public.attempt_question_snapshots FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.quiz_attempts qa
            WHERE qa.id = attempt_question_snapshots.attempt_id
            AND qa.user_id = auth.uid()
            AND qa.status = 'graded'
        )
    );

-- Backfill snapshots for existing graded attempts so historical reviews work immediately
INSERT INTO public.attempt_question_snapshots (
    attempt_id,
    question_id,
    order_index,
    question_type,
    question_text,
    options,
    correct_answer,
    explanation,
    difficulty,
    topic_tag,
    marks,
    negative_marks,
    source_info,
    user_answer,
    is_correct,
    marks_awarded
)
SELECT
    qa.id AS attempt_id,
    q.id AS question_id,
    qq.order_index,
    q.question_type::TEXT,
    q.question_text,
    q.options,
    q.correct_answer,
    q.explanation,
    q.difficulty::TEXT,
    q.topic_tag,
    COALESCE(q.marks, qq.points, 1),
    COALESCE(q.negative_marks, 0),
    jsonb_strip_nulls(jsonb_build_object(
        'chapter', q.chapter,
        'exam_relevance', q.exam_relevance,
        'topic_tag', q.topic_tag
    )),
    COALESCE(qa.answers ->> q.id::TEXT, ''),
    CASE
        WHEN COALESCE(TRIM(qa.answers ->> q.id::TEXT), '') = '' THEN NULL
        WHEN LOWER(REGEXP_REPLACE(TRIM(qa.answers ->> q.id::TEXT), '^[A-Da-d1-4][.)]\s*', ''))
           = LOWER(REGEXP_REPLACE(TRIM(q.correct_answer), '^[A-Da-d1-4][.)]\s*', '')) THEN true
        ELSE false
    END,
    CASE
        WHEN COALESCE(TRIM(qa.answers ->> q.id::TEXT), '') = '' THEN 0
        WHEN LOWER(REGEXP_REPLACE(TRIM(qa.answers ->> q.id::TEXT), '^[A-Da-d1-4][.)]\s*', ''))
           = LOWER(REGEXP_REPLACE(TRIM(q.correct_answer), '^[A-Da-d1-4][.)]\s*', '')) THEN COALESCE(q.marks, qq.points, 1)
        ELSE -COALESCE(q.negative_marks, 0)
    END
FROM public.quiz_attempts qa
JOIN public.quiz_questions qq ON qq.quiz_id = qa.quiz_id
JOIN public.questions q ON q.id = qq.question_id
WHERE qa.status = 'graded'
ON CONFLICT (attempt_id, order_index) DO NOTHING;

-- =========================================================
-- 4. ADMIN SECURITY TABLES (SERVER-SIDE ONLY — ZERO PUBLIC ACCESS)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.admin_credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    label TEXT NOT NULL DEFAULT 'primary' UNIQUE,
    password_hash TEXT NOT NULL,
    password_updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    is_active BOOLEAN NOT NULL DEFAULT true,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS update_admin_credentials_updated_at ON public.admin_credentials;
CREATE TRIGGER update_admin_credentials_updated_at
    BEFORE UPDATE ON public.admin_credentials
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.admin_credentials ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_credentials FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.admin_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credential_id UUID NOT NULL REFERENCES public.admin_credentials(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    csrf_token TEXT NOT NULL,
    ip_address TEXT,
    user_agent TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_sessions_token_idx ON public.admin_sessions (token_hash);
CREATE INDEX IF NOT EXISTS admin_sessions_expires_idx ON public.admin_sessions (expires_at);

ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_sessions FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.admin_login_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ip_hash TEXT NOT NULL,
    success BOOLEAN NOT NULL DEFAULT false,
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_login_attempts_ip_idx ON public.admin_login_attempts (ip_hash, attempted_at DESC);

ALTER TABLE public.admin_login_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_login_attempts FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES public.admin_sessions(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    target_type TEXT,
    target_id TEXT,
    ip_address TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_audit_logs_created_idx ON public.admin_audit_logs (created_at DESC);

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_audit_logs FROM PUBLIC, anon, authenticated;

-- =========================================================
-- 5. AI USAGE TELEMETRY TABLES (LOGICAL REQUESTS vs PROVIDER ATTEMPTS)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.ai_generation_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    generation_job_id UUID,
    document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
    quiz_id UUID REFERENCES public.quizzes(id) ON DELETE SET NULL,
    operation_type TEXT NOT NULL CHECK (operation_type IN ('generate_quiz', 'generate_topic_quiz', 'analyse_document', 'explain_question', 'ocr_extract')),
    provider TEXT,
    requested_model TEXT,
    actual_model TEXT,
    status TEXT NOT NULL CHECK (status IN ('success', 'failed')),
    fallback_used BOOLEAN NOT NULL DEFAULT false,
    attempt_count INTEGER NOT NULL DEFAULT 1,
    failure_category TEXT,
    total_duration_ms INTEGER NOT NULL DEFAULT 0,
    input_tokens INTEGER,
    output_tokens INTEGER,
    estimated_cost_usd NUMERIC(12, 6),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ai_generation_requests_created_idx ON public.ai_generation_requests (created_at DESC);
CREATE INDEX IF NOT EXISTS ai_generation_requests_user_idx ON public.ai_generation_requests (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ai_generation_requests_op_idx ON public.ai_generation_requests (operation_type, status, created_at DESC);

ALTER TABLE public.ai_generation_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own AI generation requests" ON public.ai_generation_requests;
CREATE POLICY "Users can view own AI generation requests"
    ON public.ai_generation_requests FOR SELECT
    USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES public.ai_generation_requests(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    generation_job_id UUID,
    operation_type TEXT NOT NULL,
    provider TEXT NOT NULL,
    requested_model TEXT NOT NULL,
    actual_model TEXT NOT NULL,
    attempt_number INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL CHECK (status IN ('success', 'failed')),
    error_category TEXT,
    http_status INTEGER,
    input_tokens INTEGER,
    output_tokens INTEGER,
    latency_ms INTEGER NOT NULL DEFAULT 0,
    estimated_cost_usd NUMERIC(12, 6),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ai_usage_logs_created_idx ON public.ai_usage_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS ai_usage_logs_request_idx ON public.ai_usage_logs (request_id);
CREATE INDEX IF NOT EXISTS ai_usage_logs_model_idx ON public.ai_usage_logs (actual_model, status, created_at DESC);

ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own AI usage logs" ON public.ai_usage_logs;
CREATE POLICY "Users can view own AI usage logs"
    ON public.ai_usage_logs FOR SELECT
    USING (auth.uid() = user_id);

-- Grant authenticated users read access on non-admin tables (respecting RLS)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quiz_share_links TO authenticated;
GRANT SELECT ON public.quiz_share_events TO authenticated;
GRANT SELECT ON public.attempt_question_snapshots TO authenticated;
GRANT SELECT ON public.ai_generation_requests TO authenticated;
GRANT SELECT ON public.ai_usage_logs TO authenticated;
