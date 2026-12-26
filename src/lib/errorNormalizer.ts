export type AppErrorCategory =
  | 'auth'
  | 'session_expired'
  | 'permission'
  | 'not_found'
  | 'validation'
  | 'network'
  | 'timeout'
  | 'rate_limit'
  | 'service_unavailable'
  | 'conflict'
  | 'storage'
  | 'unknown';

export type ErrorContextHint =
  | 'auth'
  | 'share'
  | 'upload'
  | 'document'
  | 'generation'
  | 'quiz'
  | 'review'
  | 'analytics'
  | 'settings'
  | 'support'
  | 'feedback'
  | 'newsletter'
  | 'admin'
  | 'general';

export interface NormalizedError {
  category: AppErrorCategory;
  safeCode: string;
  userMessage: string;
  logMessage: string;
}

export class AppNormalizedError extends Error {
  readonly category: AppErrorCategory;
  readonly safeCode: string;
  readonly userMessage: string;

  constructor(normalized: NormalizedError) {
    super(normalized.userMessage);
    this.name = 'AppNormalizedError';
    this.category = normalized.category;
    this.safeCode = normalized.safeCode;
    this.userMessage = normalized.userMessage;
  }
}

const TECH_LEAK_REGEX =
  /supabase|postgres|postgresql|postgrest|pgrst|edge function|functionshttp|functionsfetch|sqlstate|row-level security|rls|firecrawl|serpapi|openai|openrouter|groq|together|gemini|s3 bucket|stack trace|pg_|\b42501\b|\b23505\b|non-2xx|cannot read propert|is not a function|typeerror|referenceerror/i;

const CONTEXT_FALLBACKS: Record<ErrorContextHint, string> = {
  auth: 'We could not verify your account right now. Please try again.',
  share: 'We could not process your quiz share link right now. Please try again.',
  upload: 'We could not upload or read this file. Please try again.',
  document: 'We could not complete your document request. Please try again.',
  generation: 'Question generation is temporarily unavailable. Please try again shortly.',
  quiz: 'We could not complete your quiz request. Please try again.',
  review: 'We could not update your review progress. Please try again.',
  analytics: 'We could not load your learning analytics right now. Please try again.',
  settings: 'We could not save your settings right now. Please try again.',
  support: 'We could not send your message right now. Please try again.',
  feedback: 'We could not submit your feedback right now. Please try again.',
  newsletter: 'We could not complete your subscription right now. Please try again.',
  admin: 'We could not complete this administrative action. Please try again.',
  general: 'We could not complete your request. Please try again.',
};

