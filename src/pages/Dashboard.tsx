import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { SEO } from '@/components/SEO';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Document, Quiz } from '@/types/database';
import { useEffect } from 'react';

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
          <div className="text-muted-foreground">Loading...</div>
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

  const improvementLabel = (() => {
    if (improvement === null) return 'Not enough data';
    if (improvement === 0) return 'No change';
    return improvement > 0 ? `+${improvement}%` : `${improvement}%`;
  })();

  const improvementArrow = (() => {
    if (improvement === null || improvement === 0) return '';
    return improvement > 0 ? ' ↑' : ' ↓';
  })();

  /* ─── Skeleton ─── */

  const SkeletonLines = ({ count = 3 }: { count?: number }) => (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-14 rounded bg-muted/60 animate-pulse" />
      ))}
    </div>
  );

  /* ═══════════════════════════════════════════
     RENDER
     ═══════════════════════════════════════════ */

  return (
    <Layout>
      <SEO
        title="Dashboard | QuizForge"
        description="View your learning progress, generated quizzes, and analytics on your QuizForge Dashboard."
        robots="noindex, nofollow"
      />
      <div className="container mx-auto px-4 py-12 max-w-5xl">

        {/* ━━━ SECTION 1 — HEADER ━━━ */}
        <header className="mb-10">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Control center for learning &amp; exam prep
          </p>
        </header>
        <div className="border-t mb-10" />

        {/* ━━━ SECTION 2 — SIX METRICS ━━━ */}
        <section className="mb-12 animate-fade-in">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-px bg-border rounded-lg overflow-hidden">
            {/* Documents */}
            <div className="bg-background p-6">
              <div className="text-2xl font-semibold text-foreground tabular-nums">
                {dataLoading ? '—' : documentsCount}
              </div>
              <div className="text-sm text-muted-foreground mt-1">Documents</div>
            </div>

            {/* Quizzes Generated */}
            <div className="bg-background p-6">
              <div className="text-2xl font-semibold text-foreground tabular-nums">
                {dataLoading ? '—' : quizzesCount}
              </div>
              <div className="text-sm text-muted-foreground mt-1">Quizzes Generated</div>
            </div>

            {/* Attempts */}
            <div className="bg-background p-6">
              <div className="text-2xl font-semibold text-foreground tabular-nums">
                {dataLoading ? '—' : attemptsCount}
              </div>
              <div className="text-sm text-muted-foreground mt-1">Attempts</div>
            </div>

            {/* Accuracy */}
            <div className="bg-background p-6">
              <div className="text-2xl font-semibold text-foreground tabular-nums">
                {dataLoading ? '—' : accuracy}
              </div>
              <div className="text-sm text-muted-foreground mt-1">Accuracy</div>
            </div>

            {/* Weak Topics */}
            <div className="bg-background p-6">
              <div className="text-2xl font-semibold text-foreground tabular-nums">
                {dataLoading ? '—' : weakTopicsCount}
              </div>
              <div className="text-sm text-muted-foreground mt-1">Weak Topics</div>
            </div>

            {/* Improvement */}
            <div className="bg-background p-6">
              <div className="text-2xl font-semibold text-foreground tabular-nums">
                {dataLoading ? '—' : (
                  <>
                    {improvementLabel}
                    {improvementArrow && (
                      <span className={`ml-1 text-base ${improvement && improvement > 0 ? 'text-success' : 'text-destructive'}`}>
                        {improvementArrow}
                      </span>
                    )}
                  </>
                )}
              </div>
              <div className="text-sm text-muted-foreground mt-1">Improvement</div>
            </div>
          </div>
        </section>

        {/* ━━━ SECTION 3 — PRIMARY ACTIONS BAR ━━━ */}
        <section className="mb-12">
          <div className="flex flex-wrap items-start gap-4">
            {/* Upload PDF */}
            <Link to="/upload" className="group">
              <Button size="lg">Upload PDF</Button>
              <p className="text-xs text-muted-foreground mt-1.5 pl-1 group-hover:text-foreground transition-colors">
                Add study material
              </p>
            </Link>

            {/* Generate Quiz */}
            {documents.length > 0 && (
              <Link to={`/document/${documents[0].id}`} className="group">
                <Button variant="outline" size="lg">Generate Quiz</Button>
                <p className="text-xs text-muted-foreground mt-1.5 pl-1 group-hover:text-foreground transition-colors">
                  From your documents
                </p>
              </Link>
            )}

            {/* Smart action: Resume or Practice */}
            {lastIncompleteAttempt ? (
              <Link to={`/quiz/${lastIncompleteAttempt.quiz_id}`} className="group">
                <Button variant="outline" size="lg">Resume Last Quiz</Button>
                <p className="text-xs text-muted-foreground mt-1.5 pl-1 group-hover:text-foreground transition-colors">
                  {lastIncompleteAttempt.quizTitle || 'Continue where you left off'}
                </p>
              </Link>
            ) : weakTopicsCount > 0 && documents.length > 0 ? (
              <Link to={`/document/${documents[0].id}`} className="group">
                <Button variant="outline" size="lg">Practice Weak Topics</Button>
                <p className="text-xs text-muted-foreground mt-1.5 pl-1 group-hover:text-foreground transition-colors">
                  {weakTopicsCount} topic{weakTopicsCount > 1 ? 's' : ''} need attention
                </p>
              </Link>
            ) : null}

            {/* Topic Practice */}
            <Link to="/topic-practice" className="group">
              <Button variant="outline" size="lg">Topic Practice</Button>
              <p className="text-xs text-muted-foreground mt-1.5 pl-1 group-hover:text-foreground transition-colors">
                Quiz from any topic
              </p>
            </Link>
          </div>
        </section>

        {/* ━━━ SECTION 4 — LEARNING INSIGHTS ━━━ */}
        <section className="mb-12 animate-fade-in">
          <h2 className="text-base font-semibold text-foreground mb-4">
            Learning Insights
          </h2>

          {dataLoading ? (
            <SkeletonLines count={2} />
          ) : insights.length === 0 ? (
            <div className="py-8 border rounded-lg">
              <p className="text-center text-muted-foreground text-sm">
                Upload a PDF and take a quiz to start seeing insights.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {insights.map((insight, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 py-3 px-4 border rounded-lg bg-background"
                >
                  <span className="mt-0.5 text-xs select-none shrink-0">
                    {insight.type === 'positive' ? '↑' : insight.type === 'negative' ? '↓' : '·'}
                  </span>
                  <p className="text-sm text-foreground leading-relaxed">
                    {insight.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="border-t mb-12" />

        {/* ━━━ SECTIONS 5 & 6 — RECENT DOCUMENTS & QUIZZES ━━━ */}
        <div className="grid lg:grid-cols-2 gap-12">

          {/* ── Recent Documents ── */}
          <section>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-foreground">
                Recent Documents
              </h2>
              {documents.length > 0 && (
                <Link
                  to="/upload"
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  View all
                </Link>
              )}
            </div>

            {dataLoading ? (
              <SkeletonLines count={3} />
            ) : documents.length === 0 ? (
              /* ── Empty state (Section 7) ── */
              <div className="py-12 border rounded-lg text-center">
                <p className="text-sm text-muted-foreground mb-1">No documents yet</p>
                <p className="text-xs text-muted-foreground mb-5">
                  Upload your first PDF to start generating quizzes.
                </p>
                <Link to="/upload">
                  <Button size="sm">Upload PDF</Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y border rounded-lg">
                {documents.slice(0, 5).map((doc) => (
                  <DocumentRow key={doc.id} doc={doc} />
                ))}
              </div>
            )}
          </section>

          {/* ── Recent Quizzes ── */}
          <section>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-foreground">
                Recent Quizzes
              </h2>
              {quizzes.length > 0 && (
                <Link
                  to="/quizzes"
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  View all
                </Link>
              )}
            </div>

            {dataLoading ? (
              <SkeletonLines count={3} />
            ) : quizzes.length === 0 ? (
              /* ── Empty state (Section 7) ── */
              <div className="py-12 border rounded-lg text-center">
                <p className="text-sm text-muted-foreground mb-1">No quizzes yet</p>
                <p className="text-xs text-muted-foreground">
                  Upload a PDF to generate your first quiz.
                </p>
              </div>
            ) : (
              <div className="divide-y border rounded-lg">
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

        {/* ── Bottom guidance for users with only 1 attempt ── */}
        {!dataLoading && attemptsCount === 1 && (
          <div className="mt-12 py-6 border-t text-center">
            <p className="text-sm text-muted-foreground">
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
      ? 'text-success'
      : doc.status === 'processing'
        ? 'text-warning'
        : doc.status === 'failed'
          ? 'text-destructive'
          : 'text-muted-foreground';

  return (
    <div className="group flex items-center justify-between p-4 hover:bg-muted/30 transition-colors">
      <Link
        to={`/document/${doc.id}`}
        className="min-w-0 flex-1"
      >
        <div className="font-medium text-foreground truncate text-sm">
          {doc.filename}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-muted-foreground">
            {new Date(doc.created_at).toLocaleDateString()}
          </span>
          <span className={`text-xs ${statusClass}`}>
            {doc.status}
          </span>
        </div>
      </Link>

      {/* Hover actions */}
      <div className="hidden group-hover:flex items-center gap-2 ml-4 shrink-0">
        {doc.status === 'ready' && (
          <Link to={`/document/${doc.id}`}>
            <Button variant="ghost" size="sm" className="text-xs h-7 px-2">
              Generate Quiz
            </Button>
          </Link>
        )}
        <Link to={`/document/${doc.id}`}>
          <Button variant="ghost" size="sm" className="text-xs h-7 px-2">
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

  const scoreLabel = lastCompleted
    ? `${Math.round(((lastCompleted.score ?? 0) / (lastCompleted.total_questions ?? 1)) * 100)}%`
    : null;

  const modeLabel = quiz.mode === 'exam' ? 'Timed' : 'Practice';

  return (
    <div className="group flex items-center justify-between p-4 hover:bg-muted/30 transition-colors">
      <Link to={`/quiz/${quiz.id}`} className="min-w-0 flex-1">
        <div className="font-medium text-foreground truncate text-sm">
          {quiz.title}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-muted-foreground">
            {quiz.question_count} questions
          </span>
          <span className="text-xs text-muted-foreground/60">
            {modeLabel}
          </span>
          {quiz.source_type === 'topic' && (
            <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary">
              Topic
            </span>
          )}
          {scoreLabel && (
            <span className="text-xs text-foreground font-medium">
              {scoreLabel}
            </span>
          )}
        </div>
      </Link>

      {/* Actions */}
      <div className="hidden group-hover:flex items-center gap-2 ml-4 shrink-0">
        {hasIncomplete ? (
          <Link to={`/quiz/${quiz.id}`}>
            <Button variant="ghost" size="sm" className="text-xs h-7 px-2">
              Resume
            </Button>
          </Link>
        ) : lastCompleted ? (
          <Link to={`/quiz/${quiz.id}`}>
            <Button variant="ghost" size="sm" className="text-xs h-7 px-2">
              View Analysis
            </Button>
          </Link>
        ) : (
          <Link to={`/quiz/${quiz.id}`}>
            <Button variant="ghost" size="sm" className="text-xs h-7 px-2">
              Start
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
}
