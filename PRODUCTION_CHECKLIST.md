# QuizForge — Production Release & Deployment Checklist

> Never place real passwords, API keys, JWT secrets, or service-role keys in this file or in version control.

## 1. Frontend Environment Variables (`.env.production` / Netlify Site Env)
- [ ] `VITE_SUPABASE_PROJECT_ID` — Target project reference (`lrkpfyzzvuwesismnmgw`).
- [ ] `VITE_SUPABASE_URL` — Public HTTPS project URL (`https://lrkpfyzzvuwesismnmgw.supabase.co`).
- [ ] `VITE_SUPABASE_ANON_KEY` — Supabase publishable (`sb_publishable_...`) or anon key ONLY (never `sb_secret_...` or `service_role`).
- [ ] `VITE_SITE_URL` — Canonical production domain (`https://quizforge.in`).
- [ ] `VITE_GA_ID` & `VITE_ENABLE_ANALYTICS` — Google Analytics measurement ID and `"true"` in production.
- [ ] Optional `VITE_GSC_VERIFICATION` — Google Search Console verification tag.

## 2. Supabase Edge Function Secrets (`supabase secrets set ...`)
- [ ] `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` — Automatically injected by Supabase Runtime (never expose to client).
- [ ] `AI_MODELS` (or `AI_MODEL`) — Comma-separated priority list of model IDs for automatic fallback.
- [ ] `AI_BASE_URL` & `AI_API_KEY` (and/or per-provider `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `GROQ_API_KEY`, `TOGETHER_API_KEY`, `GEMINI_API_KEY`).
- [ ] `AI_TIMEOUT_MS` & `AI_MAX_RETRIES` — Timeout and per-model retry tuning (`45000` / `2` recommended).
- [ ] `ADMIN_BOOTSTRAP_SECRET` — Strong 32+ char random secret used once to initialize the `/admin` password.
- [ ] `ADMIN_TIMEZONE` — Olson timezone for daily admin rollups (defaults to `Asia/Kolkata`).
- [ ] `RESEND_API_KEY`, `SUPPORT_FROM_EMAIL`, `SUPPORT_TO_EMAIL` — For transactional support emails (`contact-support`).
- [ ] Optional `SERPAPI_KEY` & `FIRECRAWL_KEY` — Only required when enabling Smart Topic Practice beyond Coming Soon mode.

## 3. Supabase Database & Authentication Configuration
- [ ] Verify all chronological SQL migrations under `supabase/migrations/` (`20260129*` through `20261226000006_grant_service_role_on_new_tables.sql`) are applied.
- [ ] Verify `service_role` holds DML grants (`SELECT, INSERT, UPDATE, DELETE`) on all `public` tables, including `quiz_share_links`, `quiz_share_events`, `attempt_question_snapshots`, `ai_generation_requests`, `ai_usage_logs`, and `admin_*`.
- [ ] Verify `anon` and `authenticated` have zero privileges (`REVOKE ALL`) on `admin_credentials`, `admin_sessions`, `admin_login_attempts`, and `admin_audit_logs`.
- [ ] Enable **Leaked Password Protection** in Supabase Auth settings.
- [ ] Configure Authentication Site URL (`https://quizforge.in`) and Redirect URLs (`https://quizforge.in/auth/callback*`).
- [ ] Ensure Google OAuth client credentials are valid and rotated, with authorized redirect URI `https://lrkpfyzzvuwesismnmgw.supabase.co/auth/v1/callback`.

## 4. Storage Configuration
- [ ] Text-First architecture stores chunked extracted text directly in `documents` and `document_chunks` (no public binary document bucket required for core ingestion).
- [ ] Confirm any legacy buckets remain private (`public = false`) with owner-scoped policies if unused.

## 5. Admin Setup Procedure
1. Set `ADMIN_BOOTSTRAP_SECRET` in Supabase Edge Function Secrets.
2. Navigate to `/admin` over HTTPS in production.
3. Complete the one-time **Initialize Admin Access** form using `ADMIN_BOOTSTRAP_SECRET` and a strong 12+ character password (stored server-side as Argon2id hash).
4. Confirm `/api/admin/status` reports `needsBootstrap: false`.
5. Test logout, invalid password throttling/lockout behavior, and password rotation on `/admin/settings`.

## 6. Deployment Steps & Domain / Redirects
- [ ] Verify [netlify.toml](file:///d:/study-spark/netlify.toml) builds with `npm run build` (`vite build && node scripts/generate-sitemaps.js`), publishes `dist`, proxies `/api/admin/*` -> `/.netlify/functions/admin-proxy/:splat`, and applies security + `X-Robots-Tag: noindex, nofollow` headers.
- [ ] Verify `supabase/functions/_shared/cors.ts` allowlists your production domain (`https://quizforge.in`, `https://www.quizforge.in`) and preview origin patterns.
- [ ] Verify all active Edge Functions (`admin-api`, `quiz-share`, `start-quiz-attempt`, `save-attempt-answer`, `submit-quiz-attempt`, `generate-quiz`, `generate-topic-quiz`, `analyse-document`, `explain-question`, `ocr-extract`, `review-card`, `contact-support`) are `ACTIVE`.
- [ ] Verify Netlify Function env (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_TO`) for `send-feedback.ts`.

## 7. Final Smoke Tests
- [ ] **Auth:** Email sign-in, password reset email, and Google OAuth sign-in redirect to `/dashboard` (or preserved `?next=/share/...`).
- [ ] **Upload & Generation:** Upload PDF/DOCX/notes -> extract -> generate quiz -> verify clean user notifications and no technical error strings.
- [ ] **Quiz & Analytics:** Start exam/practice -> autosave answer -> submit -> verify `/analytics` cards and `/analytics/attempt/:attemptId` snapshot review.
- [ ] **Share Flow:** Click **Share** on an owned quiz -> verify share link & QR/WhatsApp/Email/Copy -> open link in incognito -> sign up/in -> complete independent attempt.
- [ ] **Admin Flow:** Sign in at `/admin` -> verify real user, quiz, AI usage, share, and system health views -> sign out and confirm `/api/admin/overview` returns HTTP `401`.
- [ ] **Robots & Indexing:** Confirm `/robots.txt` disallows `/admin`, `/dashboard`, `/upload`, `/quizzes`, `/analytics`, `/review`, `/settings`, `/share/`.

## 8. Backup & Recovery
- [ ] Verify Supabase automated daily database backups / Point-in-Time Recovery (PITR) is enabled for project `lrkpfyzzvuwesismnmgw`.
- [ ] Keep `supabase/migrations/` in Git as the canonical schema history.
- [ ] Document rotation runbook: if an API key or `ADMIN_BOOTSTRAP_SECRET` is compromised, rotate secrets in Supabase Dashboard, revoke sessions at `/admin/settings`, and rotate the admin password immediately.
