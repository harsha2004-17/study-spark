import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/layout/Logo';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase, getSupabaseConfigError } from '@/integrations/supabase/client';
import { trackGoogleLogin, trackLogin, trackSignup, trackError } from '@/lib/analytics';
import { normalizeError } from '@/lib/errorNormalizer';
import { notify } from '@/lib/notify';
import { logger } from '@/lib/logger';
import { SEO } from '@/components/SEO';

const authSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const SAFE_AUTH_PREFIXES = [
  '/dashboard',
  '/upload',
  '/quizzes',
  '/topic-practice',
  '/review',
  '/analytics',
  '/settings',
  '/share/',
  '/quiz/',
  '/document/',
];

function resolveSafeNext(rawNext: string | null): string {
  if (!rawNext) return '/dashboard';
  return SAFE_AUTH_PREFIXES.some((prefix) => rawNext.startsWith(prefix)) ? rawNext : '/dashboard';
}

export default function Auth() {
  const [searchParams] = useSearchParams();
  const nextDestination = resolveSafeNext(searchParams.get('next'));
  const [isSignUp, setIsSignUp] = useState(searchParams.get('mode') === 'signup');
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const { user, signUp, signIn } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleGoogleLogin = async () => {
    const configError = getSupabaseConfigError();
    if (configError) {
      logger.error('auth', 'configuration', configError);
      notify.error('Sign in unavailable', 'Sign in is temporarily unavailable. Please try again later.', 'auth', 'Auth');
      return;
    }
    trackGoogleLogin();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextDestination)}`,
      },
    });

    if (error) {
      trackError('auth_failure', window.location.pathname, 'google_login', error);
      notify.error('Google sign in failed', error, 'auth', 'Auth');
    }
  };

  useEffect(() => {
    if (user) {
      navigate(nextDestination, { replace: true });
    }
  }, [user, navigate, nextDestination]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (isForgotPassword) {
      const emailCheck = z.string().email('Please enter a valid email address').safeParse(email);
      if (!emailCheck.success) {
        setErrors({ email: emailCheck.error.errors[0]?.message });
        return;
      }
      const configError = getSupabaseConfigError();
      if (configError) {
        logger.error('auth', 'configuration', configError);
        notify.error('Service unavailable', 'Password reset is temporarily unavailable. Please try again later.', 'auth', 'Auth');
        return;
      }
      setLoading(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/settings`,
        });
        if (error) throw error;
        notify.success('Reset link sent', 'Check your inbox for a password reset link.');
        setIsForgotPassword(false);
      } catch (err) {
        notify.error('Could not send reset link', err, 'auth', 'Auth');
      } finally {
        setLoading(false);
      }
      return;
    }

    const result = authSchema.safeParse({ email, password });
    if (!result.success) {
      const fieldErrors: { email?: string; password?: string } = {};
      result.error.errors.forEach((err) => {
        if (err.path[0] === 'email') fieldErrors.email = err.message;
        if (err.path[0] === 'password') fieldErrors.password = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);

    try {
      const { error } = isSignUp
        ? await signUp(email, password)
        : await signIn(email, password);

      if (error) {
        trackError('auth_failure', window.location.pathname, isSignUp ? 'sign_up' : 'login', error);
        notify.error(isSignUp ? 'Sign up failed' : 'Sign in failed', error, 'auth', 'Auth');
      } else {
        if (isSignUp) {
          trackSignup('email');
          const shareMatch = nextDestination.match(/^\/share\/([^/?#]+)/);
          const pendingToken = shareMatch?.[1] || sessionStorage.getItem('quizforge_pending_share_token');
          if (pendingToken) {
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.access_token) {
              void supabase.functions.invoke('quiz-share', {
                body: { action: 'track_signup', shareToken: pendingToken, isNewUser: true },
                headers: { Authorization: `Bearer ${session.access_token}` },
              });
            }
          }
        } else {
          trackLogin('email');
        }
        toast({
          title: isSignUp ? 'Account created' : 'Welcome back',
          description: isSignUp
            ? 'Your account has been created successfully.'
            : 'You have been signed in successfully.',
        });
        navigate(nextDestination, { replace: true });
      }
    } catch (err) {
      trackError('auth_failure', window.location.pathname, isSignUp ? 'sign_up' : 'login', err);
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: normalizeError(err, 'auth').userMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEO
        title="Authentication | QuizForge"
        description="Sign in or register for a QuizForge account to start generating quizzes from PDFs."
        robots="noindex, nofollow"
      />
      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-background">
        {/* Left Editorial Manifesto (Desktop) */}
        <div className="hidden lg:flex lg:col-span-5 bg-foreground text-background p-12 flex-col justify-between relative overflow-hidden">
          <div className="font-mono-tabular text-xs uppercase tracking-[0.2em] text-primary">
            QUIZFORGE ATELIER
          </div>
          <div className="space-y-6 max-w-md">
            <h2 className="font-display text-4xl font-semibold leading-tight">
              Study with <span className="italic text-primary">precision</span>, not clutter.
            </h2>
            <p className="text-sm text-background/75 leading-relaxed">
              Extract text from PDFs in-browser, test yourself under server-enforced exam timers, and master weak areas with SM-2 spaced repetition.
            </p>
          </div>
          <div className="font-mono-tabular text-xs text-background/50 border-t border-background/15 pt-4">
            TEXT-FIRST · SERVER-GRADED · ZERO STORAGE BLOAT
          </div>
        </div>

        {/* Right Auth Form */}
        <div className="lg:col-span-7 flex items-center justify-center px-5 py-12">
          <div className="w-full max-w-sm">
            {/* Header — Pure Typographic Wordmark, zero logos */}
            <div className="mb-8">
              <Logo />
              <h1 className="mt-6 font-display text-3xl font-semibold text-foreground">
                {isForgotPassword
                  ? 'Reset your password'
                  : isSignUp
                    ? 'Create your account'
                    : 'Welcome back'}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {isForgotPassword
                  ? 'We will email you a secure recovery link'
                  : isSignUp
                    ? 'Start turning PDFs and notes into mastery'
                    : 'Sign in to your study workspace'}
              </p>
            </div>

            {/* Un-boxed ruled form */}
            <div className="border-t pt-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errors.email && (
                <p className="text-sm text-destructive animate-fade-in">{errors.email}</p>
              )}
            </div>

            {/* Password */}
            {!isForgotPassword && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  {!isSignUp && (
                    <button
                      type="button"
                      onClick={() => setIsForgotPassword(true)}
                      className="text-xs text-primary hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-sm text-destructive animate-fade-in">{errors.password}</p>
                )}
              </div>
            )}

            {/* Submit */}
            <Button
              type="submit"
              className="w-full"
              disabled={loading}
            >
              {loading
                ? 'Processing...'
                : isForgotPassword
                  ? 'Send Reset Link'
                  : isSignUp
                    ? 'Create Account'
                    : 'Sign In'}
            </Button>
          </form>

          <div className="flex items-center my-6">
            <div className="flex-grow border-t border-border"></div>
            <span className="mx-2 text-sm text-muted-foreground">OR</span>
            <div className="flex-grow border-t border-border"></div>
          </div>

          <button
            onClick={handleGoogleLogin}
            type="button"
            className="w-full flex items-center justify-center gap-3 border border-input rounded-md h-10 px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors disabled:opacity-50 disabled:pointer-events-none"
          >
            <img
              src="https://www.svgrepo.com/show/475656/google-color.svg"
              alt="Google"
              className="w-5 h-5"
            />
            Continue with Google
          </button>

          {/* Toggle Mode */}
          <div className="mt-6 text-center text-sm space-y-2">
            {isForgotPassword ? (
              <button
                type="button"
                onClick={() => setIsForgotPassword(false)}
                className="font-medium text-primary hover:underline"
              >
                Back to Sign in
              </button>
            ) : (
              <>
                <span className="text-muted-foreground">
                  {isSignUp ? 'Already have an account?' : "Don't have an account?"}
                </span>{' '}
                <button
                  type="button"
                  onClick={() => setIsSignUp(!isSignUp)}
                  className="font-medium text-primary hover:underline"
                >
                  {isSignUp ? 'Sign in' : 'Sign up'}
                </button>
              </>
            )}
          </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
