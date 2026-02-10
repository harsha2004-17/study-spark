import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Document, Quiz, QuizFeedback } from '@/types/database';

/* ─────────────────────────────────────────────
   Types
   ───────────────────────────────────────────── */

export interface DashboardAttempt {
    id: string;
    quiz_id: string;
    score: number | null;
    total_questions: number | null;
    completed_at: string | null;
    started_at: string | null;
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
    loading: boolean;
}

/* ─────────────────────────────────────────────
   Hook
   ───────────────────────────────────────────── */

export function useDashboardData(userId: string | undefined): DashboardData {
    const [documents, setDocuments] = useState<Document[]>([]);
    const [quizzes, setQuizzes] = useState<Quiz[]>([]);
    const [attempts, setAttempts] = useState<DashboardAttempt[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!userId) return;
        let cancelled = false;

        const fetchAll = async () => {
            try {
                const [docsRes, quizzesRes, attemptsRes] = await Promise.all([
                    supabase
                        .from('documents')
                        .select('*')
                        .order('created_at', { ascending: false }),
                    supabase
                        .from('quizzes')
                        .select('*')
                        .order('created_at', { ascending: false }),
                    supabase
                        .from('quiz_attempts')
                        .select('id, quiz_id, score, total_questions, completed_at, started_at, feedback')
                        .order('started_at', { ascending: false }),
                ]);

                if (cancelled) return;
                if (docsRes.data) setDocuments(docsRes.data as Document[]);
                if (quizzesRes.data) setQuizzes(quizzesRes.data as Quiz[]);
                if (attemptsRes.data) {
                    // Map the data to properly handle the Json type from Supabase
                    const mappedAttempts: DashboardAttempt[] = attemptsRes.data.map((attempt) => ({
                        ...attempt,
                        feedback: attempt.feedback as unknown as QuizFeedback | null,
                    }));
                    setAttempts(mappedAttempts);
                }
            } catch (err) {
                console.error('Dashboard data fetch error:', err);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchAll();
        return () => { cancelled = true; };
    }, [userId]);

    /* ── Computed metrics ── */

    const completedAttempts = attempts.filter(
        (a) => a.score !== null && a.total_questions !== null && a.completed_at !== null,
    );

    // Accuracy
    let accuracyValue: number | null = null;
    let accuracy = '—';
    if (completedAttempts.length > 0) {
        const totalPct = completedAttempts.reduce(
            (sum, a) => sum + ((a.score ?? 0) / (a.total_questions ?? 1)) * 100,
            0,
        );
        accuracyValue = Math.round(totalPct / completedAttempts.length);
        accuracy = `${accuracyValue}%`;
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

    // Last incomplete attempt
    const incomplete = attempts.find((a) => a.completed_at === null) ?? null;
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
        loading,
    };
}
