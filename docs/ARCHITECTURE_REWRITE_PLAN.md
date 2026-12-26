# QuizForge (Study Spark) — Full Architecture & Rewrite Plan

> **Target Supabase Project**: `lrkpfyzzvuwesismnmgw` (`https://lrkpfyzzvuwesismnmgw.supabase.co`)
> **Core Mandate**: Rewrite the UI and Database cleanly, eliminate S3/Storage PDF bloat via **Zero-Storage Text-First Ingestion**, fix all half-built internal workflows, and deliver a cohesive, production-grade AI study & exam-prep platform.

---

## 0. Immediate Fixes (Auth, Google OAuth & MCP)

### 0.1 Why Google Sign-In Fails (`Error 400: redirect_uri_mismatch`)
In your screenshot, Google OAuth returns `Error 400: redirect_uri_mismatch` for `https://lrkpfyzzvuwesismnmgw.supabase.co/auth/v1/callback`.

**Checklist to resolve in 2 minutes:**
1. **Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID**:
   - Under **Authorized JavaScript origins**, add:
     - `http://localhost:5173`
     - `https://quizforge.in` (and your Netlify preview/production URL if different)
   - Under **Authorized redirect URIs**, add:
     - `https://lrkpfyzzvuwesismnmgw.supabase.co/auth/v1/callback`
   - *(Remove or keep old project callbacks only if still needed; the new project callback MUST be listed.)*
2. **Supabase Dashboard (`lrkpfyzzvuwesismnmgw`) → Authentication → Providers → Google**:
   - Enable Google provider and paste the **Client ID** and **Client Secret** from Google Cloud Console.
3. **Supabase Dashboard → Authentication → URL Configuration**:
   - **Site URL**: `https://quizforge.in` (or `http://localhost:5173` while testing locally)
   - **Redirect URLs**:
     - `http://localhost:5173/**`
     - `http://localhost:8888/**`
     - `https://quizforge.in/**`
     - `https://*.netlify.app/**`
4. **Netlify & Local `.env`**:
   - Ensure `VITE_SUPABASE_URL="https://lrkpfyzzvuwesismnmgw.supabase.co"`
   - Ensure `VITE_SUPABASE_ANON_KEY` is the **Publishable (`sb_publishable_...`)** or **anon public** key (never `sb_secret_...` or `service_role`).

### 0.2 Supabase MCP Configuration
`C:\Users\prasa\.gemini\antigravity\mcp_config.json` has been updated from the old `project_ref` to `lrkpfyzzvuwesismnmgw`.
- Restart Antigravity (or click **Manage MCP Servers → Refresh / Authenticate**) to complete the Supabase OAuth flow for `lrkpfyzzvuwesismnmgw`.

---

## 1. Audit of Current Codebase: Gaps, Half-Built Features & Tech Debt

