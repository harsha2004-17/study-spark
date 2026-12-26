export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type QuestionType = 'mcq' | 'true_false' | 'fill_blank';
export type DocumentStatus = 'uploading' | 'processing' | 'ready' | 'failed';
export type ExamType = 'general' | 'gate' | 'jee' | 'neet' | 'upsc';

export type AttemptStatus = 'in_progress' | 'submitted' | 'graded' | 'expired' | 'abandoned';
export type SourceFormat = 'pdf' | 'docx' | 'txt' | 'md' | 'image' | 'paste' | 'web';

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  target_exam: ExamType | null;
  daily_question_goal: number;
  current_streak: number;
  longest_streak: number;
  last_study_date: string | null;
  timezone: string;
  preferences: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Document {
  id: string;
  user_id: string;
  filename: string;
  title?: string | null;
  original_filename?: string | null;
  source_format?: SourceFormat;
  content_text?: string | null;
  content_hash?: string | null;
  char_count?: number;
  word_count?: number;
  summary?: string | null;
  file_path: string | null;
  file_size: number | null;
  page_count: number | null;
  status: DocumentStatus;
  error_code?: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentChunk {
  id: string;
  document_id: string;
  user_id: string;
  chunk_index: number;
  content: string;
  char_count: number;
  token_estimate: number;
  page_start: number | null;
  page_end: number | null;
  chunker_version: number;
  quiz_count?: number;
  subject?: string | null;
  is_template?: boolean;
  created_at: string;
}

export interface SpacedRepetitionCard {
  id: string;
  user_id: string;
  question_id: string;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_at: string;
  last_reviewed_at: string | null;
  last_rating: 'again' | 'hard' | 'good' | 'easy' | null;
  algorithm_version: number;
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
  quiz_count?: number;
  subject?: string | null;
  is_template?: boolean;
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
  quiz_count?: number;
  subject?: string | null;
  is_template?: boolean;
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
  quiz_count?: number;
  subject?: string | null;
  is_template?: boolean;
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
  share_link_id?: string | null;
  status?: AttemptStatus;
  current_index?: number;
  started_at: string;
  deadline_at?: string | null;
  submitted_at?: string | null;
  completed_at: string | null;
  duration_seconds?: number | null;
  score: number | null;
  max_score?: number | null;
  correct_count?: number | null;
  answered_count?: number | null;
  total_questions: number | null;
  answers: Record<string, string> | null;
  feedback: QuizFeedback | null;
}

export interface AttemptQuestionSnapshot {
  id: string;
  attempt_id: string;
  question_id: string | null;
  order_index: number;
  question_type: QuestionType;
  question_text: string;
  options: string[] | null;
  correct_answer: string;
  explanation: string | null;
  difficulty: DifficultyLevel | null;
  topic_tag: string | null;
  marks: number;
  negative_marks: number;
  source_info: { chapter?: string | null; exam_relevance?: string | null; topic_tag?: string | null } | null;
  user_answer: string | null;
  is_correct: boolean | null;
  marks_awarded: number;
  time_spent_seconds: number | null;
}

export interface QuizShareLink {
  id: string;
  quiz_id: string;
  created_by: string;
  share_token: string;
  is_enabled: boolean;
  access_mode: 'public' | 'link_only';
  expires_at: string | null;
  max_participants: number | null;
  allow_multiple_attempts: boolean;
  allow_template_reuse: boolean;
  show_results_after_submit: boolean;
  visit_count: number;
  created_at: string;
  updated_at: string;
}

export interface QuizFeedback {
  score: number;
  total: number;
  marks_obtained?: number;
  max_marks?: number;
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
    topic_tag?: string | null;
    marks_awarded?: number;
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
  quiz_count?: number;
  subject?: string | null;
  is_template?: boolean;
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
