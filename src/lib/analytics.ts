const GA_ID = import.meta.env.VITE_GA_ID || 'G-59YQ6RK9RZ';

/**
 * Check if Google Analytics is loaded, enabled, and ready to accept events
 */
export const isAnalyticsReady = (): boolean => {
  return (
    typeof window !== 'undefined' &&
    typeof window.gtag === 'function'
  );
};

// Global active user properties state
let activeUserProperties: {
  user_id?: string;
  login_method?: string;
  browser?: string;
  device?: string;
  country?: string;
  plan?: string;
} = {};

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

// Initialize default properties
if (typeof window !== 'undefined') {
  activeUserProperties.browser = detectBrowser();
  activeUserProperties.device = detectDevice();
  activeUserProperties.plan = 'Free';
}

/**
 * Initialize Google Analytics 4 Config dynamically (enables DebugView on localhost)
 */
export const initAnalytics = () => {
  if (!isAnalyticsReady()) return;
  try {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    window.gtag('config', GA_ID, {
      send_page_view: false,
      debug_mode: isLocal
    });
    console.log('Google Analytics initialized. Local DebugView:', isLocal);
  } catch (error) {
    console.error('Failed to configure Google Analytics:', error);
  }
};

/**
 * Global Event Tracker that automatically injects all user dimensions
 */
export const trackEvent = (eventName: string, params?: Record<string, any>) => {
  if (!isAnalyticsReady()) return;
  try {
    window.gtag('event', eventName, {
      ...activeUserProperties,
      ...params
    });
  } catch (error) {
    console.error('Failed to send event ' + eventName + ':', error);
  }
};

/**
 * Track SPA Page View with dimensions
 */
export const trackPage = (path: string) => {
  if (!isAnalyticsReady()) return;
  try {
    trackEvent('page_view', {
      page_path: path,
      page_location: window.location.href,
      page_title: document.title,
    });
  } catch (error) {
    console.error('Failed to track pageview:', error);
  }
};

/**
 * Authentication Events
 */
export const trackLogin = (method: string) => {
  trackEvent('login', { login_method: method });
};

export const trackSignup = (method: string) => {
  trackEvent('sign_up', { login_method: method });
};

export const trackGoogleLogin = () => {
  trackEvent('google_login', { login_method: 'google' });
};

export const trackLogout = () => {
  trackEvent('logout');
};

/**
 * PDF Feature Events
 */
export const trackPDFUpload = (filename: string) => {
  trackEvent('pdf_upload', {
    file_name: filename,
    file_type: 'pdf',
  });
};

export const trackPDFProcessingStarted = (docId: string) => {
  trackEvent('pdf_processing_started', { document_id: docId });
};

export const trackPDFProcessingCompleted = (docId: string) => {
  trackEvent('pdf_processing_completed', { document_id: docId });
};

export const trackPDFUploadFailed = (filename: string) => {
  trackEvent('pdf_upload_failed', { file_name: filename });
};

/**
 * Quiz Generation Events
 */
export const trackQuizGenerationStarted = (filename: string) => {
  trackEvent('quiz_generation_started', { file_name: filename });
};

export const trackQuizGenerated = (quizId: string | null) => {
  trackEvent('quiz_generated', {
    quiz_id: quizId || 'unknown',
    quiz_type: 'pdf',
  });
};

export const trackQuizGenerationFailed = (errorMsg: string) => {
  trackEvent('quiz_generation_failed', { error_message: errorMsg });
};

/**
 * Topic Practice Events
 */
export const trackTopicPracticeStarted = (topic: string) => {
  trackEvent('topic_practice_started', { topic });
};

export const trackTopicScrapingStarted = (topic: string) => {
  trackEvent('topic_scraping_started', { topic });
};

export const trackTopicScrapingCompleted = (topic: string) => {
  trackEvent('topic_scraping_completed', { topic });
};

export const trackTopicQuizGenerated = (quizId: string) => {
  trackEvent('topic_quiz_generated', { quiz_id: quizId });
};

export const trackTopicScrapingFailed = (topic: string) => {
  trackEvent('topic_scraping_failed', { topic });
};

/**
 * Quiz Attempt Events
 */
export const trackQuizOpened = (title: string) => {
  trackEvent('quiz_opened', { quiz_title: title });
};

export const trackQuestionAnswered = (questionId: string) => {
  trackEvent('question_answered', { question_id: questionId });
};

export const trackCorrectAnswer = (questionId: string) => {
  trackEvent('correct_answer', { question_id: questionId });
};

export const trackWrongAnswer = (questionId: string) => {
  trackEvent('wrong_answer', { question_id: questionId });
};

export const trackQuizSubmitted = (quizId: string) => {
  trackEvent('quiz_submitted', { quiz_id: quizId });
};

export const trackQuizCompleted = (quizId: string) => {
  trackEvent('quiz_completed', { quiz_id: quizId });
};

