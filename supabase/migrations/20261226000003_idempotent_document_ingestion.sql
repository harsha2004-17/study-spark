-- Reuse an existing document when identical text is submitted again.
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
    ON CONFLICT (user_id, content_hash)
        WHERE content_hash IS NOT NULL
        DO NOTHING
    RETURNING id INTO v_doc_id;

    IF v_doc_id IS NULL THEN
        SELECT id INTO v_doc_id
        FROM public.documents
        WHERE user_id = v_user_id
          AND content_hash = p_content_hash;
        RETURN v_doc_id;
    END IF;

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