| Area | Current Issue / Half-Built State | Impact |
| :--- | :--- | :--- |
| **PDF Storage & Ingestion** (`Upload.tsx`, `process-document`) | Uploads raw PDF/DOC/image binaries to Supabase Storage (`documents` bucket) and leaves them stored forever. | **Bucket quota lockouts** (previous project locked due to full S3 storage), slow server downloads, brittle regex PDF text extraction in Deno. |
| **Document Fallback** (`DocumentDetail.tsx`) | When `process-document` fails, frontend inserts fake placeholder data (`"Key Concept 1"`, `"Term 1"`, `"Important fact from the document"`). | Users get meaningless quizzes generated from placeholder strings. |
| **Attempt Resume** (`useDashboardData.ts`, `QuizTaking.tsx`) | `useDashboardData` queries `lastIncompleteAttempt`, and `Dashboard.tsx` links to `/quiz/:id`, **but `QuizTaking.tsx` never loads or restores the in-progress `quiz_attempts` row**. | Resuming a quiz starts from scratch at Question 1 with 0 answers and a reset timer. |
| **Exam Mode Integrity** (`QuizTaking.tsx`) | `fetchQuiz()` downloads `correct_answer` and `explanation` to the browser even in `exam` mode. | Answers are inspectable in DevTools Network tab during timed exams. |
| **Quiz Library** (`QuizList.tsx`) | Basic flat list with no search, no filtering (PDF vs Topic, Exam type, Mode), no attempt scores/badges, and no delete action. | Poor usability once a user has >5 quizzes. |
| **Auth Flows** (`Auth.tsx`, `useAuth.tsx`) | No "Forgot Password / Reset Password" flow, no email verification resend, no profile settings page. | Locked-out users cannot recover accounts. |
| **Chatbot Proxy** (`ragApi.ts`, `chatbotApi.ts`, `netlify/functions/chat.ts`) | Duplicate services (`RAGService` & `ChatbotService`). `RAGService` calls Railway directly with `VITE_RAG_API_KEY` exposed in browser bundle, bypassing `netlify/functions/chat.ts`. | Exposes API key in client JS; dead/duplicate code (`chatbotApi.ts`). |
| **Feedback & Support** (`send-feedback.ts`, `Support.tsx`) | `send-feedback.ts` only sends SMTP email (no DB table); `Support.tsx` uses raw `fetch` instead of unified API wrapper. | Feedback is lost if SMTP fails or isn't configured. |
| **Bundle & Performance** (`App.tsx`) | All 18+ pages and `pdfjs-dist` are imported eagerly, producing a **1.26 MB** single JS chunk. | Slow initial load on mobile/3G. |
| **Lint & Type Safety** | 48 ESLint errors (`no-explicit-any`, Deno `@ts-nocheck` mixed into root lint, conditional `useChat()` hook in `MessageBubble.tsx` [fixed]). | Broken CI lint gate. |

---

## 2. Core Architecture Upgrade: Zero-Storage Text-First Ingestion

**Goal**: **0 bytes** of user PDFs stored in Supabase Storage / S3.

### 2.1 How the New Pipeline Works
```
User drops PDF / DOCX / TXT / MD / Image (or pastes notes)
   │
   ├─► [PDF / TXT / MD] ──► Browser-side extraction (`pdfjs-dist` Web Worker)
   │      ├─ Extracts text page-by-page + page_count + word_count
   │      ├─ Computes SHA-256 `content_hash` for instant deduplication
   │      └─ Scanned PDF detected? (avg < 40 chars/page)
   │            └─► Renders only scanned pages to compressed JPEG/WebP in memory
   │                └─► Sends transient base64 to `ocr-extract` Edge Function (never saved to S3)
   │
   ├─► [Image (PNG/JPG)] ──► Client-side resize/compress ──► Transient `ocr-extract` Edge Function
   │
   └─► Cleaned Text ──► Deterministic Chunker (1,500–2,000 chars, sentence-boundary aware, tracks page_start/page_end)
          │
          ▼
   PostgreSQL (`documents` + `document_chunks`)
          │
          ▼
   `extract-knowledge` Edge Function ──► `knowledge_units` (topics, concepts, definitions, formulas, facts)
```

### 2.2 Why This Solves the Storage Problem Permanently
- A **20 MB PDF** becomes **~60–150 KB** of clean UTF-8 text in PostgreSQL (`TOAST`-compressed automatically by Postgres).
- **No S3/Supabase Storage bucket** is needed for documents at all.
- **Instant preview**: Users see the extracted text & page count *before* clicking "Save & Analyze", and can edit/trim irrelevant pages (e.g., cover pages, bibliography).
- **No fake placeholder fallbacks**: If AI knowledge extraction fails, the user can retry or generate quizzes directly from `document_chunks` using full-text chunk selection.

---

## 3. New Database Schema & RLS Architecture (PostgreSQL)

Designed as a clean, normalized schema for `lrkpfyzzvuwesismnmgw` with strict Row Level Security (`auth.uid() = user_id`).

