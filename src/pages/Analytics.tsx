import { useEffect, useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Target,
  Award,
  Clock,
  BookOpen,
  Loader2,
  CheckCircle2,
  TrendingUp,
  Activity,
  Search,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
  Timer,
  SlidersHorizontal,
} from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  buildAttendedQuizRecords,
  computeAnalyticsSummary,
  filterAndSortAttendedQuizzes,
  formatDurationCompact,
  type AnalyticsFilterState,
  type AttendedQuizRecord,
} from '@/lib/analyticsHelpers';

const DEFAULT_FILTERS: AnalyticsFilterState = {
  status: 'all',
  dateRange: 'all',
  customFrom: '',
  customTo: '',
  subject: 'all',
  quizType: 'all',
  search: '',
  sortBy: 'most_recent',
};

function StatusBadge({ status }: { status: AttendedQuizRecord['status'] }) {
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-success/15 text-success px-2.5 py-0.5 text-[11px] font-medium">
        <CheckCircle2 className="h-3 w-3" />
        Completed
      </span>
    );
  }
  if (status === 'in_progress') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 px-2.5 py-0.5 text-[11px] font-medium">
        <Timer className="h-3 w-3" />
        In Progress
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted text-muted-foreground px-2.5 py-0.5 text-[11px] font-medium">
      Abandoned
    </span>
  );
}

