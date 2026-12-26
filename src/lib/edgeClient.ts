import { supabase } from '@/integrations/supabase/client';
import {
  AppNormalizedError,
  extractEdgeErrorPayload,
  normalizeError,
  type ErrorContextHint,
} from '@/lib/errorNormalizer';
import { logger } from '@/lib/logger';

interface InvokeOptions {
  requireAuth?: boolean;
  hint?: ErrorContextHint;
  headers?: Record<string, string>;
}

async function resolveAccessToken(requireAuth: boolean): Promise<string | undefined> {
  if (!requireAuth || !supabase.auth?.getSession) return undefined;
  const { data: { session } } = await supabase.auth.getSession();

  const expiresSoon =
    typeof session?.expires_at === 'number' &&
    session.expires_at * 1000 - Date.now() < 60_000;

  if ((!session?.access_token || expiresSoon) && requireAuth) {
    const { data: refreshed, error: refreshErr } = await supabase.auth.refreshSession();
    if (!refreshErr && refreshed.session?.access_token) {
      return refreshed.session.access_token;
    }
  }

  if (requireAuth && !session?.access_token) {
    throw new AppNormalizedError({
      category: 'session_expired',
      safeCode: 'SESSION_EXPIRED',
      userMessage: 'Your session has expired. Please sign in again.',
      logMessage: 'No active user session before edge function invoke',
    });
  }

  return session?.access_token;
}

export async function invokeEdgeFunction<TData = unknown>(
  functionName: string,
  body: Record<string, unknown>,
  options: InvokeOptions = {}
): Promise<TData> {
  const requireAuth = options.requireAuth !== false;
  const hint = options.hint ?? 'general';

  const token = await resolveAccessToken(requireAuth);
  const headers: Record<string, string> = {
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let { data, error } = await supabase.functions.invoke(functionName, {
    body,
    headers,
  });

  // One automatic retry if backend returned 401 due to borderline clock skew / stale JWT
  if (error && requireAuth) {
    const payload = await extractEdgeErrorPayload(error);
    if (payload?.status === 401 || payload?.code === 'UNAUTHENTICATED') {
      const { data: refreshed } = await supabase.auth.refreshSession();
      if (refreshed.session?.access_token) {
        const retry = await supabase.functions.invoke(functionName, {
          body,
          headers: {
            ...(options.headers || {}),
            Authorization: `Bearer ${refreshed.session.access_token}`,
          },
        });
        data = retry.data;
        error = retry.error;
      }
    }
  }

  if (error) {
    const edgePayload = await extractEdgeErrorPayload(error);
    const candidate = edgePayload?.code || edgePayload?.message
      ? { code: edgePayload.code, message: edgePayload.message }
      : error;
    const normalized = normalizeError(candidate, hint);
    logger.error(functionName, normalized.category, normalized.logMessage, {
      status: edgePayload?.status,
      safeCode: normalized.safeCode,
    });
    throw new AppNormalizedError(normalized);
  }

  const envelope = data as { data?: TData; error?: { code?: string; message?: string } | string | null } | null;
  if (envelope?.error) {
    const normalized = normalizeError(envelope.error, hint);
    logger.error(functionName, normalized.category, normalized.logMessage, {
      safeCode: normalized.safeCode,
    });
    throw new AppNormalizedError(normalized);
  }

  if (envelope && 'data' in envelope && envelope.data !== undefined) {
    return envelope.data as TData;
  }

  return data as TData;
}
