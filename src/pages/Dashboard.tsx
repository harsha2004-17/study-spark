import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { SEO } from '@/components/SEO';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Document, Quiz } from '@/types/database';
import {
  Upload,
  Target,
  ChevronRight,
  FileText,
  Award,
  Sparkles,
  AlertCircle
} from 'lucide-react';

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const data = useDashboardData(user?.id);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  if (authLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-muted-foreground animate-pulse text-sm">Loading session...</div>
        </div>
      </Layout>
    );
  }

  const {
    documents,
    quizzes,
    documentsCount,
    quizzesCount,
    attemptsCount,
    accuracy,
    weakTopicsCount,
    improvement,
    insights,
    lastIncompleteAttempt,
    loading: dataLoading,
  } = data;

  /* ─── Helpers ─── */

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return '🌅 Good Morning';
    if (hour >= 12 && hour < 17) return '☀ Good Afternoon';
    return '🌆 Good Evening';
  };

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Student';

  const improvementLabel = (() => {
    if (improvement === null) return 'No data';
    if (improvement === 0) return '0%';
    return improvement > 0 ? `+${improvement}%` : `${improvement}%`;
  })();

  const improvementArrow = (() => {
    if (improvement === null || improvement === 0) return '';
    return improvement > 0 ? '↑' : '↓';
  })();

  const SkeletonLines = ({ count = 3 }: { count?: number }) => (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-16 rounded-2xl bg-muted/65 animate-pulse" />
      ))}
    </div>
  );

  return (
    <Layout>
      <SEO
        title="Dashboard | QuizForge"
        description="View your learning progress, generated quizzes, and analytics on your QuizForge Dashboard."
        robots="noindex, nofollow"
      />

      <div className="w-full max-w-screen-2xl mx-auto px-4 py-6 md:px-6 lg:px-8 xl:px-10">
            {/* ━━━ HEADER SECTION ━━━ */}
            <header className="mb-8">
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px] leading-tight">
                Dashboard
              </h1>
              <p className="mt-1 text-muted-foreground text-sm leading-relaxed">
                Control center for learning
              </p>
              <div className="mt-4 flex flex-col gap-0.5 select-none">
                <span className="text-sm font-semibold text-foreground">
                  {getGreeting()}, {displayName} 👋
                </span>
                <span className="text-xs text-muted-foreground">
                  Ready to practice today?
                </span>
              </div>
            </header>

            <div className="border-t border-border/60 mb-8" />

            {/* ━━━ SIX METRICS (RESPONSIVE GRID) ━━━ */}
            <section className="mb-10 animate-fade-in select-none">
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                {/* Documents */}
                <div className="bg-card border border-border/80 dark:border-border/40 p-4 rounded-2xl shadow-sm flex flex-col justify-between h-full min-h-[90px]">
                  <div className="text-2xl font-bold text-foreground tabular-nums tracking-tight">
                    {dataLoading ? '—' : documentsCount}
                  </div>
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-2.5">
                    Documents
                  </div>
                </div>

                {/* Quizzes Generated */}
                <div className="bg-card border border-border/80 dark:border-border/40 p-4 rounded-2xl shadow-sm flex flex-col justify-between h-full min-h-[90px]">
                  <div className="text-2xl font-bold text-foreground tabular-nums tracking-tight">
                    {dataLoading ? '—' : quizzesCount}
                  </div>
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-2.5 leading-tight">
                    Quizzes
                  </div>
                </div>

                {/* Attempts */}
                <div className="bg-card border border-border/80 dark:border-border/40 p-4 rounded-2xl shadow-sm flex flex-col justify-between h-full min-h-[90px]">
                  <div className="text-2xl font-bold text-foreground tabular-nums tracking-tight">
                    {dataLoading ? '—' : attemptsCount}
                  </div>
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-2.5">
                    Attempts
                  </div>
                </div>

                {/* Accuracy */}
                <div className="bg-card border border-border/80 dark:border-border/40 p-4 rounded-2xl shadow-sm flex flex-col justify-between h-full min-h-[90px]">
                  <div className="text-2xl font-bold text-foreground tabular-nums tracking-tight">
                    {dataLoading ? '—' : accuracy}
                  </div>
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-2.5">
                    Accuracy
                  </div>
                </div>

                {/* Weak Topics */}
                <div className="bg-card border border-border/80 dark:border-border/40 p-4 rounded-2xl shadow-sm flex flex-col justify-between h-full min-h-[90px]">
                  <div className="text-2xl font-bold text-foreground tabular-nums tracking-tight">
                    {dataLoading ? '—' : weakTopicsCount}
                  </div>
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-2.5">
                    Weak Topics
                  </div>
                </div>

                {/* Improvement */}
                <div className="bg-card border border-border/80 dark:border-border/40 p-4 rounded-2xl shadow-sm flex flex-col justify-between h-full min-h-[90px]">
                  <div className="text-2xl font-bold text-foreground tabular-nums tracking-tight flex items-baseline">
                    {dataLoading ? '—' : (
                      <>
                        <span>{improvementLabel}</span>
                        {improvementArrow && (
                          <span className={`ml-1 text-sm font-semibold ${improvement && improvement > 0 ? 'text-success' : 'text-destructive'}`}>
                            {improvementArrow}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mt-2.5">
                    Improvement
                  </div>
                </div>
              </div>
            </section>

            {/* ━━━ QUICK ACTIONS (TOUCH-FRIENDLY CARDS) ━━━ */}
            <section className="mb-10">
              <h2 className="text-xs font-semibold text-foreground uppercase tracking-wider mb-4 select-none">
                Quick Actions
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Upload PDF */}
                <Link
                  to="/upload"
                  className="flex items-center justify-between p-4 min-h-[64px] bg-card border border-border/80 dark:border-border/40 rounded-2xl hover:border-primary/50 hover:shadow-sm transition-all duration-200 active:scale-[0.98] group cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                      <Upload className="h-5 w-5" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-bold text-foreground leading-tight">
                        Upload PDF
                      </span>
                      <span className="text-[10px] text-muted-foreground mt-0.5">
                        Add study material
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground/60 group-hover:text-foreground transition-colors shrink-0" />
                </Link>

                {/* Generate Quiz */}
                <Link
                  to={documents.length > 0 ? `/document/${documents[0].id}` : '/upload'}
                  className="flex items-center justify-between p-4 min-h-[64px] bg-card border border-border/80 dark:border-border/40 rounded-2xl hover:border-primary/50 hover:shadow-sm transition-all duration-200 active:scale-[0.98] group cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-bold text-foreground leading-tight">
                        Generate Quiz
                      </span>
                      <span className="text-[10px] text-muted-foreground mt-0.5">
                        {documents.length > 0 ? 'From your documents' : 'Upload notes first'}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground/60 group-hover:text-foreground transition-colors shrink-0" />
                </Link>

                {/* Topic Practice */}
                <Link
                  to="/topic-practice"
                  className="flex items-center justify-between p-4 min-h-[64px] bg-card border border-border/80 dark:border-border/40 rounded-2xl hover:border-primary/50 hover:shadow-sm transition-all duration-200 active:scale-[0.98] group cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                      <Target className="h-5 w-5" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-bold text-foreground leading-tight">
                        Topic Practice
                      </span>
                      <span className="text-[10px] text-muted-foreground mt-0.5">
                        Quiz from any topic
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground/60 group-hover:text-foreground transition-colors shrink-0" />
                </Link>
              </div>
            </section>

            {/* ━━━ LEARNING INSIGHTS BOXES ━━━ */}
            <section className="mb-10 animate-fade-in">
              <h2 className="text-xs font-semibold text-foreground uppercase tracking-wider mb-4 select-none">
                Learning Insights
              </h2>

              {dataLoading ? (
                <SkeletonLines count={2} />
              ) : insights.length === 0 ? (
                <div className="py-8 border border-border/80 dark:border-border/40 rounded-2xl bg-card/50 text-center select-none">
                  <p className="text-sm text-muted-foreground">
                    Upload a PDF and take a quiz to start seeing insights.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {insights.map((insight, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 py-3 px-4 border-l-4 border-l-primary border border-y-border/80 border-r-border/80 dark:border-y-border/40 dark:border-r-border/40 rounded-r-2xl rounded-l-md bg-card/65"
                    >
                      <span className="mt-0.5 text-base select-none shrink-0" role="img" aria-label="insight">
                        💡
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[10px] font-bold text-primary uppercase tracking-wider leading-none">
                          Learning Insight
                        </span>
                        <p className="text-sm font-semibold text-foreground leading-relaxed mt-1">
                          {insight.text}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <div className="border-t border-border/60 mb-10" />

            {/* ━━━ RECENT DOCUMENTS & QUIZZES ━━━ */}
            <div className="grid lg:grid-cols-2 gap-10">
              {/* Recent Documents */}
              <section className="space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider select-none">
                    Recent Documents
                  </h2>
                  {documents.length > 0 && (
                    <Link
                      to="/upload"
                      className="text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
                    >
                      View all
                    </Link>
                  )}
                </div>

                {dataLoading ? (
                  <SkeletonLines count={3} />
                ) : documents.length === 0 ? (
                  <div className="py-10 border border-border/80 dark:border-border/40 rounded-2xl text-center select-none bg-card/30">
                    <p className="text-sm text-muted-foreground mb-1 font-semibold">No documents yet</p>
                    <p className="text-xs text-muted-foreground mb-4">
                      Upload your first PDF to start generating quizzes.
                    </p>
                    <Link to="/upload">
                      <Button size="sm" className="rounded-lg text-xs font-semibold">
                        Upload PDF
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {documents.slice(0, 5).map((doc) => (
                      <DocumentRow key={doc.id} doc={doc} />
                    ))}
                  </div>
                )}
              </section>

              {/* Recent Quizzes */}
              <section className="space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider select-none">
                    Recent Quizzes
                  </h2>
                  {quizzes.length > 0 && (
                    <Link
                      to="/quizzes"
                      className="text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
                    >
                      View all
                    </Link>
                  )}
                </div>

                {dataLoading ? (
                  <SkeletonLines count={3} />
                ) : quizzes.length === 0 ? (
                  <div className="py-10 border border-border/80 dark:border-border/40 rounded-2xl text-center select-none bg-card/30">
                    <p className="text-sm text-muted-foreground mb-1 font-semibold">No quizzes yet</p>
                    <p className="text-xs text-muted-foreground">
                      Upload a PDF to generate your first quiz.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {quizzes.slice(0, 5).map((quiz) => (
                      <QuizRow
                        key={quiz.id}
                        quiz={quiz}
                        attempts={data.attempts}
                      />
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Bottom help widget context */}
            {!dataLoading && attemptsCount === 1 && (
              <div className="mt-12 py-6 border-t border-border/60 text-center select-none">
                <p className="text-xs text-muted-foreground font-semibold flex items-center justify-center gap-1.5">
                  <AlertCircle className="h-4 w-4 text-primary" />
                  Take one more quiz to unlock improvement tracking and deeper insights.
                </p>
              </div>
            )}
          </div>
    </Layout>
  );
}

/* ═══════════════════════════════════════════
   Sub-components (co-located)
   ═══════════════════════════════════════════ */

function DocumentRow({ doc }: { doc: Document }) {
  const statusClass =
    doc.status === 'ready'
      ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
      : doc.status === 'processing'
        ? 'bg-amber-500/10 text-amber-500 border-amber-500/20 animate-pulse'
        : doc.status === 'failed'
          ? 'bg-rose-500/10 text-rose-500 border-rose-500/20'
          : 'bg-muted/10 text-muted-foreground border-muted-foreground/20';

  return (
    <div className="group flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-card border border-border/80 dark:border-border/40 rounded-2xl hover:border-primary/50 hover:shadow-sm transition-all">
      <Link to={`/document/${doc.id}`} className="min-w-0 flex-1 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-secondary/85 flex items-center justify-center text-muted-foreground shrink-0 border border-border/60">
          <FileText className="h-5 w-5" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="font-bold text-sm text-foreground truncate group-hover:text-primary transition-colors leading-tight">
            {doc.filename}
          </span>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] text-muted-foreground">
              {new Date(doc.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
            <span className="text-muted-foreground/30 text-[9px]">•</span>
            <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${statusClass}`}>
              {doc.status}
            </span>
          </div>
        </div>
      </Link>

      <div className="flex items-center gap-2 mt-3 sm:mt-0 sm:ml-4 justify-end shrink-0">
        {doc.status === 'ready' && (
          <Link to={`/document/${doc.id}`}>
            <Button size="sm" className="text-xs h-8 px-3 rounded-lg font-semibold active:scale-[0.98]">
              Generate Quiz
            </Button>
          </Link>
        )}
        <Link to={`/document/${doc.id}`}>
          <Button variant="outline" size="sm" className="text-xs h-8 px-3 rounded-lg font-semibold active:scale-[0.98]">
            View
          </Button>
        </Link>
      </div>
    </div>
  );
}

function QuizRow({
  quiz,
  attempts,
}: {
  quiz: Quiz;
  attempts: { quiz_id: string; score: number | null; total_questions: number | null; completed_at: string | null }[];
}) {
  const quizAttempts = attempts.filter((a) => a.quiz_id === quiz.id);
  const lastCompleted = quizAttempts.find((a) => a.completed_at !== null);
  const hasIncomplete = quizAttempts.some((a) => a.completed_at === null);

  const scoreNum = lastCompleted && lastCompleted.total_questions
    ? Math.round(((lastCompleted.score ?? 0) / lastCompleted.total_questions) * 100)
    : null;

  const scoreBadgeClass = scoreNum !== null
    ? scoreNum >= 80
      ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
      : scoreNum >= 60
        ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
        : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
    : 'bg-muted/10 text-muted-foreground border-muted-foreground/20';

  const modeLabel = quiz.mode === 'exam' ? 'Timed' : 'Practice';
  const modeBadgeClass = quiz.mode === 'exam'
    ? 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20'
    : 'bg-sky-500/10 text-sky-500 border-sky-500/20';

  return (
    <div className="group flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-card border border-border/80 dark:border-border/40 rounded-2xl hover:border-primary/50 hover:shadow-sm transition-all">
      <Link to={`/quiz/${quiz.id}`} className="min-w-0 flex-1 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-secondary/85 flex items-center justify-center text-muted-foreground shrink-0 border border-border/60">
          <Award className="h-5 w-5" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="font-bold text-sm text-foreground truncate group-hover:text-primary transition-colors leading-tight">
            {quiz.title}
          </span>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="text-[10px] text-muted-foreground">
              {quiz.question_count} Questions
            </span>
            <span className="text-muted-foreground/30 text-[9px]">•</span>
            <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${modeBadgeClass}`}>
              {modeLabel}
            </span>
            {quiz.source_type === 'topic' && (
              <>
                <span className="text-muted-foreground/30 text-[9px]">•</span>
                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border bg-teal-500/10 text-teal-500 border-teal-500/20">
                  Topic
                </span>
              </>
            )}
            {scoreNum !== null && (
              <>
                <span className="text-muted-foreground/30 text-[9px]">•</span>
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${scoreBadgeClass}`}>
                  Score: {scoreNum}%
                </span>
              </>
            )}
          </div>
        </div>
      </Link>

      <div className="flex items-center gap-2 mt-3 sm:mt-0 sm:ml-4 justify-end shrink-0">
        {hasIncomplete ? (
          <Link to={`/quiz/${quiz.id}`}>
            <Button size="sm" className="text-xs h-8 px-3 rounded-lg font-semibold bg-amber-500 hover:bg-amber-600 text-white active:scale-[0.98]">
              Resume
            </Button>
          </Link>
        ) : lastCompleted ? (
          <Link to={`/quiz/${quiz.id}`}>
            <Button variant="outline" size="sm" className="text-xs h-8 px-3 rounded-lg font-semibold active:scale-[0.98]">
              Analysis
            </Button>
          </Link>
        ) : (
          <Link to={`/quiz/${quiz.id}`}>
            <Button size="sm" className="text-xs h-8 px-3 rounded-lg font-semibold active:scale-[0.98]">
              Start
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
}
