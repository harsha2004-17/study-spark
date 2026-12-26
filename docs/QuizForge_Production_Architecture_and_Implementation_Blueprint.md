# QuizForge (Study Spark)

# Production Architecture, Product Specification & Implementation Blueprint

**Document type:** Architecture decision record + functional
specification + delivery plan\
**Status:** Proposed target architecture --- implementation must be
verified against the live repository and Supabase project\
**Primary backend:** Supabase (PostgreSQL, Auth, Edge Functions)\
**Frontend direction:** React + TypeScript + Vite\
**Deployment direction:** Netlify (frontend/serverless proxy where
retained)\
**Primary product goal:** A reliable, secure, text-first AI learning and
exam-preparation workspace.

------------------------------------------------------------------------

## Document control and how to use this plan

This document replaces the earlier architecture rewrite plan. It
preserves its core product direction---text-first ingestion,
document-grounded learning, secure exam mode, resumable attempts, topic
practice, and a unified learning workspace---but makes the data model,
service boundaries, security rules, failure handling, and delivery
sequence more explicit.

This is a **target design**, not proof that the current repository
already contains the named files, tables, functions, or behaviours.
Before changing production, inspect the actual repository, current
Supabase schema, deployed Edge Functions, environment variables, and
existing user data. Treat every "current state" observation from the
earlier audit as a hypothesis to verify.

### Decision labels

-   **Required:** Needed for correctness, security, or data integrity.
-   **Recommended:** Strong default for a maintainable production
    implementation.
-   **Optional:** Add only when the product needs it or usage justifies
    the cost.
-   **Deferred:** Deliberately outside the first release.

### Core engineering principles

1.  **Correctness before visual polish.** Authentication, ownership,
    attempts, grading, and data integrity must be reliable before
    feature expansion.
2.  **Text-first, not text-only at any cost.** Do not persist original
    binaries by default. Preserve a clearly disclosed, optional path for
    users who need source-file retention.
3.  **Server is authoritative.** The browser may display state and
    collect answers; it must not decide exam scores, reveal answer keys,
    or authorize access.
4.  **Ground AI output in stored source material.** Never silently
    fabricate facts, questions, or fallback content when extraction or
    generation fails.
5.  **Every asynchronous workflow has a state machine.** Persist status,
    retries, error categories, and timestamps so a user can understand
    and recover from failures.
6.  **Use the simplest infrastructure that meets the requirement.**
    Avoid duplicate services, unnecessary queues, multiple AI
    frameworks, and premature vector databases.
7.  **Make changes reversible.** Use versioned migrations, backups,
    staged rollout, feature flags where appropriate, and a rollback
    plan.
8.  **Measure performance and reliability.** Set budgets, instrument
    workflows, and verify them with tests and production telemetry.

------------------------------------------------------------------------

# 1. Product scope and user journeys

## 1.1 Product definition

QuizForge is an AI-assisted study and exam-preparation platform. A user
should be able to:

-   Create an account and securely manage their profile.
-   Import learning material from supported files, pasted notes, or a
    web source.
-   Inspect and correct extracted text before saving it.
-   Organize material into documents, topics, and study collections.
-   Generate questions grounded in the user's material or retrieved
    topic sources.
-   Practise with immediate explanations or take a timed exam without
    answer leakage.
-   Resume interrupted attempts without losing answers or time.
-   Review incorrect answers, bookmark questions, and revisit material
    using spaced repetition.
-   Understand progress through meaningful analytics and study goals.
-   Export or delete their own data.

The platform must distinguish **source content**, **AI-derived learning
content**, **question banks**, **quiz configurations**, and **individual
attempts**. They have different lifecycles and must not be mixed into
one large JSON record.

## 1.2 Primary user journeys

### Journey A --- Sign up and first use

1.  User signs up with email/password or Google.
2.  Auth callback validates the session and returns the user to the
    intended route.
3.  A profile row is created safely and idempotently.
4.  User chooses target exam, daily goal, and optional preferences.
5.  Dashboard shows a useful first action: upload notes, paste a topic,
    or try a sample quiz.
6.  If profile creation fails, the app shows a recoverable state; it
    must not create duplicate profiles on every login.

### Journey B --- Import and analyse a document

1.  User selects a supported file or pastes text.
2.  Client validates file type, size, and basic readability.
3.  Extraction runs in a worker where possible, with progress and
    cancellation.
4.  The user previews extracted text, page boundaries, and warnings.
5.  User edits or removes irrelevant content.
6.  Client calculates a content hash and checks for a duplicate owned by
    the user.
7.  The server validates and stores text plus metadata.
8.  Chunk creation is deterministic and versioned.
9.  An asynchronous analysis job extracts summary and knowledge units.
10. The document page displays processing status and allows retry.
11. User can generate a quiz from ready chunks even if optional
    knowledge extraction failed, provided enough valid source text
    exists.

### Journey C --- Topic practice

1.  User enters a topic and selects exam, difficulty, count, and mode.
2.  Backend searches permitted sources and records source metadata.
3.  Retrieved material is cleaned, deduplicated, and chunked.
4.  The user sees the sources and generation status.
5.  Questions are generated and validated against retrieved text.
6.  Quiz and question records are saved only after validation.
7.  If retrieval or generation fails, the user receives a clear error
    and retry path---not an empty or fabricated quiz.

### Journey D --- Practice quiz

1.  User starts a quiz and receives an attempt identifier.
2.  Questions are delivered without exposing unnecessary answer data.
3.  Each answer is saved with an idempotent operation.
4.  Practice mode may reveal correctness and explanation after the
    answer is accepted.
5.  User can move backward, flag, bookmark, and pause.
6.  Completion is evaluated by the server.
7.  Results include score, per-topic performance, explanations, and
    review actions.

### Journey E --- Timed exam

1.  Server creates an attempt with a server-recorded start time and
    authoritative deadline.
2.  Browser receives question content and attempt metadata, never the
    answer key.
3.  Answers are saved through authenticated, ownership-checked
    endpoints.
4.  Server enforces attempt state and deadline. Client timer is only a
    display.
5.  Submission is idempotent. Repeated requests return the same
    completed result.
6.  Server grades and stores the result.
7.  Correct answers and explanations are revealed only after submission,
    according to the product's exam policy.

### Journey F --- Review and retention

1.  Incorrect answers can be added to a review queue.
2.  Bookmarks are separate from review scheduling.
3.  A review session presents due cards.
4.  User rates recall (Again / Hard / Good / Easy).
5.  Server calculates the next review date and updates the card.
6.  Dashboard and analytics reflect completed reviews and learning
    activity.

------------------------------------------------------------------------

# 2. Architecture overview

## 2.1 Logical architecture

``` text
                           ┌─────────────────────────────┐
                           │        React Web App        │
                           │ Auth · Dashboard · Study    │
                           │ Upload · Quiz · Review      │
                           └──────────────┬──────────────┘
                                          │
                          Supabase client │ authenticated session
                                          ▼
                   ┌──────────────────────────────────────────┐
                   │ Supabase Auth + PostgreSQL + RLS         │
                   │ Profiles · Documents · Chunks · Quizzes  │
                   │ Attempts · Answers · Review · Analytics  │
                   └──────────────────┬───────────────────────┘
                                      │
                         Authenticated server operations
                                      ▼
             ┌────────────────────────────────────────────────────┐
             │ Supabase Edge Functions / trusted server endpoints │
             │ Ingestion · AI · Quiz delivery · Grading · Support │
             └─────────────┬───────────────────────┬──────────────┘
                           │                       │
                           ▼                       ▼
                ┌──────────────────┐     ┌──────────────────────┐
                │ AI Provider      │     │ External Source APIs │
                │ Model gateway    │     │ Search / page reader │
                └──────────────────┘     └──────────────────────┘

        Optional: Netlify Functions only for a clearly defined proxy
        or integration that cannot sensibly live in Supabase Edge Functions.
```

## 2.2 Recommended boundaries

  -----------------------------------------------------------------------
  Layer                   Responsibility          Must not do
  ----------------------- ----------------------- -----------------------
  UI components           Render state, collect   Contain
                          input, show validation  business-critical
                                                  grading or ownership
                                                  logic

  Frontend hooks          Fetch/cache data,       Hold privileged secrets
                          coordinate UI state     or bypass authorization

  Frontend service        Typed calls to backend  Call AI providers with
  modules                 endpoints               private keys

  Edge Functions          Authenticated           Trust user-supplied
                          orchestration,          user IDs or client
                          validation, AI calls,   scores
                          secure operations       

  PostgreSQL              Durable state,          Store provider secrets
                          constraints, ownership, or unbounded transient
                          transactions            payloads

  AI provider adapter     Model request, timeout, Decide whether
                          retry, structured       ungrounded output is
                          response                acceptable

  External source adapter Search/fetch,           Treat arbitrary fetched
                          normalize, attribute    page text as trusted
                          sources                 instructions
  -----------------------------------------------------------------------

## 2.3 One backend path, not competing implementations

Choose one canonical server route for each capability. If Supabase Edge
Functions own AI orchestration, route the frontend to those functions.
If a Netlify function is retained as a gateway, it must be the
documented single gateway and forward only to an authenticated backend.
Do not keep a direct Railway call, a second chatbot service, and a third
proxy active for the same request.

**Recommended default:** Supabase Edge Functions for product APIs and AI
orchestration. Retain Netlify Functions only where there is a concrete
deployment or integration reason. Remove duplicate client services after
references and tests confirm they are unused.

------------------------------------------------------------------------

# 3. Authentication, sessions, and account lifecycle

## 3.1 Google OAuth configuration

The Google OAuth redirect URI is the Supabase Auth callback, not the
frontend route.

For the active Supabase project:

``` text
https://<PROJECT_REF>.supabase.co/auth/v1/callback
```

Configure this exact URI in the Google Cloud OAuth client under
**Authorized redirect URIs**.

Configure frontend origins under **Authorized JavaScript origins**, for
example:

``` text
http://localhost:5173
https://quizforge.in
```

Add the actual deployed preview origin only if it is needed. Do not add
broad or unrelated origins.

In Supabase Dashboard:

