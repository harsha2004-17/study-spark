const SUBMITTED_KEY = "quizforge_feedback_submitted";
const SHOWN_SESSION_KEY = "quizforge_feedback_shown_session";

export const feedbackStorage = {
  isSubmitted: (): boolean => {
    try {
      return localStorage.getItem(SUBMITTED_KEY) === "true";
    } catch (e) {
      console.warn("Storage access warning (localStorage):", e);
      return false;
    }
  },

  setSubmitted: (value: boolean): void => {
    try {
      if (value) {
        localStorage.setItem(SUBMITTED_KEY, "true");
      } else {
        localStorage.removeItem(SUBMITTED_KEY);
      }
    } catch (e) {
      console.warn("Storage write failure (localStorage):", e);
    }
  },

  isShownThisSession: (): boolean => {
    try {
      return sessionStorage.getItem(SHOWN_SESSION_KEY) === "true";
    } catch (e) {
      console.warn("Storage access warning (sessionStorage):", e);
      return false;
    }
  },

  setShownThisSession: (value: boolean): void => {
    try {
      if (value) {
        sessionStorage.setItem(SHOWN_SESSION_KEY, "true");
      } else {
        sessionStorage.removeItem(SHOWN_SESSION_KEY);
      }
    } catch (e) {
      console.warn("Storage write failure (sessionStorage):", e);
    }
  },

  clearSessionFlags: (): void => {
    try {
      sessionStorage.removeItem(SHOWN_SESSION_KEY);
    } catch (e) {
      console.warn("Storage write failure (sessionStorage):", e);
    }
  },
};