### 3.1 Tables Overview

1. **`profiles`** (1:1 with `auth.users`, auto-created via trigger on signup)
   - `id` (UUID PK, FK `auth.users.id`)
   - `display_name`, `avatar_url`
   - `target_exam` (`exam_type`: `'general' | 'gate' | 'jee' | 'neet' | 'upsc'`)
   - `daily_question_goal` (INT, default `10`)
   - `current_streak` (INT, default `0`), `longest_streak` (INT, default `0`), `last_study_date` (DATE)
   - `preferences` (JSONB: theme, sound_enabled, default_quiz_mode)
   - `created_at`, `updated_at`

2. **`documents`** (Text-first; `file_path` removed)
   - `id` (UUID PK)
   - `user_id` (UUID FK `auth.users.id` ON DELETE CASCADE)
   - `title` (TEXT NOT NULL — editable by user), `original_filename` (TEXT)
   - `source_format` (TEXT: `'pdf' | 'docx' | 'txt' | 'md' | 'image' | 'paste'`)
   - `content_text` (TEXT NOT NULL — cleaned full extracted text)
   - `content_hash` (TEXT — SHA-256 for deduplication per user)
   - `char_count` (INT), `word_count` (INT), `page_count` (INT)
   - `status` (`'ready' | 'analyzing' | 'failed'`) — text is already stored on insert!
   - `summary` (TEXT — AI-generated executive summary)
   - `error_message` (TEXT)
   - `created_at`, `updated_at`

3. **`document_chunks`** (Grounded chunk store for PDFs, mirroring `scraped_chunks` for topics)
   - `id` (UUID PK)
   - `document_id` (UUID FK `documents.id` ON DELETE CASCADE)
   - `user_id` (UUID FK `auth.users.id` ON DELETE CASCADE)
   - `chunk_index` (INT NOT NULL)
   - `page_start` (INT), `page_end` (INT)
   - `content` (TEXT NOT NULL)
   - `char_count` (INT NOT NULL), `token_estimate` (INT NOT NULL)
   - `tsv` (`tsvector` GENERATED ALWAYS AS `to_tsvector('english', content)` STORED + GIN index)
   - `UNIQUE (document_id, chunk_index)`

4. **`knowledge_units`**
   - `id` (UUID PK), `document_id` (FK), `chunk_id` (nullable FK `document_chunks.id`)
   - `topic` (TEXT), `concepts` (JSONB), `definitions` (JSONB), `facts` (JSONB), `formulas` (JSONB)
   - `difficulty` (`'easy' | 'medium' | 'hard'`), `source_page` (INT), `created_at`

5. **`quizzes`**
   - `id` (UUID PK), `user_id` (FK), `document_id` (nullable FK `documents.id` ON DELETE SET NULL)
   - `title`, `description`, `topic_name`
   - `source_type` (`'pdf' | 'topic' | 'review' | 'weak_areas'`)
   - `mode` (`'practice' | 'exam'`), `exam_type` (`'general' | 'gate' | 'jee' | 'neet' | 'upsc'`)
   - `difficulty` (`'easy' | 'medium' | 'hard' | 'mixed'`)
   - `question_count` (INT), `time_limit_minutes` (INT nullable)
   - `created_at`

6. **`questions`**
   - `id` (UUID PK)
   - `knowledge_unit_id` (nullable FK), `document_chunk_id` (nullable FK `document_chunks.id`), `scraped_chunk_id` (nullable FK `scraped_chunks.id`)
   - `question_type` (`'mcq' | 'true_false' | 'fill_blank'`)
   - `question_text` (TEXT), `options` (JSONB), `correct_answer` (TEXT), `explanation` (TEXT)
   - `difficulty`, `topic_tag` (TEXT), `exam_relevance` (TEXT)
   - `created_at`

