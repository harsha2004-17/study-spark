export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type QuestionType = 'mcq' | 'true_false' | 'fill_blank';
export type DocumentStatus = 'uploading' | 'processing' | 'ready' | 'failed';

export interface Document {
  id: string;
  user_id: string;
  filename: string;
  file_path: string;
  file_size: number | null;
  page_count: number | null;
  status: DocumentStatus;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeUnit {
  id: string;
  document_id: string;
  topic: string;
  concepts: string[];
  definitions: { term: string; definition: string }[];
  facts: string[];
  difficulty: DifficultyLevel;
  source_page: number | null;
  created_at: string;
}

export interface Question {
  id: string;
  knowledge_unit_id: string;
  question_type: QuestionType;
  question_text: string;
  options: string[] | null;
  correct_answer: string;
  explanation: string | null;
  difficulty: DifficultyLevel;
  created_at: string;
}

export interface Quiz {
  id: string;
  user_id: string;
  document_id: string;
  title: string;
  description: string | null;
  question_count: number;
  time_limit_minutes: number | null;
  mode: 'exam' | 'practice';
  created_at: string;
}

export interface QuizQuestion {
  id: string;
  quiz_id: string;
  question_id: string;
  order_index: number;
}

export interface QuizAttempt {
  id: string;
  user_id: string;
  quiz_id: string;
  started_at: string;
  completed_at: string | null;
  score: number | null;
  total_questions: number | null;
  answers: Record<string, string> | null;
  feedback: QuizFeedback | null;
}

export interface QuizFeedback {
  score: number;
  total: number;
  percentage: number;
  weak_topics: string[];
  strong_topics: string[];
  suggestions: string[];
  question_feedback: {
    question_id: string;
    correct: boolean;
    user_answer: string;
    correct_answer: string;
    explanation: string | null;
  }[];
}

export interface QuizWithQuestions extends Quiz {
  questions: (Question & { order_index: number })[];
}
