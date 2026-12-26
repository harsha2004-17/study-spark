import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BookOpen,
  Clock,
  Sparkles,
  User,
  AlertTriangle,
  Loader2,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { invokeEdgeFunction } from '@/lib/edgeClient';
import { normalizeError } from '@/lib/errorNormalizer';

interface ResolvedShareData {
  availability: 'active' | 'disabled' | 'expired' | 'full';
  share: {
    share_token: string;
    access_mode: string;
    expires_at: string | null;
    max_participants: number | null;
    participant_count: number;
    allow_multiple_attempts: boolean;
    allow_template_reuse: boolean;
    show_results_after_submit: boolean;
  };
  quiz: {
    id: string;
    title: string;
    description: string | null;
    subject: string;
    mode: 'exam' | 'practice';
    exam_type: string;
    difficulty: string;
    question_count: number;
    time_limit_minutes: number | null;
    creator_name: string;
  };
}

function getVisitorFingerprint(): string {
  try {
    const key = 'quizforge_visitor_fp';
    let fp = localStorage.getItem(key);
    if (!fp) {
      fp = crypto.randomUUID();
      localStorage.setItem(key, fp);
    }
    return fp;
  } catch {
    return 'anon';
  }
}

export default function SharedQuizLanding() {
  const { shareToken } = useParams<{ shareToken: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resolved, setResolved] = useState<ResolvedShareData | null>(null);

  useEffect(() => {
    if (!shareToken) return;
    let cancelled = false;

    const loadSharedQuiz = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await invokeEdgeFunction<ResolvedShareData>(
          'quiz-share',
          {
            action: 'resolve',
            shareToken,
            visitorFingerprint: getVisitorFingerprint(),
          },
          { requireAuth: false, hint: 'share' }
        );
        if (cancelled) return;
        if (!res?.quiz) {
          setError('Shared quiz not found.');
          return;
        }
        setResolved(res);
      } catch (err) {
        if (!cancelled) {
          setError(normalizeError(err, 'share').userMessage);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadSharedQuiz();
    return () => {
      cancelled = true;
    };
  }, [shareToken]);

  const handleAttendQuiz = () => {
    if (!shareToken || !resolved) return;

    if (!user) {
      try {
        sessionStorage.setItem('quizforge_pending_share_token', shareToken);
      } catch {
        // ignore storage errors
      }
      const next = encodeURIComponent(`/share/${shareToken}`);
      navigate(`/auth?next=${next}`);
      return;
    }

    navigate(`/quiz/${resolved.quiz.id}?shareToken=${encodeURIComponent(shareToken)}`);
  };

  return (
    <Layout>
      <SEO
        title={resolved ? `${resolved.quiz.title} | Shared Quiz — QuizForge` : 'Shared Quiz | QuizForge'}
        description={
          resolved?.quiz.description ||
          'Attend a shared QuizForge assessment and receive your own independent attempt.'
        }
        robots="noindex, nofollow"
      />
      <div className="container mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-12">
        {loading || authLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : error || !resolved ? (
          <div className="rounded-2xl border bg-card p-8 sm:p-10 text-center space-y-4">
            <AlertTriangle className="h-10 w-10 text-destructive mx-auto" />
            <h1 className="font-display text-2xl font-semibold text-foreground">
              Shared Quiz Unavailable
            </h1>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              {error || 'This share link is invalid or has been removed.'}
            </p>
            <Link to="/">
              <Button variant="outline">Go to QuizForge Home</Button>
            </Link>
          </div>
        ) : (
          <div className="rounded-2xl border bg-card p-6 sm:p-8 space-y-6 shadow-sm">
            {/* Top Tag */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-mono-tabular uppercase tracking-wider text-primary font-semibold">
                <Sparkles className="h-3.5 w-3.5" />
                Shared Quiz Template
              </div>
              <span className="text-xs font-mono-tabular text-muted-foreground capitalize">
                {resolved.quiz.mode === 'exam' ? 'Timed Exam' : 'Practice Mode'} · {resolved.quiz.difficulty}
              </span>
            </div>

            {/* Title & Description */}
            <div className="space-y-2">
              <div className="text-xs font-mono-tabular uppercase tracking-wider text-primary font-semibold">
                {resolved.quiz.subject}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground break-words">
                {resolved.quiz.title}
              </h1>
              {resolved.quiz.description && (
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {resolved.quiz.description}
                </p>
              )}
            </div>

            {/* Key Info Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border bg-muted/20 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                  <BookOpen className="h-3.5 w-3.5 text-primary" /> Questions
                </div>
                <div className="font-mono-tabular text-lg font-semibold text-foreground">
                  {resolved.quiz.question_count}
                </div>
              </div>

              <div className="rounded-xl border bg-muted/20 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                  <Clock className="h-3.5 w-3.5 text-primary" /> Est. Duration
                </div>
                <div className="font-mono-tabular text-lg font-semibold text-foreground">
                  {resolved.quiz.time_limit_minutes
                    ? `${resolved.quiz.time_limit_minutes} min`
                    : `${Math.max(5, resolved.quiz.question_count)} min`}
                </div>
              </div>

              <div className="rounded-xl border bg-muted/20 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                  <User className="h-3.5 w-3.5 text-primary" /> Creator
                </div>
                <div className="text-sm font-semibold text-foreground truncate">
                  {resolved.quiz.creator_name}
                </div>
              </div>

              <div className="rounded-xl border bg-muted/20 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Attempt Mode
                </div>
                <div className="text-sm font-semibold text-foreground">
                  Independent
                </div>
              </div>
            </div>

            {/* Instructions */}
            <div className="rounded-xl border bg-muted/20 p-4 space-y-2 text-xs text-muted-foreground">
              <div className="font-semibold text-foreground text-sm">Before You Start</div>
              <ul className="space-y-1 list-disc list-inside">
                <li>Your answers and score are stored in your own independent attempt.</li>
                <li>
                  {resolved.share.allow_multiple_attempts
                    ? 'Multiple attempts are permitted for this quiz.'
                    : 'Only one graded attempt is allowed per participant.'}
                </li>
                <li>
                  {resolved.share.show_results_after_submit
                    ? 'Detailed scores and explanations will be shown after you submit.'
                    : 'Detailed answer keys are hidden by the quiz creator after submission.'}
                </li>
                {resolved.share.expires_at && (
                  <li>
                    Available until: {new Date(resolved.share.expires_at).toLocaleString()}
                  </li>
                )}
              </ul>
            </div>

            {/* Availability Gate or Attend CTA */}
            {resolved.availability !== 'active' ? (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300 flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <div>
                  {resolved.availability === 'disabled' && 'This shared quiz link has been disabled by its creator.'}
                  {resolved.availability === 'expired' && 'This shared quiz link has expired.'}
                  {resolved.availability === 'full' && 'This shared quiz has reached its maximum participant limit.'}
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <p className="text-xs text-muted-foreground">
                  {user
                    ? `Signed in as ${user.email}. Ready to start your independent attempt.`
                    : 'Sign in or create a free account to attend and save your attempt.'}
                </p>
                <Button size="lg" onClick={handleAttendQuiz} className="gap-2 w-full sm:w-auto">
                  <Play className="h-4 w-4" />
                  {user ? 'Attend Quiz' : 'Sign In & Attend Quiz'}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