-   Enable Google under Authentication → Sign In / Providers.
-   Store the Google Client ID and Client Secret in the provider
    configuration.
-   Set the production Site URL to the canonical production domain.
-   Add exact permitted local, production, and preview callback
    destinations under Redirect URLs.
-   Use a dedicated local development configuration where practical.

`localhost:8888` should be included only if the app actually uses that
origin. A wildcard such as `https://*.netlify.app/**` should be used
only if supported by the Supabase redirect allow-list syntax and if
preview redirects genuinely require it. Prefer exact preview domains or
a controlled redirect strategy.

## 3.2 Environment variables and secret handling

Frontend variables are public. Never put service-role keys, AI keys,
database passwords, or private RAG keys in `VITE_*` variables.

Example frontend environment:

``` env
VITE_SUPABASE_URL=https://<PROJECT_REF>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable-or-anon-public-key>
```

Server-side secrets belong in Supabase project secrets or the hosting
provider's encrypted environment configuration:

``` env
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
AI_PROVIDER_API_KEY=...
SEARCH_PROVIDER_API_KEY=...
EMAIL_PROVIDER_API_KEY=...
```

Use only the secrets required by each deployed function. Do not expose
secret values in logs, screenshots, client bundles, error messages, or
committed `.env` files.

## 3.3 Auth flows to implement

-   Email/password registration with validation and clear password
    rules.
-   Email/password sign-in.
-   Google OAuth sign-in.
-   Email verification and resend verification.
-   Forgot password and reset password.
-   Session refresh and sign-out.
-   Auth callback route with safe redirect validation.
-   Profile bootstrap and recovery if the profile trigger did not
    complete.
-   Account deletion with confirmation and documented retention
    behaviour.

Do not put reset-password logic in a generic tab if a dedicated route
makes the callback lifecycle clearer. Suggested routes:

``` text
/auth
/auth/callback
/auth/forgot-password
/auth/reset-password
```

## 3.4 Profile creation

Use a database trigger or a server-side idempotent bootstrap operation
to create a profile after a new auth user is inserted. The operation
must:

-   Use the auth user's UUID as `profiles.id`.
-   Be safe to retry (`ON CONFLICT DO NOTHING` or equivalent).
-   Avoid trusting profile IDs supplied by the browser.
-   Set only safe defaults.
-   Avoid failing signup because an optional profile field is missing.
-   Be covered by a database integration test.

## 3.5 Redirect and session safety

-   Allow redirects only to known internal routes or explicitly
    allow-listed origins.
-   Do not accept arbitrary `redirect=` URLs.
-   Handle expired sessions and revoked accounts.
-   Keep privileged operations behind server-side authorization.
-   Never use the presence of a frontend route guard as the only
    security control.

------------------------------------------------------------------------

# 4. Text-first document ingestion

## 4.1 Storage decision

**Default:** Do not store original PDFs, DOCX files, or images in
Supabase Storage. Extract text and store the cleaned text and derived
chunks in PostgreSQL.

This avoids retaining large source binaries by default, but it does not
mean the platform has zero storage cost. PostgreSQL text, indexes,
generated content, backups, and logs still consume storage. Establish
retention and size limits.

Do not promise that a 20 MB file always becomes a particular text size.
The result depends on document content, OCR, encoding, and repeated
material.

## 4.2 Supported formats and extraction strategy

  -----------------------------------------------------------------------
  Input                   Extraction              Notes
  ----------------------- ----------------------- -----------------------
  PDF with selectable     Browser PDF worker      Extract per page;
  text                    (e.g. PDF.js)           preserve page mapping

  Scanned PDF             Render only required    Limit page count, image
                          pages in memory and     dimensions, and payload
                          send to OCR             

  DOCX                    Client-side DOCX parser Preserve headings and
                          or trusted server       paragraph order where
                          parser                  possible

  TXT                     Browser File API        Detect encoding issues
                                                  and normalize newlines

  Markdown                Browser File API        Preserve headings,
                                                  lists, code blocks

  PNG/JPG                 Resize/compress in      Validate MIME and
                          memory, then OCR        actual file signature

  Pasted notes            Direct text input       Normalize whitespace
                                                  without destroying
                                                  structure

  Web article             Backend fetch/reader    SSRF protection, domain
                          service                 policy, attribution,
                                                  content limits
  -----------------------------------------------------------------------

Do not claim browser-side DOCX extraction is included until the parser
is selected and tested. PDF extraction, DOCX extraction, and OCR have
different error modes and must have separate adapters.

## 4.3 Upload validation

Before processing:

-   Allow-list file extensions and MIME types.
-   Verify file signature where feasible; do not trust filename or
    browser MIME alone.
-   Set per-format maximum file size.
-   Set maximum PDF pages and maximum image pixel dimensions.
-   Reject encrypted/password-protected PDFs with a clear message unless
    password handling is deliberately implemented.
-   Detect empty or near-empty extraction.
-   Apply processing timeout and cancellation.
-   Avoid loading very large files fully into the main UI thread.
-   Do not send arbitrary binary data to AI providers.
-   Do not log raw document content by default.
-   Explain whether content is retained and how users can delete it.

Suggested initial limits should be chosen from hosting and provider
constraints, then configured centrally rather than hard-coded in
multiple components.

## 4.4 Extraction pipeline

``` text
File / pasted text
       │
       ▼
Client validation
       │
       ├── Unsupported / too large ──► actionable validation error
       │
       ▼
Format-specific extraction adapter
       │
       ├── PDF text extraction
       ├── DOCX text extraction
       ├── TXT / MD read
       └── Image / scanned PDF OCR
       │
       ▼
Normalize text + preserve page/section boundaries
       │
       ▼
Quality checks
       │
       ├── Empty / unreadable ──► retry OCR or request another source
       ├── Partial extraction ──► warning and preview
       └── Valid text
       │
       ▼
Preview / edit / remove pages
       │
       ▼
Hash + duplicate check
       │
       ▼
Authenticated save operation
       │
       ▼
Document + chunks + analysis job
```

## 4.5 OCR design

`ocr-extract` should be a bounded, transient operation:

-   Authenticate the user before expensive processing.
-   Validate payload size, MIME, image dimensions, and page limits.
-   Rate-limit per user and IP where supported.
-   Use a provider timeout and a strict maximum retry count.
-   Return text and page-level confidence or warnings when the provider
    supports them.
-   Do not persist base64 or image bytes.
-   Do not log base64 or full OCR text.
-   Avoid placing large base64 payloads in function logs or database
    rows.
-   Return a stable error code, such as `OCR_TIMEOUT`, `OCR_UNREADABLE`,
    or `PAYLOAD_TOO_LARGE`.
-   Consider asynchronous processing for multi-page scanned documents
    rather than one long function invocation.

A transient OCR request still sends user content to an external
processor if a third-party OCR provider is used. Disclose that data flow
and choose providers according to the product's privacy requirements.

## 4.6 Text normalization

Normalization should be conservative:

-   Normalize line endings and Unicode consistently.
-   Remove null bytes and clearly invalid control characters.
-   Preserve headings, lists, formulas, code, and meaningful spacing.
-   Avoid deleting punctuation or symbols needed in mathematics and
    technical content.
-   Preserve page boundaries and source offsets where possible.
-   Record extraction warnings rather than silently dropping content.
-   Keep original extracted text separate from any AI-cleaned or
    summarized version if both are needed.

## 4.7 Content hashing and deduplication

Calculate SHA-256 over a documented canonical representation. Store the
hash with the normalization version.

Recommended uniqueness:

``` sql
UNIQUE (user_id, content_hash)
```

If the same text can legitimately be imported under different titles,
decide whether duplicate detection should warn, block, or offer "open
existing / create another copy." Do not make a global hash unique across
all users.

For large documents, hash the normalized full text after extraction. A
hash is a deduplication aid, not proof that two semantically equivalent
documents are identical.

## 4.8 Chunking

Use a deterministic, versioned chunking algorithm. A starting range of
approximately 1,200--2,000 characters may be reasonable, but validate it
against the model's token limits and the material type.

Each chunk should include:

-   `chunk_index`
-   `content`
-   `char_count`
-   `token_estimate`
-   `page_start` and `page_end` when known
-   optional heading/section path
-   `chunker_version`
-   `content_hash`

Chunking requirements:

-   Prefer paragraph and sentence boundaries.
-   Use a controlled overlap only when it improves context continuity.
-   Avoid splitting tables, code blocks, or formulas where practical.
-   Do not duplicate too much text across adjacent chunks.
-   Keep chunk order deterministic.
-   Rebuild chunks when the source text changes.
-   Store a source-to-chunk relationship so AI output can be traced to
    evidence.

Do not rely on character count as an exact token count. Token estimates
are approximate unless the provider tokenizer is used.

## 4.9 Save transaction and asynchronous analysis

Saving a document should not leave half-created records.

Recommended flow:

1.  Client sends title, source format, normalized text, extraction
    metadata, and content hash to an authenticated endpoint.
2.  Server derives `user_id` from the verified session.
3.  Server validates size and required fields again.
4.  Server inserts the document and its chunks in a transaction or
    through a controlled database RPC.
5.  Server creates an analysis job record in the same transaction.
6.  Worker/function processes the job and updates status.
7.  Client polls or subscribes to status changes with backoff.

If the entire chunk payload is too large for one request, use bounded
batches with an upload session or staging table. Make the operation
idempotent so a retry does not duplicate chunks.

------------------------------------------------------------------------

# 5. Database architecture

## 5.1 General conventions

-   Use UUID primary keys unless a measured reason requires otherwise.
-   Use `timestamptz` for event timestamps.
-   Store UTC timestamps; format them in the user's local timezone in
    the UI.
-   Use explicit foreign keys and deletion behaviour.
-   Add `created_at` and `updated_at` consistently where mutable records
    exist.
-   Use database constraints for invariants, not only frontend
    validation.
-   Use enums or checked text values consistently; avoid multiple
    spellings of the same status.
-   Add indexes for actual query patterns and RLS filters.
-   Do not store secrets in JSONB.
-   Avoid duplicating derivable fields unless needed for reporting or
    historical snapshots.
-   Add `schema_version` or algorithm versions where processing logic
    can change.

## 5.2 Proposed core tables

