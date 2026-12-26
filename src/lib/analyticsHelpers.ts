import type { DashboardAttempt } from '@/hooks/useDashboardData';
import type { Quiz } from '@/types/database';

export type AttemptStatusCategory = 'completed' | 'in_progress' | 'abandoned';

export interface AttendedQuizRecord {
  attemptId: string;
  quizId: string;
  title: string;
  subject: string;
  quizType: 'practice' | 'exam';
  sourceType: 'pdf' | 'topic';
  dateIso: string;
  startedAt: string | null;
  completedAt: string | null;
  totalQuestions: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  scoreObtained: number;
  totalMarks: number;
  scorePct: number;
  accuracyPct: number;
  timeSpentSeconds: number;
  timeLimitSeconds: number | null;
  status: AttemptStatusCategory;
  rawStatus: string;
  weakTopics: string[];
  strongTopics: string[];
}

export interface AnalyticsSummary {
  totalQuizzesAttended: number;
  completedCount: number;
  totalQuestionsAttempted: number;
  overallAccuracy: number;
  totalStudyTimeSeconds: number;
  averageCompletionTimeSeconds: number;
  averageScorePct: number;
  bestPerformingQuiz: {
    attemptId: string;
    title: string;
    accuracyPct: number;
    scoreObtained: number;
    totalMarks: number;
  } | null;
  recentActivity: {
    attemptId: string;
    title: string;
    dateIso: string;
    status: AttemptStatusCategory;
  } | null;
}

export interface AnalyticsFilterState {
  status: 'all' | AttemptStatusCategory;
  dateRange: 'all' | '7d' | '30d' | '90d' | 'custom';
  customFrom: string;
  customTo: string;
  subject: string;
  quizType: 'all' | 'practice' | 'exam' | 'topic' | 'document';
  search: string;
  sortBy:
    | 'most_recent'
    | 'oldest'
    | 'highest_score'
    | 'lowest_score'
    | 'highest_accuracy'
    | 'longest_duration'
    | 'shortest_duration';
}

export function formatDurationCompact(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) return '—';
  const rounded = Math.round(seconds);
  if (rounded === 0) return '0 sec';
  const hrs = Math.floor(rounded / 3600);
  const mins = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;
  if (hrs > 0) {
    return `${hrs} hr ${mins} min`;
  }
  if (mins > 0) {
    return secs > 0 ? `${mins} min ${secs} sec` : `${mins} min`;
  }
  return `${secs} sec`;
}

export function resolveQuizSubject(quiz?: Partial<Quiz> | null): string {
  if (!quiz) return 'General';
  if (quiz.subject && quiz.subject.trim()) return quiz.subject.trim();
  if (quiz.topic_name && quiz.topic_name.trim()) return quiz.topic_name.trim();
  if (quiz.exam_type && quiz.exam_type !== 'general') return String(quiz.exam_type).toUpperCase();
  return 'General';
}

export function classifyAttemptStatus(attempt: DashboardAttempt): AttemptStatusCategory {
  const raw = attempt.status || (attempt.completed_at ? 'graded' : 'in_progress');
  if (raw === 'graded' || raw === 'submitted' || attempt.completed_at) {
    return 'completed';
  }
  if (raw === 'abandoned' || raw === 'expired') {
    return 'abandoned';
  }
  if (attempt.deadline_at && new Date(attempt.deadline_at).getTime() <= Date.now()) {
    return 'abandoned';
  }
  return 'in_progress';
}

