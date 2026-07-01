const GA_ID = import.meta.env.VITE_GA_ID || 'G-59YQ6RK9RZ';

/**
 * Production Guard Check
 */
export const analyticsEnabled =
  import.meta.env.PROD ||
  import.meta.env.VITE_ENABLE_ANALYTICS === 'true';

/**
 * Check if Google Analytics is loaded, enabled, and ready to accept events
 */
export const isAnalyticsReady = (): boolean => {
  return (
    analyticsEnabled &&
    typeof window !== 'undefined' &&
    typeof window.gtag === 'function'
  );
};

/**
 * Initialize Google Analytics 4 Config dynamically
 */
export const initAnalytics = () => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag("config", GA_ID, {
      send_page_view: false,
      debug_mode: import.meta.env.DEV || import.meta.env.VITE_ENABLE_ANALYTICS === 'true'
    });
    console.log('Google Analytics config initialized dynamically. DebugMode:', import.meta.env.DEV || import.meta.env.VITE_ENABLE_ANALYTICS === 'true');
  } catch (error) {
    console.error('Failed to configure Google Analytics config:', error);
  }
};

/**
 * Track SPA Page View
 */
export const trackPage = (path: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag("event", "page_view", {
      page_path: path,
      page_location: window.location.href,
      page_title: document.title,
    });
  } catch (error) {
    console.error('Failed to send pageview:', error);
  }
};

/**
 * Authentication Events (Google Recommended: login, sign_up)
 */
export const trackLogin = (method: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'login', { method });
  } catch (error) {
    console.error('Failed to track login event:', error);
  }
};

export const trackSignup = (method: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'sign_up', { method });
  } catch (error) {
    console.error('Failed to track signup event:', error);
  }
};

export const trackGoogleLogin = () => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'google_login', { method: 'google' });
  } catch (error) {
    console.error('Failed to track google login event:', error);
  }
};

export const trackLogout = () => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'logout');
  } catch (error) {
    console.error('Failed to track logout event:', error);
  }
};

/**
 * PDF Feature Events
 */
export const trackPDFUpload = (filename: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'pdf_upload', {
      file_name: filename,
      file_type: 'pdf',
    });
  } catch (error) {
    console.error('Failed to track PDF upload event:', error);
  }
};

export const trackPDFProcessingStarted = (docId: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'pdf_processing_started', { document_id: docId });
  } catch (error) {
    console.error('Failed to track PDF processing started event:', error);
  }
};

export const trackPDFProcessingCompleted = (docId: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'pdf_processing_completed', { document_id: docId });
  } catch (error) {
    console.error('Failed to track PDF processing completed event:', error);
  }
};

export const trackPDFUploadFailed = (filename: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'pdf_upload_failed', { file_name: filename });
  } catch (error) {
    console.error('Failed to track PDF upload failed event:', error);
  }
};

/**
 * Quiz Generation Events
 */
export const trackQuizGenerationStarted = (filename: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'quiz_generation_started', { file_name: filename });
  } catch (error) {
    console.error('Failed to track quiz generation started event:', error);
  }
};

export const trackQuizGenerated = (quizId: string | null) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'quiz_generated', {
      quiz_id: quizId || 'unknown',
      quiz_type: 'pdf',
    });
  } catch (error) {
    console.error('Failed to track quiz generated event:', error);
  }
};

export const trackQuizGenerationFailed = (errorMsg: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'quiz_generation_failed', { error_message: errorMsg });
  } catch (error) {
    console.error('Failed to track quiz generation failed event:', error);
  }
};

/**
 * Topic Practice Events
 */
export const trackTopicPracticeStarted = (topic: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'topic_practice_started', { topic });
  } catch (error) {
    console.error('Failed to track topic practice started event:', error);
  }
};

export const trackTopicScrapingStarted = (topic: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'topic_scraping_started', { topic });
  } catch (error) {
    console.error('Failed to track topic scraping started event:', error);
  }
};

export const trackTopicScrapingCompleted = (topic: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'topic_scraping_completed', { topic });
  } catch (error) {
    console.error('Failed to track topic scraping completed event:', error);
  }
};

export const trackTopicQuizGenerated = (quizId: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'topic_quiz_generated', { quiz_id: quizId });
  } catch (error) {
    console.error('Failed to track topic quiz generated event:', error);
  }
};

export const trackTopicScrapingFailed = (topic: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'topic_scraping_failed', { topic });
  } catch (error) {
    console.error('Failed to track topic scraping failed event:', error);
  }
};

/**
 * Quiz Attempt Events
 */
export const trackQuizOpened = (title: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'quiz_opened', { quiz_title: title });
  } catch (error) {
    console.error('Failed to track quiz opened event:', error);
  }
};

export const trackQuestionAnswered = (questionId: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'question_answered', { question_id: questionId });
  } catch (error) {
    console.error('Failed to track question answered event:', error);
  }
};

