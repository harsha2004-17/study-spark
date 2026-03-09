export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type QuestionType = 'mcq' | 'true_false' | 'fill_blank';
export type DocumentStatus = 'uploading' | 'processing' | 'ready' | 'failed';
export type ExamType = 'general' | 'gate' | 'jee' | 'neet' | 'upsc';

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
  knowledge_unit_id: string | null;
  question_type: QuestionType;
  question_text: string;
  options: string[] | null;
  correct_answer: string;
  explanation: string | null;
  difficulty: DifficultyLevel;
  exam_relevance: string | null;
  source_chunk_id: string | null;
  created_at: string;
}

export interface Quiz {
  id: string;
  user_id: string;
  document_id: string | null;
  title: string;
  description: string | null;
  question_count: number;
  time_limit_minutes: number | null;
  mode: 'exam' | 'practice';
  exam_type: ExamType;
  topic_name?: string | null;
  source_type?: 'pdf' | 'topic';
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

export interface ScrapedSource {
  id: string;
  quiz_id: string;
  topic: string;
  url: string;
  domain: string;
  title: string | null;
  content: string | null;
  char_count: number | null;
  chunk_count: number | null;
  scraped_at: string;
}

export interface ScrapedChunk {
  id: string;
  source_id: string;
  quiz_id: string;
  chunk_index: number;
  content: string;
  char_count: number;
  token_estimate: number;
  created_at: string;
}

// Exam configuration for each competitive exam type
export const EXAM_CONFIG: Record<ExamType, {
  name: string;
  description: string;
  characteristics: string[];
}> = {
  general: {
    name: 'General Practice',
    description: 'Standard quiz for general learning',
    characteristics: ['Balanced difficulty', 'Mixed question types', 'Concept-focused'],
  },
  gate: {
    name: 'GATE',
    description: 'Graduate Aptitude Test in Engineering',
    characteristics: ['Higher weight on medium & hard', 'Numerical reasoning', 'Conceptual depth'],
  },
  jee: {
    name: 'JEE',
    description: 'Joint Entrance Examination',
    characteristics: ['Speed + accuracy', 'Concept application', 'Formula-based reasoning'],
  },
  neet: {
    name: 'NEET',
    description: 'National Eligibility cum Entrance Test',
    characteristics: ['High factual density', 'Memory + application', 'Biology-heavy'],
  },
  upsc: {
    name: 'UPSC',
    description: 'Union Public Service Commission',
    characteristics: ['Conceptual + factual mix', 'Broad coverage', 'Assertion-based thinking'],
  },
};
