import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { SEO } from '@/components/SEO';
import {
  resolveSafeNext,
  stripAuthParamsFromUrl,
} from '@/lib/authRedirect';
import { notify } from '@/lib/notify';
import { logger } from '@/lib/logger';
import type { User } from '@supabase/supabase-js';

async function ensureUserProfile(user: User): Promise<void> {
  try {
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    if (existing) return;

    const meta = (user.user_metadata || {}) as Record<string, unknown>;
    const displayName =
      (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
      (typeof meta.name === 'string' && meta.name.trim()) ||
      (user.email ? user.email.split('@')[0] : null);
    const avatarUrl =
      typeof meta.avatar_url === 'string' && meta.avatar_url.startsWith('https://')
        ? meta.avatar_url
        : null;

    await supabase.from('profiles').upsert(
      {
        id: user.id,
        display_name: displayName,
        avatar_url: avatarUrl,
      },
      { onConflict: 'id', ignoreDuplicates: true }
    );
  } catch (err) {
    logger.warn('AuthCallback', 'profile_bootstrap', 'Deferred profile initialization check', {
      reason: err instanceof Error ? err.message : 'unknown',
    });
  }
}

export default function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const processedRef = useRef(false);
  const [callbackError, setCallbackError] = useState<string | null>(null);

  useEffect(() => {
    if (processedRef.current) return;
    processedRef.current = true;

    const rawNext = searchParams.get('next');
    const destination = resolveSafeNext(rawNext);

    const runCallback = async () => {
      try {
        const currentUrl = new URL(window.location.href);
        const hashParams = new URLSearchParams(
          currentUrl.hash.startsWith('#') ? currentUrl.hash.slice(1) : currentUrl.hash
        );

        const oauthError =
          currentUrl.searchParams.get('error') || hashParams.get('error');
        const oauthErrorDesc =
          currentUrl.searchParams.get('error_description') ||
          hashParams.get('error_description');

        if (oauthError) {
          stripAuthParamsFromUrl();
          const isCancelled = oauthError === 'access_denied';
          const friendly = isCancelled
            ? 'Google sign-in was cancelled. You can try again anytime.'
            : 'We could not complete sign-in with Google. Please try again.';
          logger.warn('AuthCallback', 'oauth_error', oauthErrorDesc || oauthError);
          setCallbackError(friendly);
          notify.error('Sign-in incomplete', friendly, 'auth', 'AuthCallback');
          return;
        }

        // 1. Check if Supabase client auto-detection already established the session
        let {
          data: { session },
          error: sessionErr,
        } = await supabase.auth.getSession();

        // 2. If PKCE ?code= is present and session isn't established yet, exchange it explicitly
        const pkceCode = currentUrl.searchParams.get('code');
        if (!session && pkceCode) {
          const { data: exchanged, error: exchangeErr } =
            await supabase.auth.exchangeCodeForSession(pkceCode);
          if (exchangeErr) {
            sessionErr = exchangeErr;
          } else {
            session = exchanged.session;
          }
        }

        // Always strip auth params/tokens from browser URL immediately
        stripAuthParamsFromUrl();

        if (sessionErr || !session?.user) {
          logger.warn('AuthCallback', 'session_missing', sessionErr?.message || 'No session returned');
          setCallbackError('We could not verify your sign-in session. Please try signing in again.');
          notify.error(
            'Sign-in failed',
            'We could not verify your sign-in session. Please try again.',
            'auth',
            'AuthCallback'
          );
          return;
        }

        await ensureUserProfile(session.user);

        // Preserve share attribution if user registered/signed in from a shared quiz link
        const shareMatch = destination.match(/^\/share\/([^/?#]+)/);
        let pendingToken = shareMatch?.[1] || null;
        if (!pendingToken) {
          try {
            pendingToken = sessionStorage.getItem('quizforge_pending_share_token');
          } catch {
            pendingToken = null;
          }
        }

        if (pendingToken && session.user.created_at) {
          const isNewUser =
            Date.now() - new Date(session.user.created_at).getTime() < 5 * 60 * 1000;
          if (isNewUser) {
            await supabase.functions
              .invoke('quiz-share', {
                body: { action: 'track_signup', shareToken: pendingToken, isNewUser: true },
                headers: { Authorization: `Bearer ${session.access_token}` },
              })
              .catch(() => {});
          }
          try {
            sessionStorage.removeItem('quizforge_pending_share_token');
          } catch {
            // ignore storage errors
          }
        }

        navigate(destination, { replace: true });
      } catch (err) {
        stripAuthParamsFromUrl();
        logger.error('AuthCallback', 'unexpected', err instanceof Error ? err.message : 'unknown');
        setCallbackError('Something went wrong while completing sign-in. Please try again.');
        notify.error(
          'Sign-in failed',
          'Something went wrong while completing sign-in. Please try again.',
          'auth',
          'AuthCallback'
        );
      }
    };

    void runCallback();
  }, [navigate, searchParams]);

  if (callbackError) {
    const rawNext = searchParams.get('next');
    const safeNext = resolveSafeNext(rawNext);
    const backToAuth =
      safeNext !== '/dashboard'
        ? `/auth?next=${encodeURIComponent(safeNext)}`
        : '/auth';

    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <SEO title="Sign In | QuizForge" description="Complete QuizForge authentication." robots="noindex, nofollow" />
        <div className="w-full max-w-md rounded-2xl border bg-card p-8 text-center space-y-4">
          <AlertTriangle className="h-9 w-9 text-destructive mx-auto" />
          <h1 className="font-display text-xl font-semibold text-foreground">
            Sign-In Could Not Be Completed
          </h1>
          <p className="text-sm text-muted-foreground">{callbackError}</p>
          <Link to={backToAuth} className="inline-block">
            <Button>Return to Sign In</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
      <SEO title="Signing In | QuizForge" description="Completing sign-in." robots="noindex, nofollow" />
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      <p className="text-sm">Completing sign-in...</p>
    </div>
  );
}
