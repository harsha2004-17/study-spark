# QuizForge — Complete Full-Stack Engineering Audit & Production Readiness Analysis

> **Audit Date:** 2026-12-24  
> **Implementation & Verification Date:** 2026-12-25  
> **Mode:** Full-Stack Implementation & Live Supabase Verification  
> **Target Supabase Project ID:** `lrkpfyzzvuwesismnmgw` (`Quizforge-site`, `eu-west-1`, Postgres `17.12`)  
> **Remote Infrastructure Status:** **VERIFIED & DEPLOYED** — Migration `20261225000001_security_rls_indexes_and_newsletter` applied to `lrkpfyzzvuwesismnmgw`, `src/integrations/supabase/types.ts` regenerated from live schema, and all 10 active Edge Functions deployed (`ACTIVE`). Only `auth_leaked_password_protection` (Dashboard Auth toggle) remains as an external setting.

---

## 1. Executive Summary

- **Current Project Architecture:** QuizForge (`study-spark`) is a React 18 + TypeScript + Vite SPA hosted on Netlify, backed by Supabase (PostgreSQL, Auth, Edge Functions in Deno) and two Netlify Functions (`/.netlify/functions/chat` proxying a Railway LangChain/Pinecone RAG service, and `/.netlify/functions/send-feedback` sending SMTP email via Nodemailer). The repository is mid-transition from an older binary-storage architecture (`process-document`, `evaluate-quiz`, S3 `documents` bucket) to a "Zero-Storage Text-First" architecture (`src/lib/documentIngestion.ts`, `20261219*` migrations, `analyse-document`, `ocr-extract`, `start-quiz-attempt`, `save-attempt-answer`, `submit-quiz-attempt`, `review-card`).
- **Overall Implementation Maturity:** **Partial / Pre-Production.** Core user journeys exist across UI and backend, and the Vitest unit tests (`16/16`) and Vite production build pass. However, critical security, concurrency, RLS, and exam-integrity defects prevent safe production launch.
- **Major Technical Weaknesses:**
  1. **Gateway & Edge Function Auth Gaps:** `supabase/config.toml` sets `verify_jwt = false` on all 12 Edge Functions, while `explain-question` has **zero** auth and `generate-quiz` has **optional** auth with no ownership check.
  2. **Broken Exam Timer & Client-Side Fallbacks:** `QuizTaking.tsx` auto-submit on timeout (`handleTimeUp`) is broken due to a stale `useCallback(..., [])` closure, `QuizTimer` ignores `attempt.deadline_at` (resets on refresh), and failed `start-quiz-attempt` calls fall back to querying `questions(*)` directly (leaking `correct_answer` and `explanation`).
  3. **Database RLS & Schema Drift:** `create_document_with_chunks` (`SECURITY INVOKER`) inserts into `document_jobs`, which lacks an `INSERT` RLS policy; `quiz_attempts` allows client-side `UPDATE` of scores/status; `questions` allows arbitrary client `INSERT` when `knowledge_unit_id IS NULL`; `src/integrations/supabase/types.ts` contains 10 extra tables with no migrations.
  4. **Build/Lint & Ops Gaps:** `npm run lint` fails with **59 errors** and 16 warnings; zero CI/CD pipelines; minimal test coverage (no tests for auth, exam engine, SM-2, or RLS); and an untracked Google OAuth `client_secret_*.json` file in the repo root.
- **Production-Readiness Assessment:** **NOT PRODUCTION-READY.** P0 security, RLS, and exam-engine fixes must be resolved before public launch.

---

## 2. Actual Technology Stack

- **Frontend:** React `^18.3.1`, TypeScript `^5.8.3`, Vite `^5.4.19` (`@vitejs/plugin-react-swc`), React Router `^6.30.1`, Tailwind CSS `^3.4.17`, shadcn/ui + Radix UI, `lucide-react`, `gsap` `^3.15.1`, `animejs` `^5.1.0`, `pdfjs-dist` `^5.4.530`, `react-dropzone` `^14.3.8`, `recharts` `^2.15.4`, `@tanstack/react-query` `^5.83.0` (configured in `App.tsx`, unused for Supabase data fetching), `react-helmet` `^6.1.0`.
- **Backend / Serverless:**
  - **Supabase Edge Functions (Deno):** 12 functions in `supabase/functions/` (`_shared/` helpers + 12 endpoints).
  - **Netlify Functions (Node/TS):** `netlify/functions/chat.ts` (RAG proxy to Railway) and `netlify/functions/send-feedback.ts` (`nodemailer` `^9.0.3`).
- **Database & Auth:** Supabase PostgreSQL (12 SQL migrations in `supabase/migrations/`), Supabase Auth (Email/Password + Google OAuth).
- **External AI & Search Services:** OpenAI-compatible Chat Completions gateway (`AI_BASE_URL` / `AI_GATEWAY_URL` / `AI_API_KEY` / `AI_MODEL`), SerpAPI (`SERPAPI_API_KEY`), Firecrawl (`FIRECRAWL_API_KEY`), Railway RAG (`rag-langchain-pinecone-production.up.railway.app`), Resend (`RESEND_API_KEY`), Google Analytics 4 (`gtag.js`).
- **Testing & Quality:** Vitest `^3.2.4` + Testing Library + `jsdom`, ESLint `^9.32.0`.

---

## 3. Complete Repository Map

- `src/pages/` — 23 route-level React components (`Index`, `Auth`, `AuthCallback`, `Dashboard`, `Upload`, `DocumentDetail`, `QuizTaking`, `QuizList`, `Review`, `Analytics`, `Settings`, `Support`, `Feedback`, `TopicPractice`, `Gate/Jee/Neet/UpscPracticeQuizzes`, `BlogIndex`, `BlogCategory`, `BlogPostDetail`, `QuizLandingPage`, `NotFound`).
- `src/components/layout/` — `Layout.tsx` (public shell + workspace sidebar/bottom-nav), `Navbar.tsx`, `Logo.tsx`, `ThemeToggle.tsx`, `FullScreenLoader.tsx`.
- `src/components/quiz/` — `ExamAnalysis.tsx`, `ExamResultsSummary.tsx`, `QuestionExplanation.tsx`, `QuizModeSelector.tsx` (unused), `QuizSources.tsx`, `QuizTimer.tsx`.
- `src/hooks/` — `useAuth.tsx`, `useDashboardData.ts`, `useScrollReveal.ts`, `use-mobile.tsx`, `use-toast.ts`.
- `src/lib/` — `documentIngestion.ts` (client PDF/TXT/MD/Image extraction, SHA-256 hash, chunking, transient OCR), `analytics.ts`, `motion.ts`, `utils.ts`.
- `src/chatbot/` & `src/features/chatbot/` — `ChatProvider.tsx`, `ragApi.ts`, `ChatWindow.tsx`, `ChatWidget.tsx`, `ChatbotWelcome.tsx`, `detectNavigation.ts`, `history.ts`, `session.ts`, `soundManager.ts`.
- `src/features/feedback/` — `FeedbackModal.tsx`, `FeedbackForm.tsx`, `feedback.service.ts`, `useFeedbackPopup.ts`, `feedbackStorage.ts`.
- `src/integrations/supabase/` — `client.ts`, `types.ts`.
- `src/types/database.ts` — Hand-written domain interfaces (partially out of sync with migrations).
- `supabase/functions/` — 12 Edge Functions + `_shared/{ai,auth,cors,errors}.ts`.
- `supabase/migrations/` — 12 chronological SQL migrations (`20260129*` through `20261219*`).
- `netlify/functions/` — `chat.ts`, `send-feedback.ts`.
- `docs/` — `ARCHITECTURE_REWRITE_PLAN.md`, `QuizForge_Production_Architecture_and_Implementation_Blueprint.md`, deployment/SEO/analytics guides.

---

## 4. Route and Frontend Component Inventory

All protected routes currently rely on client-side `useEffect` redirects (`if (!authLoading && !user) navigate('/auth')`) rather than a route guard wrapper.

| Route | Component | Auth Guard | Primary Data Sources / APIs | Completeness Notes |
| :--- | :--- | :--- | :--- | :--- |
| `/` | `Index.tsx` | Public | `blogPostsRegistry` (static), local `selectedOpt`/`openFaq` | Specimen MCQ & FAQ work locally; SEO `schemas` fixed. |
| `/auth` | `Auth.tsx` | Public (redirects if authed) | `useAuth`, `signInWithOAuth`, `resetPasswordForEmail` | Google OAuth `redirectTo` targets `/dashboard` instead of `/auth/callback`. |
| `/auth/callback` | `AuthCallback.tsx` | Public | `supabase.auth.getSession()`, `SAFE_INTERNAL_PREFIXES` | Validates `next` param; handles callback session. |
| `/dashboard` | `Dashboard.tsx` | `useEffect` | `useDashboardData` (5 Supabase tables) | `useDashboardData` ignores query errors; weak-topic link drops `?topic=`. |
| `/upload` | `Upload.tsx` | `useEffect` | `documentIngestion.ts`, `create_document_with_chunks`, `ocr-extract`, `analyse-document` | `.docx` unsupported; manual edit flattens multi-page metadata. |
| `/document/:id` | `DocumentDetail.tsx` | `useEffect` | `documents`, `knowledge_units`, `quizzes`, `document_chunks`, `analyse-document`/`process-document`, `generate-quiz` | `setTimeout(..., 1200)` blind reload; `generate-quiz` crashes if no `knowledge_units`. |
| `/quiz/:id` | `QuizTaking.tsx` | `useEffect` | `start-quiz-attempt`, `save-attempt-answer`, `submit-quiz-attempt`, `evaluate-quiz`, `explain-question`, `spaced_repetition_cards` | Broken auto-submit timer, client timer reset on refresh, `questions(*)` fallback leak. |
| `/quizzes` | `QuizList.tsx` | `useEffect` | `quizzes` joined with `documents` | `fetchQuizzes` errors only logged to console (no error UI). |
| `/review` | `Review.tsx` | `useEffect` | `spaced_repetition_cards` + `questions`, `review-card` | `fetchDueCards` errors silently show "All caught up!" empty state. |
| `/analytics` | `Analytics.tsx` | `useEffect` | `useDashboardData` | Inherits silent query error handling from `useDashboardData`. |
| `/settings` | `Settings.tsx` | `useEffect` | `profiles` select/upsert; JSON export (`documents`, `quizzes`, `quiz_attempts`) | Unhandled `profiles` fetch error can overwrite existing profile fields on save. |
| `/topic-practice` | `TopicPractice.tsx` | `useEffect` | `generate-topic-quiz` Edge Function | Does not read `?topic=` query param from Dashboard. |
| `/support` | `Support.tsx` | Public | Raw `fetch` to `/functions/v1/contact-support` | Broken `<a href="/faq">` link; bypasses `supabase.functions.invoke`. |
| `/feedback` | `Feedback.tsx` | Public | `feedbackApi.sendFeedback` → `/.netlify/functions/send-feedback` | Email-only (no DB persistence); broken `<a href="/faq">` link. |
| `/gate-quizzes`, `/jee-quizzes`, `/neet-quizzes`, `/upsc-quizzes` | `*PracticeQuizzes.tsx` | Public (redirects authed) | Static content + `SEO` | Broken `/features` link on all 4 pages. |
| `/blog`, `/blog/category/:category`, `/blog/:postSlug` | `Blog*.tsx` | Public | `blogPostsRegistry`, `blogCategories` | Newsletter forms are local-only (`BlogIndex`) or no-op (`BlogPostDetail`). |
| `/:slug` | `QuizLandingPage.tsx` | Public (redirects authed) | `landingPagesRegistry` | Renders `📊` placeholder mock image box (`QuizLandingPage.tsx:180-188`). |
| `*` | `NotFound.tsx` | Public | None | Uses `<a href="/">` instead of `<Link to="/">`. |