export function buildAttendedQuizRecords(
  attempts: DashboardAttempt[],
  quizzes: Quiz[]
): AttendedQuizRecord[] {
  const quizMap = new Map(quizzes.map((q) => [q.id, q]));

  return attempts.map((a) => {
    const quiz = quizMap.get(a.quiz_id);
    const status = classifyAttemptStatus(a);
    const rawStatus = a.status || (status === 'completed' ? 'graded' : 'in_progress');

    const totalQuestions = Math.max(0, a.total_questions ?? quiz?.question_count ?? 0);

    // Determine attempted count from feedback, answered_count, or answers map
    const feedbackItems = a.feedback?.question_feedback || [];
    const answersCountFromMap = a.answers
      ? Object.values(a.answers).filter((v) => v !== null && v !== undefined && String(v).trim() !== '').length
      : 0;
    const answersCountFromFeedback = feedbackItems.filter(
      (q) => q.user_answer !== null && q.user_answer !== undefined && String(q.user_answer).trim() !== ''
    ).length;

    const attempted = Math.min(
      totalQuestions || Number.MAX_SAFE_INTEGER,
      Math.max(0, a.answered_count ?? (answersCountFromFeedback || answersCountFromMap))
    );

    const correct = status === 'completed' ? Math.max(0, a.correct_count ?? a.score ?? 0) : 0;
    const incorrect = status === 'completed' ? Math.max(0, attempted - correct) : 0;
    const unanswered = Math.max(0, totalQuestions - attempted);

    const totalMarks = Number(a.feedback?.max_marks ?? a.max_score ?? totalQuestions);
    const scoreObtained =
      status === 'completed' ? Number(a.feedback?.marks_obtained ?? a.score ?? 0) : 0;

    const scorePct =
      status === 'completed' && totalMarks > 0
        ? Number(((scoreObtained / totalMarks) * 100).toFixed(2))
        : 0;

    const accuracyPct =
      status === 'completed'
        ? attempted > 0
          ? Number(((correct / attempted) * 100).toFixed(2))
          : totalQuestions > 0
            ? Number(((correct / totalQuestions) * 100).toFixed(2))
            : 0
        : 0;

    let timeSpentSeconds = 0;
    if (typeof a.duration_seconds === 'number' && a.duration_seconds >= 0) {
      timeSpentSeconds = a.duration_seconds;
    } else if (a.started_at && (a.completed_at || a.submitted_at)) {
      const endMs = new Date(a.completed_at || a.submitted_at!).getTime();
      const startMs = new Date(a.started_at).getTime();
      timeSpentSeconds = Math.max(0, Math.round((endMs - startMs) / 1000));
    }

    const timeLimitSeconds =
      quiz?.time_limit_minutes ? quiz.time_limit_minutes * 60 : null;

    return {
      attemptId: a.id,
      quizId: a.quiz_id,
      title: quiz?.title || 'Untitled Quiz',
      subject: resolveQuizSubject(quiz),
      quizType: quiz?.mode === 'exam' ? 'exam' : 'practice',
      sourceType: quiz?.source_type === 'topic' ? 'topic' : 'pdf',
      dateIso: a.completed_at || a.started_at || new Date().toISOString(),
      startedAt: a.started_at,
      completedAt: a.completed_at,
      totalQuestions,
      attempted,
      correct,
      incorrect,
      unanswered,
      scoreObtained,
      totalMarks,
      scorePct,
      accuracyPct,
      timeSpentSeconds,
      timeLimitSeconds,
      status,
      rawStatus,
      weakTopics: a.feedback?.weak_topics || [],
      strongTopics: a.feedback?.strong_topics || [],
    };
  });
}

