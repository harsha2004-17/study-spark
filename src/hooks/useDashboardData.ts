import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Document, Quiz, QuizFeedback } from '@/types/database';

/* ─────────────────────────────────────────────
   Types
   ───────────────────────────────────────────── */

export interface DashboardAttempt {
    id: string;
    quiz_id: string;
    share_link_id?: string | null;
    status?: string | null;
    deadline_at?: string | null;
    duration_seconds?: number | null;
    score: number | null;
    max_score?: number | null;
    correct_count?: number | null;
    answered_count?: number | null;
    total_questions: number | null;
    completed_at: string | null;
    submitted_at?: string | null;
    started_at: string | null;
    answers?: Record<string, string> | null;
    feedback: QuizFeedback | null;
}

export interface DashboardInsight {
    text: string;
    type: 'info' | 'positive' | 'negative';
}

export interface DashboardData {
    /* raw lists */
    documents: Document[];
    quizzes: Quiz[];
    attempts: DashboardAttempt[];

    /* counts */
    documentsCount: number;
    quizzesCount: number;
    attemptsCount: number;

    /* computed */
    accuracy: string;          // e.g. "72%" or "—"
    accuracyValue: number | null;
    weakTopics: string[];
    weakTopicsCount: number;
    improvement: number | null; // e.g. +12 or -5; null if not enough data
    insights: DashboardInsight[];
    lastIncompleteAttempt: (DashboardAttempt & { quizTitle?: string }) | null;

    /* state */
    currentStreak: number;
    longestStreak: number;
    dailyGoal: number;
    dueReviewCount: number;
    loading: boolean;
    error: string | null;
    refetch: () => void;
}

/* ─────────────────────────────────────────────
   Hook
   ───────────────────────────────────────────── */

