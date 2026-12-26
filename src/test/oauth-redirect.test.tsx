import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  getAllowedAppOrigin,
  getAuthCallbackUrl,
  hasSensitiveAuthParams,
  resolveSafeNext,
  stripAuthParamsFromUrl,
} from '@/lib/authRedirect';
import AuthCallback from '@/pages/AuthCallback';

const mockGetSession = vi.fn();
const mockExchangeCodeForSession = vi.fn();
const mockFrom = vi.fn();
const mockInvoke = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
      exchangeCodeForSession: (code: string) => mockExchangeCodeForSession(code),
    },
    from: (...args: unknown[]) => mockFrom(...args),
    functions: {
      invoke: (...args: unknown[]) => mockInvoke(...args),
    },
  },
}));

describe('Google OAuth Redirect, PKCE & Session Security', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, '', '/');
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: { id: 'user-1' }, error: null }),
        }),
      }),
      upsert: async () => ({ error: null }),
    });
    mockInvoke.mockResolvedValue({ data: null, error: null });
  });

  it('never uses localhost in production origin resolution', () => {
    expect(
      getAllowedAppOrigin({
        isProd: true,
        siteUrl: 'http://localhost:3000',
        browserOrigin: 'http://localhost:3000',
      })
    ).toBe('https://quizforge.in');

    expect(
      getAllowedAppOrigin({
        isProd: true,
        siteUrl: 'https://quizforge.in',
        browserOrigin: 'https://quizforge.in',
      })
    ).toBe('https://quizforge.in');

    expect(
      getAllowedAppOrigin({
        isProd: true,
        siteUrl: 'https://quizforge.in',
        browserOrigin: 'https://deploy-preview-12--quizforge.netlify.app',
      })
    ).toBe('https://deploy-preview-12--quizforge.netlify.app');
  });

  it('uses configured localhost origin in development and builds safe callback URLs', () => {
    expect(
      getAuthCallbackUrl('/share/tok-123', {
        isProd: false,
        browserOrigin: 'http://localhost:5173',
      })
    ).toBe('http://localhost:5173/auth/callback?next=%2Fshare%2Ftok-123');

    expect(
      getAuthCallbackUrl('/analytics', {
        isProd: true,
        siteUrl: 'https://quizforge.in',
        browserOrigin: 'https://quizforge.in',
      })
    ).toBe('https://quizforge.in/auth/callback?next=%2Fanalytics');
  });

  it('blocks open-redirect payloads in resolveSafeNext', () => {
    expect(resolveSafeNext('https://evil.com')).toBe('/dashboard');
    expect(resolveSafeNext('//evil.com/phish')).toBe('/dashboard');
    expect(resolveSafeNext('javascript:alert(1)')).toBe('/dashboard');
    expect(resolveSafeNext('/share/valid-token')).toBe('/share/valid-token');
    expect(resolveSafeNext('/quiz/abc-123?shareToken=xyz')).toBe('/quiz/abc-123?shareToken=xyz');
  });

  it('detects and strips access_token, refresh_token, provider_token, and code from URL', () => {
    window.history.replaceState(
      {},
      '',
      '/auth/callback?code=pkce-123&next=%2Fdashboard#access_token=abc&refresh_token=def&provider_token=ghi'
    );
    expect(hasSensitiveAuthParams()).toBe(true);

    stripAuthParamsFromUrl();
    expect(window.location.hash).toBe('');
    expect(window.location.search).toBe('?next=%2Fdashboard');
    expect(hasSensitiveAuthParams()).toBe(false);
  });

  it('exchanges PKCE code for session, initializes missing profile, and redirects to shared quiz', async () => {
    window.history.replaceState({}, '', '/auth/callback?code=pkce-code-99&next=%2Fshare%2Ftok-99');
    mockGetSession.mockResolvedValue({ data: { session: null }, error: null });
    mockExchangeCodeForSession.mockResolvedValue({
      data: {
        session: {
          access_token: 'jwt-1',
          user: {
            id: 'user-new',
            email: 'new@example.com',
            created_at: new Date().toISOString(),
            user_metadata: { full_name: 'New Student' },
          },
        },
      },
      error: null,
    });
    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null, error: null }),
        }),
      }),
      upsert: upsertMock,
    });

    render(
      <MemoryRouter initialEntries={['/auth/callback?code=pkce-code-99&next=%2Fshare%2Ftok-99']}>
        <Routes>
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/share/:shareToken" element={<div>Shared Quiz Landing</div>} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Shared Quiz Landing')).toBeInTheDocument();
    });
    expect(mockExchangeCodeForSession).toHaveBeenCalledWith('pkce-code-99');
    expect(upsertMock).toHaveBeenCalledTimes(1);
    expect(window.location.search).not.toContain('code=');
  });

  it('handles cancelled Google login (error=access_denied) gracefully without redirect loops', async () => {
    window.history.replaceState({}, '', '/auth/callback?error=access_denied&error_description=User+denied');

    render(
      <MemoryRouter initialEntries={['/auth/callback?error=access_denied']}>
        <Routes>
          <Route path="/auth/callback" element={<AuthCallback />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Sign-In Could Not Be Completed')).toBeInTheDocument();
      expect(screen.getByText(/cancelled/i)).toBeInTheDocument();
    });
    expect(window.location.search).not.toContain('error=');
  });
});