const CODE_MESSAGES: Record<string, { category: AppErrorCategory; message: string }> = {
  UNAUTHENTICATED: {
    category: 'session_expired',
    message: 'Your session has expired. Please sign in again.',
  },
  FORBIDDEN: {
    category: 'permission',
    message: 'You do not have permission to perform this action.',
  },
  NOT_FOUND: {
    category: 'not_found',
    message: 'The requested item could not be found.',
  },
  VALIDATION_ERROR: {
    category: 'validation',
    message: 'Please check your input and try again.',
  },
  PAYLOAD_TOO_LARGE: {
    category: 'validation',
    message: 'This file or request is too large. Please try a smaller file.',
  },
  RATE_LIMITED: {
    category: 'rate_limit',
    message: 'Too many requests in a short time. Please wait a moment and try again.',
  },
  DUPLICATE_DOCUMENT: {
    category: 'conflict',
    message: 'This study material has already been added to your library.',
  },
  EXTRACTION_FAILED: {
    category: 'storage',
    message: 'We could not read text from this file. Please try another format.',
  },
  OCR_TIMEOUT: {
    category: 'timeout',
    message: 'Document scanning took too long. Please try a smaller or clearer file.',
  },
  ANALYSIS_FAILED: {
    category: 'service_unavailable',
    message: 'Document analysis could not be completed right now. Please try again shortly.',
  },
  GENERATION_FAILED: {
    category: 'service_unavailable',
    message: 'Question generation is temporarily unavailable. Please try again shortly.',
  },
  GENERATION_INVALID_OUTPUT: {
    category: 'service_unavailable',
    message: 'We could not build valid questions from this material. Please try again or adjust settings.',
  },
  PROVIDER_UNAVAILABLE: {
    category: 'service_unavailable',
    message: 'Question generation is temporarily unavailable. Please try again shortly.',
  },
  ATTEMPT_ALREADY_SUBMITTED: {
    category: 'conflict',
    message: 'This quiz attempt has already been submitted.',
  },
  ATTEMPT_EXPIRED: {
    category: 'timeout',
    message: 'The time limit for this quiz attempt has ended.',
  },
  ANSWER_CONFLICT: {
    category: 'conflict',
    message: 'Your answers are out of sync. Refreshing your latest saved progress.',
  },
  SHARE_DISABLED: {
    category: 'permission',
    message: 'This shared quiz link has been disabled by its creator.',
  },
  SHARE_EXPIRED: {
    category: 'not_found',
    message: 'This shared quiz link has expired.',
  },
  MULTIPLE_ATTEMPTS_DISABLED: {
    category: 'permission',
    message: 'Only one attempt is allowed for this shared quiz.',
  },
  PARTICIPANT_LIMIT_REACHED: {
    category: 'permission',
    message: 'This shared quiz has reached its participant limit.',
  },
  SHARE_LINK_REQUIRED: {
    category: 'permission',
    message: 'A valid share link is required to open this quiz.',
  },
  INTERNAL_ERROR: {
    category: 'unknown',
    message: 'Something went wrong on our end. Please try again shortly.',
  },
};

export async function extractEdgeErrorPayload(
  err: unknown
): Promise<{ code?: string; message?: string; status?: number } | null> {
  if (!err || typeof err !== 'object') return null;
  const obj = err as { context?: unknown };
  if (!obj.context || typeof Response === 'undefined' || !(obj.context instanceof Response)) {
    return null;
  }

  try {
    const cloned = obj.context.clone();
    const json = (await cloned.json()) as {
      error?: string | { code?: string; message?: string };
      message?: string;
    } | null;

    if (!json) return { status: obj.context.status };
    if (typeof json.error === 'string') {
      return { message: json.error, status: obj.context.status };
    }
    if (json.error && typeof json.error === 'object') {
      return {
        code: typeof json.error.code === 'string' ? json.error.code : undefined,
        message: typeof json.error.message === 'string' ? json.error.message : undefined,
        status: obj.context.status,
      };
    }
    if (typeof json.message === 'string') {
      return { message: json.message, status: obj.context.status };
    }
    return { status: obj.context.status };
  } catch {
    return { status: obj.context.status };
  }
}

