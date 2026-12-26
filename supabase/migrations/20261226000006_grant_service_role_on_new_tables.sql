-- Migration: Grant full DML privileges to service_role on tables added in 20261226000004
-- Fixes: HTTP 500 ("permission denied for table quiz_share_links") in Edge Functions using service_role

GRANT USAGE ON SCHEMA public TO service_role;

GRANT ALL PRIVILEGES ON
    public.quiz_share_links,
    public.quiz_share_events,
    public.attempt_question_snapshots,
    public.admin_credentials,
    public.admin_sessions,
    public.admin_login_attempts,
    public.admin_audit_logs,
    public.ai_generation_requests,
    public.ai_usage_logs
TO service_role;

GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- Ensure zero access remains for client roles on sensitive admin tables
REVOKE ALL ON
    public.admin_credentials,
    public.admin_sessions,
    public.admin_login_attempts,
    public.admin_audit_logs
FROM PUBLIC, anon, authenticated;
