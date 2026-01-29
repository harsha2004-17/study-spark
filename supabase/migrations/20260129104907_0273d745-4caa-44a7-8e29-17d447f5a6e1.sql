-- Create enum types
CREATE TYPE public.difficulty_level AS ENUM ('easy', 'medium', 'hard');
CREATE TYPE public.question_type AS ENUM ('mcq', 'true_false', 'fill_blank');
CREATE TYPE public.document_status AS ENUM ('uploading', 'processing', 'ready', 'failed');

-- Documents table
CREATE TABLE public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    filename TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER,
    page_count INTEGER,
    status document_status DEFAULT 'uploading',
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Knowledge units extracted from documents
CREATE TABLE public.knowledge_units (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE NOT NULL,
    topic TEXT NOT NULL,
    concepts JSONB DEFAULT '[]'::jsonb,
    definitions JSONB DEFAULT '[]'::jsonb,
    facts JSONB DEFAULT '[]'::jsonb,
    difficulty difficulty_level DEFAULT 'medium',
    source_page INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Questions generated from knowledge units
CREATE TABLE public.questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    knowledge_unit_id UUID REFERENCES public.knowledge_units(id) ON DELETE CASCADE NOT NULL,
    question_type question_type NOT NULL,
    question_text TEXT NOT NULL,
    options JSONB,
    correct_answer TEXT NOT NULL,
    explanation TEXT,
    difficulty difficulty_level DEFAULT 'medium',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Quizzes created by users
CREATE TABLE public.quizzes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    question_count INTEGER DEFAULT 0,
    time_limit_minutes INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Junction table for quiz questions
CREATE TABLE public.quiz_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id UUID REFERENCES public.quizzes(id) ON DELETE CASCADE NOT NULL,
    question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE NOT NULL,
    order_index INTEGER NOT NULL,
    UNIQUE(quiz_id, question_id)
);

-- Quiz attempts by users
CREATE TABLE public.quiz_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    quiz_id UUID REFERENCES public.quizzes(id) ON DELETE CASCADE NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    completed_at TIMESTAMP WITH TIME ZONE,
    score INTEGER,
    total_questions INTEGER,
    answers JSONB DEFAULT '{}'::jsonb,
    feedback JSONB
);

-- Enable RLS
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;

-- Documents policies
CREATE POLICY "Users can view their own documents"
    ON public.documents FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own documents"
    ON public.documents FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own documents"
    ON public.documents FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own documents"
    ON public.documents FOR DELETE
    USING (auth.uid() = user_id);

-- Knowledge units policies (accessible through documents)
CREATE POLICY "Users can view knowledge units from their documents"
    ON public.knowledge_units FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.documents 
        WHERE documents.id = knowledge_units.document_id 
        AND documents.user_id = auth.uid()
    ));

CREATE POLICY "Users can insert knowledge units to their documents"
    ON public.knowledge_units FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.documents 
        WHERE documents.id = knowledge_units.document_id 
        AND documents.user_id = auth.uid()
    ));

-- Questions policies
CREATE POLICY "Users can view questions from their documents"
    ON public.questions FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.knowledge_units ku
        JOIN public.documents d ON d.id = ku.document_id
        WHERE ku.id = questions.knowledge_unit_id 
        AND d.user_id = auth.uid()
    ));

CREATE POLICY "Users can insert questions to their documents"
    ON public.questions FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.knowledge_units ku
        JOIN public.documents d ON d.id = ku.document_id
        WHERE ku.id = questions.knowledge_unit_id 
        AND d.user_id = auth.uid()
    ));

-- Quizzes policies
CREATE POLICY "Users can view their own quizzes"
    ON public.quizzes FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own quizzes"
    ON public.quizzes FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own quizzes"
    ON public.quizzes FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own quizzes"
    ON public.quizzes FOR DELETE
    USING (auth.uid() = user_id);

-- Quiz questions policies
CREATE POLICY "Users can view quiz questions from their quizzes"
    ON public.quiz_questions FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.quizzes 
        WHERE quizzes.id = quiz_questions.quiz_id 
        AND quizzes.user_id = auth.uid()
    ));

CREATE POLICY "Users can insert quiz questions to their quizzes"
    ON public.quiz_questions FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.quizzes 
        WHERE quizzes.id = quiz_questions.quiz_id 
        AND quizzes.user_id = auth.uid()
    ));

-- Quiz attempts policies
CREATE POLICY "Users can view their own quiz attempts"
    ON public.quiz_attempts FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own quiz attempts"
    ON public.quiz_attempts FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own quiz attempts"
    ON public.quiz_attempts FOR UPDATE
    USING (auth.uid() = user_id);

-- Create storage bucket for PDFs
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('documents', 'documents', false, 52428800);

-- Storage policies
CREATE POLICY "Users can upload their own documents"
    ON storage.objects FOR INSERT
    WITH CHECK (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own documents"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own documents"
    ON storage.objects FOR DELETE
    USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for documents updated_at
CREATE TRIGGER update_documents_updated_at
    BEFORE UPDATE ON public.documents
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();