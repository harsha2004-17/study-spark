-- Phase 1.2: Text-first documents, deterministic chunks, and analysis jobs

-- Make file_path optional so new text-first documents store 0 bytes in Storage
ALTER TABLE public.documents
    ALTER COLUMN file_path DROP NOT NULL;

ALTER TABLE public.documents
    ADD COLUMN IF NOT EXISTS title TEXT,
    ADD COLUMN IF NOT EXISTS original_filename TEXT,
    ADD COLUMN IF NOT EXISTS source_format TEXT DEFAULT 'pdf' CHECK (source_format IN ('pdf', 'docx', 'txt', 'md', 'image', 'paste', 'web')),
    ADD COLUMN IF NOT EXISTS content_text TEXT,
    ADD COLUMN IF NOT EXISTS content_hash TEXT,
    ADD COLUMN IF NOT EXISTS normalization_version INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS char_count INTEGER NOT NULL DEFAULT 0 CHECK (char_count >= 0),
    ADD COLUMN IF NOT EXISTS word_count INTEGER NOT NULL DEFAULT 0 CHECK (word_count >= 0),
    ADD COLUMN IF NOT EXISTS summary TEXT,
    ADD COLUMN IF NOT EXISTS error_code TEXT;

-- Backfill title and original_filename from legacy filename
UPDATE public.documents
SET
    title = COALESCE(title, regexp_replace(filename, '\.[^.]+$', '')),
    original_filename = COALESCE(original_filename, filename)
WHERE title IS NULL OR original_filename IS NULL;

CREATE INDEX IF NOT EXISTS documents_user_updated_idx
    ON public.documents (user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS documents_user_status_idx
    ON public.documents (user_id, status);

CREATE UNIQUE INDEX IF NOT EXISTS documents_user_content_hash_uidx
    ON public.documents (user_id, content_hash)
    WHERE content_hash IS NOT NULL;

-- Deterministic document chunks with full-text search index
CREATE TABLE IF NOT EXISTS public.document_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL CHECK (chunk_index >= 0),
    content TEXT NOT NULL,
    char_count INTEGER NOT NULL CHECK (char_count >= 0),
    token_estimate INTEGER NOT NULL CHECK (token_estimate >= 0),
    page_start INTEGER,
    page_end INTEGER,
    section_path TEXT[],
    chunker_version INTEGER NOT NULL DEFAULT 1,
    tsv tsvector GENERATED ALWAYS AS (to_tsvector('simple', content)) STORED,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (document_id, chunk_index),
    CHECK (page_end IS NULL OR page_start IS NULL OR page_end >= page_start)
);

CREATE INDEX IF NOT EXISTS document_chunks_tsv_idx
    ON public.document_chunks USING GIN (tsv);

CREATE INDEX IF NOT EXISTS document_chunks_doc_idx
    ON public.document_chunks (document_id, chunk_index);

CREATE INDEX IF NOT EXISTS document_chunks_user_doc_idx
    ON public.document_chunks (user_id, document_id);

ALTER TABLE public.document_chunks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own document chunks" ON public.document_chunks;
CREATE POLICY "Users can view their own document chunks"
    ON public.document_chunks FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert chunks for their own documents" ON public.document_chunks;