export const trackQuizScore = (
  title: string,
  score: number,
  percentage: number,
  questionsCount: number
) => {
  trackEvent('quiz_score', {
    quiz_title: title,
    score,
    percentage,
    questions_count: questionsCount,
  });
};

/**
 * Search Analytics
 */
export const trackSearch = (topic: string, category: string) => {
  trackEvent('search', {
    search_term: topic,
    category: category,
  });
};

/**
 * Performance Timings
 */
export const trackTiming = (name: string, valueMs: number, category: string) => {
  trackEvent('timing_complete', {
    name,
    value: Math.round(valueMs),
    event_category: category,
  });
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
  const errorMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
      ? error
      : error && typeof error === 'object' && 'message' in error
      ? (error as any).message
      : 'Unknown error';

  trackEvent('app_error', {
    error_type: errorType,
    page,
    feature,
    error_message: errorMessage,
  });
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
    | 'chat_error'
    | 'feedback_positive'
    | 'feedback_negative',
  params?: Record<string, any>
) => {
  trackEvent(eventName, params || {});
};

/**
 * Chat opened event tracking
 */
export const trackChatOpened = (sessionId: string) => {
  trackAIChat('chat_opened', {
    session_id: sessionId,
    device: detectDevice(),
    browser: detectBrowser(),
    page_path: typeof window !== 'undefined' ? window.location.pathname : '/',
  });
};

/**
 * Chat closed event tracking
 */
export const trackChatClosed = (sessionId: string, conversationLength: number) => {
  trackAIChat('chat_closed', {
    session_id: sessionId,
    conversation_length: conversationLength,
    page_path: typeof window !== 'undefined' ? window.location.pathname : '/',
  });
};

/**
 * Chat message sent event tracking
 */
export const trackChatMessageSent = (
  sessionId: string,
  messageLength: number,
  conversationLength: number
) => {
  trackAIChat('chat_message_sent', {
    session_id: sessionId,
    message_length: messageLength,
    conversation_length: conversationLength,
    page_path: typeof window !== 'undefined' ? window.location.pathname : '/',
  });
};

/**
 * Chat response received event tracking
 */
export const trackChatResponseReceived = (params: {
  sessionId: string;
  responseLength: number;
  responseTimeMs: number;
  sourcesCount: number;
  citationsCount: number;
  conversationLength: number;
}) => {
  trackAIChat('chat_response_received', {
    session_id: params.sessionId,
    response_length: params.responseLength,
    response_time_ms: Math.round(params.responseTimeMs),
    sources_count: params.sourcesCount,
    citations_count: params.citationsCount,
    conversation_length: params.conversationLength,
    page_path: typeof window !== 'undefined' ? window.location.pathname : '/',
  });
};

/**
 * Chat error event tracking
 */
export const trackChatError = (params: {
  sessionId: string;
  errorType: string;
  httpStatus?: number;
}) => {
  let statusVal = params.httpStatus;
  if (!statusVal && params.errorType.startsWith('HTTP_ERROR_')) {
    const parsed = parseInt(params.errorType.replace('HTTP_ERROR_', ''), 10);
    if (!isNaN(parsed)) statusVal = parsed;
  }

  if (!statusVal) {
    if (params.errorType === 'TIMEOUT') statusVal = 408;
    else if (params.errorType === 'RATE_LIMITED') statusVal = 429;
    else if (params.errorType === 'UNAUTHORIZED') statusVal = 401;
    else if (params.errorType === 'SERVER_UNAVAILABLE') statusVal = 503;
    else if (params.errorType === 'NETWORK_ERROR') statusVal = 0;
  }

  trackAIChat('chat_error', {
    session_id: params.sessionId,
    error_type: params.errorType,
    http_status: statusVal || 500,
    page_path: typeof window !== 'undefined' ? window.location.pathname : '/',
  });
};

export const trackSourceClick = (url: string, domain: string, title?: string | null) => {
  trackEvent('source_clicked', {
    url,
    domain,
    title: title || 'unknown',
  });
};

/**
 * User Identity and Properties
 */
export const setUserId = (userId: string) => {
  if (!isAnalyticsReady()) return;
  try {
    activeUserProperties.user_id = userId;
    window.gtag('config', GA_ID, {
      user_id: userId,
      send_page_view: false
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
    if (properties.userId) activeUserProperties.user_id = properties.userId;
    if (properties.loginMethod) activeUserProperties.login_method = properties.loginMethod;
    if (properties.plan) activeUserProperties.plan = properties.plan;
    if (properties.country) activeUserProperties.country = properties.country;
    if (properties.browser) activeUserProperties.browser = properties.browser;
    if (properties.device) activeUserProperties.device = properties.device;

    window.gtag('set', 'user_properties', {
      login_method: activeUserProperties.login_method,
      plan: activeUserProperties.plan,
      country: activeUserProperties.country,
      browser: activeUserProperties.browser,
      device: activeUserProperties.device
    });

    if (properties.userId) {
      setUserId(properties.userId);
    }
  } catch (error) {
    console.error('Failed to set user properties:', error);
  }
};