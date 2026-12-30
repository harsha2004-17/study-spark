import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { AdminAuthProvider, useAdminAuth } from '@/features/admin/AdminAuthContext';
import adminProxyHandler from '../../netlify/functions/admin-proxy';

function Probe({ onReady }: { onReady: (ctx: ReturnType<typeof useAdminAuth>) => void }) {
  const ctx = useAdminAuth();
  if (!ctx.loading) {
    onReady(ctx);
  }
  return <div data-testid="auth-state">{ctx.authenticated ? 'authed' : 'unauthed'}</div>;
}

describe('AdminAuthProvider & admin-proxy cookie forwarding', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('transitions to authenticated when /login and /status both succeed', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            needsBootstrap: false,
            authenticated: false,
            csrfToken: null,
            expiresAt: null,
            passwordUpdatedAt: null,
            lastLoginAt: null,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ authenticated: true, csrfToken: 'csrf-123', expiresAt: '2026-12-27T12:00:00Z' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            needsBootstrap: false,
            authenticated: true,
            csrfToken: 'csrf-123',
            expiresAt: '2026-12-27T12:00:00Z',
            passwordUpdatedAt: null,
            lastLoginAt: '2026-12-27T00:00:00Z',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    let latestCtx: ReturnType<typeof useAdminAuth> | null = null;
    render(
      <AdminAuthProvider>
        <Probe onReady={(ctx) => { latestCtx = ctx; }} />
      </AdminAuthProvider>
    );

    await waitFor(() => expect(screen.getByTestId('auth-state')).toHaveTextContent('unauthed'));

    await act(async () => {
      await latestCtx!.login('valid-password');
    });

    await waitFor(() => expect(screen.getByTestId('auth-state')).toHaveTextContent('authed'));
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it('throws a clear cookie-retention error if /login succeeds but /status stays unauthenticated', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            needsBootstrap: false,
            authenticated: false,
            csrfToken: null,
            expiresAt: null,
            passwordUpdatedAt: null,
            lastLoginAt: null,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ authenticated: true, csrfToken: 'csrf-123', expiresAt: '2026-12-27T12:00:00Z' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            needsBootstrap: false,
            authenticated: false,
            csrfToken: null,
            expiresAt: null,
            passwordUpdatedAt: null,
            lastLoginAt: null,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    let latestCtx: ReturnType<typeof useAdminAuth> | null = null;
    render(
      <AdminAuthProvider>
        <Probe onReady={(ctx) => { latestCtx = ctx; }} />
      </AdminAuthProvider>
    );

    await waitFor(() => expect(screen.getByTestId('auth-state')).toHaveTextContent('unauthed'));

    await expect(
      act(async () => {
        await latestCtx!.login('valid-password');
      })
    ).rejects.toThrow(/did not retain the admin session cookie/i);
  });

  it('admin-proxy forwards only qf_admin_session cookie and strips __cf_bm / Domain', async () => {
    const upstreamHeaders = new Headers();
    upstreamHeaders.set('Content-Type', 'application/json');
    upstreamHeaders.append(
      'Set-Cookie',
      '__cf_bm=abc123; path=/; expires=Tue, 27-Dec-26 02:00:00 GMT; domain=.supabase.co; HttpOnly; Secure; SameSite=None'
    );
    upstreamHeaders.append(
      'Set-Cookie',
      'qf_admin_session=tok_xyz; HttpOnly; Path=/; SameSite=Lax; Secure; Max-Age=28800; Domain=.supabase.co'
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ authenticated: true }), {
        status: 200,
        headers: upstreamHeaders,
      })
    );

    const req = new Request('https://quizforge.in/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'secret' }),
    });

    const res = await adminProxyHandler(req);
    expect(res.status).toBe(200);
    const forwardedCookie = res.headers.get('Set-Cookie');
    expect(forwardedCookie).toContain('qf_admin_session=tok_xyz');
    expect(forwardedCookie).not.toContain('__cf_bm');
    expect(forwardedCookie).not.toMatch(/Domain=/i);
  });
});