---

## 5. Feature Implementation Matrix

| Feature | Frontend | Backend | Database | Integration | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Email/Password Auth & Reset | `Auth.tsx`, `useAuth.tsx` | Supabase Auth | `auth.users`, `profiles` trigger | Supabase Auth | **COMPLETE** (redirect URLs inconsistent) |
| Google OAuth Sign-In | `Auth.tsx`, `AuthCallback.tsx` | Supabase Auth | `auth.users`, `profiles` | Google Cloud Console | **UNVERIFIED** (documented `redirect_uri_mismatch` in `ARCHITECTURE_REWRITE_PLAN.md`) |
| Profile & Settings | `Settings.tsx` | Supabase PostgREST | `profiles` | Supabase | **PARTIAL** (fetch error unhandled; overwrites risk) |
| Client PDF/TXT/MD Ingestion | `Upload.tsx`, `documentIngestion.ts` | `create_document_with_chunks` | `documents`, `document_chunks`, `document_jobs` | `pdfjs-dist` | **BROKEN** (`document_jobs` missing RLS `INSERT` policy breaks RPC) |
| DOCX Ingestion | Rejected in `Upload.tsx` | None | `source_format` allows `'docx'` | None | **MISSING** |
| Scanned PDF & Image OCR | `documentIngestion.ts` | `ocr-extract` | Transient (in-memory) | AI Vision API | **PARTIAL** (10-page cap overwrites all pages at L376) |
| Knowledge Extraction | `DocumentDetail.tsx`, `documentIngestion.ts` | `analyse-document` (+ legacy `process-document`) | `knowledge_units` | AI Gateway | **PARTIAL** (hardcodes `chunks[0].id`; legacy fallback returns HTTP 200 on error) |
| Quiz Generation (PDF) | `DocumentDetail.tsx` | `generate-quiz` | `quizzes`, `questions`, `quiz_questions` | AI Gateway | **BROKEN** (optional auth + crash at L411-412 when `knowledgeUnits` empty) |
| Topic Practice Generation | `TopicPractice.tsx` | `generate-topic-quiz` | `quizzes`, `questions`, `scraped_sources`, `scraped_chunks` | SerpAPI, Firecrawl, AI | **PARTIAL** (wildcard CORS, no timeouts, round-robin chunk attribution) |
| Timed Exam & Practice Engine | `QuizTaking.tsx`, `QuizTimer.tsx` | `start-quiz-attempt`, `save-attempt-answer`, `submit-quiz-attempt` | `quiz_attempts`, `attempt_answers` | Supabase | **BROKEN** (broken timeout auto-submit, client timer reset, `questions(*)` fallback leak, race conditions) |
| AI Question Explanations | `QuizTaking.tsx`, `ExamAnalysis.tsx` | `explain-question` | None | AI Gateway | **PARTIAL** (no auth check; `ExamAnalysis` passes `undefined` `correct_answer`) |
| SM-2 Spaced Repetition Review | `Review.tsx`, `QuizTaking.tsx` | `review-card` | `spaced_repetition_cards` | Supabase | **PARTIAL** (silent error state in `Review.tsx`) |
| Dashboard & Analytics | `Dashboard.tsx`, `Analytics.tsx`, `useDashboardData.ts` | PostgREST | `documents`, `quizzes`, `quiz_attempts`, `profiles`, `spaced_repetition_cards` | Supabase | **PARTIAL** (silent query errors; weak-topic drill drops param) |
| Support Queries | `Support.tsx` | `contact-support` | `support_queries` | Resend (optional) | **COMPLETE** (uses raw `fetch`; broken `/faq` link) |
| User Feedback | `FeedbackForm.tsx`, `FeedbackModal.tsx` | `netlify/functions/send-feedback.ts` | `user_feedback` unused | Nodemailer SMTP | **PARTIAL** (no DB persistence to `user_feedback`) |
| AI Chatbot | `ChatProvider.tsx`, `ragApi.ts`, `ChatWindow.tsx` | `netlify/functions/chat.ts` | Local-only (wiped on reload) | Railway RAG | **PARTIAL** (no rate limit; ignores `session_id`/`project_id`; signed-in CTAs route to `/auth`) |
| Blog Newsletter | `BlogIndex.tsx`, `BlogPostDetail.tsx` | None | None | None | **MOCKED** |
| Quiz Landing Visuals | `QuizLandingPage.tsx` | None | None | None | **MOCKED** (`📊` placeholder box) |

---

## 6. Detailed Findings

- **Frontend:** Client-side-only `useEffect` auth guards; silent error swallowing in `useDashboardData.ts`, `QuizList.tsx`, `Review.tsx`, `Settings.tsx`; unused `QuizModeSelector.tsx`; broken `/features` and `/faq` links; mocked newsletter forms; `NotFound.tsx` and `FeedbackForm.tsx` full-page reloads.
- **Backend & APIs:** `verify_jwt = false` on all 12 Edge Functions; `explain-question` has no auth; `generate-quiz` has optional auth + crash bug; 6 functions use inline wildcard `*` CORS; `process-document` returns HTTP `200` on error; `evaluate-quiz` returns `NaN` on 0 questions; `netlify/functions/chat.ts` lacks rate limiting and input length bounds.
- **Database & Persistence:** `create_document_with_chunks` blocked by `document_jobs` RLS; `quiz_attempts` & `questions` RLS allow client-side tampering; 6 `UPDATE` policies omit `WITH CHECK`; 10 unmigrated tables in `types.ts`; `database.ts` missing 5 tables and 15+ columns; 14+ missing indexes; `user_feedback` table unused by `send-feedback.ts`.
- **Exam Engine:** Stale `handleTimeUp` closure breaks auto-submit; `QuizTimer` ignores `deadline_at`; DB fallback leaks `correct_answer`; `ExamAnalysis` receives `undefined` `correct_answer`; unguarded concurrent `start`/`submit` requests; unthrottled `fill_blank` autosave; `practiceAnswered` lost on refresh.
- **AI & Document Processing:** 4 AI Edge Functions bypass `_shared/ai.ts` (no `AbortController` timeouts, no backoff retries, `AI_MODEL` has no default); inaccurate chunk attribution in `analyse-document` and `generate-topic-quiz`; 10-page OCR overwrite bug (`documentIngestion.ts:376`); no `.docx` parser.
- **Performance, Testing & DevOps:** `npm run lint` fails (59 errors); only 16 unit tests (0 integration/E2E/RLS tests); no CI/CD; GA env var name mismatch (`VITE_GA_ID` vs `VITE_GA_MEASUREMENT_ID`); root directory contains `client_secret_*.json` and `supabase.exe`.

---

## 7. Missing Database and Persistence Requirements

1. **`document_jobs` `INSERT` Policy (`20261219000002`):** Add `CREATE POLICY "Users can insert own document jobs" ON public.document_jobs FOR INSERT WITH CHECK (auth.uid() = user_id);` (or make `create_document_with_chunks` `SECURITY DEFINER` with explicit `auth.uid()` check) so document creation succeeds.
2. **Lock Down `quiz_attempts` & `questions` RLS:** Remove/restrict client `UPDATE` on `quiz_attempts` (`score`, `max_score`, `correct_count`, `status`, `deadline_at`, `feedback`, `grading_version` must only be written by `service_role` Edge Functions). Restrict `questions` `INSERT` (`20260228`) to `owner_user_id = auth.uid()` or `service_role`.
3. **Add `WITH CHECK (auth.uid() = user_id)`** to all `UPDATE` policies (`documents`, `quizzes`, `quiz_attempts`, `attempt_answers`, `question_bookmarks`, `spaced_repetition_cards`).
4. **Concurrency Guards:** Add partial unique index `CREATE UNIQUE INDEX quiz_attempts_one_active_uidx ON public.quiz_attempts (user_id, quiz_id) WHERE status = 'in_progress';` (or row-level locking).
5. **Missing Indexes (14+):** `knowledge_units(document_id)`, `knowledge_units(chunk_id)`, `questions(knowledge_unit_id)`, `questions(owner_user_id)`, `questions(document_chunk_id)`, `questions(source_chunk_id)`, `quiz_questions(question_id)`, `quizzes(user_id, created_at DESC)`, `quizzes(document_id)`, `quiz_attempts(quiz_id)`, `document_jobs(status, next_attempt_at)`, `attempt_answers(question_id)`, `attempt_answers(user_id)`, `spaced_repetition_cards(question_id)`, `question_bookmarks(question_id)`.
6. **Persist Feedback & Newsletter:** Wire `send-feedback.ts` (or a new Edge Function) to insert into `public.user_feedback`; add a `newsletter_subscribers` table (or remove the mocked forms).
7. **Reconcile Schema Drift:** Either add migrations for the 10 extra tables in `src/integrations/supabase/types.ts` or regenerate `types.ts` against the actual `study-spark` schema; sync `src/types/database.ts`.

---

## 8. Incomplete and Half-Implemented Features

- **DOCX Document Ingestion:** `documents.source_format` check constraint permits `'docx'`, but `Upload.tsx` and `documentIngestion.ts` reject `.docx` files.
- **Topic Practice Drill from Dashboard:** `Dashboard.tsx:309-317` links weak topics to `/topic-practice`, which ignores URL query params.
- **Blog Newsletter Subscriptions:** `BlogIndex.tsx` uses local boolean state; `BlogPostDetail.tsx` calls `e.preventDefault()` with no action.
- **Quiz Landing Page Visualizations:** `QuizLandingPage.tsx:180-188` displays an emoji mock box.
- **Legacy vs New Pipelines:** `process-document` and `evaluate-quiz` coexist with `analyse-document` and `submit-quiz-attempt` as fallbacks with divergent behavior.
- **Background `document_jobs` Queue:** `document_jobs` table is created in `20261219000002`, but no worker/cron processes `pending`/`failed` jobs.

---

## 9. Security Findings

