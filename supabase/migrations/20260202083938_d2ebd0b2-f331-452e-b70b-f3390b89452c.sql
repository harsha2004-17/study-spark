-- Create exam_type enum
CREATE TYPE public.exam_type AS ENUM ('general', 'gate', 'jee', 'neet', 'upsc');

-- Add exam_type column to quizzes table
ALTER TABLE public.quizzes 
ADD COLUMN exam_type public.exam_type DEFAULT 'general';

-- Add exam_type column to questions table for exam-specific questions
ALTER TABLE public.questions 
ADD COLUMN exam_relevance text;