export function computeAnalyticsSummary(records: AttendedQuizRecord[]): AnalyticsSummary {
  const completed = records.filter((r) => r.status === 'completed');
  const totalQuestionsAttempted = records.reduce((s, r) => s + r.attempted, 0);
  const completedCorrect = completed.reduce((s, r) => s + r.correct, 0);
  const completedAttempted = completed.reduce((s, r) => s + r.attempted, 0);
  const completedTotalQ = completed.reduce((s, r) => s + r.totalQuestions, 0);

  const denom = completedAttempted > 0 ? completedAttempted : completedTotalQ;
  const overallAccuracy = denom > 0 ? Number(((completedCorrect / denom) * 100).toFixed(2)) : 0;

  const totalStudyTimeSeconds = records.reduce((s, r) => s + r.timeSpentSeconds, 0);
  const averageCompletionTimeSeconds =
    completed.length > 0
      ? Math.round(completed.reduce((s, r) => s + r.timeSpentSeconds, 0) / completed.length)
      : 0;

  const averageScorePct =
    completed.length > 0
      ? Number((completed.reduce((s, r) => s + r.scorePct, 0) / completed.length).toFixed(2))
      : 0;

  let bestPerformingQuiz: AnalyticsSummary['bestPerformingQuiz'] = null;
  if (completed.length > 0) {
    const best = completed.slice().sort((a, b) => {
      if (b.accuracyPct !== a.accuracyPct) return b.accuracyPct - a.accuracyPct;
      return b.scorePct - a.scorePct;
    })[0];
    bestPerformingQuiz = {
      attemptId: best.attemptId,
      title: best.title,
      accuracyPct: best.accuracyPct,
      scoreObtained: best.scoreObtained,
      totalMarks: best.totalMarks,
    };
  }

  const sortedRecent = records
    .slice()
    .sort((a, b) => new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime());

  const recentActivity = sortedRecent[0]
    ? {
        attemptId: sortedRecent[0].attemptId,
        title: sortedRecent[0].title,
        dateIso: sortedRecent[0].dateIso,
        status: sortedRecent[0].status,
      }
    : null;

  return {
    totalQuizzesAttended: records.length,
    completedCount: completed.length,
    totalQuestionsAttempted,
    overallAccuracy,
    totalStudyTimeSeconds,
    averageCompletionTimeSeconds,
    averageScorePct,
    bestPerformingQuiz,
    recentActivity,
  };
}

export function filterAndSortAttendedQuizzes(
  records: AttendedQuizRecord[],
  filters: AnalyticsFilterState
): AttendedQuizRecord[] {
  const nowMs = Date.now();
  const needle = filters.search.trim().toLowerCase();

  const filtered = records.filter((r) => {
    if (filters.status !== 'all' && r.status !== filters.status) return false;
    if (filters.subject !== 'all' && r.subject !== filters.subject) return false;
    if (filters.quizType === 'practice' && r.quizType !== 'practice') return false;
    if (filters.quizType === 'exam' && r.quizType !== 'exam') return false;
    if (filters.quizType === 'topic' && r.sourceType !== 'topic') return false;
    if (filters.quizType === 'document' && r.sourceType !== 'pdf') return false;

    const itemMs = new Date(r.dateIso).getTime();
    if (filters.dateRange === '7d' && itemMs < nowMs - 7 * 86400000) return false;
    if (filters.dateRange === '30d' && itemMs < nowMs - 30 * 86400000) return false;
    if (filters.dateRange === '90d' && itemMs < nowMs - 90 * 86400000) return false;
    if (filters.dateRange === 'custom') {
      if (filters.customFrom && itemMs < new Date(filters.customFrom).getTime()) return false;
      if (filters.customTo && itemMs > new Date(filters.customTo + 'T23:59:59.999Z').getTime()) return false;
    }

    if (needle) {
      const hay = `${r.title} ${r.subject}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }

    return true;
  });

  const sorted = filtered.slice();
  sorted.sort((a, b) => {
    switch (filters.sortBy) {
      case 'oldest':
        return new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime();
      case 'highest_score':
        return b.scorePct - a.scorePct;
      case 'lowest_score':
        return a.scorePct - b.scorePct;
      case 'highest_accuracy':
        return b.accuracyPct - a.accuracyPct;
      case 'longest_duration':
        return b.timeSpentSeconds - a.timeSpentSeconds;
      case 'shortest_duration':
        return a.timeSpentSeconds - b.timeSpentSeconds;
      case 'most_recent':
      default:
        return new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime();
    }
  });

  return sorted;
}