*(Full details in Section 12 Fix Registry)*
- **Critical:** `QF-SEC-001` (`explain-question` unauthenticated), `QF-SEC-002` (`generate-quiz` optional auth / no ownership check), `QF-SEC-003` (`quiz_attempts` client tampering via RLS), `QF-SEC-004` (`questions` unrestricted `INSERT` RLS when `knowledge_unit_id IS NULL`), `QF-EXAM-002` (client DB fallback leaking `correct_answer`).
- **High:** `QF-SEC-005` (wildcard `*` CORS on 6 Edge Functions), `QF-SEC-006` (Google OAuth `client_secret_*.json` in repo root).
- **Medium:** `QF-SEC-007` (missing `WITH CHECK` on 6 `UPDATE` policies), `QF-SEC-008` (missing rate limits/length bounds on `chat.ts` & AI endpoints).

---

## 10. Architecture and Engineering Improvements

- Centralize all Edge Function AI calls, timeouts, retries, auth, and CORS in `supabase/functions/_shared/` and remove inline duplicates.
- Decommission `process-document` and `evaluate-quiz` once `analyse-document` and `submit-quiz-attempt` are verified and hardened.
- Replace scattered `useEffect` auth redirects with a `<ProtectedRoute />` wrapper component.
- Separate Deno Edge Functions from root ESLint (or configure `eslint.config.js` for Deno) and eliminate `@typescript-eslint/no-explicit-any` across `src/` and `netlify/functions/`.
- Adopt `@tanstack/react-query` consistently for server state caching, error states, and retries instead of ad-hoc `useEffect` + `useState` fetches.

---

## 11. Production Readiness Gaps

- Remote Supabase schema/migrations/advisors unverified (`MCP -32600`).
- Zero CI/CD workflow (`.github/workflows` missing) to run `tsc`, `eslint`, `vitest`, and `vite build`.
- Zero E2E or backend integration tests for exam lifecycle, auth, or RLS.
- Untracked credential (`client_secret_*.json`) and binary (`supabase.exe`) files in project root.
- GA4 env var naming mismatch (`VITE_GA_ID` vs `VITE_GA_MEASUREMENT_ID`).

---

## 12. Fix Registry

### Security Findings

**ID:** `QF-SEC-001`  
**Title:** Unauthenticated AI Endpoint (`explain-question`) Allows Quota Drain  
**Severity:** Critical  
**Category:** Security  
**Current status:** VERIFIED  
**Evidence:** `supabase/config.toml:30-31` (`verify_jwt = false`); `supabase/functions/explain-question/index.ts:50-65` (no `Authorization` header check or `requireAuth` call).  
**Current behaviour:** Any unauthenticated HTTP POST with `question_text` and `correct_answer` invokes the LLM gateway using `AI_API_KEY`.  
**Problem:** Public attackers can exhaust AI API credits and incur unbounded costs.  
**Expected behaviour:** `explain-question` must require a valid authenticated user JWT (`requireAuth(req)`) and rate-limiting.  
**Required fix:** Call `requireAuth(req)` from `_shared/auth.ts` at the start of `explain-question/index.ts` and enforce per-user rate limits.  
**Affected frontend files:** `src/pages/QuizTaking.tsx`, `src/components/quiz/ExamAnalysis.tsx` (already send Supabase session).  
**Affected backend files:** `supabase/functions/explain-question/index.ts`, `supabase/config.toml`.  
**Affected database objects:** None.  
**Affected external services:** AI/LLM Gateway.  
**Dependencies:** None.  
**Acceptance criteria:** Unauthenticated requests to `explain-question` return HTTP `401`.  
**Verification method:** `curl -X POST` without `Authorization` header returns `401`; authenticated request returns `200`.

---

**ID:** `QF-SEC-002`  
**Title:** Optional Authentication & Missing Ownership Check in `generate-quiz`  
**Severity:** Critical  
**Category:** Security  
**Current status:** VERIFIED  
**Evidence:** `supabase/config.toml:12-13` (`verify_jwt = false`); `supabase/functions/generate-quiz/index.ts:125-132, 149` (`quizUserId = userId || document.user_id`).  
**Current behaviour:** If `Authorization` is missing or invalid, `generate-quiz` proceeds using `document.user_id` and writes quizzes under that user's account.  
**Problem:** Any caller knowing/guessing a `documentId` UUID can trigger LLM generation and create quizzes in another user's account without authenticating.  
**Expected behaviour:** Strict authentication via `requireAuth(req)` and `if (document.user_id !== ctx.userId) return errorResponse(403, ...)`.  
**Required fix:** Replace optional auth block in `generate-quiz/index.ts` with `requireAuth(req)` and enforce `document.user_id === ctx.userId`.  
**Affected frontend files:** `src/pages/DocumentDetail.tsx`.  
**Affected backend files:** `supabase/functions/generate-quiz/index.ts`.  
**Affected database objects:** `documents`, `quizzes`, `questions`, `quiz_questions`.  
**Affected external services:** AI/LLM Gateway.  
**Dependencies:** None.  
**Acceptance criteria:** Unauthenticated requests return `401`; requests for another user's `documentId` return `403`.  
**Verification method:** Integration test / `curl` with missing JWT and cross-user JWT.

---

**ID:** `QF-SEC-003`  
**Title:** Client-Side Tampering of `quiz_attempts` Scores, Status, and Deadlines via RLS  
**Severity:** Critical  
**Category:** Security  
**Current status:** VERIFIED  
**Evidence:** `supabase/migrations/20260129104907_0273d745-4caa-44a7-8e29-17d447f5a6e1.sql` (`"Users can update their own quiz attempts"` policy); `20261219000003_secure_quizzes_attempts_and_answers.sql` (adds `status`, `deadline_at`, `max_score`, `correct_count`, `grading_version` without restricting client `UPDATE`).  
**Current behaviour:** Any authenticated user can directly call `supabase.from('quiz_attempts').update({ score: 100, status: 'graded', deadline_at: ... })` from the browser.  
**Problem:** Bypasses server-side exam timing and authoritative grading completely.  
**Expected behaviour:** Users must not be able to mutate grading or deadline columns on `quiz_attempts` directly; Edge Functions (`start-quiz-attempt`, `submit-quiz-attempt`) use `service_role`.  
**Required fix:** Drop the permissive `UPDATE` policy on `quiz_attempts` (or replace with a column-restricted RPC / `BEFORE UPDATE` trigger blocking changes to `score`, `max_score`, `correct_count`, `status`, `deadline_at`, `submitted_at`, `completed_at`, `feedback`, `grading_version` for non-`service_role`).  
**Affected frontend files:** Verify `QuizTaking.tsx` uses Edge Functions only (already does).  
**Affected backend files:** `start-quiz-attempt`, `save-attempt-answer`, `submit-quiz-attempt`.  
**Affected database objects:** `public.quiz_attempts`.  
**Affected external services:** None.  
**Dependencies:** `QF-EXAM-002`.  
**Acceptance criteria:** Direct PostgREST `PATCH` to `quiz_attempts.score` or `deadline_at` as an authenticated user is rejected.  
**Verification method:** RLS test using authenticated user JWT.

---

**ID:** `QF-SEC-004`  
**Title:** Unrestricted `questions` INSERT RLS Policy When `knowledge_unit_id IS NULL`  
**Severity:** Critical  
**Category:** Security  
**Current status:** VERIFIED  
**Evidence:** `supabase/migrations/20260228_fix_topic_questions_rls.sql` (`WITH CHECK (knowledge_unit_id IS NULL OR EXISTS (...))`); `20261219000003` (added `owner_user_id` without updating this policy).  
**Current behaviour:** Any authenticated user can insert arbitrary rows into `public.questions` with `knowledge_unit_id = NULL` and no ownership check.  
**Problem:** Allows database spam and potential cross-quiz injection if linked via `quiz_questions`.  
**Expected behaviour:** Client inserts to `questions` must enforce `owner_user_id = auth.uid()` (or disallow direct client inserts altogether since `generate-quiz` and `generate-topic-quiz` use `service_role`).  
**Required fix:** Update `"Users can insert questions"` policy to require `owner_user_id = auth.uid()` (or drop client INSERT policy if all question creation is server-side).  
**Affected frontend files:** None (frontend does not insert into `questions` directly).  
**Affected backend files:** `generate-quiz`, `generate-topic-quiz` (ensure `owner_user_id` is always set).  
**Affected database objects:** `public.questions`.  
**Affected external services:** None.  
**Dependencies:** None.  
**Acceptance criteria:** Direct client insert into `questions` with `owner_user_id != auth.uid()` or `NULL` fails RLS.  
**Verification method:** PostgREST insert test as authenticated user.

---

**ID:** `QF-SEC-005`  
**Title:** Wildcard `*` CORS Fallback in Six Edge Functions  
**Severity:** High  
**Category:** Security  
**Current status:** VERIFIED  
**Evidence:** Inline `buildCorsHeaders` falling back to `'*'` in `supabase/functions/generate-quiz/index.ts:12-24`, `explain-question/index.ts:11-23`, `generate-topic-quiz/index.ts:12-23`, `evaluate-quiz/index.ts:12-24`, `process-document/index.ts:20-32`, `contact-support/index.ts:22-34`.  
**Current behaviour:** Unknown origins receive `Access-Control-Allow-Origin: *` instead of the strict allowlist in `_shared/cors.ts`.  
**Problem:** Inconsistent security posture across endpoints; weakens origin isolation.  
**Expected behaviour:** All Edge Functions import `buildCorsHeaders` and `handleCorsPreflight` from `_shared/cors.ts`.  
**Required fix:** Replace inline CORS helpers with `_shared/cors.ts`.  
**Affected frontend files:** None.  
**Affected backend files:** 6 Edge Functions listed above.  
**Affected database objects:** None.  
**Affected external services:** None.  
**Dependencies:** None.  
**Acceptance criteria:** Requests from `https://evil.example` do not receive `Access-Control-Allow-Origin: *` or `https://evil.example`.  
**Verification method:** `curl -I -H "Origin: https://evil.example"` preflight check.

---

**ID:** `QF-SEC-006`  
**Title:** Google OAuth `client_secret_*.json` & `supabase.exe` Artifacts in Repository Root  
**Severity:** High  
**Category:** Security  
**Current status:** VERIFIED  
**Evidence:** Root directory listing shows `client_secret_481791097981-l6egvsecdvq76nq9o9ocmfgs14d7o0rr.apps.googleusercontent.com.json`, `supabase.exe`, `supabase.tar.gz`.  
**Current behaviour:** OAuth credential JSON and large CLI binaries sit in the repository root.  
**Problem:** High risk of accidentally committing OAuth client secrets to Git; bloats workspace.  
**Expected behaviour:** Remove credential file and binaries from repo root, rotate OAuth secret if ever pushed, and add `client_secret*.json`, `*.exe`, `*.tar.gz` to `.gitignore`.  
**Required fix:** Delete local artifacts from repo root, update `.gitignore`, and rotate Google OAuth client secret if exposed.  
**Affected frontend files:** None.  
**Affected backend files:** None.  
**Affected database objects:** None.  
**Affected external services:** Google Cloud Console OAuth.  
**Dependencies:** None.  
**Acceptance criteria:** `git status` shows no credential JSON or binary executables in root.  
**Verification method:** `git status` & `.gitignore` inspection.