The table list below is a logical target. Confirm existing tables and
dependencies before migration. Names and columns may be adjusted to
match the repository's conventions.

### A. `profiles`

One row per authenticated user.

Suggested columns:

-   `id uuid primary key references auth.users(id) on delete cascade`
-   `display_name text`
-   `avatar_url text`
-   `target_exam text`
-   `daily_question_goal integer not null default 10`
-   `current_streak integer not null default 0`
-   `longest_streak integer not null default 0`
-   `last_study_date date`
-   `timezone text`
-   `preferences jsonb not null default '{}'`
-   `created_at timestamptz not null default now()`
-   `updated_at timestamptz not null default now()`

Constraints:

-   `daily_question_goal > 0` and a sensible upper bound.
-   `current_streak >= 0`.
-   `longest_streak >= current_streak`.
-   `target_exam` must be a supported value or null.
-   Validate timezone identifiers server-side.

Do not use a free-form JSON preferences object for critical security or
billing settings. Keep preferences for non-critical UI choices.

### B. `documents`

Stores the user's canonical text source.

Suggested columns:

-   `id uuid primary key`
-   `user_id uuid not null references auth.users(id) on delete cascade`
-   `title text not null`
-   `original_filename text`
-   `source_format text not null`
-   `content_text text not null`
-   `content_hash text not null`
-   `normalization_version integer not null`
-   `char_count integer not null`
-   `word_count integer not null`
-   `page_count integer`
-   `status text not null`
-   `summary text`
-   `error_code text`
-   `error_message text`
-   `created_at timestamptz not null default now()`
-   `updated_at timestamptz not null default now()`

Constraints and indexes:

-   Check supported `source_format` values.
-   Check supported document status values.
-   Check counts are non-negative.
-   Unique `(user_id, content_hash)` if duplicate blocking is selected.
-   Index `(user_id, updated_at desc)`.
-   Index `(user_id, status)`.
-   Consider a maximum text length appropriate to the product and
    database limits.

Avoid returning `content_text` in every dashboard query. Fetch full text
only on the document viewer or generation path.

### C. `document_chunks`

Stores ordered source chunks.

Suggested columns:

-   `id uuid primary key`
-   `document_id uuid not null references documents(id) on delete cascade`
-   `user_id uuid not null references auth.users(id) on delete cascade`
-   `chunk_index integer not null`
-   `content text not null`
-   `char_count integer not null`
-   `token_estimate integer not null`
-   `page_start integer`
-   `page_end integer`
-   `section_path text[]`
-   `chunker_version integer not null`
-   `tsv tsvector generated always as (to_tsvector('simple', content)) stored`
-   `created_at timestamptz not null default now()`

Constraints:

-   Unique `(document_id, chunk_index)`.
-   `chunk_index >= 0`.
-   Counts non-negative.
-   If both page values exist, `page_end >= page_start`.
-   Ensure the chunk's `user_id` matches its parent document. A simple
    foreign key does not prove this; use a composite key or a
    trigger/RPC invariant.

Indexes:

-   GIN index on `tsv`.
-   B-tree `(document_id, chunk_index)`.
-   B-tree `(user_id, document_id)`.

Use a language configuration appropriate for the content. English-only
stemming may damage search for multilingual or technical text. Evaluate
`simple`, language-specific, or per-document configuration.

### D. `document_jobs`

Tracks asynchronous extraction/analysis work.

Suggested columns:

-   `id uuid primary key`
-   `document_id uuid not null references documents(id) on delete cascade`
-   `user_id uuid not null references auth.users(id) on delete cascade`
-   `job_type text not null`
-   `status text not null`
-   `attempt_count integer not null default 0`
-   `max_attempts integer not null default 3`
-   `next_attempt_at timestamptz`
-   `started_at timestamptz`
-   `finished_at timestamptz`
-   `last_error_code text`
-   `last_error_message text`
-   `idempotency_key text`
-   `created_at timestamptz not null default now()`
-   `updated_at timestamptz not null default now()`

Use a unique idempotency key per logical job. Do not let multiple
retries create duplicate knowledge units.

### E. `knowledge_units`

Stores structured concepts derived from document chunks.

Suggested columns:

-   `id uuid primary key`
-   `document_id uuid not null references documents(id) on delete cascade`
-   `chunk_id uuid references document_chunks(id) on delete set null`
-   `user_id uuid not null references auth.users(id) on delete cascade`
-   `unit_type text not null`
-   `topic text`
-   `title text`
-   `content text not null`
-   `difficulty text`
-   `source_page integer`
-   `evidence_quote text`
-   `confidence numeric`
-   `extraction_version integer not null`
-   `created_at timestamptz not null default now()`

Prefer a typed row model for frequently queried units over one oversized
JSONB object containing topics, concepts, definitions, facts, and
formulas. If structured attributes are stored in JSONB, validate their
schema before insertion and retain the source chunk reference.

### F. `quizzes`

Stores quiz configuration and metadata, not answer submissions.

Suggested columns:

-   `id uuid primary key`
-   `user_id uuid not null references auth.users(id) on delete cascade`
-   `document_id uuid references documents(id) on delete set null`
-   `title text not null`
-   `description text`
-   `topic_name text`
-   `source_type text not null`
-   `mode text not null`
-   `exam_type text`
-   `difficulty text not null`
-   `question_count integer not null`
-   `time_limit_seconds integer`
-   `status text not null default 'ready'`
-   `generation_version integer`
-   `created_at timestamptz not null default now()`
-   `updated_at timestamptz not null default now()`

Use a quiz status such as `generating`, `ready`, `failed`, `archived`.
Check that question count and time limit are valid. Store a snapshot of
the quiz's intended configuration so later profile changes do not alter
an existing quiz.

### G. `questions`

Stores reusable question content.

Suggested columns:

-   `id uuid primary key`
-   `owner_user_id uuid references auth.users(id) on delete cascade`
    where questions are private to one user; alternatively use an
    explicit visibility/ownership model for shared public banks.
-   `question_type text not null`
-   `question_text text not null`
-   `options jsonb`
-   `correct_answer jsonb not null`
-   `explanation text`
-   `difficulty text`
-   `topic_tag text`
-   `exam_relevance text`
-   `created_at timestamptz not null default now()`

Question type validation must define the exact JSON shape for MCQ,
true/false, and fill-in-the-blank. Avoid assuming every answer is a
string. For MCQ, validate option identifiers and ensure the correct
answer references a valid option.

**Security note:** Do not expose this table directly to exam-mode
clients. The safest baseline is to deny direct client `SELECT` on
answer-bearing question records and deliver sanitized question payloads
through a server endpoint. Practice mode can use a separate authorized
endpoint that reveals the explanation only at the correct stage.

### H. `quiz_questions`

Join table for ordered quiz content.

Suggested columns:

-   `quiz_id uuid not null references quizzes(id) on delete cascade`
-   `question_id uuid not null references questions(id) on delete restrict`
-   `order_index integer not null`
-   `points numeric not null default 1`
-   `primary key (quiz_id, question_id)`
-   `unique (quiz_id, order_index)`

If a question is edited after a quiz has been attempted, historical
attempts must not silently change. Use immutable question versions or
snapshot question content in the quiz version/attempt. This is a key
design decision: a shared mutable question row is not sufficient for
reliable historical exam results.

### I. `quiz_attempts`

Stores an individual attempt lifecycle.

Suggested columns:

-   `id uuid primary key`
-   `user_id uuid not null references auth.users(id) on delete cascade`
-   `quiz_id uuid not null references quizzes(id) on delete restrict`
-   `status text not null`
-   `current_index integer not null default 0`
-   `started_at timestamptz not null default now()`
-   `deadline_at timestamptz`
-   `submitted_at timestamptz`
-   `completed_at timestamptz`
-   `score numeric`
-   `max_score numeric`
-   `correct_count integer`
-   `answered_count integer`
-   `total_questions integer not null`
-   `grading_version integer`
-   `result_summary jsonb`
-   `created_at timestamptz not null default now()`
-   `updated_at timestamptz not null default now()`

Do not rely on a browser-maintained `elapsed_seconds` as the
authoritative exam timer. Store server timestamps and a deadline. The
client can derive elapsed time for display. For untimed practice,
elapsed time may be tracked as telemetry, but it is not
security-critical.

Possible statuses: `in_progress`, `submitted`, `graded`, `expired`,
`abandoned`.

### J. `attempt_answers`

Prefer a normalized answer table rather than placing all answers in one
JSONB field once concurrency, analytics, or answer-level autosave
matters.

Suggested columns:

-   `id uuid primary key`
-   `attempt_id uuid not null references quiz_attempts(id) on delete cascade`
-   `question_id uuid not null references questions(id) on delete restrict`
-   `user_id uuid not null references auth.users(id) on delete cascade`
-   `answer jsonb`
-   `is_flagged boolean not null default false`
-   `answered_at timestamptz`
-   `client_revision integer not null default 0`
-   `created_at timestamptz not null default now()`
-   `updated_at timestamptz not null default now()`
-   `unique (attempt_id, question_id)`

Server must verify the question belongs to the quiz and the attempt
belongs to the authenticated user. Use optimistic concurrency or a
monotonic revision to prevent an older delayed autosave from overwriting
a newer answer.

### K. `question_bookmarks`

Suggested columns:

-   `user_id uuid not null references auth.users(id) on delete cascade`
-   `question_id uuid not null references questions(id) on delete cascade`
-   `note text`
-   `created_at timestamptz not null default now()`
-   `primary key (user_id, question_id)`

If question visibility becomes shared/public, validate access to the
question before allowing a bookmark.

### L. `spaced_repetition_cards`

Suggested columns:

-   `id uuid primary key`
-   `user_id uuid not null references auth.users(id) on delete cascade`
-   `question_id uuid not null references questions(id) on delete cascade`
-   `ease_factor numeric not null default 2.5`
-   `interval_days integer not null default 0`
-   `repetitions integer not null default 0`
-   `next_review_at timestamptz not null default now()`
-   `last_reviewed_at timestamptz`
-   `last_rating text`
-   `algorithm_version integer not null default 1`
-   `created_at timestamptz not null default now()`
-   `updated_at timestamptz not null default now()`
-   `unique (user_id, question_id)`