export default function Analytics() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { quizzes, attempts, loading, error, refetch } = useDashboardData(user?.id);
  const [filters, setFilters] = useState<AnalyticsFilterState>(DEFAULT_FILTERS);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!authLoading && !user) navigate('/auth');
  }, [user, authLoading, navigate]);

  const attendedRecords = useMemo(
    () => buildAttendedQuizRecords(attempts, quizzes),
    [attempts, quizzes]
  );

  const summary = useMemo(
    () => computeAnalyticsSummary(attendedRecords),
    [attendedRecords]
  );

  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    for (const r of attendedRecords) {
      if (r.subject) set.add(r.subject);
    }
    return Array.from(set).sort();
  }, [attendedRecords]);

  const filteredRecords = useMemo(
    () => filterAndSortAttendedQuizzes(attendedRecords, filters),
    [attendedRecords, filters]
  );

  const toggleExpand = (e: React.MouseEvent, attemptId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setExpandedCards((prev) => ({ ...prev, [attemptId]: !prev[attemptId] }));
  };

  return (
    <Layout>
      <SEO
        title="Attended Quizzes & Learning Analytics | QuizForge"
        description="Track your attended quizzes, accuracy, study time, and detailed historical attempt reviews."
        robots="noindex, nofollow"
      />
      <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6">
        <div className="border-b pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-primary font-semibold mb-1">
              PERFORMANCE TELEMETRY
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground">
              Learning Analytics
            </h1>
          </div>
          <Button variant="outline" size="sm" onClick={refetch} className="self-start sm:self-auto">
            Refresh Data
          </Button>
        </div>

        {authLoading || loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="border border-destructive/40 rounded-2xl p-8 text-center bg-destructive/5 space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Could not load analytics</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">{error}</p>
            <Button variant="outline" onClick={refetch}>Retry</Button>
          </div>
        ) : attendedRecords.length === 0 ? (
          <div className="border rounded-2xl p-8 sm:p-12 text-center bg-card space-y-4">
            <BookOpen className="h-10 w-10 text-muted-foreground mx-auto" />
            <h2 className="text-lg font-semibold text-foreground">No attended quizzes yet</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Import study material and take a quiz to unlock your attended quiz history and accuracy telemetry.
            </p>
            <Link to="/upload">
              <Button>Import Study Material</Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Overall Summary Cards */}
            <section aria-label="Overall Analytics Summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="rounded-xl border bg-card p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono-tabular uppercase tracking-wider">Quizzes Attended</span>
                  <BookOpen className="h-4 w-4 text-primary" />
                </div>
                <div className="font-mono-tabular text-2xl font-bold text-foreground">
                  {summary.totalQuizzesAttended}
                </div>
                <div className="text-xs text-muted-foreground">
                  {summary.completedCount} completed
                </div>
              </div>

              <div className="rounded-xl border bg-card p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono-tabular uppercase tracking-wider">Questions Attempted</span>
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                </div>
                <div className="font-mono-tabular text-2xl font-bold text-foreground">
                  {summary.totalQuestionsAttempted}
                </div>
                <div className="text-xs text-muted-foreground">
                  Across all quiz sessions
                </div>
              </div>

              <div className="rounded-xl border bg-card p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono-tabular uppercase tracking-wider">Overall Accuracy</span>
                  <Target className="h-4 w-4 text-primary" />
                </div>
                <div className="font-mono-tabular text-2xl font-bold text-foreground">
                  {summary.overallAccuracy}%
                </div>
                <div className="text-xs text-muted-foreground">
                  Avg score: {summary.averageScorePct}%
                </div>
              </div>

              <div className="rounded-xl border bg-card p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono-tabular uppercase tracking-wider">Total Study Time</span>
                  <Clock className="h-4 w-4 text-primary" />
                </div>
                <div className="font-mono-tabular text-2xl font-bold text-foreground">
                  {formatDurationCompact(summary.totalStudyTimeSeconds)}
                </div>
                <div className="text-xs text-muted-foreground">
                  Avg completion: {formatDurationCompact(summary.averageCompletionTimeSeconds)}
                </div>
              </div>

              <div className="rounded-xl border bg-card p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono-tabular uppercase tracking-wider">Average Score</span>
                  <TrendingUp className="h-4 w-4 text-primary" />
                </div>
                <div className="font-mono-tabular text-2xl font-bold text-foreground">
                  {summary.averageScorePct}%
                </div>
                <div className="text-xs text-muted-foreground">
                  Mean across completed quizzes
                </div>
              </div>

              <div className="rounded-xl border bg-card p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono-tabular uppercase tracking-wider">Avg Completion Time</span>
                  <Timer className="h-4 w-4 text-primary" />
                </div>
                <div className="font-mono-tabular text-2xl font-bold text-foreground">
                  {formatDurationCompact(summary.averageCompletionTimeSeconds)}
                </div>
                <div className="text-xs text-muted-foreground">
                  Per completed attempt
                </div>
              </div>

              <div className="rounded-xl border bg-card p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono-tabular uppercase tracking-wider">Best Performing</span>
                  <Award className="h-4 w-4 text-primary" />
                </div>
                {summary.bestPerformingQuiz ? (
                  <>
                    <div className="font-mono-tabular text-xl font-bold text-foreground">
                      {summary.bestPerformingQuiz.accuracyPct}%
                    </div>
                    <Link
                      to={`/analytics/attempt/${summary.bestPerformingQuiz.attemptId}`}
                      className="text-xs text-primary hover:underline truncate block"
                    >
                      {summary.bestPerformingQuiz.title}
                    </Link>
                  </>
                ) : (
                  <div className="text-sm text-muted-foreground pt-1">No completed quiz yet</div>
                )}
              </div>

              <div className="rounded-xl border bg-card p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono-tabular uppercase tracking-wider">Recent Activity</span>
                  <Activity className="h-4 w-4 text-primary" />
                </div>
                {summary.recentActivity ? (
                  <>
                    <div className="text-sm font-semibold text-foreground truncate">
                      {summary.recentActivity.title}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(summary.recentActivity.dateIso).toLocaleDateString()} ·{' '}
                      <span className="capitalize">{summary.recentActivity.status.replace('_', ' ')}</span>
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-muted-foreground pt-1">—</div>
                )}
              </div>
            </section>

            {/* Attended Quizzes Header + Filters */}
            <section className="space-y-4 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-foreground">
                    Attended Quizzes
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Click any attended quiz card to open the full historical question-by-question review.
                  </p>
                </div>
                <span className="text-xs font-mono-tabular text-muted-foreground">
                  Showing {filteredRecords.length} of {attendedRecords.length} attempts
                </span>
              </div>

              {/* Filter & Sort Controls */}
              <div className="rounded-xl border bg-card p-3.5 sm:p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-wider text-muted-foreground">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                  Filter &amp; Sort
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      placeholder="Search quiz or subject..."
                      value={filters.search}
                      onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                      className="pl-8 h-9 text-xs"
                    />
                  </div>

                  <select
                    aria-label="Filter by status"
                    value={filters.status}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, status: e.target.value as AnalyticsFilterState['status'] }))
                    }
                    className="h-9 rounded-md border bg-background px-2.5 text-xs text-foreground"
                  >
                    <option value="all">All Statuses</option>
                    <option value="completed">Completed</option>
                    <option value="in_progress">In Progress</option>
                    <option value="abandoned">Abandoned / Expired</option>
                  </select>

                  <select
                    aria-label="Filter by subject"
                    value={filters.subject}
                    onChange={(e) => setFilters((f) => ({ ...f, subject: e.target.value }))}
                    className="h-9 rounded-md border bg-background px-2.5 text-xs text-foreground"
                  >
                    <option value="all">All Subjects</option>
                    {availableSubjects.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by quiz type"
                    value={filters.quizType}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, quizType: e.target.value as AnalyticsFilterState['quizType'] }))
                    }
                    className="h-9 rounded-md border bg-background px-2.5 text-xs text-foreground"
                  >
                    <option value="all">All Quiz Types</option>
                    <option value="practice">Practice Mode</option>
                    <option value="exam">Timed Exam</option>
                    <option value="document">From Document</option>
                    <option value="topic">Topic Practice</option>
                  </select>

                  <select
                    aria-label="Sort quizzes"
                    value={filters.sortBy}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, sortBy: e.target.value as AnalyticsFilterState['sortBy'] }))
                    }
                    className="h-9 rounded-md border bg-background px-2.5 text-xs text-foreground"
                  >
                    <option value="most_recent">Most Recent</option>
                    <option value="oldest">Oldest First</option>
                    <option value="highest_score">Highest Score</option>
                    <option value="lowest_score">Lowest Score</option>
                    <option value="highest_accuracy">Highest Accuracy</option>
                    <option value="longest_duration">Longest Duration</option>
                    <option value="shortest_duration">Shortest Duration</option>
                  </select>
                </div>

                {/* Date range pills */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">Date range:</span>
                  {(['all', '7d', '30d', '90d', 'custom'] as const).map((dr) => (
                    <Button
                      key={dr}
                      type="button"
                      size="sm"
                      variant={filters.dateRange === dr ? 'default' : 'outline'}
                      className="h-7 px-2.5 text-xs"
                      onClick={() => setFilters((f) => ({ ...f, dateRange: dr }))}
                    >
                      {dr === 'all' ? 'All Time' : dr === 'custom' ? 'Custom' : `Last ${dr}`}
                    </Button>
                  ))}

                  {filters.dateRange === 'custom' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        type="date"
                        aria-label="From date"
                        value={filters.customFrom}
                        onChange={(e) => setFilters((f) => ({ ...f, customFrom: e.target.value }))}
                        className="h-7 w-36 text-xs"
                      />
                      <span className="text-xs text-muted-foreground">to</span>
                      <Input
                        type="date"
                        aria-label="To date"
                        value={filters.customTo}
                        onChange={(e) => setFilters((f) => ({ ...f, customTo: e.target.value }))}
                        className="h-7 w-36 text-xs"
                      />
                    </div>
                  )}

                  {(filters.status !== 'all' ||
                    filters.dateRange !== 'all' ||
                    filters.subject !== 'all' ||
                    filters.quizType !== 'all' ||
                    filters.search) && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-muted-foreground ml-auto"
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                    >
                      Reset Filters
                    </Button>
                  )}
                </div>
              </div>

              {/* Attended Quiz Cards */}
              {filteredRecords.length === 0 ? (
                <div className="border rounded-xl p-10 text-center bg-card">
                  <p className="text-sm text-muted-foreground">
                    No attended quizzes match your current filters.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredRecords.map((item) => {
                    const isExpanded = Boolean(expandedCards[item.attemptId]);
                    const targetHref =
                      item.status === 'in_progress'
                        ? `/quiz/${item.quizId}`
                        : `/analytics/attempt/${item.attemptId}`;
                    const timeRatio =
                      item.timeLimitSeconds && item.timeLimitSeconds > 0
                        ? Math.min(100, Math.round((item.timeSpentSeconds / item.timeLimitSeconds) * 100))
                        : null;

                    return (
                      <Link
                        key={item.attemptId}
                        to={targetHref}
                        className="group block rounded-2xl border bg-card p-5 hover:border-primary/50 hover:shadow-sm transition-all space-y-4"
                      >
                        {/* Card Header */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-mono-tabular uppercase tracking-wider px-2 py-0.5 rounded bg-primary/10 text-primary font-semibold">
                                {item.subject}
                              </span>
                              <span className="text-[11px] font-mono-tabular text-muted-foreground uppercase">
                                {item.quizType === 'exam' ? 'Exam' : 'Practice'}
                              </span>
                              <StatusBadge status={item.status} />
                            </div>
                            <h3 className="font-display text-lg font-semibold text-foreground group-hover:text-primary transition-colors break-words">
                              {item.title}
                            </h3>
                            <div className="text-xs text-muted-foreground">
                              {new Date(item.dateIso).toLocaleString()}
                            </div>
                          </div>
                          <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0 mt-1" />
                        </div>

                        {/* Visual Score & Time Indicators */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground">Accuracy</span>
                              <span className="font-mono-tabular font-semibold text-foreground">
                                {item.status === 'completed' ? `${item.accuracyPct}%` : 'Pending'}
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-muted overflow-hidden">
                              <div
                                className={`h-full transition-all ${
                                  item.accuracyPct >= 75
                                    ? 'bg-success'
                                    : item.accuracyPct >= 50
                                      ? 'bg-amber-500'
                                      : 'bg-destructive'
                                }`}
                                style={{ width: `${item.status === 'completed' ? Math.min(100, item.accuracyPct) : 0}%` }}
                              />
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground">Time Used</span>
                              <span className="font-mono-tabular font-semibold text-foreground">
                                {formatDurationCompact(item.timeSpentSeconds)}
                                {timeRatio !== null ? ` (${timeRatio}%)` : ''}
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full bg-primary transition-all"
                                style={{
                                  width: `${
                                    timeRatio !== null
                                      ? timeRatio
                                      : item.timeSpentSeconds > 0
                                        ? 100
                                        : 0
                                  }%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Clean Primary Metrics Table */}
                        <div className="rounded-xl border bg-muted/20 overflow-hidden">
                          <table className="w-full text-xs">
                            <tbody className="divide-y">
                              <tr>
                                <td className="px-3 py-1.5 text-muted-foreground">Questions</td>
                                <td className="px-3 py-1.5 text-right font-mono-tabular font-semibold text-foreground">
                                  {item.totalQuestions}
                                </td>
                                <td className="px-3 py-1.5 text-muted-foreground border-l">Attempted</td>
                                <td className="px-3 py-1.5 text-right font-mono-tabular font-semibold text-foreground">
                                  {item.attempted}
                                </td>
                              </tr>
                              <tr>
                                <td className="px-3 py-1.5 text-muted-foreground">Correct</td>
                                <td className="px-3 py-1.5 text-right font-mono-tabular font-semibold text-success">
                                  {item.correct}
                                </td>
                                <td className="px-3 py-1.5 text-muted-foreground border-l">Incorrect</td>
                                <td className="px-3 py-1.5 text-right font-mono-tabular font-semibold text-destructive">
                                  {item.incorrect}
                                </td>
                              </tr>
                              <tr>
                                <td className="px-3 py-1.5 text-muted-foreground">Unanswered</td>
                                <td className="px-3 py-1.5 text-right font-mono-tabular font-semibold text-foreground">
                                  {item.unanswered}
                                </td>
                                <td className="px-3 py-1.5 text-muted-foreground border-l">Score</td>
                                <td className="px-3 py-1.5 text-right font-mono-tabular font-semibold text-foreground">
                                  {item.status === 'completed'
                                    ? `${item.scoreObtained} / ${item.totalMarks}`
                                    : '—'}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        {/* Expandable Secondary Details */}
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-xs font-medium text-primary">
                            {item.status === 'in_progress' ? 'Resume Attempt →' : 'Open Attempt Review →'}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => toggleExpand(e, item.attemptId)}
                            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded hover:bg-muted"
                          >
                            {isExpanded ? (
                              <>
                                Less <ChevronUp className="h-3.5 w-3.5" />
                              </>
                            ) : (
                              <>
                                Details <ChevronDown className="h-3.5 w-3.5" />
                              </>
                            )}
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="border-t pt-3 text-xs space-y-2 text-muted-foreground">
                            <div className="flex justify-between">
                              <span>Source:</span>
                              <span className="text-foreground capitalize">{item.sourceType === 'topic' ? 'Topic Practice' : 'Uploaded Document'}</span>
                            </div>
                            {item.startedAt && (
                              <div className="flex justify-between">
                                <span>Started:</span>
                                <span className="text-foreground">{new Date(item.startedAt).toLocaleString()}</span>
                              </div>
                            )}
                            {item.weakTopics.length > 0 && (
                              <div>
                                <span className="block mb-1">Weak topics:</span>
                                <div className="flex flex-wrap gap-1">
                                  {item.weakTopics.map((t) => (
                                    <span key={t} className="px-2 py-0.5 rounded bg-destructive/10 text-destructive">
                                      {t}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </Layout>
  );
}