---

**ID:** `QF-SEC-007`  
**Title:** Missing `WITH CHECK` on Six RLS `UPDATE` Policies & Missing `UPDATE`/`DELETE` Policies  
**Severity:** Medium  
**Category:** Security  
**Current status:** VERIFIED  
**Evidence:** `20260129` (`documents`, `quizzes`, `quiz_attempts`) and `20261219000003` (`attempt_answers`, `question_bookmarks`, `spaced_repetition_cards`) omit `WITH CHECK` on `UPDATE`.  
**Current behaviour:** `UPDATE` policies check `USING` on the old row, not `WITH CHECK` on the new row (e.g., changing `user_id` column).  
**Problem:** Could allow row reassignment if `user_id` is mutable.  
**Expected behaviour:** Every `UPDATE` policy explicitly specifies `WITH CHECK (auth.uid() = user_id)`.  
**Required fix:** New migration altering all 6 `UPDATE` policies to add `WITH CHECK`.  
**Affected frontend files:** None.  
**Affected backend files:** None.  
**Affected database objects:** `documents`, `quizzes`, `quiz_attempts`, `attempt_answers`, `question_bookmarks`, `spaced_repetition_cards`.  
**Affected external services:** None.  
**Dependencies:** None.  
**Acceptance criteria:** Updating `user_id` to another UUID fails RLS.  
**Verification method:** SQL policy inspection & PostgREST `PATCH` test.

---

**ID:** `QF-SEC-008`  
**Title:** Missing Rate Limiting & Input Size Bounds on `netlify/functions/chat.ts` and AI Endpoints  
**Severity:** Medium  
**Category:** Security  
**Current status:** VERIFIED  
**Evidence:** `netlify/functions/chat.ts:30-49` (no length limit on `question`, no rate limit); `generate-quiz/index.ts:102` & `generate-topic-quiz/index.ts:145` (no upper bound on `questionCount`).  
**Current behaviour:** Callers can send arbitrarily large `question` payloads to Railway or request `questionCount: 500`.  
**Problem:** Denial-of-wallet / LLM token exhaustion and timeout failures.  
**Expected behaviour:** Enforce max input lengths (`question <= 2000` chars), clamp `questionCount` (`1..30`), and add per-user/IP rate limiting.  
**Required fix:** Add Zod/manual bounds validation in `chat.ts`, `generate-quiz`, and `generate-topic-quiz`, plus rate-limit tracking.  
**Affected frontend files:** None.  
**Affected backend files:** `netlify/functions/chat.ts`, `supabase/functions/generate-quiz/index.ts`, `supabase/functions/generate-topic-quiz/index.ts`.  
**Affected database objects:** Optional rate-limit table.  
**Affected external services:** Railway RAG, AI Gateway.  
**Dependencies:** None.  
**Acceptance criteria:** `questionCount: 100` or `question.length > 2000` returns HTTP `400`.  
**Verification method:** API boundary tests.

---

### Exam Engine Findings

**ID:** `QF-EXAM-001`  
**Title:** Broken Auto-Submit on Timer Expiry & Client Timer Reset on Page Refresh  
**Severity:** Critical  
**Category:** Exam Engine  
**Current status:** VERIFIED  
**Evidence:** `src/pages/QuizTaking.tsx:382-389, 711-717`; `src/components/quiz/QuizTimer.tsx:9-39`.  
**Current behaviour:** `handleTimeUp` uses `useCallback(..., [])` with empty dependencies, closing over initial `quiz === null` and `user === null`, so `handleSubmit()` exits early at line 392. `QuizTimer` initializes from `totalMinutes * 60` instead of `attempt.deadline_at`, resetting on refresh, and recreates `setInterval` every second (`[secondsLeft]` in `useEffect` deps).  
**Problem:** Timed exams never auto-submit when the clock hits `00:00`, and refreshing resets the visible countdown.  
**Expected behaviour:** `QuizTimer` computes remaining seconds from `attempt.deadline_at` (adjusted by `server_now` offset) using a single interval, and `handleTimeUp` invokes the latest `handleSubmit` (via ref or proper deps).  
**Required fix:** Pass `deadlineAt` + `serverNow` to `QuizTimer`; fix `useEffect` interval deps; use a `submitRef` or `useCallback` for `handleTimeUp`.  
**Affected frontend files:** `src/pages/QuizTaking.tsx`, `src/components/quiz/QuizTimer.tsx`.  
**Affected backend files:** `start-quiz-attempt` (already returns `deadline_at` & `server_now`).  
**Affected database objects:** `quiz_attempts`.  
**Affected external services:** None.  
**Dependencies:** None.  
**Acceptance criteria:** Refreshing mid-exam preserves remaining time; reaching `00:00` triggers `submit-quiz-attempt` and transitions to results.  
**Verification method:** Vitest component test with fake timers + browser E2E test.

---

**ID:** `QF-EXAM-002`  
**Title:** Direct Supabase Fallback in `QuizTaking.tsx` Leaks `correct_answer` & `explanation`  
**Severity:** Critical  
**Category:** Exam Engine  
**Current status:** VERIFIED  
**Evidence:** `src/pages/QuizTaking.tsx:134-189` (`select('*, quiz_questions(*, questions(*))')`).  
**Current behaviour:** If `start-quiz-attempt` fails, `QuizTaking.tsx` queries `questions(*)` directly from Supabase, downloading `correct_answer` and `explanation` into browser memory even in `exam` mode.  
**Problem:** Allows exam-mode answer leakage via network interception or forcing `start-quiz-attempt` failure.  
**Expected behaviour:** Remove the insecure `questions(*)` fallback for `exam` mode; surface a clear retryable error state if `start-quiz-attempt` fails.  
**Required fix:** Remove `questions(*)` client fallback in `QuizTaking.tsx` and show an error/retry UI when `start-quiz-attempt` fails.  
**Affected frontend files:** `src/pages/QuizTaking.tsx`.  
**Affected backend files:** `supabase/functions/start-quiz-attempt/index.ts`.  
**Affected database objects:** `questions` (also consider column-level `REVOKE SELECT (correct_answer, explanation)` from `authenticated` if `service_role` handles delivery).  
**Affected external services:** None.  
**Dependencies:** `QF-SEC-003`.  
**Acceptance criteria:** `correct_answer` and `explanation` are never present in browser Network responses during an active `exam` attempt.  
**Verification method:** Inspect Network tab during `exam` mode and simulate `start-quiz-attempt` failure.

---

**ID:** `QF-EXAM-003`  
**Title:** `ExamAnalysis.tsx` Passes `undefined` `correct_answer` After Exam Submission  
**Severity:** High  
**Category:** Exam Engine  
**Current status:** VERIFIED  
**Evidence:** `src/pages/QuizTaking.tsx:408-444` (`handleSubmit` sets `state.feedback` without merging `correct_answer` into `questions`); `src/components/quiz/ExamAnalysis.tsx:43`.  
**Current behaviour:** Because `start-quiz-attempt` strips `correct_answer` in exam mode, `question.correct_answer` remains `undefined` after submission, so `ExamAnalysis` sends `correct_answer: undefined` to `explain-question` (which rejects with `400`).  
**Problem:** "Explain with AI" fails on every question in post-exam review.  
**Expected behaviour:** `ExamAnalysis` reads `correct_answer` from `feedback.question_feedback` (or `QuizTaking` merges graded `correct_answer` into `questions` on submit).  
**Required fix:** Pass `feedback.question_feedback` match or merge `correct_answer` / `explanation` into `questions` state when `submit-quiz-attempt` succeeds.  
**Affected frontend files:** `src/pages/QuizTaking.tsx`, `src/components/quiz/ExamAnalysis.tsx`.  
**Affected backend files:** `supabase/functions/submit-quiz-attempt/index.ts` (already returns `correct_answer` in `question_feedback`).  
**Affected database objects:** None.  
**Affected external services:** AI Gateway.  
**Dependencies:** `QF-SEC-001`.  
**Acceptance criteria:** Clicking "Explain" in `ExamAnalysis` after an exam succeeds with HTTP `200`.  
**Verification method:** Complete an exam and click "Explain" on a wrong/right question.

---

**ID:** `QF-EXAM-004`  
**Title:** Race Conditions in `start-quiz-attempt` and `submit-quiz-attempt`  
**Severity:** High  
**Category:** Exam Engine  
**Current status:** VERIFIED  
**Evidence:** `supabase/functions/start-quiz-attempt/index.ts:91-114` (no unique partial index or lock); `supabase/functions/submit-quiz-attempt/index.ts:48-61, 192-208` (no atomic `WHERE status = 'in_progress'` update).  
**Current behaviour:** Concurrent tab opens can create two `in_progress` attempts; concurrent submit requests can grade the same attempt twice and double-increment profile streak/goals.  
**Problem:** Data corruption and duplicate attempt records.  
**Expected behaviour:** DB partial unique index prevents duplicate `in_progress` attempts; `submit-quiz-attempt` uses atomic `UPDATE ... WHERE id = $1 AND status = 'in_progress'` before grading/updating profile stats.  
**Required fix:** Add partial unique index + atomic status transition in `submit-quiz-attempt`.  
**Affected frontend files:** None.  
**Affected backend files:** `supabase/functions/start-quiz-attempt/index.ts`, `supabase/functions/submit-quiz-attempt/index.ts`.  
**Affected database objects:** `quiz_attempts`.  
**Affected external services:** None.  
**Dependencies:** None.  
**Acceptance criteria:** Parallel `Promise.all` calls to `start-quiz-attempt` or `submit-quiz-attempt` produce exactly one attempt and one grading side-effect.  
**Verification method:** Concurrent API test.

---

**ID:** `QF-EXAM-005`  
**Title:** Practice Mode State Loss on Refresh, Missing Completed-Attempt View, & Missing Submit Guard  
**Severity:** High  
**Category:** Exam Engine  
**Current status:** VERIFIED  
**Evidence:** `src/pages/QuizTaking.tsx:25-26, 109-127, 391-394` (`practiceAnswered` / `explanations` not hydrated from `savedAnswers`; `handleSubmit` lacks `if (submitting || state.submitted) return`).  
**Current behaviour:** Refreshing in Practice Mode resets checked feedback state; navigating to `/quiz/:id` with a completed attempt does not load historical results; `handleSubmit` lacks an internal double-submit guard.  
**Problem:** Poor resume UX and potential duplicate submit calls.  
**Expected behaviour:** Hydrate `practiceAnswered` from `savedAnswers` in Practice Mode; guard `handleSubmit`; support viewing completed attempt results.  
**Required fix:** Update `QuizTaking.tsx` initialization and `handleSubmit`.  
**Affected frontend files:** `src/pages/QuizTaking.tsx`.  
**Affected backend files:** `start-quiz-attempt` (include `correct_answer`/`explanation` for already-answered questions in `practice` mode).  
**Affected database objects:** `attempt_answers`.  
**Affected external services:** None.  
**Dependencies:** None.  
**Acceptance criteria:** Refreshing in Practice Mode preserves locked/checked feedback; rapid double-submit fires only one request.  
**Verification method:** Manual/E2E browser refresh test.