CREATE POLICY "Users can insert chunks for their own documents"
    ON public.document_chunks FOR INSERT
    WITH CHECK (
        auth.uid() = user_id
        AND EXISTS (
            SELECT 1 FROM public.documents d
            WHERE d.id = document_chunks.document_id
            AND d.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can delete their own document chunks" ON public.document_chunks;
CREATE POLICY "Users can delete their own document chunks"
    ON public.document_chunks FOR DELETE
    USING (auth.uid() = user_id);

-- Asynchronous document analysis job tracking
CREATE TABLE IF NOT EXISTS public.document_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    job_type TEXT NOT NULL CHECK (job_type IN ('analyse_document', 'ocr_extract')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
    attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
    max_attempts INTEGER NOT NULL DEFAULT 3 CHECK (max_attempts > 0),
    next_attempt_at TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ,
    last_error_code TEXT,
    last_error_message TEXT,
    idempotency_key TEXT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS document_jobs_doc_idx
    ON public.document_jobs (document_id, created_at DESC);

ALTER TABLE public.document_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own document jobs" ON public.document_jobs;
CREATE POLICY "Users can view their own document jobs"
    ON public.document_jobs FOR SELECT
    USING (auth.uid() = user_id);

DROP TRIGGER IF EXISTS update_document_jobs_updated_at ON public.document_jobs;
CREATE TRIGGER update_document_jobs_updated_at
    BEFORE UPDATE ON public.document_jobs
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Enhance knowledge_units with chunk traceability and formulas
ALTER TABLE public.knowledge_units
    ADD COLUMN IF NOT EXISTS chunk_id UUID REFERENCES public.document_chunks(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS formulas JSONB DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS evidence_quote TEXT,
    ADD COLUMN IF NOT EXISTS extraction_version INTEGER NOT NULL DEFAULT 1;

DROP POLICY IF EXISTS "Users can delete knowledge units from their documents" ON public.knowledge_units;
CREATE POLICY "Users can delete knowledge units from their documents"
    ON public.knowledge_units FOR DELETE
    USING (EXISTS (
        SELECT 1 FROM public.documents d
        WHERE d.id = knowledge_units.document_id
        AND d.user_id = auth.uid()
    ));

-- Transactional RPC to create a text-first document, its chunks, and analysis job atomically
CREATE OR REPLACE FUNCTION public.create_document_with_chunks(
    p_title TEXT,
    p_original_filename TEXT,
    p_source_format TEXT,
    p_content_text TEXT,
    p_content_hash TEXT,
    p_normalization_version INTEGER,
    p_char_count INTEGER,
    p_word_count INTEGER,
    p_page_count INTEGER,
    p_chunks JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_doc_id UUID;
    v_chunk JSONB;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'UNAUTHENTICATED';
    END IF;

    INSERT INTO public.documents (
        user_id,
        filename,
        title,
        original_filename,
        source_format,
        content_text,
        content_hash,
        normalization_version,
        char_count,
        word_count,
        page_count,
        status
    ) VALUES (
        v_user_id,
        COALESCE(NULLIF(trim(p_original_filename), ''), trim(p_title)),
        trim(p_title),
        p_original_filename,
        p_source_format,
        p_content_text,
        p_content_hash,
        COALESCE(p_normalization_version, 1),
        GREATEST(0, COALESCE(p_char_count, char_length(p_content_text))),
        GREATEST(0, COALESCE(p_word_count, 0)),
        p_page_count,
        'processing'
    )
    RETURNING id INTO v_doc_id;

    FOR v_chunk IN SELECT * FROM jsonb_array_elements(COALESCE(p_chunks, '[]'::jsonb))
    LOOP
        INSERT INTO public.document_chunks (
            document_id,
            user_id,
            chunk_index,
            content,
            char_count,
            token_estimate,
            page_start,
            page_end,
            chunker_version
        ) VALUES (
            v_doc_id,
            v_user_id,
            (v_chunk->>'chunk_index')::INTEGER,
            v_chunk->>'content',
            (v_chunk->>'char_count')::INTEGER,
            (v_chunk->>'token_estimate')::INTEGER,
            NULLIF(v_chunk->>'page_start', '')::INTEGER,
            NULLIF(v_chunk->>'page_end', '')::INTEGER,
            COALESCE(NULLIF(v_chunk->>'chunker_version', '')::INTEGER, 1)
        );
    END LOOP;

    INSERT INTO public.document_jobs (
        document_id,
        user_id,
        job_type,
        status,
        idempotency_key
    ) VALUES (
        v_doc_id,
        v_user_id,
        'analyse_document',
        'pending',
        'analyse:' || v_doc_id::text || ':v1'
    );

    RETURN v_doc_id;
END;
$$;