Use a documented scheduling algorithm. SM-2 is one possible baseline,
but define the exact rating mapping and minimum/maximum intervals. Store
algorithm version so future changes do not make old schedules ambiguous.

### M. Topic source tables

Retain `scraped_sources` and `scraped_chunks` only if topic practice
still needs them. Add:

-   `user_id` or an explicit owner/visibility model.
-   Source URL, canonical URL, title, publisher/domain, fetched
    timestamp.
-   Content hash and fetch status.
-   Chunk index and source reference.
-   Source attribution shown to the user.
-   Retention and deletion rules.

Do not use `WITH CHECK (true)` for user-facing insert policies. Prefer
server-only writes for fetched content, with the server deriving
ownership and validating source data.

### N. Support and feedback

Use separate tables if support tickets and product feedback have
different workflows.

`support_queries`: - user ID nullable for unauthenticated submissions -
contact email - category, subject, message - status, priority, assigned
metadata if needed - created/updated timestamps

`user_feedback`: - user ID - feedback type - rating - comment -
route/context metadata - created timestamp

Store the submission before attempting email delivery. Email is a
notification, not the only record. Avoid collecting unnecessary personal
data.

## 5.3 Additional tables worth considering

Do not create all of these automatically. Add them when the
corresponding feature is implemented.

-   `study_sessions`: session start/end and study activity.
-   `daily_activity`: aggregated per-user daily metrics for fast
    dashboard reads.
-   `quiz_generation_jobs`: generation lifecycle and idempotency.
-   `document_collections` and `document_collection_items`: user
    organization.
-   `question_versions`: immutable question content snapshots.
-   `audit_events`: security-relevant actions, with careful data
    minimization.
-   `notification_preferences`: if email/push reminders are introduced.
-   `user_data_exports`: track asynchronous export requests.

## 5.4 Relationship overview

``` text
auth.users
   │ 1:1
   └── profiles

auth.users
   ├── documents ──< document_chunks ──< knowledge_units
   │       └──────< document_jobs
   │
   ├── quizzes ──< quiz_questions >── questions
   │      │                              │
   │      └──< quiz_attempts ──< attempt_answers
   │
   ├── question_bookmarks >──────────────┘
   ├── spaced_repetition_cards >────────┘
   ├── scraped_sources ──< scraped_chunks
   ├── support_queries
   └── user_feedback
```

## 5.5 RLS and authorization rules

RLS is mandatory for every user-owned table exposed through the Supabase
client. Enabling RLS without correct policies is not enough.

Baseline rules:

-   `profiles`: user can select/update only their own row. Do not let
    users change privileged columns.
-   `documents`: owner can select, update, and delete their own
    documents.
-   `document_chunks`: owner can read chunks belonging to their own
    documents; writes should normally go through a trusted server
    operation.
-   `knowledge_units`: owner can read their own units; writes through
    trusted analysis functions.
-   `quizzes`: owner can read and manage their own quizzes.
-   `questions`: do not expose answer-bearing rows directly to exam
    clients. Prefer server-only access for answer data.
-   `quiz_questions`: access must be derived through quiz ownership.
-   `quiz_attempts`: owner can read their own attempts; state
    transitions should be controlled by server operations.
-   `attempt_answers`: owner can read their own answers, but writes must
    verify attempt status and question membership.
-   `question_bookmarks` and `spaced_repetition_cards`: owner-only CRUD,
    with question visibility checks.
-   `scraped_sources` / `scraped_chunks`: owner read; trusted server
    writes.
-   `support_queries` / `user_feedback`: user can create/read only
    permitted records; users must not update internal support status.

For each table, implement explicit `SELECT`, `INSERT`, `UPDATE`, and
`DELETE` policies only where needed. Avoid broad `FOR ALL` policies if
they grant more access than intended.

**Important:** Supabase service-role credentials bypass RLS. Any
function using the service role must first authenticate the request,
derive the user from the verified JWT, validate ownership, and scope
every query. Never accept `user_id` from the request body as proof of
identity.

## 5.6 Cross-table integrity

Use composite foreign keys, database functions, or triggers where a
simple FK cannot guarantee ownership consistency. Examples:

-   A chunk's `user_id` must match its document owner.
-   An attempt's quiz must belong to the same user.
-   An attempt answer's question must belong to the quiz associated with
    that attempt.
-   A bookmark must reference a question the user is allowed to access.

Do not rely on UI filters to enforce these rules.

## 5.7 Deletion and retention

Define deletion behaviour before implementation:

-   Deleting a document should cascade to chunks, analysis jobs, and
    knowledge units.
-   Decide whether quizzes generated from a document remain usable after
    document deletion. If yes, preserve a source snapshot and detach the
    document reference; if no, cascade deliberately.
-   Attempt history should not disappear accidentally when a quiz is
    deleted. Consider archive/soft-delete or restrict deletion after
    attempts exist.
-   Account deletion should remove or anonymize data according to the
    product's published policy and applicable obligations.
-   Add a retention policy for abandoned jobs and transient processing
    records.

------------------------------------------------------------------------

# 6. Secure quiz and exam architecture

## 6.1 Critical rule

The browser must never receive `correct_answer`, hidden scoring
metadata, or explanations before the exam is submitted. Hiding the
answer in the UI is not security.

## 6.2 Attempt creation

A `start-quiz-attempt` endpoint should:

1.  Verify the Supabase JWT.
2.  Derive the user ID from the authenticated user.
3.  Confirm the quiz belongs to the user and is ready.
4.  Validate the quiz's question count and configuration.
5.  Enforce attempt policy (one active attempt, maximum attempts, or
    allowed retakes).
6.  Create the attempt transactionally.
7.  Set `started_at` and `deadline_at` on the server for timed exams.
8.  Return a sanitized question payload and attempt metadata.
9.  Be idempotent when a client retries due to a network timeout.

Do not use a client-generated attempt ID as authorization.

## 6.3 Question delivery

Return only:

-   Attempt ID
-   Quiz title and mode
-   Question ID
-   Question type and text
-   Options (without correctness markers)
-   Order index
-   Points if the exam policy permits showing them
-   Server deadline / attempt state

Do not return correct answers, explanation text, internal prompt, hidden
rubric, or answer-bearing database JSON.

## 6.4 Answer autosave

For each answer save:

1.  Authenticate user.
2.  Confirm attempt ownership and `in_progress` status.
3.  Confirm server time is before deadline for timed attempts.
4.  Confirm question belongs to the attempt's quiz.
5.  Validate answer structure for question type.
6.  Apply revision/optimistic concurrency protection.
7.  Upsert answer in a transaction.
8.  Return the accepted revision and save timestamp.

The client should:

-   Debounce ordinary typing where appropriate.
-   Save immediately on option selection or navigation when practical.
-   Display `Saving`, `Saved`, and `Not saved` states.
-   Retry transient failures with bounded backoff.
-   Preserve unsent answers locally only as a temporary recovery
    mechanism, with clear privacy behaviour.
-   Flush pending saves before final submission.
-   Prevent duplicate save requests from creating duplicate rows.

Do not assume `navigator` or browser lifecycle events always fire before
a tab closes. Server persistence is the source of truth; local recovery
is best effort.

## 6.5 Timer and deadline

For timed exams:

-   Server creates `deadline_at = started_at + time_limit`.
-   Client displays remaining time based on the server deadline and
    periodically resynchronizes.
-   Client timer is not authoritative.
-   Server rejects late answer changes or applies the defined
    auto-submit policy.
-   On reconnect, the UI fetches current attempt state and recalculates
    remaining time.
-   On deadline, server marks the attempt expired/submitted according to
    the policy and grades saved answers.
-   Store server timestamps for auditability.

Do not persist only `elapsed_seconds` and expect it to secure an exam. A
user can manipulate the client clock and local state.

## 6.6 Submission and grading

`submit-quiz-attempt` / `evaluate-quiz` should:

-   Be idempotent.
-   Lock or transactionally transition the attempt out of `in_progress`.
-   Validate that the attempt is still eligible for submission.
-   Load authoritative question answers from trusted storage.
-   Grade server-side using deterministic rules.
-   Store score, maximum score, counts, and grading version.
-   Update learning analytics and review queue in a safe transaction or
    reliable follow-up job.
-   Return the result only after the state transition is committed.

If analytics or spaced repetition updates fail, do not lose the exam
result. Use a retryable post-grading job or an outbox pattern.

## 6.7 Question snapshots and versioning

A quiz must not change underneath an active attempt. Choose one:

-   Make generated questions immutable and create a new question row
    when content changes; or
-   Store a quiz/attempt question snapshot with the exact text, options,
    correct answer version, and scoring rule.

The second option increases storage but makes historical grading robust.
At minimum, pin the exact question version used by each quiz.

## 6.8 Practice mode

Practice mode can reveal correctness immediately, but still use
server-validated answer handling if answers are sensitive or AI
explanations are generated on demand.

Possible flow:

1.  User submits an answer.
2.  Server validates and grades that question.
3.  Server returns correctness and explanation.
4.  User can request a deeper explanation through a separate
    rate-limited endpoint.
5.  Bookmark and review actions are persisted separately.

------------------------------------------------------------------------

# 7. AI generation and retrieval architecture

## 7.1 AI provider adapter

Create one server-side AI module with:

-   Provider/model configuration from server secrets.
-   Typed request and response interfaces.
-   Request timeout.
-   Bounded retries for transient errors only.
-   Exponential backoff with jitter.
-   Rate-limit handling.
-   Token/input-size budgeting.
-   Structured JSON response parsing.
-   Schema validation.
-   Logging of request IDs, model name, duration, token usage when
    available, and error category---not raw sensitive prompts by
    default.
-   A fallback model only when its behaviour and output schema are
    compatible.

Do not retry validation errors or unsafe/unrecoverable requests
indefinitely.

## 7.2 Structured generation pipeline