7. **`quiz_questions`** (`quiz_id`, `question_id`, `order_index`, `UNIQUE(quiz_id, question_id)`)

8. **`quiz_attempts`** (Full autosave & resume support)
   - `id` (UUID PK), `user_id` (FK), `quiz_id` (FK)
   - `status` (`'in_progress' | 'completed' | 'abandoned'`)
   - `current_index` (INT DEFAULT 0)
   - `elapsed_seconds` (INT DEFAULT 0)
   - `answers` (JSONB DEFAULT `'{}'`)
   - `flagged_question_ids` (JSONB DEFAULT `'[]'`)
   - `score` (INT), `total_questions` (INT), `feedback` (JSONB)
   - `started_at`, `updated_at`, `completed_at`

9. **`question_bookmarks` & `spaced_repetition_cards`** (New — completes the learning loop)
   - `question_bookmarks`: `user_id`, `question_id`, `note`, `created_at`
   - `spaced_repetition_cards`: `user_id`, `question_id`, `ease_factor` (FLOAT DEFAULT 2.5), `interval_days` (INT DEFAULT 1), `repetitions` (INT DEFAULT 0), `next_review_at` (TIMESTAMPTZ), `last_reviewed_at` (TIMESTAMPTZ)

10. **`scraped_sources` & `scraped_chunks`** (Existing Topic Practice traceability tables — retained & tightened RLS so `INSERT` is restricted to `service_role` or quiz owner instead of `WITH CHECK (true)`).

11. **`support_queries` & `user_feedback`**
    - Persist both support tickets and in-app feedback ratings/comments in Postgres, with optional email dispatch.

### 3.2 Security & RLS Hardening
- Replace `WITH CHECK (true)` on `scraped_sources` / `scraped_chunks` with `service_role` / owner-scoped policies.
- Add `DELETE` policies for `knowledge_units`, `questions`, `quiz_questions`, `quiz_attempts` so users can cleanly delete documents/quizzes without orphaned rows.
- For **Exam Mode**, serve questions via an RPC or edge function (`start-quiz-attempt`) that omits `correct_answer` and `explanation` until `evaluate-quiz` grades the submission server-side.

---

## 4. Complete Frontend UI/UX & Screen-by-Screen Architecture

### 4.1 Design System & Performance
- **Code Splitting**: Lazy-load all route pages (`React.lazy` + `Suspense`) and dynamically import `pdfjs-dist` only on `/upload` so initial bundle drops from `1.26 MB` to `< 300 KB`.
- **Unified App Shell**:
  - **Authenticated Workspace Layout**: Collapsible left sidebar (Dashboard, Upload/Notes, Topic Practice, My Quizzes, Mistakes & Review, Analytics, Settings) + Topbar (`Ctrl+K` quick search, Streak pill, Theme toggle, User menu) + Mobile bottom navigation bar.
  - **Public Marketing/SEO Layout**: Clean header + footer for `/`, `/gate-quizzes`, `/jee-quizzes`, `/neet-quizzes`, `/upsc-quizzes`, `/blog/*`, `/support`.

### 4.2 Screen-by-Screen Logics & Context

1. **Auth (`/auth`)**
   - Tabs: **Sign In**, **Create Account**, **Reset Password** (new).
   - Google OAuth + Email/Password with inline Zod validation and `getSupabaseConfigError()` pre-flight check.
   - Handles `/auth/callback` / session redirect cleanly to `/dashboard` or `?redirect=...`.

2. **Dashboard (`/dashboard`)** — *Actionable Learning Control Center*
   - **Resume Banner**: If `quiz_attempts` has `status = 'in_progress'`, show exact progress (`Question 4 of 10 · 08:12 elapsed`) and deep-link to `/quiz/:id?attempt=:attemptId`.
   - **Daily Goal & Streak Widget**: Visual ring showing today's answered questions vs `profiles.daily_question_goal` + current streak.
   - **KPI Cards**: Total Documents (text-stored), Quizzes Taken, Overall Accuracy %, Due for Review count.
   - **Weak Topics & Insights**: Clickable weak-topic chips that launch a **1-click "Drill Weak Topics" quiz** (`source_type = 'weak_areas'`).
   - **Recent Documents & Recent Quizzes** with status pills and quick actions.

