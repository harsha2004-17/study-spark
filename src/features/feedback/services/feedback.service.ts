import { FeedbackRequest, FeedbackResponse } from "../types/feedback";

export const feedbackApi = {
  sendFeedback: async (data: FeedbackRequest): Promise<FeedbackResponse> => {
    const response = await fetch("/.netlify/functions/send-feedback", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  },
};