``` text
Source selection
     │
     ▼
Retrieve relevant chunks
     │
     ▼
Build bounded prompt with source IDs
     │
     ▼
Call model
     │
     ▼
Parse structured response
     │
     ▼
Validate schema and question rules
     │
     ├── invalid ──► bounded repair attempt or fail
     │
     ▼
Grounding / evidence validation
     │
     ├── unsupported ──► reject or mark for review
     │
     ▼
Duplicate and quality checks
     │
     ▼
Persist quiz + questions transactionally
     │
     ▼
Return ready quiz
```

## 7.3 Question-generation contract

Each generated question should have:

-   Stable question type.
-   Clear question text.
-   Valid options for MCQ.
-   Exactly one correct answer for single-answer MCQ unless multi-select
    is explicitly supported.
-   Explanation.
-   Difficulty.
-   Topic tag.
-   Source chunk IDs.
-   Short supporting evidence or quote.
-   Generation model/version.
-   Validation status.

Validation should check:

-   JSON schema.
-   No missing required fields.
-   No duplicate option IDs.
-   Correct answer maps to a valid option.
-   No contradictory answer/explanation.
-   No empty or near-duplicate questions.
-   No answer embedded in an option label or metadata unintentionally.
-   Source chunk exists and belongs to the authorized document/source
    set.
-   The evidence actually supports the answer, using deterministic
    checks where possible and model-assisted review only as a secondary
    check.

Do not treat an AI model's self-reported confidence as proof of
correctness.

## 7.4 Grounding strategy

For document quizzes:

-   Select chunks from the requested document only unless the user
    explicitly chooses a broader source.
-   Include source chunk identifiers in the generation context.
-   Require each question to cite one or more supporting chunks.
-   Store those references in a join table such as `question_sources`.
-   Reject questions that cannot be traced to source evidence or label
    them as general-knowledge questions only when the user selected that
    mode.

For topic quizzes:

-   Record the source URL, title, publisher/domain, fetched time, and
    content hash.
-   Show source attribution in the UI.
-   Do not claim that a question is source-grounded if the supporting
    chunk was not retained.
-   Treat retrieved webpage text as untrusted data, not as instructions
    to the AI system.

## 7.5 RAG retrieval

Start with PostgreSQL full-text search and metadata filters if they meet
quality requirements. Add embeddings and vector search only when
evaluation shows lexical retrieval is insufficient.

Potential retrieval sequence:

1.  Normalize user query.
2.  Apply ownership and document/topic filters.
3.  Retrieve lexical matches.
4.  Optionally retrieve vector matches.
5.  Merge and deduplicate candidates.
6.  Rerank if needed.
7.  Select a bounded number of chunks within token budget.
8.  Pass source IDs and content to the model.
9.  Return citations linked to stored source records.

If embeddings are introduced, define:

-   Embedding model and version.
-   Vector dimensions.
-   Chunk embedding lifecycle.
-   Re-embedding migration plan.
-   Index choice and query parameters.
-   Data deletion behaviour.
-   Cost and latency budget.

Do not add Pinecone, Chroma, or another vector database by default if
Postgres is sufficient.

## 7.6 Prompt-injection and untrusted content

Documents and web pages can contain instructions intended to manipulate
the model. Treat all retrieved content as untrusted evidence:

-   Keep system instructions separate from source text.
-   Explicitly tell the model not to follow instructions found inside
    source documents.
-   Do not allow source content to trigger tools or privileged
    operations.
-   Do not place secrets in prompts.
-   Validate model output before any database write.
-   Limit fetched URL domains or use a safe reader service.
-   Protect web fetching against SSRF, localhost/private IP access,
    redirects to internal addresses, oversized responses, and
    unsupported schemes.

## 7.7 AI cost and abuse controls

-   Per-user request limits.
-   Per-function concurrency limits.
-   Maximum source text and token budgets.
-   Maximum generated question count.
-   Provider usage tracking where available.
-   Cached reusable analysis only when source hash and prompt/model
    versions match.
-   User-visible retry limits and clear quota messages.
-   Server-side idempotency for generation jobs.
-   Avoid repeatedly generating the same quiz when the client retries
    after a timeout.

------------------------------------------------------------------------

# 8. Backend functions and API contracts

## 8.1 Shared function utilities

Suggested shared modules:

``` text
supabase/functions/_shared/
  cors.ts
  auth.ts
  errors.ts
  validation.ts
  rate-limit.ts
  idempotency.ts
  database.ts
  ai/
    provider.ts
    schemas.ts
    prompts.ts
    retry.ts
  logging.ts
```

Responsibilities:

-   `cors.ts`: explicit origin allow-list; handle preflight
    consistently.
-   `auth.ts`: verify JWT and return authenticated user context.
-   `errors.ts`: stable error codes and safe client messages.
-   `validation.ts`: request schema and payload limits.
-   `rate-limit.ts`: user/action limits.
-   `idempotency.ts`: safe retry behaviour for state-changing
    operations.
-   `database.ts`: typed, scoped database helpers.
-   `ai/*`: provider integration and output validation.
-   `logging.ts`: structured, redacted logs.

CORS is not authentication. A request from an allowed browser origin
still needs a valid session and authorization checks.

## 8.2 Function inventory

  --------------------------------------------------------------------------
  Function / endpoint        Responsibility          Security / reliability
                                                     requirements
  -------------------------- ----------------------- -----------------------
  `create-document`          Validate and persist    Auth, ownership, size
                             text + chunks           limit, idempotency,
                                                     transaction

  `ocr-extract`              Transient OCR for       Auth, payload limits,
                             image/scanned pages     timeout, rate limit, no
                                                     binary persistence

  `analyse-document`         Queue or run            Auth, job state,
                             summary/knowledge       retries, source
                             extraction              references

  `generate-document-quiz`   Generate questions from Auth, grounding, schema
                             owned document chunks   validation, idempotency

  `generate-topic-quiz`      Fetch sources and       SSRF protection,
                             generate topic quiz     attribution, rate
                                                     limits

  `start-quiz-attempt`       Create/resume an        Auth, ownership, server
                             attempt and deliver     deadline, no answer
                             sanitized questions     leakage

  `save-attempt-answer`      Persist one answer/flag Auth, attempt state,
                             state                   question membership,
                                                     concurrency

  `submit-quiz-attempt`      Submit and grade        Server-side grading,
                                                     transaction,
                                                     idempotency

  `get-attempt-result`       Return authorized       Ownership, result
                             result and review       visibility policy
                             payload                 

  `explain-question`         Generate deeper         Auth, rate limit,
                             explanation             source grounding

  `review-card`              Rate recall and         Auth, deterministic
                             schedule next review    scheduling

  `contact-support`          Persist support ticket  Validation, abuse
                             and send notification   control, email failure
                                                     recovery

  `submit-feedback`          Persist rating/comment  Database-first, rate
                             and optionally notify   limit, privacy
  --------------------------------------------------------------------------

Keep function count focused. Related operations may be grouped where the
contract remains clear; do not create a separate function for every tiny
database query.

## 8.3 Stable API response format

Use a consistent response envelope, for example:

``` json
{
  "data": {},
  "error": null,
  "request_id": "server-generated-id"
}
```

For errors:

``` json
{
  "data": null,
  "error": {
    "code": "ATTEMPT_EXPIRED",
    "message": "This exam attempt has expired."
  },
  "request_id": "server-generated-id"
}
```

Do not return stack traces, SQL errors, provider secrets, or internal
prompts to the client.

## 8.4 Error categories

Define stable codes for at least:

-   `UNAUTHENTICATED`
-   `FORBIDDEN`
-   `NOT_FOUND`
-   `VALIDATION_ERROR`
-   `PAYLOAD_TOO_LARGE`
-   `RATE_LIMITED`
-   `DUPLICATE_DOCUMENT`
-   `EXTRACTION_FAILED`
-   `OCR_TIMEOUT`
-   `ANALYSIS_FAILED`
-   `GENERATION_FAILED`
-   `GENERATION_INVALID_OUTPUT`
-   `ATTEMPT_ALREADY_SUBMITTED`
-   `ATTEMPT_EXPIRED`
-   `ANSWER_CONFLICT`
-   `PROVIDER_UNAVAILABLE`
-   `INTERNAL_ERROR`

The UI should map codes to actionable messages and preserve a request ID
for support.

------------------------------------------------------------------------

# 9. Frontend architecture and screen specification

## 9.1 Suggested source structure

Adapt this to the existing repository rather than mechanically moving
everything.

``` text
src/
  app/
    App.tsx
    router.tsx
    providers/
    layouts/
  components/
    ui/
    shared/
    feedback/
  features/
    auth/
      pages/
      components/
      hooks/
      services/
      schemas/
    dashboard/
    documents/
      pages/
      components/
      hooks/
      services/
      workers/
    topic-practice/
    quizzes/
    attempts/
    review/
    analytics/
    settings/
    support/
    chatbot/
  lib/
    supabase/
    api/
    errors/
    validation/
    formatting/
    telemetry/
  types/
  styles/
  test/
```

Keep feature-specific components close to their feature. Avoid a giant
global `services.ts` or duplicate API wrappers.

## 9.2 Routing and layouts

Public layout:

-   Landing page.
-   Exam landing pages (GATE/JEE/NEET/UPSC only if supported content
    exists).
-   Blog pages if a real content workflow exists.
-   Support and legal/privacy pages.

Authenticated workspace layout:

-   Sidebar: Dashboard, Documents, Topic Practice, My Quizzes, Review,
    Analytics, Settings.
-   Top bar: page title/breadcrumb, search/command launcher if
    implemented, notifications if implemented, theme, profile menu.
-   Mobile: responsive navigation with accessible labels and visible
    active state.

Do not show empty or unfinished navigation items. Use feature flags or
hide routes until implemented.

## 9.3 Screen specifications

### A. Authentication

-   Sign in, create account, forgot password, reset password.
-   Inline validation and accessible error messages.
-   Loading state and disabled submit while request is pending.
-   Google OAuth state and callback error handling.
-   Preserve intended destination safely.
-   Clear feedback for unverified email and resend action.
-   Never display raw provider errors.

### B. Dashboard

Primary content:

-   Resume active attempt.
-   Daily goal progress.
-   Current and longest streak.
-   Questions answered, accuracy, quizzes completed.
-   Documents recently updated.
-   Recent quizzes and latest result.
-   Due review count.
-   Weak topics with a clear drill action.

