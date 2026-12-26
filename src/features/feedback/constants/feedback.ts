import { FeedbackRating, FeedbackCategory } from "../types/feedback";

export const FEEDBACK_RATINGS: { value: FeedbackRating; label: string }[] = [
  { value: "Excellent", label: "Excellent" },
  { value: "Good", label: "Good" },
  { value: "Average", label: "Average" },
  { value: "Poor", label: "Poor" },
];

export const FEEDBACK_CATEGORIES: FeedbackCategory[] = [
  "Quiz Generator",
  "Practice",
  "Dashboard",
  "PDF Upload",
  "Analytics & Sharing",
  "Other",
];

export const MAX_FEEDBACK_LENGTH = 500;