export const trackCorrectAnswer = (questionId: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'correct_answer', { question_id: questionId });
  } catch (error) {
    console.error('Failed to track correct answer event:', error);
  }
};

export const trackWrongAnswer = (questionId: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'wrong_answer', { question_id: questionId });
  } catch (error) {
    console.error('Failed to track wrong answer event:', error);
  }
};

export const trackQuizSubmitted = (quizId: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'quiz_submitted', { quiz_id: quizId });
  } catch (error) {
    console.error('Failed to track quiz submitted event:', error);
  }
};

export const trackQuizCompleted = (quizId: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'quiz_completed', { quiz_id: quizId });
  } catch (error) {
    console.error('Failed to track quiz completed event:', error);
  }
};

export const trackQuizScore = (
  title: string,
  score: number,
  percentage: number,
  questionsCount: number
) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'quiz_score', {
      quiz_title: title,
      score,
      percentage,
      questions_count: questionsCount,
    });
  } catch (error) {
    console.error('Failed to track quiz score event:', error);
  }
};

/**
 * Search Analytics (Google Recommended: search, search_term)
 */
export const trackSearch = (topic: string, category: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'search', {
      search_term: topic,
      category: category,
    });
  } catch (error) {
    console.error('Failed to track search event:', error);
  }
};

/**
 * Performance Timings
 */
export const trackTiming = (name: string, valueMs: number, category: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'timing_complete', {
      name,
      value: Math.round(valueMs),
      event_category: category,
    });
  } catch (error) {
    console.error('Failed to track timing event:', error);
  }
};

/**
 * Error Tracking
 */
export const trackError = (
  errorType: string,
  page: string,
  feature: string,
  error?: any
) => {
  if (!isAnalyticsReady()) return;
  try {
    const errorMessage =
      error instanceof Error
        ? error.message
        : typeof error === 'string'
        ? error
        : error && typeof error === 'object' && 'message' in error
        ? (error as any).message
        : 'Unknown error';

    window.gtag('event', 'app_error', {
      error_type: errorType,
      page,
      feature,
      error_message: errorMessage,
    });
  } catch (err) {
    console.error('Failed to track error event:', err);
  }
};

/**
 * Future AI Chatbot Event Trackers
 */
export const trackAIChat = (
  eventName:
    | 'chat_opened'
    | 'chat_closed'
    | 'chat_message_sent'
    | 'chat_response_received'
    | 'feedback_positive'
    | 'feedback_negative',
  params?: Record<string, any>
) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', eventName, params || {});
  } catch (error) {
    console.error(`Failed to track AI chat event ${eventName}:`, error);
  }
};

export const trackSourceClick = (url: string, domain: string, title?: string | null) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', 'citation_clicked', {
      url,
      domain,
      title: title || 'unknown',
    });
    window.gtag('event', 'source_opened', {
      url,
      domain,
      title: title || 'unknown',
    });
  } catch (error) {
    console.error('Failed to track source click events:', error);
  }
};

/**
 * User Identity and Properties
 */
export const setUserId = (userId: string) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('config', GA_ID, {
      user_id: userId,
    });
  } catch (error) {
    console.error('Failed to set userId:', error);
  }
};

export const setUserProperties = (properties: {
  userId?: string;
  loginMethod?: string;
  plan?: string;
  country?: string;
  browser?: string;
  device?: string;
}) => {
  if (!isAnalyticsReady()) return;
  try {
    const cleanProps: Record<string, any> = {};
    if (properties.loginMethod) cleanProps.login_method = properties.loginMethod;
    if (properties.plan) cleanProps.plan = properties.plan;
    if (properties.country) cleanProps.country = properties.country;
    if (properties.browser) cleanProps.browser = properties.browser;
    if (properties.device) cleanProps.device = properties.device;

    window.gtag('set', 'user_properties', cleanProps);

    if (properties.userId) {
      setUserId(properties.userId);
    }
  } catch (error) {
    console.error('Failed to set user properties:', error);
  }
};

/**
 * Helper to determine current browser name
 */
export const detectBrowser = (): string => {
  if (typeof navigator === 'undefined') return 'Unknown';
  const ua = navigator.userAgent;
  if (ua.includes('Chrome') && !ua.includes('Chromium') && !ua.includes('Edg')) return 'Chrome';
  if (ua.includes('Safari') && !ua.includes('Chrome')) return 'Safari';
  if (ua.includes('Firefox')) return 'Firefox';
  if (ua.includes('Edg')) return 'Edge';
  return 'Other';
};

/**
 * Helper to determine current device category
 */
export const detectDevice = (): string => {
  if (typeof window === 'undefined') return 'Unknown';
  const width = window.innerWidth;
  if (width < 768) return 'Mobile';
  if (width < 1024) return 'Tablet';
  return 'Desktop';
};
