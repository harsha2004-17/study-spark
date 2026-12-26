import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Clock,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Lock,
} from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { invokeEdgeFunction } from '@/lib/edgeClient';
import { normalizeError } from '@/lib/errorNormalizer';
import { formatDurationCompact } from '@/lib/analyticsHelpers';
import type { AttemptQuestionSnapshot } from '@/types/database';

interface AttemptOverview {
  id: string;
  quiz_id: string;
  status: string;
  started_at: string;
  submitted_at: string | null;
  completed_at: string | null;
  duration_seconds: number | null;
  score: number | null;
  max_score: number | null;
  total_questions: number | null;
  answered_count: number | null;
  correct_count: number | null;
  share_link_id: string | null;
}

interface QuizMeta {
  id: string;
  title: string;
  subject: string | null;
  mode: string;
  user_id: string;
}

type QuestionOutcomeFilter = 'all' | 'correct' | 'incorrect' | 'unanswered';

function normalizeStr(val: string | null | undefined): string {
  return String(val ?? '')
    .replace(/^[A-Da-d1-4][.)]\s*/, '')
    .trim()
    .toLowerCase();
}

export default function AttemptDetail() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<AttemptOverview | null>(null);
  const [quiz, setQuiz] = useState<QuizMeta | null>(null);
  const [snapshots, setSnapshots] = useState<AttemptQuestionSnapshot[]>([]);
  const [resultsHidden, setResultsHidden] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [filterMode, setFilterMode] = useState<QuestionOutcomeFilter>('all');

  useEffect(() => {
    if (!authLoading && !user) navigate('/auth');
  }, [user, authLoading, navigate]);

  const loadAttempt = useCallback(async () => {
    if (!attemptId || !user) return;
    setLoading(true);
    setError(null);
    try {
      const { data: attemptRow, error: attErr } = await supabase
        .from('quiz_attempts')
        .select('*')
        .eq('id', attemptId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (attErr || !attemptRow) {
        setError('Attempt not found or you do not have permission to view it.');
        return;
      }

      setAttempt(attemptRow as AttemptOverview);

      const { data: quizRow } = await supabase
        .from('quizzes')
        .select('id, title, subject, mode, user_id')
        .eq('id', attemptRow.quiz_id)
        .maybeSingle();

      if (quizRow) setQuiz(quizRow as QuizMeta);

      try {
        const payload = await invokeEdgeFunction<{
          attempt?: { results_hidden?: boolean };
          questions?: Record<string, unknown>[];
        }>('start-quiz-attempt', { quizId: attemptRow.quiz_id, attemptId }, { hint: 'analytics' });

        if (payload?.attempt?.results_hidden) {
          setResultsHidden(true);
        }
        if (Array.isArray(payload?.questions) && payload.questions.length > 0) {
          const mapped: AttemptQuestionSnapshot[] = payload.questions.map((q: Record<string, unknown>, idx: number) => ({
            id: String(q.snapshot_id || q.id || idx),
            attempt_id: attemptId,
            question_id: String(q.id || ''),
            order_index: Number(q.order_index ?? idx),
            question_type: (q.question_type as AttemptQuestionSnapshot['question_type']) || 'mcq',
            question_text: String(q.question_text || ''),
            options: Array.isArray(q.options) ? (q.options as string[]) : null,
            correct_answer: String(q.correct_answer || ''),
            explanation: (q.explanation as string | null) ?? null,
            difficulty: (q.difficulty as AttemptQuestionSnapshot['difficulty']) ?? null,
            topic_tag: (q.topic_tag as string | null) ?? null,
            marks: Number(q.marks ?? q.points ?? 1),
            negative_marks: Number(q.negative_marks ?? 0),
            source_info: (q.source_info as AttemptQuestionSnapshot['source_info']) ?? null,
            user_answer: (q.user_answer as string | null) ?? '',
            is_correct: typeof q.is_correct === 'boolean' ? q.is_correct : null,
            marks_awarded: Number(q.marks_awarded ?? 0),
            time_spent_seconds: typeof q.time_spent_seconds === 'number' ? q.time_spent_seconds : null,
          }));
          setSnapshots(mapped);
          return;
        }
      } catch {
        // Fall through to direct snapshot query below
      }

      // Direct snapshot fallback
      const { data: snapRows, error: snapErr } = await supabase
        .from('attempt_question_snapshots')
        .select('*')
        .eq('attempt_id', attemptId)
        .order('order_index', { ascending: true });

      if (snapErr) throw snapErr;
      setSnapshots((snapRows || []) as unknown as AttemptQuestionSnapshot[]);
    } catch (err) {
      setError(normalizeError(err, 'analytics').userMessage);
    } finally {
      setLoading(false);
    }
  }, [attemptId, user]);

  useEffect(() => {
    void loadAttempt();
  }, [loadAttempt]);

  const enrichedQuestions = useMemo(() => {
    return snapshots.map((s, idx) => {
      const userAns = String(s.user_answer ?? '').trim();
      const answered = userAns !== '';
      const isCorrect =
        typeof s.is_correct === 'boolean'
          ? s.is_correct
          : answered && normalizeStr(userAns) === normalizeStr(s.correct_answer);
      const outcome: 'correct' | 'incorrect' | 'unanswered' = !answered
        ? 'unanswered'
        : isCorrect
          ? 'correct'
          : 'incorrect';
      return { ...s, number: idx + 1, userAns, answered, isCorrect, outcome };
    });
  }, [snapshots]);

  const counts = useMemo(() => {
    const total = enrichedQuestions.length || attempt?.total_questions || 0;
    const correct = enrichedQuestions.filter((q) => q.outcome === 'correct').length;
    const incorrect = enrichedQuestions.filter((q) => q.outcome === 'incorrect').length;
    const unanswered = enrichedQuestions.filter((q) => q.outcome === 'unanswered').length;
    const attempted = correct + incorrect;
    const marksObtained = enrichedQuestions.reduce((s, q) => s + Number(q.marks_awarded ?? 0), 0);
    const maxMarks = enrichedQuestions.reduce((s, q) => s + Number(q.marks ?? 1), 0) || total;
    const accuracy = attempted > 0 ? Number(((correct / attempted) * 100).toFixed(2)) : 0;
    return { total, attempted, correct, incorrect, unanswered, marksObtained, maxMarks, accuracy };
  }, [enrichedQuestions, attempt]);

  const filteredIndexes = useMemo(() => {
    return enrichedQuestions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q }) => filterMode === 'all' || q.outcome === filterMode)
      .map(({ idx }) => idx);
  }, [enrichedQuestions, filterMode]);

  const jumpToOutcome = (outcome: QuestionOutcomeFilter) => {
    setFilterMode(outcome);
    const first = enrichedQuestions.findIndex((q) => outcome === 'all' || q.outcome === outcome);
    if (first >= 0) setCurrentIndex(first);
  };

  const durationSec = useMemo(() => {
    if (!attempt) return 0;
    if (typeof attempt.duration_seconds === 'number') return attempt.duration_seconds;
    if (attempt.started_at && (attempt.completed_at || attempt.submitted_at)) {
      const endMs = new Date(attempt.completed_at || attempt.submitted_at!).getTime();
      const startMs = new Date(attempt.started_at).getTime();
      return Math.max(0, Math.round((endMs - startMs) / 1000));
    }
    return 0;
  }, [attempt]);

  const activeQuestion = enrichedQuestions[currentIndex] || null;

  return (
    <Layout>
      <SEO
        title={quiz ? `Review: ${quiz.title} | QuizForge` : 'Attempt Review | QuizForge'}
        description="Detailed historical question-by-question attempt review."
        robots="noindex, nofollow"
      />
      <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/analytics" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            Back to Attended Quizzes
          </Link>
        </div>

        {authLoading || loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : error || !attempt ? (
          <div className="border border-destructive/40 rounded-2xl p-8 text-center bg-destructive/5 space-y-4">
            <h1 className="text-lg font-semibold text-foreground">Unable to open attempt review</h1>
            <p className="text-sm text-muted-foreground">{error || 'Attempt not found.'}</p>
            <Link to="/analytics">
              <Button variant="outline">Back to Analytics</Button>
            </Link>
          </div>
        ) : resultsHidden ? (
          <div className="border rounded-2xl p-10 text-center bg-card space-y-3 max-w-xl mx-auto">
            <Lock className="h-8 w-8 text-primary mx-auto" />
            <h1 className="text-xl font-semibold text-foreground">Results Hidden by Quiz Creator</h1>
            <p className="text-sm text-muted-foreground">
              This shared quiz is configured to keep answer keys and detailed scores private after submission.
            </p>
            <Link to="/analytics">
              <Button variant="outline">Back to Analytics</Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Attempt Overview Header */}
            <div className="rounded-2xl border bg-card p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b pb-4">
                <div className="space-y-1 min-w-0">
                  <div className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-primary font-semibold">
                    HISTORICAL ATTEMPT SNAPSHOT
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground break-words">
                    {quiz?.title || 'Quiz Attempt'}
                  </h1>
                  <div className="text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
                    <span>Attempt Date: {new Date(attempt.started_at).toLocaleDateString()}</span>
                    <span>Started: {new Date(attempt.started_at).toLocaleTimeString()}</span>
                    {(attempt.submitted_at || attempt.completed_at) && (
                      <span>
                        Submitted: {new Date(attempt.submitted_at || attempt.completed_at!).toLocaleTimeString()}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      Duration: {formatDurationCompact(durationSec)}
                    </span>
                  </div>
                </div>

                <div className="shrink-0 text-left sm:text-right">
                  <div className="font-mono-tabular text-3xl font-bold text-foreground">
                    {counts.accuracy}%
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Score: {counts.marksObtained} / {counts.maxMarks}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                <div className="rounded-lg border bg-muted/20 p-3">
                  <div className="text-[11px] text-muted-foreground">Total Questions</div>
                  <div className="font-mono-tabular text-lg font-semibold text-foreground">{counts.total}</div>
                </div>
                <div className="rounded-lg border bg-muted/20 p-3">
                  <div className="text-[11px] text-muted-foreground">Attempted</div>
                  <div className="font-mono-tabular text-lg font-semibold text-foreground">{counts.attempted}</div>
                </div>
                <div className="rounded-lg border bg-success/10 border-success/20 p-3">
                  <div className="text-[11px] text-success">Correct</div>
                  <div className="font-mono-tabular text-lg font-semibold text-success">{counts.correct}</div>
                </div>
                <div className="rounded-lg border bg-destructive/10 border-destructive/20 p-3">
                  <div className="text-[11px] text-destructive">Incorrect</div>
                  <div className="font-mono-tabular text-lg font-semibold text-destructive">{counts.incorrect}</div>
                </div>
                <div className="rounded-lg border bg-muted/20 p-3">
                  <div className="text-[11px] text-muted-foreground">Unanswered</div>
                  <div className="font-mono-tabular text-lg font-semibold text-foreground">{counts.unanswered}</div>
                </div>
                <div className="rounded-lg border bg-muted/20 p-3">
                  <div className="text-[11px] text-muted-foreground">Accuracy</div>
                  <div className="font-mono-tabular text-lg font-semibold text-foreground">{counts.accuracy}%</div>
                </div>
              </div>
            </div>

            {enrichedQuestions.length === 0 ? (
              <div className="border rounded-xl p-10 text-center bg-card text-sm text-muted-foreground">
                No question snapshots are available for this attempt.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Sidebar Palette & Quick Jumps */}
                <aside className="lg:col-span-4 space-y-4">
                  <div className="rounded-2xl border bg-card p-4 space-y-4">
                    <div className="font-semibold text-sm text-foreground">Quick Jump</div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={filterMode === 'all' ? 'default' : 'outline'}
                        onClick={() => jumpToOutcome('all')}
                        className="text-xs justify-start"
                      >
                        All ({counts.total})
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={filterMode === 'incorrect' ? 'default' : 'outline'}
                        onClick={() => jumpToOutcome('incorrect')}
                        disabled={counts.incorrect === 0}
                        className="text-xs justify-start"
                      >
                        Incorrect ({counts.incorrect})
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={filterMode === 'unanswered' ? 'default' : 'outline'}
                        onClick={() => jumpToOutcome('unanswered')}
                        disabled={counts.unanswered === 0}
                        className="text-xs justify-start"
                      >
                        Unanswered ({counts.unanswered})
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={filterMode === 'correct' ? 'default' : 'outline'}
                        onClick={() => jumpToOutcome('correct')}
                        disabled={counts.correct === 0}
                        className="text-xs justify-start"
                      >
                        Correct ({counts.correct})
                      </Button>
                    </div>

                    <div className="border-t pt-3">
                      <div className="text-xs text-muted-foreground mb-2">Question Navigator</div>
                      <div className="flex flex-wrap gap-1.5">
                        {enrichedQuestions.map((q, idx) => {
                          const isCurrent = idx === currentIndex;
                          const matchesFilter = filterMode === 'all' || q.outcome === filterMode;
                          const colorClass =
                            q.outcome === 'correct'
                              ? 'border-success/40 bg-success/15 text-success'
                              : q.outcome === 'incorrect'
                                ? 'border-destructive/40 bg-destructive/15 text-destructive'
                                : 'border-border bg-muted text-muted-foreground';

                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => setCurrentIndex(idx)}
                              aria-label={`Question ${idx + 1}`}
                              className={`h-8 w-8 rounded-lg text-xs font-mono-tabular border transition-all ${
                                isCurrent ? 'ring-2 ring-primary font-bold' : ''
                              } ${!matchesFilter ? 'opacity-35' : ''} ${colorClass}`}
                            >
                              {idx + 1}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </aside>

                {/* Active Question Review Card */}
                <div className="lg:col-span-8 space-y-4">
                  {activeQuestion && (
                    <div className="rounded-2xl border bg-card p-5 sm:p-7 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-tabular text-xs font-semibold px-2.5 py-0.5 rounded bg-muted text-foreground">
                            Q{activeQuestion.number} of {enrichedQuestions.length}
                          </span>
                          <span className="text-xs font-mono-tabular uppercase text-muted-foreground">
                            {activeQuestion.question_type.replace('_', ' ')}
                          </span>
                          {activeQuestion.difficulty && (
                            <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground capitalize">
                              {activeQuestion.difficulty}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {activeQuestion.outcome === 'correct' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-success bg-success/10 px-2.5 py-1 rounded-full">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                            </span>
                          ) : activeQuestion.outcome === 'incorrect' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-destructive bg-destructive/10 px-2.5 py-1 rounded-full">
                              <XCircle className="h-3.5 w-3.5" /> Incorrect
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                              <MinusCircle className="h-3.5 w-3.5" /> Unanswered
                            </span>
                          )}
                        </div>
                      </div>

                      <h2 className="text-base sm:text-lg font-medium text-foreground break-words leading-relaxed">
                        {activeQuestion.question_text}
                      </h2>

                      {/* Options or Fill-in-Blank */}
                      {activeQuestion.options && activeQuestion.options.length > 0 ? (
                        <div className="space-y-2.5">
                          {activeQuestion.options.map((opt, oIdx) => {
                            const letter = String.fromCharCode(65 + oIdx);
                            const isUserPick =
                              activeQuestion.answered &&
                              normalizeStr(opt) === normalizeStr(activeQuestion.userAns);
                            const isCorrectOpt =
                              normalizeStr(opt) === normalizeStr(activeQuestion.correct_answer);

                            let boxClass = 'border-border bg-background';
                            if (isCorrectOpt) {
                              boxClass = 'border-success bg-success/10';
                            } else if (isUserPick && !isCorrectOpt) {
                              boxClass = 'border-destructive bg-destructive/10';
                            }

                            return (
                              <div
                                key={oIdx}
                                className={`rounded-xl border p-3.5 text-sm flex items-start justify-between gap-3 ${boxClass}`}
                              >
                                <div className="break-words">
                                  <span className="font-mono-tabular font-semibold mr-2">{letter}.</span>
                                  <span>{opt}</span>
                                </div>
                                <div className="shrink-0 text-xs font-medium">
                                  {isCorrectOpt && <span className="text-success">✓ Correct</span>}
                                  {isUserPick && !isCorrectOpt && (
                                    <span className="text-destructive">✗ Your Answer</span>
                                  )}
                                  {isUserPick && isCorrectOpt && (
                                    <span className="text-success ml-1">(Your Pick)</span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                          <div
                            className={`rounded-xl border p-3.5 ${
                              activeQuestion.outcome === 'correct'
                                ? 'border-success bg-success/10'
                                : activeQuestion.outcome === 'incorrect'
                                  ? 'border-destructive bg-destructive/10'
                                  : 'bg-muted/30'
                            }`}
                          >
                            <div className="text-xs text-muted-foreground mb-1">Your Answer</div>
                            <div className="font-medium text-foreground">
                              {activeQuestion.userAns || 'Unanswered'}
                            </div>
                          </div>
                          <div className="rounded-xl border border-success bg-success/10 p-3.5">
                            <div className="text-xs text-success mb-1">Correct Answer</div>
                            <div className="font-medium text-foreground">
                              {activeQuestion.correct_answer}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Marks, Time, Topic/Source Metadata */}
                      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground border-t pt-3">
                        <span>
                          Marks Awarded:{' '}
                          <strong className="text-foreground font-mono-tabular">
                            {activeQuestion.marks_awarded} / {activeQuestion.marks}
                          </strong>
                        </span>
                        {activeQuestion.negative_marks > 0 && (
                          <span>
                            Negative Marks:{' '}
                            <strong className="text-destructive font-mono-tabular">
                              -{activeQuestion.negative_marks}
                            </strong>
                          </span>
                        )}
                        {typeof activeQuestion.time_spent_seconds === 'number' && (
                          <span>
                            Time on Question:{' '}
                            <strong className="text-foreground font-mono-tabular">
                              {formatDurationCompact(activeQuestion.time_spent_seconds)}
                            </strong>
                          </span>
                        )}
                        {(activeQuestion.topic_tag || activeQuestion.source_info?.chapter) && (
                          <span>
                            Topic / Source:{' '}
                            <strong className="text-foreground">
                              {[activeQuestion.topic_tag, activeQuestion.source_info?.chapter]
                                .filter(Boolean)
                                .join(' · ')}
                            </strong>
                          </span>
                        )}
                      </div>

                      {/* Explanation */}
                      {activeQuestion.explanation && (
                        <div className="rounded-xl border bg-muted/30 p-4 space-y-1">
                          <div className="text-xs font-mono-tabular uppercase tracking-wider text-primary font-semibold">
                            Explanation
                          </div>
                          <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                            {activeQuestion.explanation}
                          </p>
                        </div>
                      )}

                      {/* Stepper Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={currentIndex === 0}
                          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                          className="gap-1"
                        >
                          <ChevronLeft className="h-4 w-4" />
                          Previous
                        </Button>
                        <div className="text-xs text-muted-foreground font-mono-tabular">
                          {filteredIndexes.length > 0 && filterMode !== 'all'
                            ? `${filteredIndexes.length} matching "${filterMode}"`
                            : `${currentIndex + 1} / ${enrichedQuestions.length}`}
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={currentIndex >= enrichedQuestions.length - 1}
                          onClick={() =>
                            setCurrentIndex((i) => Math.min(enrichedQuestions.length - 1, i + 1))
                          }
                          className="gap-1"
                        >
                          Next
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
