import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  AppNormalizedError,
  extractEdgeErrorPayload,
  normalizeError,
} from '@/lib/errorNormalizer';
import { logger } from '@/lib/logger';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { QuizShareModal } from '@/components/quiz/QuizShareModal';

const mockInvoke = vi.fn();
const mockGetSession = vi.fn();
const mockRefreshSession = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
      refreshSession: () => mockRefreshSession(),
    },
    functions: {
      invoke: (...args: unknown[]) => mockInvoke(...args),
    },
  },
}));

describe('Production Error Normalizer, Logger & Share Modal Recovery', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('never leaks Supabase, Edge Function, Postgres, or provider names to users', () => {
    const leaks = [
      'Edge Function returned a non-2xx status code',
      'permission denied for table quiz_share_links in PostgreSQL',
      'PGRST116 row-level security policy violation on Supabase',
      'OpenRouter API key rejected with SQLSTATE 42501',
      'SerpAPI and Firecrawl upstream failure',
      'S3 bucket upload rejected',
    ];

    for (const raw of leaks) {
      const normalized = normalizeError(new Error(raw), 'share');
      expect(normalized.userMessage).not.toMatch(
        /supabase|postgres|postgresql|postgrest|edge function|sqlstate|firecrawl|serpapi|openrouter|openai|s3 bucket|non-2xx/i
      );
      expect(normalized.userMessage.length).toBeGreaterThan(10);
    }
  });

  it('maps structured backend error codes to plain user messages', () => {
    expect(normalizeError({ code: 'UNAUTHENTICATED' }).userMessage).toContain('session has expired');
    expect(normalizeError({ code: 'SHARE_DISABLED' }).userMessage).toContain('disabled');
    expect(normalizeError({ code: 'RATE_LIMITED' }).userMessage).toContain('Too many requests');
    expect(normalizeError({ code: 'NETWORK_ERROR' }).category).toBe('unknown');
    expect(normalizeError(new Error('Failed to fetch')).category).toBe('network');
  });

  it('extracts JSON error envelope from FunctionsHttpError Response context', async () => {
    const response = new Response(
      JSON.stringify({ data: null, error: { code: 'FORBIDDEN', message: 'Forbidden' } }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
    const extracted = await extractEdgeErrorPayload({ context: response });
    expect(extracted?.code).toBe('FORBIDDEN');
    expect(extracted?.status).toBe(403);
  });

  it('redacts sensitive keys in structured production logger', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    logger.error('auth', 'login_failed', 'Authentication rejected', {
      password: 'secret-password-123',
      accessToken: 'jwt-abc',
      attempt: 2,
    });
    expect(spy).toHaveBeenCalledTimes(1);
    const [, loggedPayload] = spy.mock.calls[0];
    expect(loggedPayload.context.password).toBe('[REDACTED]');
    expect(loggedPayload.context.accessToken).toBe('[REDACTED]');
    expect(loggedPayload.context.attempt).toBe(2);
    spy.mockRestore();
  });

  it('QuizShareModal renders inline Retry card instead of empty black modal on error and recovers on retry', async () => {
    mockGetSession.mockResolvedValue({
      data: { session: { access_token: 'valid-token', expires_at: Math.floor(Date.now() / 1000) + 3600 } },
    });

    mockInvoke
      .mockResolvedValueOnce({
        data: null,
        error: new Error('Edge Function returned a non-2xx status code'),
      })
      .mockResolvedValueOnce({
        data: {
          data: {
            shareLink: {
              id: 'sl-1',
              quiz_id: 'quiz-1',
              created_by: 'user-1',
              share_token: 'tok-xyz-123',
              is_enabled: true,
              access_mode: 'link_only',
              expires_at: null,
              max_participants: null,
              allow_multiple_attempts: true,
              allow_template_reuse: true,
              show_results_after_submit: true,
              visit_count: 2,
              created_at: '2026-12-26T00:00:00Z',
              updated_at: '2026-12-26T00:00:00Z',
            },
          },
          error: null,
        },
        error: null,
      })
      .mockResolvedValueOnce({ data: { data: { links: [] }, error: null }, error: null });

    render(
      <QuizShareModal
        quizId="quiz-1"
        quizTitle="Block-Chain-notes"
        open={true}
        onOpenChange={() => {}}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Try Again' })).toBeInTheDocument();
    });
    // Ensure raw Edge Function leak never renders
    expect(screen.queryByText(/non-2xx|Edge Function/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    await waitFor(() => {
      expect(screen.getByDisplayValue(/\/share\/tok-xyz-123/)).toBeInTheDocument();
    });
  });

  it('preserves AppNormalizedError metadata cleanly', () => {
    const err = new AppNormalizedError({
      category: 'timeout',
      safeCode: 'OCR_TIMEOUT',
      userMessage: 'Document scanning took too long.',
      logMessage: 'OCR timed out after 25s',
    });
    expect(err.userMessage).toBe('Document scanning took too long.');
    expect(err.safeCode).toBe('OCR_TIMEOUT');
  });
});