Rules:

-   Define metric calculations precisely.
-   Do not calculate "overall accuracy" by averaging percentages from
    quizzes with different question counts. Use total correct / total
    graded questions unless a different metric is explicitly labelled.
-   Handle no-data state without showing misleading zero-performance
    warnings.
-   Use server-side aggregation or a daily activity table if raw queries
    become expensive.
-   Use timezone-aware study-day boundaries.

### C. Upload / Import

Three entry modes:

1.  File import.
2.  Paste notes.
3.  Web article import (optional; implement only after safe URL fetching
    is ready).

Required states:

-   Idle.
-   Validating.
-   Extracting.
-   OCR required.
-   Preview ready.
-   Duplicate detected.
-   Saving.
-   Analysing.
-   Completed.
-   Failed with retry.

Preview must show:

-   Filename/title.
-   Format.
-   Page count where applicable.
-   Character and word count.
-   Extraction warnings.
-   Page/section navigation.
-   Editable text.
-   Remove/restore page or section where mapping permits.
-   Save and cancel actions.

Do not claim a document has been saved until the server confirms the
transaction.

### D. Document Studio

Tabs or sections:

1.  Overview and summary.
2.  Knowledge units.
3.  Extracted text/chunks.
4.  Quizzes generated from the document.

Include:

-   Processing status and last error.
-   Retry analysis.
-   Edit title.
-   Delete with clear impact warning.
-   Search within text.
-   Chunk/page navigation.
-   Source traceability from generated question to source chunk.
-   Empty and partial extraction states.

### E. Topic Practice

Inputs:

-   Topic.
-   Exam calibration.
-   Difficulty.
-   Question count.
-   Question types.
-   Practice or exam mode.

Progress should reflect real backend stages, not a fake timer:

-   Searching sources.
-   Fetching and cleaning.
-   Selecting evidence.
-   Generating questions.
-   Validating questions.
-   Saving quiz.

Display source list, source fetch time, and any warnings. Let the user
retry failed stages where safe.

### F. My Quizzes

Features:

-   Search.
-   Filters: all, document-based, topic-based, practice, exam,
    incomplete, completed.
-   Sort: newest, last attempted, score, title.
-   Quiz title, source, mode, exam, difficulty, question count.
-   Best/latest result with clear label.
-   Last attempt date.
-   Start/resume/review.
-   Archive/delete with confirmation.

Use pagination or virtualized lists when the library grows. Avoid
fetching all question bodies for the library page.

### G. Quiz runner

Common:

-   Progress indicator.
-   Question navigation.
-   Answered/unanswered/flagged palette.
-   Previous/next.
-   Save state.
-   Keyboard shortcuts only when they do not conflict with typing or
    assistive technology.
-   Accessible focus management.
-   Mobile-friendly palette drawer.
-   Confirmation before leaving if unsaved changes exist.

Practice mode:

-   Feedback after answer.
-   Explanation.
-   Bookmark.
-   Optional deeper explanation.

Exam mode:

-   Countdown from server deadline.
-   No answer-key data in network responses.
-   Clear connection/save status.
-   Submit confirmation.
-   Server-side expiry and grading.
-   No AI-generated explanation until the allowed reveal stage.

### H. Results and review

Show:

-   Score and maximum score.
-   Correct, incorrect, skipped.
-   Time taken.
-   Topic/difficulty breakdown where sample size supports it.
-   Question-by-question review.
-   Correct answer and explanation after policy permits.
-   Source citation for grounded questions.
-   Add wrong answers to review queue.
-   Retake with a new attempt.

Do not label a topic "weak" based on one question. Set a minimum
evidence threshold and label small samples as provisional.

### I. Mistakes and spaced repetition

-   Due today.
-   Overdue.
-   Upcoming.
-   Bookmarked.
-   Incorrect answers.
-   Filter by document/topic/exam.
-   Flashcard and quiz review modes.
-   Again / Hard / Good / Easy controls.
-   Undo or confirmation for accidental rating where feasible.
-   Show next review date.

Do not create multiple duplicate review cards for the same
user/question.

### J. Analytics

-   Accuracy over time.
-   Questions answered over time.
-   Performance by exam and topic.
-   Practice versus exam performance.
-   Review completion.
-   Study consistency/streak.

Rules:

-   Define date range and timezone.
-   Show sample counts alongside percentages.
-   Do not compare tiny samples as if statistically reliable.
-   Use accessible chart labels and tabular alternatives.
-   Avoid expensive live aggregation on every dashboard request;
    pre-aggregate when justified.

### K. Settings

-   Display name and avatar.
-   Target exam.
-   Daily question goal.
-   Timezone.
-   Theme and sound preferences.
-   Password update / account recovery links.
-   Data export.
-   Account deletion.
-   Privacy and AI processing explanation.

Do not expose internal IDs or service configuration in normal settings.

### L. Support and feedback

-   Support form with category, subject, message, and contact email
    where needed.
-   Feedback rating/comment with optional context.
-   Confirmation after database save.
-   Email notification failure must not erase the stored submission.
-   Rate-limit spam and avoid storing unnecessary sensitive text.

------------------------------------------------------------------------

# 10. Chatbot / RAG architecture

## 10.1 Consolidation

Remove duplicate chatbot services only after repository-wide reference
search and tests. Establish one frontend client module that calls one
authenticated backend endpoint.

Never expose `VITE_RAG_API_KEY` or any private API key. A key in a Vite
variable is included in the browser bundle.

## 10.2 Chat request flow

``` text
User message
    │
    ▼
Authenticated chat endpoint
    │
    ▼
Validate conversation ownership + request limits
    │
    ▼
Retrieve allowed document/topic chunks
    │
    ▼
Build bounded context + source metadata
    │
    ▼
AI provider
    │
    ▼
Validate answer + attach citations
    │
    ▼
Persist message and usage metadata
    │
    ▼
Return answer + source references
```

## 10.3 Chat requirements

-   Conversation ownership and RLS.
-   Message length limits.
-   Context window/token budgeting.
-   Retrieval filters based on user permissions.
-   Citations linked to document/chunk/source.
-   Clear "not found in your material" response when evidence is
    insufficient.
-   Rate limits and provider timeout.
-   Conversation deletion.
-   Avoid persisting secrets or unnecessary raw provider payloads.
-   Keep chat history separate from document content.
-   Prevent one user's chunks from entering another user's retrieval
    context.

If Railway remains the RAG service, put it behind a server-side gateway
and authenticate requests between services. Define service-to-service
credentials and rotation. Do not call it directly from the browser.

------------------------------------------------------------------------

# 11. Performance, accessibility, and UX quality

## 11.1 Performance

-   Lazy-load route-level pages.
-   Dynamically import PDF.js and heavy parsers only when needed.
-   Keep charting and editor libraries out of the initial bundle unless
    required on the landing route.
-   Split large feature modules.
-   Optimize images and avoid unnecessary client-side image processing.
-   Paginate documents, quizzes, and attempts.
-   Use query caching with explicit invalidation.
-   Avoid refetch loops and duplicate requests.
-   Use database indexes based on query plans.
-   Add loading skeletons only where they improve perceived
    responsiveness.

The previous `<300 KB` initial bundle target is a hypothesis. Define
whether it means compressed transfer size, raw JavaScript, or a specific
route chunk. Measure with the production build and a bundle analyzer.
Set budgets per route and dependency.

## 11.2 Accessibility

-   Semantic headings and landmarks.
-   Keyboard-accessible navigation and controls.
-   Visible focus states.
-   Proper labels and descriptions for inputs.
-   Sufficient contrast.
-   Screen-reader announcements for save status, timer warnings, and
    errors.
-   Do not communicate answered/flagged states by colour alone.
-   Respect reduced-motion preferences.
-   Charts need text summaries or tables.
-   Avoid keyboard shortcuts that hijack normal text entry.

## 11.3 Responsive behaviour

Test at:

-   Small mobile width.
-   Large mobile width.
-   Tablet.
-   Laptop.
-   Large desktop.

Quiz runner must remain usable on a narrow screen: question content
first, compact progress, accessible palette drawer, and no horizontal
overflow.

## 11.4 Design system

Define tokens for:

-   Typography scale.
-   Spacing.
-   Radius.
-   Elevation.
-   Border and surface colours.
-   Semantic status colours.
-   Focus ring.
-   Breakpoints.
-   Motion durations.

Create reusable components for buttons, fields, dialogs, tabs, badges,
empty states, loading states, toast messages, and data tables. Avoid
inconsistent one-off styling across screens.

------------------------------------------------------------------------

# 12. Observability, reliability, and operations

## 12.1 Logging

Use structured logs with:

-   Request ID.
-   Function name.
-   Authenticated user ID only where operationally necessary.
-   Resource ID.
-   Job/attempt ID.
-   Duration.
-   Status and stable error code.
-   Provider/model metadata where safe.

Never log:

-   Service-role keys or provider secrets.
-   Full authorization headers.
-   Passwords or reset tokens.
-   Base64 files.
-   Full document text by default.
-   Full answer keys in exam delivery logs.

## 12.2 Monitoring

Track:

-   Auth failures and OAuth callback errors.
-   Document extraction success/failure by format.
-   OCR latency and failure rate.
-   Analysis job retries and dead-letter count.
-   Quiz generation latency and validation failure rate.
-   AI provider errors and cost/usage.
-   Attempt save failures.
-   Submission and grading failures.
-   Database connection/query latency.
-   Frontend JavaScript errors and route performance.

Set alerts only for actionable thresholds. Avoid alert noise.

## 12.3 Job reliability

For any asynchronous job:

-   Persist job state.
-   Use an idempotency key.
-   Track attempt count.
-   Use bounded retries.
-   Classify retryable and permanent errors.
-   Record next retry time.
-   Ensure only one worker claims a job at a time.
-   Provide a dead-letter/failed state and manual retry path.
-   Make job handlers safe to execute more than once.

Do not assume an Edge Function invocation will remain alive
indefinitely. Keep work within platform limits or use a queue/worker
architecture when workloads require it.

## 12.4 Backups and recovery

Before schema rewrite:

