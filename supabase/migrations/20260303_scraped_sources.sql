-- Scraped Sources Traceability
-- Stores the raw content fetched by SerpAPI + Firecrawl for each topic quiz.
-- Provides full audit trail: which URLs were used, what content was extracted,
-- and lets the UI show "Questions generated from the following sources."

CREATE TABLE IF NOT EXISTS public.scraped_sources (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id     UUID        NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  topic       TEXT        NOT NULL,
  url         TEXT        NOT NULL,
  domain      TEXT        NOT NULL,
  title       TEXT,
  content     TEXT,         -- cleaned markdown (truncated to ~10 KB for storage)
  char_count  INT,
  scraped_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for fast quiz-based lookups
CREATE INDEX IF NOT EXISTS scraped_sources_quiz_id_idx
  ON public.scraped_sources (quiz_id);

-- RLS: quiz owner can read their own sources
ALTER TABLE public.scraped_sources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "scraped_sources_owner_read"
  ON public.scraped_sources
  FOR SELECT
  USING (
    quiz_id IN (
      SELECT id FROM public.quizzes WHERE user_id = auth.uid()
    )
  );

-- Edge function (service role) can insert freely
CREATE POLICY "scraped_sources_service_insert"
  ON public.scraped_sources
  FOR INSERT
  WITH CHECK (true);