3. **Smart Ingestion (`/upload`)** — *Zero-Storage Text-First*
   - **3 Input Modes**:
     1. **Drop File** (PDF, DOCX, TXT, MD, PNG/JPG) — extracts text in-browser with live page-by-page progress bar.
     2. **Paste Notes / Syllabus** — direct textarea / markdown paste.
     3. **Import Web Article** (optional) — uses Firecrawl/reader extraction to save clean text.
   - **Pre-Save Text Inspector**: Shows extracted character/word/page count, allows editing/cleaning text, and checks `content_hash` to warn if already uploaded.
   - **Save**: Inserts `documents` + `document_chunks` directly in Postgres (0 bytes in S3) and triggers `extract-knowledge` edge function.

4. **Document Studio (`/document/:id`)**
   - **Tab 1 — Overview & Summary**: AI summary, word/page stats, one-click Quiz Generator card (Exam Type: General/GATE/JEE/NEET/UPSC, Mode: Practice/Exam, Difficulty, Question Count, Question Types).
   - **Tab 2 — Knowledge Units**: Interactive cards of extracted Topics, Concepts, Definitions (flip-card style), and Formulas.
   - **Tab 3 — Extracted Text & Chunks**: Searchable full-text viewer with page markers (`Page 1`, `Page 2`, …) so users can verify what's stored.
   - **Tab 4 — Generated Quizzes**: List of quizzes built from this document + scores.

5. **Topic Practice (`/topic-practice`)**
   - Enter any syllabus topic + select Exam calibration + Difficulty + Question count + Mode.
   - Live multi-step progress indicator (`Searching web sources → Extracting content → Chunking → Generating grounded MCQs`).
   - Displays clickable source attributions (`scraped_sources`) and allows saving the generated study material as a permanent Document if desired.

6. **My Quizzes (`/quizzes`)**
   - Search bar + filter pills (`All`, `From Documents`, `Topic Practice`, `Exam Mode`, `Practice Mode`, `Incomplete`).
   - Each card shows title, exam badge, question count, best score, last attempt date, and actions: **Start / Resume**, **Review Results**, **Delete**.

7. **Quiz & Exam Runner (`/quiz/:id`)**
   - **Autosave & Resume**: Debounced sync of `answers`, `current_index`, `elapsed_seconds`, and `flagged_question_ids` to `quiz_attempts` (`status = 'in_progress'`).
   - **Question Palette Sidebar / Drawer**: Shows Answered, Unanswered, and Flagged-for-Review states.
   - **Keyboard Shortcuts**: `1-4` to select option, `N`/`→` next, `P`/`←` previous, `F` to flag, `Enter` to confirm.
   - **Practice Mode**: Instant feedback + AI step-by-step explanation + Bookmark button.
   - **Exam Mode**: Countdown timer (persisted via `elapsed_seconds`), no answer leakage, server-side grading via `evaluate-quiz`.
   - **Results & Analysis View**: Score breakdown, accuracy by topic/difficulty, weak-topic detection, and 1-click **"Add Wrong Answers to Review Queue"**.

8. **Mistakes & Spaced Repetition (`/review`)** *(New)*
   - Lists bookmarked questions and due `spaced_repetition_cards`.
   - Interactive flashcard/quiz review loop with SM-2 rating (`Again`, `Hard`, `Good`, `Easy`) that updates `next_review_at`.

9. **Analytics (`/analytics`)** *(New — extracts & expands `ExamAnalysis`)*
   - Accuracy trend over time, performance by Exam Type (GATE/JEE/NEET/UPSC), Timed vs Untimed comparison, Topic Mastery matrix.

