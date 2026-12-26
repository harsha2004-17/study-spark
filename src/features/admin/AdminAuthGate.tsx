import { useState, type ReactNode } from 'react';
import { Shield, Lock, Loader2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/layout/Logo';
import { SEO } from '@/components/SEO';
import { useAdminAuth } from './AdminAuthContext';
import { AdminLayout } from './AdminLayout';

export function AdminAuthGate({ children }: { children: ReactNode }) {
  const { loading, needsBootstrap, authenticated, statusError, refreshStatus, login, bootstrap } = useAdminAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [bootstrapSecret, setBootstrapSecret] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <p className="text-sm">Verifying admin session...</p>
      </div>
    );
  }

  if (!authenticated) {
    const handleLoginSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      if (!password) {
        setError('Administrator password is required.');
        return;
      }
      setSubmitting(true);
      try {
        await login(password);
        setPassword('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Authentication failed.');
      } finally {
        setSubmitting(false);
      }
    };

    const handleBootstrapSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      if (!bootstrapSecret.trim()) {
        setError('Deployment bootstrap secret is required.');
        return;
      }
      if (password.length < 12) {
        setError('Initial admin password must be at least 12 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        await bootstrap(bootstrapSecret.trim(), password);
        await login(password);
        setPassword('');
        setConfirmPassword('');
        setBootstrapSecret('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Initial setup failed.');
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
        <SEO title="Admin Sign In | QuizForge" description="Restricted administrator portal." robots="noindex, nofollow" />
        <div className="w-full max-w-md rounded-2xl border bg-card p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <Logo />
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary px-2.5 py-1 text-[11px] font-mono-tabular font-semibold uppercase">
              <Shield className="h-3.5 w-3.5" /> Restricted
            </span>
          </div>

          <div className="space-y-1.5 border-t pt-5">
            <h1 className="font-display text-2xl font-semibold text-foreground">
              {needsBootstrap ? 'Initialize Admin Access' : 'Administrator Sign In'}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {needsBootstrap
                ? 'One-time setup using your server ADMIN_BOOTSTRAP_SECRET to configure a strong Argon2id admin password.'
                : 'Enter the administrator password to access platform telemetry and operations.'}
            </p>
          </div>

          {(error || statusError) && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive flex items-center justify-between gap-2">
              <span>{error || statusError}</span>
              {statusError && !error && (
                <button
                  type="button"
                  onClick={() => void refreshStatus()}
                  className="underline font-semibold shrink-0 hover:opacity-80"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          {needsBootstrap ? (
            <form onSubmit={handleBootstrapSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="bootstrap-secret">Server Bootstrap Secret</Label>
                <div className="relative">
                  <KeyRound className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="bootstrap-secret"
                    type="password"
                    value={bootstrapSecret}
                    onChange={(e) => setBootstrapSecret(e.target.value)}
                    placeholder="ADMIN_BOOTSTRAP_SECRET"
                    className="pl-9"
                    autoComplete="off"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="init-admin-password">New Admin Password (min 12 chars)</Label>
                <Input
                  id="init-admin-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Choose a strong password"
                  autoComplete="new-password"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm-admin-password">Confirm Admin Password</Label>
                <Input
                  id="confirm-admin-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Initialize &amp; Sign In
              </Button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="admin-password">Administrator Password</Label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter administrator password"
                    className="pl-9 pr-10"
                    autoComplete="current-password"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Verify &amp; Enter Dashboard
              </Button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return <AdminLayout>{children}</AdminLayout>;
}
