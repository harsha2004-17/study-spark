export type FeedbackRating = "Excellent" | "Good" | "Average" | "Poor";

export type FeedbackCategory =
  | "Quiz Generator"
  | "Practice"
  | "Dashboard"
  | "PDF Upload"
  | "Analytics & Sharing"
  | "Other";

export interface FeedbackSubmission {
  rating: FeedbackRating;
  category?: FeedbackCategory;
  text?: string;
  page?: string;
  submittedAt?: Date;
}

export interface FeedbackRequest {
  rating: number;
  feature: string;
  feedback: string;
}

export interface FeedbackResponse {
  success: boolean;
  message: string;
}