---

**ID:** `QF-EXAM-006`  
**Title:** Unthrottled `fill_blank` Autosave, Unpersisted Navigation Index, & Missing Save Retry  
**Severity:** Medium  
**Category:** Exam Engine  
**Current status:** VERIFIED  
**Evidence:** `src/pages/QuizTaking.tsx:267-320, 370-380, 708, 830`.  
**Current behaviour:** Every keystroke in `fill_blank` fires `save-attempt-answer`; Next/Prev/Jump navigation doesn't persist `current_index`; `'error'` save status has no retry button or automatic retry.  
**Problem:** Excessive Edge Function invocations, revision conflicts, and potential lost answers on transient network blips.  
**Expected behaviour:** Debounce `fill_blank` autosave (e.g., 400ms), persist `current_index` on navigation, and provide a retry queue/button on save error.  
**Required fix:** Add debounced autosave and retry handler in `QuizTaking.tsx`.  
**Affected frontend files:** `src/pages/QuizTaking.tsx`.  
**Affected backend files:** None.  
**Affected database objects:** `attempt_answers`, `quiz_attempts`.  
**Affected external services:** None.  
**Dependencies:** None.  
**Acceptance criteria:** Typing a 20-char `fill_blank` answer triggers 1–2 debounced saves instead of 20; failed save can be retried.  
**Verification method:** Network tab inspection during `fill_blank` typing and offline/online toggle.

---

### Backend Findings

**ID:** `QF-BE-001`  
**Title:** Crash in `generate-quiz` When `knowledgeUnits` Is Empty and Falling Back to `docChunks`  
**Severity:** High  
**Category:** Backend  
**Current status:** VERIFIED  
**Evidence:** `supabase/functions/generate-quiz/index.ts:163-166, 411-412` (`knowledgeUnits[kuIndex].id` accessed unconditionally even when `knowledgeUnits.length === 0`).  
**Current behaviour:** When a document has `document_chunks` but 0 `knowledge_units`, `generate-quiz` builds the prompt from `docChunks` (L163-166), generates questions, and then throws `TypeError: Cannot read properties of undefined (reading 'id')` at L411-412.  
**Problem:** Direct-from-chunks quiz generation always crashes.  
**Expected behaviour:** Set `knowledge_unit_id: null` and `document_chunk_id: docChunks[chunkIdx]?.id ?? null` when `knowledgeUnits.length === 0`.  
**Required fix:** Guard `knowledgeUnits[kuIndex]?.id ?? null` and link `document_chunk_id` in `generate-quiz/index.ts`.  
**Affected frontend files:** `src/pages/DocumentDetail.tsx`.  
**Affected backend files:** `supabase/functions/generate-quiz/index.ts`.  
**Affected database objects:** `questions`.  
**Affected external services:** None.  
**Dependencies:** `QF-SEC-002`.  
**Acceptance criteria:** Generating a quiz from a document with 0 `knowledge_units` and >=1 `document_chunks` succeeds.  
**Verification method:** Integration test on a chunk-only document.

---

**ID:** `QF-BE-002`  
**Title:** `process-document` Returns HTTP `200` on Error & `evaluate-quiz` Returns `NaN` on Empty Quiz  
**Severity:** High  
**Category:** Backend  
**Current status:** VERIFIED  
**Evidence:** `supabase/functions/process-document/index.ts:542` (`status: 200` in catch block); `supabase/functions/evaluate-quiz/index.ts:172` (`Math.round((score / total) * 100)` with `total === 0`).  
**Current behaviour:** `process-document` masks failures with HTTP 200 and injects fake sample units if AI env vars are missing (L333-405); `evaluate-quiz` divides by zero if a quiz has 0 questions.  
**Problem:** Frontend treats failed operations as successful or renders `NaN%`.  
**Expected behaviour:** Return proper 4xx/5xx HTTP status codes, remove fake sample data, and guard `total > 0`.  
**Required fix:** Fix HTTP status codes in `process-document` (or decommission it per `QF-BE-003`) and guard division by zero in `evaluate-quiz`.  
**Affected frontend files:** `src/pages/DocumentDetail.tsx`, `src/pages/QuizTaking.tsx`.  
**Affected backend files:** `supabase/functions/process-document/index.ts`, `supabase/functions/evaluate-quiz/index.ts`.  
**Affected database objects:** `documents`, `knowledge_units`, `quiz_attempts`.  
**Affected external services:** None.  
**Dependencies:** `QF-BE-003`.  
**Acceptance criteria:** Failures return non-2xx HTTP status; 0-question evaluation returns `0%` or `400`.  
**Verification method:** Unit/integration test of error paths.

---

**ID:** `QF-BE-003`  
**Title:** Legacy / Duplicate Edge Functions (`process-document`, `evaluate-quiz`) With Divergent Grading  
**Severity:** Medium  
**Category:** Backend  
**Current status:** VERIFIED  
**Evidence:** `supabase/functions/process-document/index.ts` vs `analyse-document/index.ts`; `supabase/functions/evaluate-quiz/index.ts:137-143` (substring `.includes()` for `fill_blank`) vs `submit-quiz-attempt/index.ts:137-138` (exact normalized match).  
**Current behaviour:** Two parallel pipelines exist with inconsistent grading rules and storage assumptions.  
**Problem:** Maintenance burden and inconsistent user scores depending on whether fallback path triggers.  
**Expected behaviour:** Unify on `analyse-document` and `submit-quiz-attempt`, and retire `process-document` and `evaluate-quiz` once fallbacks are removed.  
**Required fix:** Remove fallback calls in `DocumentDetail.tsx` and `QuizTaking.tsx`, then deprecate/remove legacy functions.  
**Affected frontend files:** `src/pages/DocumentDetail.tsx`, `src/pages/QuizTaking.tsx`.  
**Affected backend files:** `supabase/functions/process-document/index.ts`, `supabase/functions/evaluate-quiz/index.ts`.  
**Affected database objects:** None.  
**Affected external services:** None.  
**Dependencies:** `QF-EXAM-002`.  
**Acceptance criteria:** Single canonical ingestion and grading pipeline.  
**Verification method:** Code search confirms zero active references to legacy functions.

---

**ID:** `QF-BE-004`  
**Title:** `send-feedback.ts` Lacks DB Persistence & `chat.ts` Ignores `project_id`/`session_id`  
**Severity:** Medium  
**Category:** Backend  
**Current status:** VERIFIED  
**Evidence:** `netlify/functions/send-feedback.ts:300-306` (SMTP only, `user_feedback` table unused); `netlify/functions/chat.ts:45-48` (hardcodes `namespace: 'quiz_forge'`, drops `session_id`).  
**Current behaviour:** Feedback is lost if SMTP fails/isn't configured; chatbot proxy drops session context sent by `ragApi.ts`.  
**Problem:** Data loss for feedback and stateless/untracked RAG sessions.  
**Expected behaviour:** Persist feedback to `public.user_feedback` (or via Edge Function) in addition to email; forward `session_id` if supported by Railway RAG.  
**Required fix:** Update `send-feedback.ts` (or move to Supabase Edge Function) to insert into `user_feedback`; align `chat.ts` payload with `ragApi.ts`.  
**Affected frontend files:** `src/features/feedback/services/feedback.service.ts`, `src/chatbot/services/ragApi.ts`.  
**Affected backend files:** `netlify/functions/send-feedback.ts`, `netlify/functions/chat.ts`.  
**Affected database objects:** `public.user_feedback`.  
**Affected external services:** SMTP, Railway RAG.  
**Dependencies:** None.  
**Acceptance criteria:** Submitting feedback creates a `user_feedback` row even if SMTP is unconfigured.  
**Verification method:** Submit feedback and inspect `user_feedback`.

---

### AI & Document Processing Findings

**ID:** `QF-AI-001`  
**Title:** Four AI Edge Functions Bypass `_shared/ai.ts` (No Timeouts, Retries, or Default Model)  
**Severity:** High  
**Category:** AI/RAG  
**Current status:** VERIFIED  
**Evidence:** `supabase/functions/generate-quiz/index.ts`, `generate-topic-quiz/index.ts`, `explain-question/index.ts`, `process-document/index.ts` use raw `fetch()` without `AbortController`, whereas `_shared/ai.ts` implements `25000ms` timeout and exponential backoff retries.  
**Current behaviour:** Hung LLM, SerpAPI, or Firecrawl requests can hang until the Deno Edge Function hits platform timeout without clean error handling or retries on 429/5xx.  
**Problem:** Poor reliability under AI provider rate limits or latency spikes.  
**Expected behaviour:** All AI Edge Functions use `_shared/ai.ts` (`callAiJson`) and enforce `AbortController` timeouts on SerpAPI/Firecrawl fetches.  
**Required fix:** Refactor `generate-quiz`, `generate-topic-quiz`, and `explain-question` to use `_shared/ai.ts` and add timeouts to external search/scrape calls.  
**Affected frontend files:** None.  
**Affected backend files:** `supabase/functions/_shared/ai.ts`, `generate-quiz/index.ts`, `generate-topic-quiz/index.ts`, `explain-question/index.ts`.  
**Affected database objects:** None.  
**Affected external services:** AI Gateway, SerpAPI, Firecrawl.  
**Dependencies:** None.  
**Acceptance criteria:** All AI/scrape HTTP calls have explicit timeouts and structured retry/error responses.  
**Verification method:** Mock slow/429 upstream responses in Deno tests.

---

**ID:** `QF-AI-002`  
**Title:** Inaccurate Source Chunk Attribution in `analyse-document` and `generate-topic-quiz`  
**Severity:** Medium  
**Category:** AI/RAG  
**Current status:** VERIFIED  
**Evidence:** `supabase/functions/analyse-document/index.ts:149-152` (`firstChunkId = chunks[0]?.id`); `supabase/functions/generate-topic-quiz/index.ts:645, 657` (`selectedChunks[i % selectedChunks.length]`).  
**Current behaviour:** Every `knowledge_unit` is linked to chunk 0; topic-quiz questions are linked to chunks round-robin by index rather than actual source chunk used.  
**Problem:** Citations and source traceability can point to the wrong page/chunk.  
**Expected behaviour:** Prompt LLM to return `chunk_index` (or match `evidence_quote` against `chunks` text) and map to the real `document_chunks.id` / `scraped_chunks.id`.  
**Required fix:** Include `chunk_index` in AI JSON schema and resolve actual chunk IDs on insert.  
**Affected frontend files:** `src/pages/DocumentDetail.tsx`, `src/components/quiz/QuizSources.tsx`.  
**Affected backend files:** `supabase/functions/analyse-document/index.ts`, `supabase/functions/generate-topic-quiz/index.ts`.  
**Affected database objects:** `knowledge_units.chunk_id`, `questions.source_chunk_id`.  
**Affected external services:** AI Gateway.  
**Dependencies:** None.  
**Acceptance criteria:** Extracted `knowledge_units` and generated `questions` reference the actual source chunk ID.  
**Verification method:** Verify `chunk_id` matches the chunk containing `evidence_quote`.

