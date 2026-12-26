import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const SAFE_INTERNAL_PREFIXES = ['/dashboard', '/upload', '/quizzes', '/topic-practice', '/review', '/analytics', '/settings', '/share/', '/quiz/', '/document/'];

export default function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const rawNext = searchParams.get('next') || '/dashboard';
    const isSafe = SAFE_INTERNAL_PREFIXES.some((prefix) => rawNext.startsWith(prefix));
    const destination = isSafe ? rawNext : '/dashboard';

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session) {
        const shareMatch = destination.match(/^\/share\/([^/?#]+)/);
        const pendingToken = shareMatch?.[1] || (() => {
          try { return sessionStorage.getItem('quizforge_pending_share_token'); } catch { return null; }
        })();
        if (pendingToken && session.user?.created_at) {
          const isNewUser = Date.now() - new Date(session.user.created_at).getTime() < 5 * 60 * 1000;
          if (isNewUser) {
            await supabase.functions.invoke('quiz-share', {
              body: { action: 'track_signup', shareToken: pendingToken, isNewUser: true },
              headers: { Authorization: `Bearer ${session.access_token}` },
            }).catch(() => {});
          }
        }
        navigate(destination, { replace: true });
      } else {
        navigate('/auth', { replace: true });
      }
    });
  }, [navigate, searchParams]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      <p className="text-sm">Completing sign-in...</p>
    </div>
  );
}
