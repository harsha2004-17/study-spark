type LogSeverity = 'info' | 'warn' | 'error';

const SENSITIVE_KEY_PATTERN =
  /password|token|secret|authorization|apikey|api_key|cookie|credential|contenttext|rawtext|documentcontent|session_id/i;

function sanitizeContext(value: unknown, depth = 0): unknown {
  if (depth > 3) return '[Truncated]';
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    if (value.length > 400) return `${value.slice(0, 400)}...`;
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    return value.slice(0, 10).map((item) => sanitizeContext(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitizeContext(v, depth + 1);
      }
    }
    return out;
  }
  return String(value);
}

function emitLog(
  severity: LogSeverity,
  module: string,
  category: string,
  message: string,
  context?: Record<string, unknown>
): void {
  const payload = {
    timestamp: new Date().toISOString(),
    severity,
    module,
    category,
    message,
    ...(context ? { context: sanitizeContext(context) } : {}),
  };

  if (severity === 'error') {
    console.error('[QuizForge]', payload);
  } else if (severity === 'warn') {
    console.warn('[QuizForge]', payload);
  } else if (!import.meta.env.PROD) {
    console.info('[QuizForge]', payload);
  }
}

export const logger = {
  info(module: string, category: string, message: string, context?: Record<string, unknown>) {
    emitLog('info', module, category, message, context);
  },
  warn(module: string, category: string, message: string, context?: Record<string, unknown>) {
    emitLog('warn', module, category, message, context);
  },
  error(module: string, category: string, message: string, context?: Record<string, unknown>) {
    emitLog('error', module, category, message, context);
  },
};