---

**ID:** `QF-AI-003`  
**Title:** Scanned PDF OCR Overwrites >10 Pages, Manual Edit Drops Page Boundaries, & DOCX Unsupported  
**Severity:** Medium  
**Category:** Document Processing  
**Current status:** VERIFIED  
**Evidence:** `src/lib/documentIngestion.ts:376` (`extractedPages.splice(0, extractedPages.length, ...ocr.pages)`), `documentIngestion.ts:410` (DOCX unsupported); `src/pages/Upload.tsx:150` (flattens `pages` to `[{ pageNumber: 1 }]`).  
**Current behaviour:** Scanned PDFs >10 pages silently lose pages 11+ (or mixed text+scan pages); editing extracted text collapses all page numbers to `1`; `.docx` files fail despite DB enum support.  
**Problem:** Silent data loss on large scanned PDFs and inaccurate page metadata.  
**Expected behaviour:** Warn user when scanned PDF exceeds 10-page OCR cap (or merge only scanned pages), preserve page markers on edit if possible, and either support `.docx` (e.g., `mammoth`) or remove `'docx'` from UI/docs.  
**Required fix:** Fix `extractedPages` merge logic in `documentIngestion.ts` and clarify/implement `.docx` support.  
**Affected frontend files:** `src/lib/documentIngestion.ts`, `src/pages/Upload.tsx`.  
**Affected backend files:** None.  
**Affected database objects:** `documents`, `document_chunks`.  
**Affected external services:** `ocr-extract`.  
**Dependencies:** None.  
**Acceptance criteria:** Mixed/large PDFs do not silently discard extracted text pages; user is informed of 10-page OCR limit.  
**Verification method:** Unit test in `src/test/document-ingestion.test.ts`.

---

### Database Findings

**ID:** `QF-DB-001`  
**Title:** `create_document_with_chunks` RPC Fails Due to Missing `INSERT` RLS Policy on `document_jobs`  
**Severity:** Critical  
**Category:** Database  
**Current status:** VERIFIED  
**Evidence:** `supabase/migrations/20261219000002_text_first_documents_and_chunks.sql` (`document_jobs` has RLS enabled with `SELECT` only; `create_document_with_chunks` is `SECURITY INVOKER` and inserts into `document_jobs`).  
**Current behaviour:** Calling `create_document_with_chunks` from `Upload.tsx` / `documentIngestion.ts:451` as an authenticated user violates RLS on `document_jobs`.  
**Problem:** Document upload/creation fails end-to-end when `20261219000002` is applied.  
**Expected behaviour:** `create_document_with_chunks` succeeds for the authenticated owner.  
**Required fix:** Add `INSERT` RLS policy on `document_jobs` (`WITH CHECK (auth.uid() = user_id)`) or convert `create_document_with_chunks` to `SECURITY DEFINER` with `auth.uid()` enforcement.  
**Affected frontend files:** `src/lib/documentIngestion.ts`, `src/pages/Upload.tsx`.  
**Affected backend files:** None.  
**Affected database objects:** `public.document_jobs`, `public.create_document_with_chunks`.  
**Affected external services:** None.  
**Dependencies:** None.  
**Acceptance criteria:** Authenticated user can upload a document via `create_document_with_chunks` without RLS error `42501`.  
**Verification method:** Integration test calling `supabase.rpc('create_document_with_chunks', ...)`.

---

**ID:** `QF-DB-002`  
**Title:** Schema Drift Across `supabase/migrations/`, `types.ts`, and `src/types/database.ts`  
**Severity:** High  
**Category:** Database  
**Current status:** VERIFIED  
**Evidence:** `src/integrations/supabase/types.ts` contains 10 extra tables (`agents`, `crops`, `exams`, `messages`, `paper_answers`, `paper_attempts`, `paper_questions`, `papers`, `plant_analysis`, `users`) + `publish_paper` not in `supabase/migrations/`; `src/types/database.ts` is missing 5 tables (`document_jobs`, `attempt_answers`, `question_bookmarks`, `user_feedback`, `support_queries`) and 15+ columns from `20261219*`.  
**Current behaviour:** Generated `types.ts` reflects tables from another/older project; manual `database.ts` is stale.  
**Problem:** TypeScript types do not accurately represent the database schema, masking bugs.  
**Expected behaviour:** Regenerate `src/integrations/supabase/types.ts` from the live `lrkpfyzzvuwesismnmgw` schema and update/derive `src/types/database.ts` from it.  
**Required fix:** Run `supabase gen types typescript` against `lrkpfyzzvuwesismnmgw` and sync `src/types/database.ts`.  
**Affected frontend files:** `src/integrations/supabase/types.ts`, `src/types/database.ts`.  
**Affected backend files:** None.  
**Affected database objects:** All tables.  
**Affected external services:** Supabase CLI.  
**Dependencies:** `QF-DB-003`.  
**Acceptance criteria:** `types.ts` and `database.ts` match `supabase/migrations/` 1:1.  
**Verification method:** Diff `types.ts` tables against `supabase/migrations/`.

---

**ID:** `QF-DB-003`  
**Title:** Remote Supabase Schema, Applied Migrations, & Advisors Unverified  
**Severity:** High  
**Category:** Database  
**Current status:** UNVERIFIED  
**Evidence:** `supabase_mcp` (`list_tables`, `list_migrations`, `list_edge_functions`, `get_advisors`) returned `MCP error -32600: You do not have permission to perform this action`.  
**Current behaviour:** Cannot confirm whether `20261219*` migrations and all 12 Edge Functions are actually deployed to `lrkpfyzzvuwesismnmgw`.  
**Problem:** Local migrations/functions may differ from production.  
**Expected behaviour:** Re-authenticate Supabase MCP or verify via `supabase db diff` / Supabase Dashboard before deployment.  
**Required fix:** Run read-only schema & migration check against `lrkpfyzzvuwesismnmgw` once authorized.  
**Affected frontend files:** None.  
**Affected backend files:** All Edge Functions.  
**Affected database objects:** All remote tables/policies.  
**Affected external services:** Supabase `lrkpfyzzvuwesismnmgw`.  
**Dependencies:** None.  
**Acceptance criteria:** Confirmed parity between `supabase/migrations/` and remote `schema_migrations`.  
**Verification method:** `supabase migration list` / `supabase_mcp.list_migrations`.

---

**ID:** `QF-DB-004`  
**Title:** Missing FK/Query Indexes, Audit Timestamps, & Orphaned Topic Questions on Quiz Delete  
**Severity:** Medium  
**Category:** Database  
**Current status:** VERIFIED  
**Evidence:** `supabase/migrations/` lacks indexes on 14+ FK/RLS columns (e.g., `knowledge_units(document_id)`, `questions(knowledge_unit_id)`, `quiz_questions(question_id)`, `document_jobs(status, next_attempt_at)`); deleting a topic `quiz` leaves `questions` rows orphaned (`knowledge_unit_id IS NULL`, `source_chunk_id SET NULL`).  
**Current behaviour:** Sequential scans on RLS/join queries and orphaned `questions` rows after quiz deletion.  
**Problem:** Degrades query performance as data grows and leaks storage.  
**Expected behaviour:** Add missing indexes, `updated_at` triggers where mutable, and cleanup trigger/cascade for topic-quiz questions.  
**Required fix:** Create a new migration adding indexes, `updated_at` columns, and orphan cleanup.  
**Affected frontend files:** None.  
**Affected backend files:** None.  
**Affected database objects:** `knowledge_units`, `questions`, `quiz_questions`, `quizzes`, `quiz_attempts`, `document_jobs`, `attempt_answers`, `spaced_repetition_cards`, `question_bookmarks`, `scraped_sources`.  
**Affected external services:** None.  
**Dependencies:** None.  
**Acceptance criteria:** `EXPLAIN ANALYZE` shows index usage on RLS/FK lookups; deleting a topic quiz cleans up unreferenced topic questions.  
**Verification method:** SQL migration + `EXPLAIN` check.

---

### Frontend Findings

**ID:** `QF-FE-001`  
**Title:** Silent Supabase Query Error Swallowing in `useDashboardData`, `QuizList`, `Review`, & `Settings`  
**Severity:** High  
**Category:** Frontend  
**Current status:** VERIFIED  
**Evidence:** `src/hooks/useDashboardData.ts:74-119`, `src/pages/QuizList.tsx:59-61`, `src/pages/Review.tsx:71-73`, `src/pages/Settings.tsx:38-45`.  
**Current behaviour:** Query failures are either ignored (`useDashboardData` never checks `res.error`) or logged to console only, rendering `0` stats, "All caught up!", or blank profile fields. In `Settings.tsx`, saving after a failed load can overwrite existing profile settings.  
**Problem:** Misleading UI and potential data loss in `Settings.tsx`.  
**Expected behaviour:** Surface explicit error banners with Retry buttons and disable `Settings` save if initial profile load failed.  
**Required fix:** Check `{ data, error }` on every Supabase query and render proper error states.  
**Affected frontend files:** `src/hooks/useDashboardData.ts`, `src/pages/Dashboard.tsx`, `src/pages/Analytics.tsx`, `src/pages/QuizList.tsx`, `src/pages/Review.tsx`, `src/pages/Settings.tsx`.  
**Affected backend files:** None.  
**Affected database objects:** None.  
**Affected external services:** None.  
**Dependencies:** None.  
**Acceptance criteria:** Simulated network/DB failure shows an error alert and Retry button instead of empty/zero states.  
**Verification method:** Unit test with mocked failing Supabase client.

---