export function normalizeError(
  error: unknown,
  hint: ErrorContextHint = 'general'
): NormalizedError {
  if (error instanceof AppNormalizedError) {
    return {
      category: error.category,
      safeCode: error.safeCode,
      userMessage: error.userMessage,
      logMessage: error.userMessage,
    };
  }

  const rawCode =
    error && typeof error === 'object' && 'code' in error && typeof (error as { code?: unknown }).code === 'string'
      ? (error as { code: string }).code
      : '';
  const rawMessage =
    typeof error === 'string'
      ? error
      : error instanceof Error
        ? error.message
        : error && typeof error === 'object' && 'message' in error && typeof (error as { message?: unknown }).message === 'string'
          ? (error as { message: string }).message
          : '';

  const logMessage = rawMessage || rawCode || 'Unknown error';
  const lower = rawMessage.toLowerCase();

  // 1. Exact mapped application error codes
  if (rawCode && CODE_MESSAGES[rawCode]) {
    const mapped = CODE_MESSAGES[rawCode];
    return {
      category: mapped.category,
      safeCode: rawCode,
      userMessage: mapped.message,
      logMessage,
    };
  }

  // 2. Common auth, session, and credential messages
  if (
    lower.includes('invalid login credentials') ||
    lower.includes('invalid_credentials')
  ) {
    return {
      category: 'auth',
      safeCode: 'INVALID_CREDENTIALS',
      userMessage: 'Incorrect email or password. Please check your details and try again.',
      logMessage,
    };
  }
  if (lower.includes('email not confirmed')) {
    return {
      category: 'auth',
      safeCode: 'EMAIL_NOT_CONFIRMED',
      userMessage: 'Please verify your email address from your inbox before signing in.',
      logMessage,
    };
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return {
      category: 'conflict',
      safeCode: 'USER_EXISTS',
      userMessage: 'An account with this email already exists. Please sign in instead.',
      logMessage,
    };
  }
  if (
    lower.includes('jwt expired') ||
    lower.includes('session_not_found') ||
    lower.includes('refresh_token') ||
    lower.includes('invalid or expired session') ||
    lower.includes('session has expired') ||
    lower.includes('not authenticated') ||
    lower.includes('missing or invalid authorization') ||
    lower.includes('please sign in')
  ) {
    return {
      category: 'session_expired',
      safeCode: 'SESSION_EXPIRED',
      userMessage: 'Your session has expired. Please sign in again.',
      logMessage,
    };
  }

  // 3. Permission / RLS / SQL state
  if (
    rawCode === '42501' ||
    lower.includes('permission denied') ||
    lower.includes('forbidden') ||
    lower.includes('row-level security')
  ) {
    return {
      category: 'permission',
      safeCode: 'FORBIDDEN',
      userMessage: 'You do not have permission to perform this action.',
      logMessage,
    };
  }

  // 4. Conflicts / Duplicates
  if (rawCode === '23505' || lower.includes('duplicate key')) {
    return {
      category: 'conflict',
      safeCode: 'DUPLICATE_RECORD',
      userMessage:
        hint === 'upload' || hint === 'document'
          ? 'This study material is already saved in your library.'
          : 'This record already exists.',
      logMessage,
    };
  }

  // 5. Rate limits
  if (lower.includes('rate limit') || lower.includes('too many requests') || lower.includes('429')) {
    return {
      category: 'rate_limit',
      safeCode: 'RATE_LIMITED',
      userMessage: 'Too many requests right now. Please wait a moment and try again.',
      logMessage,
    };
  }

  // 6. Network / timeout failures
  if (
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    lower.includes('aborterror')
  ) {
    return {
      category: 'timeout',
      safeCode: 'NETWORK_TIMEOUT',
      userMessage: 'The connection took too long. Please check your internet connection and try again.',
      logMessage,
    };
  }
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('functionsfetcherror') ||
    lower.includes('failed to send a request') ||
    lower.includes('network request failed')
  ) {
    return {
      category: 'network',
      safeCode: 'NETWORK_ERROR',
      userMessage: 'Unable to reach QuizForge right now. Please check your internet connection and try again.',
      logMessage,
    };
  }

  // 7. Backend / provider / internal detail scrub
  if (!rawMessage || TECH_LEAK_REGEX.test(rawMessage)) {
    return {
      category: 'unknown',
      safeCode: rawCode || 'INTERNAL_ERROR',
      userMessage: CONTEXT_FALLBACKS[hint],
      logMessage,
    };
  }

  // 8. Safe domain message (keep concise and strip excessive trailing traces)
  const cleanLine = rawMessage.split('\n')[0].trim();
  if (cleanLine.length > 0 && cleanLine.length <= 220) {
    return {
      category: 'validation',
      safeCode: rawCode || 'APP_MESSAGE',
      userMessage: cleanLine,
      logMessage,
    };
  }

  return {
    category: 'unknown',
    safeCode: rawCode || 'UNKNOWN_ERROR',
    userMessage: CONTEXT_FALLBACKS[hint],
    logMessage,
  };
}