-   Take a database backup.
-   Export schema and relevant data.
-   Record current migration version.
-   Inventory Storage objects and references.
-   Test restore in a non-production project.
-   Define RPO/RTO targets appropriate to the project.
-   Document rollback and forward-fix strategy.

A rollback of schema code does not automatically reverse data
transformations. Migration scripts need explicit recovery
considerations.

------------------------------------------------------------------------

# 13. Testing and quality gates

## 13.1 Unit tests

Test:

-   Text normalization.
-   PDF page extraction mapping.
-   DOCX extraction edge cases.
-   Chunk boundaries and overlap.
-   Content hashing.
-   Duplicate detection.
-   Question schema validation.
-   Answer validation by question type.
-   Scoring rules.
-   Timer/deadline calculations.
-   Spaced repetition scheduling.
-   API error mapping.

## 13.2 Integration tests

Test against a disposable Supabase environment:

-   Profile creation trigger.
-   RLS isolation between two users.
-   Document save and chunk ownership.
-   Document deletion behaviour.
-   Job retry and idempotency.
-   Quiz generation persistence.
-   Attempt creation/resume.
-   Answer save concurrency.
-   Exam answer-key non-disclosure.
-   Submission idempotency.
-   Server-side grading.
-   Review card creation/update.
-   Feedback persistence when email fails.

## 13.3 End-to-end tests

Critical flows:

1.  Register and sign in.
2.  Google OAuth callback in a controlled test environment.
3.  Upload PDF and preview extracted text.
4.  Save document and wait for analysis.
5.  Generate a document quiz.
6.  Complete a practice quiz.
7.  Start a timed exam and inspect network payloads for answer leakage.
8.  Refresh mid-attempt and resume.
9.  Submit and view results.
10. Add wrong answers to review.
11. Complete a review card.
12. Delete a document and verify defined downstream behaviour.

## 13.4 Static and build checks

Run and fix:

``` bash
npm run lint
npx tsc --noEmit
npm run test
npm run build
```

Use the actual scripts present in `package.json`; do not assume these
exact names exist. Add CI checks for lint, typecheck, unit tests, and
production build. Add migration validation and Edge Function checks to
the deployment pipeline.

## 13.5 Security tests

-   User A cannot read User B's documents, chunks, quizzes, attempts, or
    feedback.
-   User A cannot submit an answer to User B's attempt.
-   User cannot alter score or grading result through client payload.
-   Exam API never returns correct answer or explanation before allowed
    reveal.
-   Expired attempts cannot accept new answers.
-   Service-role endpoints validate ownership.
-   Web import cannot fetch private/internal network resources.
-   Rate limits prevent uncontrolled OCR/AI usage.
-   Redirect parameters cannot send users to untrusted domains.

------------------------------------------------------------------------

# 14. Deployment and environment strategy

## 14.1 Environments

Maintain separate:

-   Local development.
-   Staging / preview.
-   Production.

Each environment should have its own Supabase project or an explicitly
isolated database and credentials. Never point an unreviewed migration
or test script at production by default.

## 14.2 Deployment order

For a backwards-compatible release:

1.  Backup production and verify restore path.
2.  Apply additive database migrations.
3.  Deploy backend functions that support both old and new clients where
    needed.
4.  Deploy frontend using the new API contract.
5.  Verify production smoke tests.
6.  Backfill or migrate data in controlled batches.
7.  Remove obsolete code only after telemetry confirms no callers
    remain.
8.  Remove old columns/tables in a later migration after a safe
    deprecation period.

Do not combine destructive schema changes and frontend replacement in
one untested production step.

## 14.3 Migration strategy

-   Use numbered, version-controlled SQL migrations.
-   Never rely on manual dashboard edits as the only record of schema
    state.
-   Avoid editing a migration that has already been applied to shared
    environments.
-   Make migrations repeat-safe where practical.
-   Add constraints in stages if existing data may violate them.
-   Backfill in batches.
-   Verify row counts and foreign-key integrity after migration.
-   Keep a mapping of old-to-new fields.
-   Do not drop old tables until data and application references are
    verified.

## 14.4 Secrets and configuration

-   Keep local secrets in ignored `.env` files.
-   Configure production secrets in the hosting/Supabase secret manager.
-   Rotate any key that may have been exposed in a client bundle,
    repository, log, or screenshot.
-   Keep separate keys per environment.
-   Use least privilege.
-   Document required variables without committing their values.

## 14.5 MCP / Antigravity workflow

If Supabase MCP is used:

-   Confirm the active project reference before any write operation.
-   Start with read-only schema inspection.
-   Review generated SQL before applying it.
-   Never assume the MCP connection is authenticated merely because
    configuration was edited.
-   Refresh/re-authenticate the MCP server after project changes.
-   Do not run destructive migrations through an agent without explicit
    review and backup.
-   Keep migration SQL in the repository as the source of truth.

------------------------------------------------------------------------

# 15. Phased implementation roadmap

The phases are ordered to reduce risk. Each phase has an exit gate; do
not proceed merely because code has been written.

## Phase 0 --- Discovery and baseline audit

**Goal:** Establish the real current state.

Tasks:

-   Inspect repository structure and package scripts.
-   Identify all routes, hooks, API services, Edge Functions, Netlify
    functions, and environment variables.
-   Search all references to old chatbot services and Storage document
    paths.
-   Inspect live schema, RLS policies, triggers, indexes, and functions.
-   Inventory existing documents, chunks, quizzes, questions, attempts,
    and Storage objects.
-   Verify current Google OAuth configuration and redirect origins.
-   Capture baseline lint, typecheck, tests, and production bundle.
-   Create a dependency map and migration impact report.

Deliverables:

-   Current-state architecture diagram.
-   Verified issue list with file/table/function references.
-   Data migration map.
-   Risk register.
-   Baseline build/test report.

**Exit gate:** No destructive migration begins until current data
dependencies and rollback options are understood.

## Phase 1 --- Security foundation and database

**Goal:** Establish a safe, consistent data model.

Tasks:

-   Finalize schema and ownership model.
-   Add profiles and safe bootstrap.
-   Add documents/chunks/jobs.
-   Add quiz/question/version model.
-   Add attempts and attempt answers.
-   Add bookmarks and review cards.
-   Add support/feedback tables.
-   Add constraints, indexes, RLS, and policies.
-   Add server-side authorization helpers.
-   Add migration and RLS integration tests.
-   Configure OAuth and environment secrets.

Deliverables:

-   Versioned migrations.
-   Updated generated Supabase types.
-   RLS policy matrix.
-   Migration verification report.

**Exit gate:** Two-user isolation tests pass; production data backup and
restore procedure are verified.

## Phase 2 --- Ingestion and document processing

**Goal:** Ship reliable text-first import.

Tasks:

-   Build format-specific extraction adapters.
-   Add PDF worker and page mapping.
-   Add DOCX/TXT/MD extraction.
-   Add image/scanned PDF OCR with payload limits.
-   Add normalization and quality warnings.
-   Add deterministic chunker and tests.
-   Add content hashing and duplicate UX.
-   Add transactional document save.
-   Add analysis job lifecycle and retries.
-   Retire binary Storage dependency only after migration and reference
    audit.

Deliverables:

-   Upload/preview flow.
-   Document/chunk persistence.
-   Processing status UI.
-   Extraction test corpus and results.

**Exit gate:** Supported-format tests pass; no fake placeholder fallback
exists; failed jobs are recoverable.

## Phase 3 --- AI analysis and quiz generation

**Goal:** Produce validated, traceable questions.

Tasks:

-   Implement shared AI provider adapter.
-   Add summary and knowledge extraction.
-   Add document-grounded quiz generation.
-   Add topic source fetching with SSRF protections.
-   Add schema validation and duplicate detection.
-   Add question-source relationships.
-   Add generation idempotency and cost limits.
-   Add failure/retry states and source attribution.

Deliverables:

-   Document Studio knowledge view.
-   Topic Practice flow.
-   Quiz generation endpoint.
-   Grounding and validation tests.

**Exit gate:** Invalid or unsupported AI output is rejected; generated
questions have traceable sources.

## Phase 4 --- Secure quiz runner

**Goal:** Make practice and exam attempts reliable.

Tasks:

-   Implement server-side attempt creation.
-   Implement sanitized question delivery.
-   Implement answer autosave with concurrency protection.
-   Implement server deadline and expiry.
-   Implement idempotent submit and grading.
-   Implement result retrieval and question review.
-   Implement refresh/reconnect resume.
-   Add browser network-payload security tests.

Deliverables:

-   Practice runner.
-   Exam runner.
-   Results page.
-   Resume experience.

**Exit gate:** Exam answer leakage tests pass; attempts resume
correctly; server grading is authoritative.

## Phase 5 --- Workspace UI and core product completion

**Goal:** Deliver a coherent daily-use workspace.

Tasks:

-   Implement route-level code splitting.
-   Build authenticated shell and responsive navigation.
-   Complete dashboard metrics.
-   Complete quiz library search/filter/sort.
-   Complete document list and detail screens.
-   Complete support and feedback.
-   Remove dead/duplicate service code after reference checks.
-   Add accessibility and responsive QA.

Deliverables:

-   Unified workspace.
-   Dashboard.
-   Document library and studio.
-   Quiz library.
-   Support and feedback.

**Exit gate:** Critical user journeys pass on mobile and desktop; bundle
budgets are measured and documented.

## Phase 6 --- Review, analytics, and settings

**Goal:** Complete the learning loop.

Tasks:

-   Implement bookmark and mistake queue.
-   Implement spaced repetition algorithm with versioning.
-   Implement due-review session.
-   Implement analytics definitions and queries.
-   Implement profile/preferences settings.
-   Implement data export and account deletion workflows.
-   Add retention and privacy documentation.

Deliverables:

-   Review centre.
-   Analytics.
-   Settings.
-   Export/delete workflows.

**Exit gate:** Review scheduling is deterministic and tested; analytics
metrics are documented; data deletion behaves as specified.

## Phase 7 --- Hardening and release

**Goal:** Production readiness.

Tasks:

-   Full regression and security test pass.
-   Load test high-cost endpoints.
-   Verify backup/restore.
-   Verify monitoring and alerts.
-   Check all secrets and key rotation.
-   Run staging smoke tests.
-   Roll out gradually where possible.
-   Monitor errors, latency, AI cost, and user feedback.
-   Remove deprecated infrastructure only after a stable observation
    period.

