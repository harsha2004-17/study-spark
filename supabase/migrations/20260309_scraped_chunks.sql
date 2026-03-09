-- Scraped Chunks: Content-faithful quiz generation
-- Stores every scraped URL's content broken into ~2000-char chunks.
-- Quizzes are generated FROM these DB-stored chunks (not in-memory content),
-- ensuring what's stored == what was used to generate questions.

-- ── scraped_chunks ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.scraped_chunks (
  id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id       UUID          NOT NULL REFERENCES public.scraped_sources(id) ON DELETE CASCADE,
  quiz_id         UUID          NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  chunk_index     INT           NOT NULL,  -- 0-based order within the source
  content         TEXT          NOT NULL,  -- ~2000 chars per chunk
  char_count      INT           NOT NULL,
  token_estimate  INT           NOT NULL,  -- ceil(char_count / 4) — approx GPT tokens
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
  UNIQUE (source_id, chunk_index)
);

-- Fast lookups by quiz (for assembling study material) and by source
CREATE INDEX IF NOT EXISTS scraped_chunks_quiz_id_idx
  ON public.scraped_chunks (quiz_id, source_id, chunk_index);

CREATE INDEX IF NOT EXISTS scraped_chunks_source_id_idx
  ON public.scraped_chunks (source_id);

-- RLS
ALTER TABLE public.scraped_chunks ENABLE ROW LEVEL SECURITY;

-- Quiz owner can read their own chunks
CREATE POLICY "scraped_chunks_owner_read"
  ON public.scraped_chunks
  FOR SELECT
  USING (
    quiz_id IN (
      SELECT id FROM public.quizzes WHERE user_id = auth.uid()
    )
  );

-- Edge function (service role) can insert freely
CREATE POLICY "scraped_chunks_service_insert"
  ON public.scraped_chunks
  FOR INSERT
  WITH CHECK (true);

-- ── questions: link to source chunk ──────────────────────────────────────
-- Records which chunk a question was primarily derived from.
ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS source_chunk_id UUID
  REFERENCES public.scraped_chunks(id) ON DELETE SET NULL;

-- ── scraped_sources: add chunk_count helper ───────────────────────────────
-- Convenience column updated by the edge function after chunking.
ALTER TABLE public.scraped_sources
  ADD COLUMN IF NOT EXISTS chunk_count INT DEFAULT 0;
