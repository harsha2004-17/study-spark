const STORAGE_WELCOME_DISMISSED = 'quizforge_chatbot_welcome_dismissed';
const STORAGE_CHATBOT_USED = 'quizforge_chatbot_used';

/**
 * chatbotStorage - Manage persistence logic for chatbot onboarding welcome events.
 */
export const chatbotStorage = {
  /**
   * Checks if the welcome experience has been dismissed within the last 7 days.
   */
  isWelcomeDismissed(): boolean {
    try {
      const val = localStorage.getItem(STORAGE_WELCOME_DISMISSED);
      if (!val) return false;

      const timestamp = parseInt(val, 10);
      if (isNaN(timestamp)) return false;

      // 7 days in milliseconds = 7 * 24 * 60 * 60 * 1000
      const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
      const now = Date.now();

      if (now - timestamp < SEVEN_DAYS_MS) {
        return true; // Still within the 7-day silent window
      }

      // Elapsed, clean storage state
      localStorage.removeItem(STORAGE_WELCOME_DISMISSED);
      return false;
    } catch {
      return false;
    }
  },

  /**
   * Persists welcome experience dismissal with current timestamp.
   */
  dismissWelcome(): void {
    try {
      localStorage.setItem(STORAGE_WELCOME_DISMISSED, String(Date.now()));
    } catch {}
  },

  /**
   * Checks if user has successfully had a chat session previously.
   */
  hasUsedChat(): boolean {
    try {
      return localStorage.getItem(STORAGE_CHATBOT_USED) === 'true';
    } catch {
      return false;
    }
  },

  /**
   * Marks that the chatbot has been successfully used by the student.
   */
  setChatUsed(): void {
    try {
      localStorage.setItem(STORAGE_CHATBOT_USED, 'true');
    } catch {}
  }
};
