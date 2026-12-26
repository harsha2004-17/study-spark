import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileUp,
  Sparkles,
  ChevronRight,
  FileText,
  Play,
  BookOpen,
  ArrowUpRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { SEO } from '@/components/SEO';
import { useDashboardData } from '@/hooks/useDashboardData';
import { runStaggerReveal, runNumberCount } from '@/lib/motion';

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const accRef = useRef<HTMLDivElement>(null);
  const streakRef = useRef<HTMLDivElement>(null);
  const dueRef = useRef<HTMLDivElement>(null);
  const libRef = useRef<HTMLDivElement>(null);

  const {
    documents,
    quizzes,
    documentsCount,
    quizzesCount,
    accuracyValue,
    accuracy,
    weakTopics,
    insights,
    lastIncompleteAttempt,
    currentStreak,
    dailyGoal,
    dueReviewCount,
    loading: dataLoading,
    error: dataError,
    refetch,
  } = useDashboardData(user?.id);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!dataLoading) {
      runStaggerReveal('[data-dash-stagger]', 60);
      if (accuracyValue !== null) runNumberCount(accRef.current, accuracyValue, '%');
      runNumberCount(streakRef.current, currentStreak, 'd');
      runNumberCount(dueRef.current, dueReviewCount, '');
      runNumberCount(libRef.current, quizzesCount, '');
    }
  }, [dataLoading, accuracyValue, currentStreak, dueReviewCount, quizzesCount]);

  if (authLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-muted-foreground animate-pulse text-sm">Loading workspace...</div>
        </div>
      </Layout>
    );
  }

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Scholar';

  return (
    <Layout>
      <SEO
        title="Dashboard | QuizForge"
        description="Your QuizForge study control center."
        robots="noindex, nofollow"
      />

      <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6">
        {/* Editorial Header */}
        <header data-dash-stagger className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-primary font-semibold mb-1.5">
              ATELIER WORKSPACE
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-foreground">
              Welcome back, <span className="italic font-normal">{displayName}</span>
            </h1>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link to="/upload" className="flex-1 sm:flex-initial">
              <Button className="w-full sm:w-auto gap-2 rounded-none h-10 px-5">
                <FileUp className="h-4 w-4" />
                Import Notes
              </Button>
            </Link>
            <Link to="/topic-practice" className="flex-1 sm:flex-initial">
              <Button variant="outline" className="w-full sm:w-auto gap-2 rounded-none h-10 px-5">
                <Sparkles className="h-4 w-4 text-primary" />
                Topic Practice
              </Button>
            </Link>
          </div>
        </header>

        {dataError && (
          <div className="border border-destructive/40 bg-destructive/5 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-destructive">{dataError}</p>
            <Button variant="outline" size="sm" onClick={refetch}>Retry</Button>
          </div>
        )}

        {/* Resume In-Progress Attempt Strip */}
        {lastIncompleteAttempt && (
          <div
            data-dash-stagger
            className="border-l-2 border-primary bg-primary/5 px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <Play className="h-4 w-4 text-primary mt-1 shrink-0" />
              <div>
                <div className="font-mono-tabular text-[10px] uppercase tracking-widest text-primary font-semibold">
                  ACTIVE SESSION · RESUME
                </div>
                <div className="font-display text-lg font-medium text-foreground mt-0.5">
                  {lastIncompleteAttempt.quizTitle || 'Untitled Quiz'}
                </div>
              </div>
            </div>
            <Link to={`/quiz/${lastIncompleteAttempt.quiz_id}`} className="w-full sm:w-auto">
              <Button size="sm" className="w-full sm:w-auto gap-1.5 rounded-none">
                Continue <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        )}

        {/* Ruled Telemetry Strip (No generic rounded boxes) */}
        <section
          data-dash-stagger
          className="grid grid-cols-2 lg:grid-cols-4 border-y divide-x divide-y lg:divide-y-0 bg-card/40"
        >
          <div className="p-4 sm:p-6">
            <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-muted-foreground">
              01 · Accuracy
            </div>
            <div ref={accRef} className="font-mono-tabular text-3xl sm:text-4xl font-semibold text-foreground mt-2">
              {dataLoading ? '—' : accuracy}
            </div>
            <div className="text-xs text-muted-foreground mt-1">Weighted across graded Qs</div>
          </div>

          <div className="p-4 sm:p-6">
            <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-muted-foreground">
              02 · Streak
            </div>
            <div ref={streakRef} className="font-mono-tabular text-3xl sm:text-4xl font-semibold text-foreground mt-2">
              {dataLoading ? '—' : `${currentStreak}d`}
            </div>
            <div className="text-xs text-muted-foreground mt-1">Goal: {dailyGoal} Qs/day</div>
          </div>

          <Link to="/review" className="p-4 sm:p-6 hover:bg-muted/40 transition-colors group">
            <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>03 · Due Review</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <div ref={dueRef} className="font-mono-tabular text-3xl sm:text-4xl font-semibold text-foreground mt-2">
              {dataLoading ? '—' : dueReviewCount}
            </div>
            <div className="text-xs text-primary mt-1">
              {dueReviewCount > 0 ? 'Start SM-2 session →' : 'Queue caught up'}
            </div>
          </Link>

          <Link to="/quizzes" className="p-4 sm:p-6 hover:bg-muted/40 transition-colors group">
            <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>04 · Quizzes</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <div ref={libRef} className="font-mono-tabular text-3xl sm:text-4xl font-semibold text-foreground mt-2">
              {dataLoading ? '—' : quizzesCount}
            </div>
            <div className="text-xs text-muted-foreground mt-1">{documentsCount} text documents</div>
          </Link>
        </section>

        {/* Asymmetric 12-Column Workspace */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left 7 Cols: Documents Ledger */}
          <div data-dash-stagger className="lg:col-span-7 space-y-4">
            <div className="flex items-baseline justify-between border-b pb-2.5">
              <h2 className="font-display text-xl font-semibold text-foreground">
                Text Documents <span className="font-mono-tabular text-xs text-muted-foreground ml-1">({documentsCount})</span>
              </h2>
              <Link to="/upload" className="text-xs font-mono-tabular text-primary hover:underline">
                + IMPORT NEW
              </Link>
            </div>

            {dataLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 bg-muted animate-pulse" />
                ))}
              </div>
            ) : documents.length === 0 ? (
              <div className="py-10 text-center border-b space-y-3">
                <FileText className="h-7 w-7 text-muted-foreground mx-auto" />
                <p className="text-sm text-muted-foreground">No study documents yet.</p>
                <Link to="/upload">
                  <Button size="sm" variant="outline" className="rounded-none">Import PDF or notes</Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y border-b">
                {documents.slice(0, 6).map((doc) => (
                  <Link
                    key={doc.id}
                    to={`/document/${doc.id}`}
                    className="flex items-center justify-between py-3.5 px-2 hover:bg-muted/30 transition-colors gap-4 group"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate">
                        {doc.title || doc.filename}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono-tabular mt-0.5">
                        {doc.word_count ? `${doc.word_count.toLocaleString()} words` : new Date(doc.created_at).toLocaleDateString()}
                        {doc.page_count ? ` · ${doc.page_count}p` : ''}
                      </div>
                    </div>
                    <span
                      className={`font-mono-tabular text-[11px] uppercase tracking-wider shrink-0 ${
                        doc.status === 'ready'
                          ? 'text-success'
                          : doc.status === 'failed'
                            ? 'text-destructive'
                            : 'text-warning'
                      }`}
                    >
                      {doc.status}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Right 5 Cols: Recent Quizzes & Diagnostics */}
          <div data-dash-stagger className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <div className="flex items-baseline justify-between border-b pb-2.5">
                <h2 className="font-display text-xl font-semibold text-foreground">
                  Recent Quizzes
                </h2>
                <Link to="/quizzes" className="text-xs font-mono-tabular text-primary hover:underline">
                  VIEW ALL →
                </Link>
              </div>

              {dataLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-12 bg-muted animate-pulse" />
                  ))}
                </div>
              ) : quizzes.length === 0 ? (
                <div className="py-8 text-center border-b space-y-3">
                  <BookOpen className="h-7 w-7 text-muted-foreground mx-auto" />
                  <p className="text-sm text-muted-foreground">No quizzes generated yet.</p>
                </div>
              ) : (
                <div className="divide-y border-b">
                  {quizzes.slice(0, 5).map((quiz) => (
                    <Link
                      key={quiz.id}
                      to={`/quiz/${quiz.id}`}
                      className="flex items-center justify-between py-3 px-2 hover:bg-muted/30 transition-colors gap-3 group"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate">
                          {quiz.title}
                        </div>
                        <div className="text-xs text-muted-foreground font-mono-tabular mt-0.5">
                          {quiz.question_count} Qs · {quiz.mode === 'exam' ? 'Exam' : 'Practice'}
                          {quiz.exam_type && quiz.exam_type !== 'general' ? ` · ${quiz.exam_type.toUpperCase()}` : ''}
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0" />
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {(insights.length > 0 || weakTopics.length > 0) && (
              <div className="border-l-2 border-primary pl-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-primary font-semibold">
                    DIAGNOSTICS
                  </span>
                  <Link to="/analytics" className="text-xs text-muted-foreground hover:text-foreground">
                    Analytics →
                  </Link>
                </div>
                <div className="space-y-1.5">
                  {insights.map((ins, idx) => (
                    <p key={idx} className="text-xs text-muted-foreground leading-relaxed">
                      {ins.text}
                    </p>
                  ))}
                </div>
                {weakTopics.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {weakTopics.slice(0, 5).map((topic) => (
                      <Link
                        key={topic}
                        to={`/topic-practice?topic=${encodeURIComponent(topic)}`}
                        className="font-mono-tabular text-[11px] px-2 py-0.5 border hover:border-primary text-foreground transition-colors"
                      >
                        Drill: {topic}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
}