**ID:** `QF-FE-002`  
**Title:** Broken Internal Links (`/features`, `/faq`), Mocked Newsletter Forms, & Unused `QuizModeSelector`  
**Severity:** Medium  
**Category:** Frontend  
**Current status:** VERIFIED  
**Evidence:** `/features` in `GatePracticeQuizzes.tsx:225`, `Jee/Neet/UpscPracticeQuizzes.tsx:228`; `/faq` in `Support.tsx:229`, `Feedback.tsx:77`; mocked newsletters in `BlogIndex.tsx:402-418`, `BlogPostDetail.tsx:166-173`; mock box in `QuizLandingPage.tsx:180-188`; unused `src/components/quiz/QuizModeSelector.tsx`.  
**Current behaviour:** Links route to 404; newsletter forms pretend to subscribe or do nothing; landing page shows `📊` placeholder box.  
**Problem:** Dead links and deceptive/incomplete UI.  
**Expected behaviour:** Point links to valid routes (`/#faq` or `/`, `/topic-practice`), connect or remove newsletter forms, replace mock box, and either use or delete `QuizModeSelector.tsx`.  
**Required fix:** Update links and clean up mocked/unused UI.  
**Affected frontend files:** `GatePracticeQuizzes.tsx`, `JeePracticeQuizzes.tsx`, `NeetPracticeQuizzes.tsx`, `UpscPracticeQuizzes.tsx`, `Support.tsx`, `Feedback.tsx`, `BlogIndex.tsx`, `BlogPostDetail.tsx`, `QuizLandingPage.tsx`, `QuizModeSelector.tsx`.  
**Affected backend files:** None.  
**Affected database objects:** Optional `newsletter_subscribers`.  
**Affected external services:** None.  
**Dependencies:** None.  
**Acceptance criteria:** Zero 404 links; zero no-op forms.  
**Verification method:** Route crawl & UI interaction test.

---

**ID:** `QF-FE-003`  
**Title:** Client-Side Auth Guard Flash, Lost Topic Query Param, & Inconsistent OAuth/Chatbot Routes  
**Severity:** Medium  
**Category:** Frontend  
**Current status:** VERIFIED  
**Evidence:** `useEffect` auth redirects in 9 pages; `Dashboard.tsx:309-317` → `/topic-practice` without `?topic=`; `Auth.tsx:48` (`redirectTo: /dashboard`) vs `useAuth.tsx:69` (`/`) vs `Auth.tsx:87` (`/auth/callback`); `detectNavigation.ts:18-37` routes chatbot CTAs to `/auth`; `NotFound.tsx:23` & `FeedbackForm.tsx:166` use full page reload.  
**Current behaviour:** Protected pages briefly render before redirecting; clicking a weak topic on Dashboard doesn't prefill Topic Practice; signed-in chatbot CTAs send users to `/auth`.  
**Problem:** Janky UX and broken deep-linking.  
**Expected behaviour:** Centralize `<ProtectedRoute />`, pass/read `?topic=` on `/topic-practice`, unify auth redirects on `/auth/callback`, and make chatbot navigation auth-aware.  
**Required fix:** Implement `<ProtectedRoute />`, `useSearchParams()` in `TopicPractice.tsx`, and unify redirect URLs.  
**Affected frontend files:** `src/App.tsx`, `src/pages/Dashboard.tsx`, `src/pages/TopicPractice.tsx`, `src/pages/Auth.tsx`, `src/hooks/useAuth.tsx`, `src/chatbot/utils/detectNavigation.ts`, `src/pages/NotFound.tsx`, `src/features/feedback/components/FeedbackForm.tsx`.  
**Affected backend files:** None.  
**Affected database objects:** None.  
**Affected external services:** Google OAuth / Supabase Auth.  
**Dependencies:** None.  
**Acceptance criteria:** Unauthenticated visits to `/dashboard` never flash dashboard layout; weak-topic click prefills `/topic-practice`.  
**Verification method:** Browser navigation tests.

---

### DevOps & Testing Findings

**ID:** `QF-DEVOPS-001`  
**Title:** Failing ESLint Gate (59 Errors, 16 Warnings) Across Deno Functions & Frontend  
**Severity:** High  
**Category:** Infrastructure  
**Current status:** VERIFIED  
**Evidence:** `npm run lint` exited with code `1` (59 errors, 16 warnings), including `@typescript-eslint/ban-ts-comment` on all `supabase/functions/*`, `@typescript-eslint/no-explicit-any` in `QuizTaking.tsx`, `Review.tsx`, `Settings.tsx`, `DocumentDetail.tsx`, `netlify/functions/*`, `chatbot/*`, `SEO.tsx`.  
**Current behaviour:** `npm run lint` fails on clean checkout.  
**Problem:** Blocks CI quality gates and hides real hook dependency bugs (e.g., `react-hooks/exhaustive-deps` in `QuizTaking.tsx`).  
**Expected behaviour:** `eslint.config.js` ignores `supabase/functions` (which use Deno) and all `src/` + `netlify/` lint errors are fixed.  
**Required fix:** Update `eslint.config.js` ignores/overrides for Deno and fix `no-explicit-any`, `no-control-regex`, `exhaustive-deps`, and `no-require-imports` errors.  
**Affected frontend files:** `eslint.config.js`, `tailwind.config.ts`, `src/pages/{QuizTaking,Review,Settings,DocumentDetail}.tsx`, `src/chatbot/*`, `src/components/SEO.tsx`, `src/seo/urlUtils.ts`.  
**Affected backend files:** `netlify/functions/{chat,send-feedback}.ts`.  
**Affected database objects:** None.  
**Affected external services:** None.  
**Dependencies:** None.  
**Acceptance criteria:** `npm run lint` exits with code `0` and 0 errors.  
**Verification method:** Run `npm run lint`.

---

**ID:** `QF-DEVOPS-002`  
**Title:** Missing CI/CD Pipeline & Google Analytics Env Var Name Mismatch  
**Severity:** Medium  
**Category:** Infrastructure  
**Current status:** VERIFIED  
**Evidence:** No `.github/` directory; `index.html:280,291` uses `%VITE_GA_ID%`, `src/lib/analytics.ts:1` uses `VITE_GA_ID`, `.env.example:17` documents `VITE_GA_MEASUREMENT_ID`.  
**Current behaviour:** No automated PR/build checks; Vite warns `%VITE_GA_ID% is not defined` because `.env.example` uses `VITE_GA_MEASUREMENT_ID`.  
**Problem:** Regressions can reach production; GA4 initialization may use wrong/missing measurement ID.  
**Expected behaviour:** Add GitHub Actions CI (`tsc`, `eslint`, `vitest`, `vite build`) and standardize on `VITE_GA_ID`.  
**Required fix:** Create `.github/workflows/ci.yml` and align `.env.example` with `VITE_GA_ID`.  
**Affected frontend files:** `.env.example`, `index.html`, `src/lib/analytics.ts`.  
**Affected backend files:** None.  
**Affected database objects:** None.  
**Affected external services:** Google Analytics 4, GitHub Actions.  
**Dependencies:** `QF-DEVOPS-001`.  
**Acceptance criteria:** CI runs on every push/PR; `vite` build emits no `%VITE_GA_ID%` warning when `.env` is configured.  
**Verification method:** CI run + `npm run build`.

---

**ID:** `QF-TEST-001`  
**Title:** Critical Lack of Automated Test Coverage (Auth, Exam Engine, SM-2, Edge Functions, RLS)  
**Severity:** High  
**Category:** Testing  
**Current status:** VERIFIED  
**Evidence:** `npm test` runs only 3 files (`example.test.ts`, `document-extraction.test.ts`, `document-ingestion.test.ts` — 16 tests total).  
**Current behaviour:** Zero automated tests cover `QuizTaking`, `QuizTimer`, `Review`, `useAuth`, Edge Functions, or database RLS policies.  
**Problem:** High regression risk on core exam and security logic.  
**Expected behaviour:** Comprehensive unit, integration, and E2E test suites covering exam lifecycle, timer/auto-submit, RLS isolation, and Edge Function auth/grading.  
**Required fix:** Add Vitest suites for `QuizTaking`/`QuizTimer`/`useDashboardData`, Deno tests for Edge Functions, and Playwright E2E for critical flows.  
**Affected frontend files:** `src/test/*`.  
**Affected backend files:** `supabase/functions/*`.  
**Affected database objects:** RLS policies.  
**Affected external services:** None.  
**Dependencies:** `QF-EXAM-001`, `QF-DB-001`.  
**Acceptance criteria:** Automated tests verify auth isolation, exam timer auto-submit, grading, and SM-2 scheduling.  
**Verification method:** `npm test` + `deno test` + E2E suite pass.

---

## 13. Prioritised Implementation Roadmap

- **P0 — Critical Security, Data Integrity & Core Blockers:**
  1. `QF-SEC-006` — Remove `client_secret_*.json` & binaries from repo root; update `.gitignore`.
  2. `QF-SEC-001`, `QF-SEC-002` — Enforce `requireAuth(req)` + ownership in `explain-question` and `generate-quiz`.
  3. `QF-DB-001`, `QF-SEC-003`, `QF-SEC-004` — Fix `document_jobs` INSERT RLS for `create_document_with_chunks`; lock down `quiz_attempts` UPDATE and `questions` INSERT RLS.
  4. `QF-EXAM-001`, `QF-EXAM-002` — Fix `QuizTaking.tsx` broken auto-submit & `QuizTimer` deadline sync; remove `questions(*)` client fallback leak.
- **P1 — Core Functionality & Missing End-to-End Workflows:**
  1. `QF-BE-001` — Fix `generate-quiz` crash when `knowledgeUnits` is empty.
  2. `QF-EXAM-003`, `QF-EXAM-004`, `QF-EXAM-005` — Fix `ExamAnalysis` `correct_answer` merge, add atomic attempt locking/submission, restore Practice Mode state.
  3. `QF-FE-001`, `QF-BE-002` — Surface query errors in `useDashboardData`, `QuizList`, `Review`, `Settings`; fix `process-document` HTTP 200 error masking & `evaluate-quiz` `NaN`.
- **P2 — Database Completeness, Architecture & Reliability:**
  1. `QF-DB-003`, `QF-DB-002`, `QF-DB-004` — Verify remote `lrkpfyzzvuwesismnmgw` schema, sync `types.ts` & `database.ts`, add 14+ indexes & `WITH CHECK` policies (`QF-SEC-007`).
  2. `QF-AI-001`, `QF-AI-002`, `QF-AI-003`, `QF-SEC-005`, `QF-SEC-008`, `QF-BE-003`, `QF-BE-004` — Standardize `_shared/ai.ts` & `_shared/cors.ts`, add rate limits/timeouts, fix chunk attribution & OCR 10-page handling, persist feedback to `user_feedback`, retire legacy functions.
- **P3 — Performance, Maintainability & Testing:**
  1. `QF-DEVOPS-001` — Fix all 59 ESLint errors.
  2. `QF-FE-002`, `QF-FE-003` — Fix broken `/features` & `/faq` links, mocked newsletters, `<ProtectedRoute />`, `?topic=` param, and chatbot auth routing.
  3. `QF-TEST-001` — Add unit, Edge Function, RLS, and E2E tests.
- **P4 — Operational Polish & CI/CD:**
  1. `QF-DEVOPS-002` — Add GitHub Actions CI/CD, align `VITE_GA_ID`, and configure production monitoring/alerting.

---

## 14. Final Production Readiness Checklist