10. **Settings (`/settings`)** *(New)*
    - Edit display name, default target exam, daily question goal, theme, sound effects, password update, and account data export/delete.

---

## 5. Backend & Edge Functions Consolidation

### 5.1 Shared Edge Function Utilities (`supabase/functions/_shared/`)
- `cors.ts`: Unified CORS headers with origin allowlist.
- `auth.ts`: Unified `requireUser(req, supabase)` helper.
- `ai.ts`: Unified OpenAI-compatible chat completions client with retry, timeout, and structured JSON parsing.

### 5.2 Edge Function Inventory
| Function | Purpose | Key Change |
| :--- | :--- | :--- |
| `ocr-extract` *(new)* | Transient OCR for scanned PDF pages or uploaded images. | Receives compressed image base64, returns text, **stores nothing in S3**. |
| `extract-knowledge` *(replaces `process-document`)* | Reads `document_chunks` from Postgres and extracts `knowledge_units` + `summary`. | No Storage download, no binary parsing in Deno. |
| `generate-quiz` | Generates calibrated MCQs from `document_chunks` + `knowledge_units`. | Grounded with `document_chunk_id` citations. |
| `generate-topic-quiz` | SerpAPI + Firecrawl → `scraped_sources` + `scraped_chunks` → calibrated MCQs. | Already chunk-grounded; add better rate-limit & error messages. |
| `evaluate-quiz` | Server-side grading, weak/strong topic analysis, updates `profiles` streak & `spaced_repetition_cards`. | Fixes client-side exam answer leakage. |
| `explain-question` | On-demand step-by-step AI explanation for any question. | Keep with unified AI helper. |
| `contact-support` | Saves to `support_queries` + sends email via Resend. | Keep & unify CORS/validation. |

### 5.3 Chatbot & Feedback Fixes
- Route `RAGService` in `src/chatbot/services/ragApi.ts` through `/.netlify/functions/chat` (instead of calling Railway directly with `VITE_RAG_API_KEY`).
- Delete dead `src/chatbot/services/chatbotApi.ts`.
- Update `netlify/functions/send-feedback.ts` to also insert into `user_feedback` in Supabase (via `SUPABASE_SERVICE_ROLE_KEY`) so feedback is never lost.

---

## 6. Phased Execution Roadmap

1. **Phase 1 — Auth, MCP & Clean Database Rewrite**
   - Verify Google OAuth callback & Netlify public anon key.
   - Write & apply new consolidated Supabase migrations (`profiles`, text-first `documents`, `document_chunks`, `quiz_attempts` autosave, `question_bookmarks`, `spaced_repetition_cards`, hardened RLS).
   - Regenerate `src/integrations/supabase/types.ts` via Supabase MCP.
2. **Phase 2 — Zero-Storage Ingestion & Edge Functions**
   - Build browser-side `pdfjs-dist` + DOCX/TXT extractor & sentence-aware chunker (`src/lib/documentExtractor.ts`).
   - Implement `ocr-extract` and `extract-knowledge` edge functions; retire Storage bucket dependency.
   - Consolidate `_shared/` helpers and server-side `evaluate-quiz` grading.
3. **Phase 3 — UI/UX Rewrite & Performance**
   - Add `React.lazy` route splitting + unified Workspace Sidebar/Topbar/Mobile Nav.
   - Rewrite `/upload`, `/document/:id`, `/quizzes`, `/quiz/:id` (with true autosave/resume), and `/dashboard`.
   - Route chatbot through `/.netlify/functions/chat` and remove `chatbotApi.ts`.
4. **Phase 4 — New Learning Features & QA**
   - Build `/review` (Spaced Repetition), `/analytics`, and `/settings`.
   - Fix remaining ESLint errors, add unit/integration tests for extractor, chunker, and quiz scoring, and verify `tsc`, `vitest`, and `vite build`.
