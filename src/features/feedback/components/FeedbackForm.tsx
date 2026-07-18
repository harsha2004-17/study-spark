import React, { useState } from "react";
import { Star, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { feedbackApi } from "../services/feedback.service";
import { trackEvent } from "@/lib/analytics";

interface ValidationErrors {
  rating?: string;
  feature?: string;
  feedback?: string;
}

const getFeedbackError = (text: string): string | undefined => {
  const trimmed = text.trim();
  if (trimmed === "") {
    return "Feedback is required.";
  }
  if (trimmed.length < 10) {
    return "Feedback must contain at least 10 characters.";
  }
  if (trimmed.length > 500) {
    return "Maximum length is 500 characters.";
  }
  return undefined;
};

interface FeedbackFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
  showSuccessMessageInline?: boolean;
}

export function FeedbackForm({ onSuccess, onCancel, showSuccessMessageInline = false }: FeedbackFormProps) {
  const [selectedRating, setSelectedRating] = useState<number | null>(null);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [selectedFeature, setSelectedFeature] = useState<string>("");
  const [feedbackText, setFeedbackText] = useState<string>("");
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedSuccessfully, setSubmittedSuccessfully] = useState<boolean>(false);

  const { toast } = useToast();

  const handleSelectRating = (value: number) => {
    setSelectedRating(value);
    if (errors.rating) {
      setErrors((prev) => ({ ...prev, rating: undefined }));
    }
  };

  const handleSelectFeature = (value: string) => {
    setSelectedFeature(value);
    if (errors.feature) {
      setErrors((prev) => ({ ...prev, feature: undefined }));
    }
  };

  const handleFeedbackTextChange = (text: string) => {
    setFeedbackText(text);
    if (errors.feedback) {
      setErrors((prev) => ({ ...prev, feedback: getFeedbackError(text) }));
    }
  };

  const handleCancel = () => {
    setSelectedRating(null);
    setHoveredRating(null);
    setSelectedFeature("");
    setFeedbackText("");
    setErrors({});
    if (onCancel) {
      onCancel();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const newErrors: ValidationErrors = {};

    if (selectedRating === null) {
      newErrors.rating = "Please select a rating.";
    }

    if (!selectedFeature) {
      newErrors.feature = "Please select a feature.";
    }

    const feedbackErr = getFeedbackError(feedbackText);
    if (feedbackErr) {
      newErrors.feedback = feedbackErr;
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await feedbackApi.sendFeedback({
        rating: selectedRating!,
        feature: selectedFeature,
        feedback: feedbackText.trim(),
      });

      if (response.success) {
        toast({
          title: "Success",
          description: "Thank you! Your feedback has been submitted.",
        });
        trackEvent('feedback_submitted', { rating: selectedRating, feature: selectedFeature });
        handleCancel();
        setSubmittedSuccessfully(true);
        if (onSuccess) {
          onSuccess();
        }
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: response.message || "Failed to submit feedback. Please try again.",
        });
      }
    } catch (error) {
      console.error("Feedback submit error:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to submit feedback. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (showSuccessMessageInline && submittedSuccessfully) {
    return (
      <div className="text-center py-8 space-y-4 animate-fade-in">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-100 text-green-600 mb-2">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-foreground">
          Thank you for helping improve QuizForge!
        </h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Your feedback has been received. Our team reviews every submission to enhance the platform experience.
        </p>
        <div className="pt-4">
          <Button onClick={() => window.location.href = "/"} variant="outline" className="w-full sm:w-auto">
            Return to Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-6">
        {/* Rating Section */}
        <div
          className="space-y-2"
          role="group"
          aria-labelledby="rating-label"
          aria-describedby={errors.rating ? "rating-error" : undefined}
          aria-required="true"
        >
          <span id="rating-label" className="text-sm font-medium leading-none">
            How would you rate your experience?
          </span>
          <div
            className="flex items-center gap-1.5 mt-1"
            onMouseLeave={() => setHoveredRating(null)}
          >
            {[1, 2, 3, 4, 5].map((value) => {
              const isActive = hoveredRating !== null
                ? value <= hoveredRating
                : selectedRating !== null && value <= selectedRating;
              return (
                <button
                  key={value}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSelectRating(value)}
                  onMouseEnter={() => setHoveredRating(value)}
                  className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm transition-transform active:scale-95 disabled:pointer-events-none disabled:opacity-50"
                  aria-label={`Rate ${value} stars`}
                >
                  <Star
                    className={cn(
                      "h-6 w-6 transition-colors duration-150",
                      isActive
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  />
                </button>
              );
            })}
          </div>
          {errors.rating && (
            <p
              id="rating-error"
              role="alert"
              aria-live="polite"
              className="text-sm text-destructive animate-fade-in mt-1"
            >
              {errors.rating}
            </p>
          )}
        </div>

        {/* Feature Selection */}
        <div className="space-y-2">
          <Label htmlFor="feature-select" className="text-sm font-medium leading-none">
            Which feature would you like to give feedback about?
          </Label>
          <Select
            value={selectedFeature}
            onValueChange={handleSelectFeature}
            disabled={isSubmitting}
          >
            <SelectTrigger
              id="feature-select"
              className="w-full mt-1.5"
              aria-describedby={errors.feature ? "feature-error" : undefined}
              aria-required="true"
            >
              <SelectValue placeholder="Select a feature" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Dashboard">Dashboard</SelectItem>
              <SelectItem value="Quiz Generation">Quiz Generation</SelectItem>
              <SelectItem value="Practice Mode">Practice Mode</SelectItem>
              <SelectItem value="Upload">Upload</SelectItem>
              <SelectItem value="AI Chatbot">AI Chatbot</SelectItem>
              <SelectItem value="Authentication">Authentication</SelectItem>
              <SelectItem value="Performance">Performance</SelectItem>
              <SelectItem value="UI / Design">UI / Design</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
          {errors.feature && (
            <p
              id="feature-error"
              role="alert"
              aria-live="polite"
              className="text-sm text-destructive animate-fade-in mt-1"
            >
              {errors.feature}
            </p>
          )}
        </div>

        {/* Feedback Textarea */}
        <div className="space-y-2">
          <Label htmlFor="feedback-text" className="text-sm font-medium leading-none">
            Your Feedback
          </Label>
          <Textarea
            id="feedback-text"
            value={feedbackText}
            onChange={(e) => handleFeedbackTextChange(e.target.value)}
            placeholder="Tell us what you liked, what could be improved, or report an issue..."
            className="min-h-[120px] resize-none mt-1.5"
            maxLength={500}
            aria-describedby={errors.feedback ? "feedback-error" : undefined}
            aria-required="true"
            disabled={isSubmitting}
          />
          <div className="flex justify-between items-start mt-1.5">
            <div className="flex-1">
              {errors.feedback && (
                <p
                  id="feedback-error"
                  role="alert"
                  aria-live="polite"
                  className="text-sm text-destructive animate-fade-in"
                >
                  {errors.feedback}
                </p>
              )}
            </div>
            <div className="text-xs text-muted-foreground text-right select-none ml-4 whitespace-nowrap">
              {feedbackText.length} / 500 characters
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 mt-6">
        <Button
          type="button"
          variant="outline"
          onClick={handleCancel}
          className="w-full sm:w-auto"
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Submitting...
            </>
          ) : (
            "Submit"
          )}
        </Button>
      </div>
    </form>
  );
}