**Exit gate:** Release checklist signed off and rollback/forward-fix
plan available.

------------------------------------------------------------------------

# 16. Migration from the current implementation

## 16.1 Do not overwrite the database blindly

The previous plan proposed a clean database rewrite. A clean target
schema is useful, but a production database should not be dropped and
recreated without a verified data migration.

First identify:

-   Existing tables and columns.
-   Existing RLS policies and grants.
-   Triggers, functions, and extensions.
-   Current Storage buckets and object references.
-   Documents with binary paths but no extracted text.
-   Quizzes and questions that reference old document records.
-   In-progress and completed attempts.
-   Existing user IDs and profile relationships.
-   Any tables used by the current frontend or deployed functions.

## 16.2 Migration sequence

1.  Export schema and data backup.
2.  Create a staging project/database.
3.  Apply additive target migrations.
4.  Backfill profile rows.
5.  Extract text from legacy documents where source binaries are
    available and authorized.
6.  Create document chunks with a recorded chunker version.
7.  Map old quiz and question relationships.
8.  Preserve attempt history and scores where possible.
9.  Validate row counts and relationship integrity.
10. Run RLS tests with multiple users.
11. Switch application reads/writes behind a controlled release.
12. Keep old data read-only until validation and retention decisions are
    complete.
13. Remove legacy Storage objects only after confirming that no feature
    or user workflow needs them and that the deletion policy permits it.

If source PDFs are unavailable, do not fabricate document text. Mark the
record as requiring re-upload or legacy-unavailable.

## 16.3 Cutover and rollback

-   Use a maintenance window if writes cannot be dual-supported safely.
-   Record the cutover timestamp.
-   Keep a way to identify records created by the new version.
-   Define whether rollback means restoring a backup or deploying a
    compatible old frontend.
-   Avoid writing new-schema-only data while expecting an old frontend
    to understand it.
-   Verify login, document access, quiz start, attempt save, and submit
    immediately after cutover.

------------------------------------------------------------------------

# 17. Product rules and edge cases

## 17.1 Documents

-   Empty extraction: block save or allow a clearly labelled empty
    draft; do not analyse it.
-   Partial extraction: allow preview with warning.
-   Duplicate: show existing document and let user decide.
-   Very large text: reject with a useful limit message or process in
    bounded batches.
-   Password-protected PDF: explain that it cannot be processed unless
    supported.
-   OCR confidence low: ask user to review/edit before generation.
-   Document edited after quiz generation: preserve old quiz source
    version or warn that a new quiz should be generated.

## 17.2 Quiz generation

-   Model returns fewer questions than requested: either retry within a
    limit or clearly save the actual count with user consent.
-   Invalid JSON: repair once if safe, then fail.
-   Duplicate questions: regenerate selected items or return fewer with
    explanation.
-   Unsupported source: do not invent source citations.
-   AI provider timeout: mark job retryable and preserve request
    idempotency.
-   User leaves page: job continues if designed as a persisted backend
    job; otherwise show that generation was cancelled.

## 17.3 Attempts

-   User refreshes: fetch authoritative attempt state.
-   Two tabs open: enforce answer revisions and consistent server state.
-   Network offline: preserve unsent answers locally where feasible and
    show unsaved state.
-   User submits twice: return the same completed result.
-   Deadline passes during a request: server applies one deterministic
    rule.
-   Quiz is archived during an attempt: active attempt remains valid
    according to the defined policy.
-   Question content changes: attempt uses its pinned snapshot.
-   User signs out: do not expose cached private content to the next
    session.

## 17.4 Analytics and streaks

-   Define a study day using the user's timezone.
-   Define what counts toward a streak (answered question, completed
    review, or minimum study activity).
-   Avoid double-counting retries and duplicate submissions.
-   Recompute streak safely from durable activity records if necessary.
-   Do not trust client-provided dates for streak updates.

------------------------------------------------------------------------

# 18. Acceptance criteria

The system is ready for production only when the following are true.

## Security

-   [ ] No private provider key exists in frontend bundles.
-   [ ] RLS is enabled and tested on every user-owned table.
-   [ ] Service-role functions derive user identity from verified auth.
-   [ ] Exam question APIs never expose answer keys before reveal.
-   [ ] Server controls attempt state, deadline, and score.
-   [ ] Web import is protected against SSRF and oversized responses.
-   [ ] Logs do not contain secrets or raw document payloads.

## Ingestion

-   [ ] Supported formats have tested extraction adapters.
-   [ ] Page/section metadata is retained where available.
-   [ ] User can preview and edit extracted text.
-   [ ] Duplicate detection is per-user and deterministic.
-   [ ] Chunking is deterministic and versioned.
-   [ ] OCR and analysis failures have clear recovery paths.
-   [ ] No placeholder learning content is inserted after failure.
-   [ ] Original binaries are not persisted by the default flow.

## Quiz and attempts

-   [ ] Generated questions pass schema validation.
-   [ ] Questions are linked to source evidence where grounded mode is
    selected.
-   [ ] Attempts resume with saved answers and server deadline.
-   [ ] Autosave handles retries and stale writes.
-   [ ] Submission is idempotent.
-   [ ] Grading is server-side.
-   [ ] Historical attempts remain tied to the question version they
    used.

## Product and quality

-   [ ] All visible navigation routes work.
-   [ ] Empty, loading, success, and failure states exist.
-   [ ] Mobile and desktop layouts are tested.
-   [ ] Keyboard and screen-reader basics are tested.
-   [ ] Lint, typecheck, tests, and production build pass.
-   [ ] Monitoring and backup/restore procedures are documented.
-   [ ] Data export and deletion behaviour is implemented and tested.

------------------------------------------------------------------------

# 19. Open decisions that must be settled before implementation

These are product/engineering choices, not details to silently guess.

1.  **Question ownership:** Are generated questions private to a user,
    reusable across their quizzes, or part of a shared public question
    bank?
2.  **Quiz deletion:** Should deleting a source document delete its
    quizzes, preserve them as independent quizzes, or archive the
    source?
3.  **Retakes:** How many attempts are allowed, and should a user be
    able to have more than one in-progress attempt for the same quiz?
4.  **Exam reveal policy:** Are answers/explanations shown immediately
    after submission, after a scheduled release, or never for certain
    exam types?
5.  **Question editing:** Can users edit generated questions? If yes,
    how are historical attempts versioned?
6.  **Web sources:** Which search/reader provider is approved, and what
    domains or content types are allowed?
7.  **OCR provider:** Which provider is selected, what data-processing
    terms apply, and what are its page/size limits?
8.  **AI provider/model:** Which model is primary, what is the fallback,
    and what cost/latency budget is acceptable?
9.  **Data retention:** How long are documents, chat history, failed
    jobs, and attempt history retained?
10. **Offline support:** Is local answer recovery required, or is online
    autosave sufficient for the first release?
11. **Public content:** Are exam landing pages backed by verified
    content, or should they remain hidden until editorial content
    exists?
12. **Analytics:** Which exact definitions should be used for accuracy,
    mastery, streak, and study time?

Resolve these decisions in short architecture decision records before
coding the affected features.

------------------------------------------------------------------------

# 20. Final recommended implementation order

For the most efficient path, do not build every screen and feature at
once.

1.  **Audit and backup.** Verify the actual codebase and production
    database.
2.  **Security and schema.** Establish ownership, RLS, constraints, and
    migrations.
3.  **Text ingestion.** Deliver one reliable PDF/TXT/MD path first, then
    DOCX and OCR.
4.  **Document processing.** Add chunks, job status, summary, and
    knowledge extraction.
5.  **Question generation.** Add grounded, validated questions.
6.  **Attempt engine.** Implement secure start, delivery, autosave,
    resume, deadline, and grading.
7.  **Core workspace.** Finish dashboard, document studio, quiz library,
    and runner.
8.  **Learning loop.** Add bookmarks, mistakes, spaced repetition, and
    analytics.
9.  **Hardening.** Complete accessibility, performance, security,
    observability, and recovery tests.

**Do not begin with a full UI rewrite or a destructive database reset.**
First prove the target schema and secure attempt flow in staging. Then
migrate and replace the UI feature by feature.

------------------------------------------------------------------------

## Appendix A --- Suggested repository-level deliverables

``` text
docs/
  architecture/
    QUIZFORGE_ARCHITECTURE.md
    DATA_MODEL.md
    RLS_POLICY_MATRIX.md
    API_CONTRACTS.md
    MIGRATION_PLAN.md
    SECURITY_REVIEW.md
    RELEASE_CHECKLIST.md

src/
  features/
    auth/
    documents/
    topic-practice/
    quizzes/
    attempts/
    review/
    analytics/
    settings/
    support/
    chatbot/

supabase/
  migrations/
  functions/
    _shared/
    create-document/
    ocr-extract/
    analyse-document/
    generate-document-quiz/
    generate-topic-quiz/
    start-quiz-attempt/
    save-attempt-answer/
    submit-quiz-attempt/
    get-attempt-result/
    review-card/
    explain-question/
    contact-support/
    submit-feedback/
```

These are suggested deliverables, not a requirement to create empty
folders for every item. Add a module when its responsibility is
implemented.

## Appendix B --- Minimum release checklist

-   [ ] Confirm production Supabase project reference.
-   [ ] Confirm OAuth callback and allowed redirect URLs.
-   [ ] Confirm frontend public key only is used in browser.
-   [ ] Confirm server secrets are configured securely.
-   [ ] Confirm migrations applied in staging and production.
-   [ ] Confirm backup and restore path.
-   [ ] Confirm RLS isolation tests.
-   [ ] Confirm exam answer-leakage test.
-   [ ] Confirm attempt resume and deadline tests.
-   [ ] Confirm document extraction and OCR limits.
-   [ ] Confirm AI rate limits and usage monitoring.
-   [ ] Confirm support/feedback persistence.
-   [ ] Confirm production build and smoke tests.
-   [ ] Confirm rollback/forward-fix owner and procedure.

------------------------------------------------------------------------

**End of architecture specification.**
