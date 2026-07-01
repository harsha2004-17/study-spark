import ReactGA from 'react-ga4';

const GA_MEASUREMENT_ID = 'G-59YQ6RK9RZ';
let isInitialized = false;

/**
 * Initialize Google Analytics 4
 * Safety-wrapped to ignore duplicate initializations and run smoothly.
 */
export const initAnalytics = () => {
  if (isInitialized) {
    console.log('Google Analytics 4 is already initialized.');
    return;
  }

  try {
    // Check if window is defined (for SSR safety) and if offline
    if (typeof window !== 'undefined') {
      ReactGA.initialize(GA_MEASUREMENT_ID, {
        testMode: process.env.NODE_ENV === 'test',
      });
      isInitialized = true;
      console.log('Google Analytics 4 initialized successfully.');
    }
  } catch (error) {
    console.error('Failed to initialize Google Analytics:', error);
  }
};

/**
 * Track SPA Page View
 */
export const trackPage = (path: string) => {
  if (!isInitialized) return;
  try {
    ReactGA.send({
      hitType: 'pageview',
      page: path,
    });
  } catch (error) {
    console.error('Failed to send pageview:', error);
  }
};

/**
 * Generic Reusable Event Tracker
 */
export const trackEvent = (
  category: string,
  action: string,
  label?: string,
  value?: number,
  customParams?: Record<string, any>
) => {
  if (!isInitialized) return;
  try {
    ReactGA.event({
      category,
      action,
      label,
      value,
      ...customParams,
    });
  } catch (error) {
    console.error('Failed to track event:', error);
  }
};

/**
 * Track Performance and Timings
 */
export const trackTiming = (name: string, valueMs: number, category: string) => {
  if (!isInitialized) return;
  try {
    ReactGA.event('timing_complete', {
      name,
      value: Math.round(valueMs),
      event_category: category,
    });
  } catch (error) {
    console.error('Failed to track timing event:', error);
  }
};

/**
 * Automatically Track Errors
 */
export const trackError = (
  errorType: string,
  page: string,
  feature: string,
  error?: any
) => {
  if (!isInitialized) return;
  try {
    const errorMessage =
      error instanceof Error
        ? error.message
        : typeof error === 'string'
        ? error
        : error && typeof error === 'object' && 'message' in error
        ? (error as any).message
        : 'Unknown error';

    ReactGA.event('app_error', {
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
 * Search Analytics Event
 */
export const trackSearchTopic = (topic: string, category: string) => {
  if (!isInitialized) return;
  try {
    ReactGA.event('search_topic', {
      topic,
      category,
    });
  } catch (error) {
    console.error('Failed to track search_topic event:', error);
  }
};

/**
 * Future AI Chatbot Event Trackers
 */
export const trackChatEvent = (
  eventName:
    | 'chat_opened'
    | 'chat_closed'
    | 'chat_message_sent'
    | 'chat_response_received'
    | 'citation_clicked'
    | 'source_opened'
    | 'feedback_positive'
    | 'feedback_negative',
  params?: Record<string, any>
) => {
  if (!isInitialized) return;
  try {
    ReactGA.event(eventName, params || {});
  } catch (error) {
    console.error(`Failed to track chatbot event ${eventName}:`, error);
  }
};

/**
 * Set Custom User Properties
 */
export const setUserProperties = (properties: {
  userId?: string;
  loginMethod?: string;
  plan?: string;
  country?: string;
  browser?: string;
  device?: string;
}) => {
  if (!isInitialized) return;
  try {
    const cleanProps: Record<string, any> = {};
    if (properties.userId) cleanProps.user_id = properties.userId;
    if (properties.loginMethod) cleanProps.login_method = properties.loginMethod;
    if (properties.plan) cleanProps.plan = properties.plan;
    if (properties.country) cleanProps.country = properties.country;
    if (properties.browser) cleanProps.browser = properties.browser;
    if (properties.device) cleanProps.device = properties.device;

    ReactGA.set(cleanProps);

    // Explicitly associate userId
    if (properties.userId) {
      ReactGA.set({ userId: properties.userId });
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
