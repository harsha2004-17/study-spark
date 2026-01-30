-- Add quiz mode and time limit columns to quizzes table
ALTER TABLE public.quizzes 
ADD COLUMN IF NOT EXISTS mode TEXT DEFAULT 'practice' CHECK (mode IN ('exam', 'practice'));