- [x] All P0 & P1 code, migration, and frontend findings resolved locally (`QF-SEC-001`..`008`, `QF-EXAM-001`..`006`, `QF-BE-001`..`004`, `QF-AI-001`..`003`, `QF-DB-001`, `QF-DB-004`, `QF-FE-001`..`003`, `QF-DEVOPS-001`..`002`, `QF-TEST-001`).
- [x] Remote Supabase schema (`lrkpfyzzvuwesismnmgw`), migrations (`20261225000001_security_rls_indexes_and_newsletter`, `20261226000001_office_formats_and_generation_metadata`), `types.ts`, and all 10 active Edge Functions deployed and verified against `lrkpfyzzvuwesismnmgw`.
- [x] Office Open XML extraction (`DOCX`, `PPTX`, `XLSX`) implemented (`src/lib/officeExtraction.ts`) and wired into `Upload.tsx` + `documentIngestion.ts`.
- [x] Multi-model AI fallback (`AI_MODELS`) implemented in `supabase/functions/_shared/ai.ts` and deployed in `generate-quiz` v2 with full generation settings and inline question preview/editor in `DocumentDetail.tsx`.
- [x] RAG transitioned to Coming Soon (`/rag`, `RagComingSoon.tsx`) with unfinished RAG chat disabled in `Layout.tsx`.
- [x] Final engineering report generated at `REPORT.md`.
- [x] `requireAuth` enforced on every protected Edge Function (`explain-question`, `generate-quiz`, `start-quiz-attempt`, `save-attempt-answer`, `submit-quiz-attempt`, `analyse-document`, `ocr-extract`, `review-card`, `generate-topic-quiz`).
- [x] RLS hardened in `supabase/migrations/20261225000001_security_rls_indexes_and_newsletter.sql` (`document_jobs` INSERT, `quiz_attempts` column protection trigger, `questions` `owner_user_id` check, `WITH CHECK` on all `UPDATE` policies, `quiz_attempts_one_active_uidx` partial unique index, 15 FK/RLS indexes).
- [x] Exam mode hardened: `questions(*)` client fallback removed from `QuizTaking.tsx`; `QuizTimer` synced to server `deadline_at` & `server_now`; `handleTimeUp` ref-fixed; `ExamAnalysis` receives `correct_answer`.
- [x] `npm run lint` (0 errors), `npx tsc --noEmit`, `npm test` (6 files / 21 tests), and `npm run build` all pass.
- [x] CI/CD workflow added at `.github/workflows/ci.yml`.
- [x] Credential file (`client_secret_*.json`) and CLI binaries (`supabase.exe`, `supabase.tar.gz`) removed from repository root and added to `.gitignore`.

---

## 15. Analytics, Quiz Sharing & Admin Dashboard Fixes (2026-12-26)

| ID | Category | Issue Identified | Resolution Implemented & Verified |
| :--- | :--- | :--- | :--- |
| `QF-ANL-001` | Analytics / Schema | `quiz_attempts` lacked `duration_seconds` and `share_link_id`; `attempt_answers` lacked `time_spent_seconds`; `quizzes` lacked `subject` and `is_template`; historical question versions were not frozen per attempt. | Added columns & `attempt_question_snapshots` in migration `20261226000004_analytics_sharing_admin.sql` (including backfill for existing graded attempts); persisted timing & snapshots in `start-quiz-attempt` v3, `save-attempt-answer` v3, and `submit-quiz-attempt` v3. |
| `QF-ANL-002` | Edge Function Bug | `start-quiz-attempt` previously referenced `sanitizedQuestions.length` before its initialization (TDZ risk) and did not load `attempt_question_snapshots` when reopening historical completed attempts. | Fixed ordering using `qqRows.length` and added snapshot-based historical read path in `supabase/functions/start-quiz-attempt/index.ts`. |
| `QF-SHR-001` | Database RLS | `public.quizzes` SELECT RLS only permitted `auth.uid() = user_id`, blocking shared-quiz participants from loading quiz titles/subjects in `/analytics` and `/analytics/attempt/:attemptId`. | Applied migration `20261226000005_allow_participant_quiz_metadata_select.sql` allowing participants with a matching `quiz_attempts` row to view attended quiz metadata. |
| `QF-SHR-002` | Sharing & Auth Flow | No shareable quiz links or `/share/:shareToken` flow existed; `?next=` redirect query was dropped across signup and Google OAuth, and `QuizTaking` needed share setting enforcement (`resultsHidden`). | Deployed `quiz-share` v1; created `QuizShareModal.tsx` and `SharedQuizLanding.tsx`; updated `Auth.tsx` & `AuthCallback.tsx` (`?next=`, `/share/` safe prefix, `track_signup`); updated `QuizTaking.tsx` and `AttemptDetail.tsx`. |
| `QF-ADM-001` | Security & Telemetry | No password-only `/admin` dashboard, credential hashing, HTTP-only session cookies, CSRF protection, rate limiting, audit logs, or AI request vs provider-attempt separation existed. | Added `admin_credentials`, `admin_sessions`, `admin_login_attempts`, `admin_audit_logs`, `ai_generation_requests`, `ai_usage_logs` (with `REVOKE ALL` from `PUBLIC, anon, authenticated`); deployed `admin-api` v1 (`@noble/hashes` Argon2id, `qf_admin_session` cookie, CSRF, lockout/rate limit); added same-origin `/api/admin/*` proxy (`netlify/functions/admin-proxy.ts` + Vite proxy) and 10 `/admin/*` pages. |
| `QF-TYP-001` | Types & Lint | `src/integrations/supabase/types.ts` lacked newly migrated tables/columns, and `QuizTaking.tsx` had a `react-hooks/exhaustive-deps` warning for `shareToken`. | Regenerated `src/integrations/supabase/types.ts` from live schema `lrkpfyzzvuwesismnmgw` and added `shareToken` to dependencies in `QuizTaking.tsx`. |

---

## 16. Production Readiness, Notification Sanitization & Release Hardening Fixes (2026-12-26)

| Issue ID | Module / Page | Description | Severity | Root Cause | Fix Implemented | Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `QF-REL-001` | `quiz-share` / `QuizShareModal.tsx` | Clicking **Share** on `Quiz: Block-Chain-notes` failed with toast `Share error: Edge Function returned a non-2xx status code` and rendered an empty dialog. | Critical | Tables created in `20261226000004` (`quiz_share_links`, `quiz_share_events`, `attempt_question_snapshots`, `ai_generation_requests`, `ai_usage_logs`, `admin_*`) lacked SQL `SELECT/INSERT/UPDATE/DELETE` `GRANT`s for `service_role`, causing PostgreSQL `42501 permission denied`; additionally `supabase.functions.invoke` wrapped HTTP errors as generic `FunctionsHttpError` and `QuizShareModal` lacked an inline error retry panel. | Applied migration `20261226000006_grant_service_role_on_new_tables.sql` to `lrkpfyzzvuwesismnmgw` (verifying `service_role` DML grants while preserving `REVOKE ALL` on `admin_*` for `PUBLIC, anon, authenticated`), deployed `quiz-share` v2, wired `invokeEdgeFunction` + `normalizeError`, and added an inline **Try Again** error view in `QuizShareModal.tsx`. | **Verified** (`role_table_grants` SQL check, Vitest `production-hardening.test.tsx`, `quiz-share` v2 live) |
| `QF-REL-002` | User Notifications & Error Normalization | Raw `error.message`, `Edge Function returned a non-2xx status code`, provider names, `PostgreSQL`/`S3` references, and GA4 `error_message` leaks appeared across user pages. | High | Pages invoked `supabase.functions.invoke` directly and passed raw exceptions to `useToast()`, `trackError()`, and copy blocks (`Index.tsx`, `Upload.tsx`, `DocumentDetail.tsx`, `TopicPractice.tsx`, `Auth.tsx`, `Support.tsx`, `QuizTaking.tsx`, `QuizList.tsx`, `Review.tsx`, `Settings.tsx`, `useDashboardData.ts`, `AttemptDetail.tsx`, `ExamAnalysis.tsx`). | Created centralized [logger.ts](file:///d:/study-spark/src/lib/logger.ts), [errorNormalizer.ts](file:///d:/study-spark/src/lib/errorNormalizer.ts), [notify.ts](file:///d:/study-spark/src/lib/notify.ts), [edgeClient.ts](file:///d:/study-spark/src/lib/edgeClient.ts), and Edge [_shared/logger.ts](file:///d:/study-spark/supabase/functions/_shared/logger.ts); scrubbed user copy (`Index.tsx`, `Upload.tsx`, `DocumentDetail.tsx`, `Support.tsx`, `FeedbackForm.tsx`); sanitized `trackError()` in `analytics.ts` and `generate-topic-quiz/index.ts`. | **Verified** (`production-hardening.test.tsx`, `tsc`, `eslint`, `vite build`) |
| `QF-REL-003` | `QuizList.tsx` / `useDashboardData.ts` | After participant RLS (`20261226000005`) allowed participants to view metadata for attended shared quizzes, `QuizList.tsx` queried `quizzes` without `.eq('user_id', user.id)`. | Medium | Shared quizzes attended by a user would appear in **My Quizzes**, where Share/Delete are owner-only operations. | Scoped `QuizList.tsx` query to `.eq('user_id', user.id)` while keeping `useDashboardData.ts` able to resolve attended quiz metadata for `/analytics`. | **Verified** (`tsc`, `eslint`, `vite build`) |
| `QF-REL-004` | Codebase & Dependency Cleanup | Dormant RAG chatbot directories (`src/chatbot/`, `src/features/chatbot/`, `netlify/functions/chat.ts`), duplicate `<Sonner />` toast system, 32 unused shadcn UI files, stray root artifacts (`EDGE_FUNCTIONS_READY.txt`, `release.json`, `vite.config.ts.timestamp-*`, `src/App.css`, `NavLink.tsx`), and 28 unused npm packages remained in the repo. | Medium | Leftover scaffolding and retired RAG feature assets increased maintenance and build surface. | Verified zero external imports for each target, deleted genuinely dead files/directories, unified notifications on `<Toaster />` + `notify.ts`, uninstalled unused npm packages cleanly (`34` packages removed from lockfile), and kept active tests/migrations/extractor intact. | **Verified** (`tsc`, `eslint`, `npm test`, `npm run build`) |
| `QF-REL-005` | SEO, Security Headers & Route Guarding | `robots.txt` did not disallow `/analytics`, `/review`, `/settings`, `/share/`, and `netlify.toml` lacked security and `X-Robots-Tag` headers on `/admin/*` & `/share/*`. | Medium | Crawlers could inspect private/shared routes and responses lacked baseline hardening headers. | Updated [robots.txt](file:///d:/study-spark/public/robots.txt) and [netlify.toml](file:///d:/study-spark/netlify.toml) (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Robots-Tag`, `Cache-Control: no-store` for `/admin/*`). | **Verified** (`vite build` + sitemap compilation) |
