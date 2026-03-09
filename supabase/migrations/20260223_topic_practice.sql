-- Topic Practice Mode: schema changes
-- Make document_id nullable on quizzes (topic quizzes have no document)
ALTER TABLE public.quizzes
  ALTER COLUMN document_id DROP NOT NULL;

-- Drop the existing FK so we can recreate it without NOT NULL enforcement
ALTER TABLE public.quizzes
  DROP CONSTRAINT IF EXISTS quizzes_document_id_fkey;

ALTER TABLE public.quizzes
  ADD CONSTRAINT quizzes_document_id_fkey
  FOREIGN KEY (document_id) REFERENCES public.documents(id) ON DELETE CASCADE;

-- Add topic_name for topic-based quizzes
ALTER TABLE public.quizzes
  ADD COLUMN IF NOT EXISTS topic_name TEXT;

-- Add source_type to distinguish PDF vs topic quizzes
ALTER TABLE public.quizzes
  ADD COLUMN IF NOT EXISTS source_type TEXT DEFAULT 'pdf'
  CHECK (source_type IN ('pdf', 'topic'));

-- Make knowledge_unit_id nullable on questions (topic questions have no KU)
ALTER TABLE public.questions
  ALTER COLUMN knowledge_unit_id DROP NOT NULL;