export function useDashboardData(userId: string | undefined): DashboardData {
    const [documents, setDocuments] = useState<Document[]>([]);
    const [quizzes, setQuizzes] = useState<Quiz[]>([]);
    const [attempts, setAttempts] = useState<DashboardAttempt[]>([]);
    const [currentStreak, setCurrentStreak] = useState(0);
    const [longestStreak, setLongestStreak] = useState(0);
    const [dailyGoal, setDailyGoal] = useState(10);
    const [dueReviewCount, setDueReviewCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    const refetch = () => setReloadKey((k) => k + 1);

    useEffect(() => {
        if (!userId) return;
        let cancelled = false;
        setLoading(true);
        setError(null);

        const fetchAll = async () => {
            try {
                const [docsRes, quizzesRes, attemptsRes, profileRes, dueRes] = await Promise.all([
                    supabase
                        .from('documents')
                        .select('id, user_id, filename, title, source_format, page_count, word_count, char_count, status, error_message, file_path, file_size, created_at, updated_at')
                        .order('created_at', { ascending: false }),
                    supabase
                        .from('quizzes')
                        .select('*')
                        .order('created_at', { ascending: false }),
                    supabase
                        .from('quiz_attempts')
                        .select('id, quiz_id, share_link_id, status, deadline_at, duration_seconds, score, max_score, correct_count, answered_count, total_questions, completed_at, submitted_at, started_at, answers, feedback')
                        .order('started_at', { ascending: false }),
                    supabase
                        .from('profiles')
                        .select('current_streak, longest_streak, daily_question_goal')
                        .eq('id', userId)
                        .maybeSingle(),
                    supabase
                        .from('spaced_repetition_cards')
                        .select('id', { count: 'exact', head: true })
                        .eq('user_id', userId)
                        .lte('next_review_at', new Date().toISOString()),
                ]);

                if (cancelled) return;
                const firstErr = docsRes.error || quizzesRes.error || attemptsRes.error || profileRes.error || dueRes.error;
                if (firstErr) {
                    const message = firstErr.message || 'Failed to load dashboard data.';
                    setError(
                        message.toLowerCase().includes('permission denied')
                            ? 'Database access denied. Please sign out and back in, then retry.'
                            : message,
                    );
                }
                if (docsRes.data) setDocuments(docsRes.data as unknown as Document[]);
                if (quizzesRes.data) setQuizzes(quizzesRes.data as Quiz[]);
                if (profileRes.data) {
                    setCurrentStreak(profileRes.data.current_streak ?? 0);
                    setLongestStreak(profileRes.data.longest_streak ?? 0);
                    setDailyGoal(profileRes.data.daily_question_goal ?? 10);
                }
                if (typeof dueRes.count === 'number') {
                    setDueReviewCount(dueRes.count);
                }
                if (attemptsRes.data) {
                    const mappedAttempts: DashboardAttempt[] = attemptsRes.data.map((attempt) => ({
                        ...attempt,
                        feedback: attempt.feedback as unknown as QuizFeedback | null,
                    }));
                    setAttempts(mappedAttempts);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(normalizeError(err, 'general').userMessage);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchAll();
        return () => { cancelled = true; };
    }, [userId, reloadKey]);

    /* ── Computed metrics ── */

    const completedAttempts = attempts.filter(
        (a) => a.score !== null && a.total_questions !== null && a.completed_at !== null,
    );

    // Accuracy: weighted by total correct / total graded questions
    let accuracyValue: number | null = null;
    let accuracy = '—';
    if (completedAttempts.length > 0) {
        const totalCorrect = completedAttempts.reduce((sum, a) => sum + (a.score ?? 0), 0);
        const totalQuestions = completedAttempts.reduce((sum, a) => sum + (a.total_questions ?? 0), 0);
        if (totalQuestions > 0) {
            accuracyValue = Math.round((totalCorrect / totalQuestions) * 100);
            accuracy = `${accuracyValue}%`;
        }
    }

    // Weak topics (deduplicated across all feedback)
    const weakTopicsSet = new Set<string>();
    for (const a of completedAttempts) {
        const fb = a.feedback as QuizFeedback | null;
        if (fb?.weak_topics) {
            for (const t of fb.weak_topics) weakTopicsSet.add(t);
        }
    }
    const weakTopics = Array.from(weakTopicsSet);

    // Improvement: compare last two completed attempts
    let improvement: number | null = null;
    if (completedAttempts.length >= 2) {
        const pct = (a: DashboardAttempt) =>
            ((a.score ?? 0) / (a.total_questions ?? 1)) * 100;
        const last = pct(completedAttempts[0]);
        const prev = pct(completedAttempts[1]);
        improvement = Math.round(last - prev);
    }

    // Last incomplete attempt (must be in_progress and not past deadline)
    const nowMs = Date.now();
    const incomplete =
        attempts.find((a) => {
            const isInProgress = a.status ? a.status === 'in_progress' : a.completed_at === null;
            if (!isInProgress) return false;
            if (a.deadline_at && new Date(a.deadline_at).getTime() <= nowMs) return false;
            return true;
        }) ?? null;
    let lastIncompleteAttempt: (DashboardAttempt & { quizTitle?: string }) | null = null;
    if (incomplete) {
        const quiz = quizzes.find((q) => q.id === incomplete.quiz_id);
        lastIncompleteAttempt = { ...incomplete, quizTitle: quiz?.title };
    }

    // Insights (max 3)
    const insights: DashboardInsight[] = [];

    if (weakTopics.length > 0) {
        insights.push({
            text: `You currently have ${weakTopics.length} weak topic${weakTopics.length > 1 ? 's' : ''}: ${weakTopics.slice(0, 3).join(', ')}${weakTopics.length > 3 ? '…' : ''}.`,
            type: 'negative',
        });
    }

    if (improvement !== null && improvement !== 0) {
        insights.push({
            text:
                improvement > 0
                    ? `Your accuracy improved by ${improvement}% since the last quiz.`
                    : `Your accuracy dropped by ${Math.abs(improvement)}% since the last quiz.`,
            type: improvement > 0 ? 'positive' : 'negative',
        });
    }

    // Timed vs untimed insight
    if (completedAttempts.length >= 2) {
        const timedQuizIds = new Set(
            quizzes.filter((q) => q.time_limit_minutes).map((q) => q.id),
        );
        const timed = completedAttempts.filter((a) => timedQuizIds.has(a.quiz_id));
        const untimed = completedAttempts.filter((a) => !timedQuizIds.has(a.quiz_id));
        if (timed.length > 0 && untimed.length > 0) {
            const avgPct = (arr: DashboardAttempt[]) =>
                arr.reduce((s, a) => s + ((a.score ?? 0) / (a.total_questions ?? 1)) * 100, 0) /
                arr.length;
            const timedAvg = avgPct(timed);
            const untimedAvg = avgPct(untimed);
            if (Math.abs(timedAvg - untimedAvg) > 5) {
                insights.push({
                    text:
                        untimedAvg > timedAvg
                            ? 'You perform better in untimed quizzes. Consider practicing under time pressure.'
                            : 'You perform better in timed quizzes. Time pressure seems to sharpen your focus.',
                    type: 'info',
                });
            }
        }
    }

    return {
        documents,
        quizzes,
        attempts,
        documentsCount: documents.length,
        quizzesCount: quizzes.length,
        attemptsCount: attempts.length,
        accuracy,
        accuracyValue,
        weakTopics,
        weakTopicsCount: weakTopics.length,
        improvement,
        insights: insights.slice(0, 3),
        lastIncompleteAttempt,
        currentStreak,
        longestStreak,
        dailyGoal,
        dueReviewCount,
        loading,
        error,
        refetch,
    };
}
