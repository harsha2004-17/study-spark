import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  buildAttendedQuizRecords,
  computeAnalyticsSummary,
  filterAndSortAttendedQuizzes,
  formatDurationCompact,
  type AnalyticsFilterState,
} from '@/lib/analyticsHelpers';
import Analytics from '@/pages/Analytics';
import type { DashboardAttempt } from '@/hooks/useDashboardData';
import type { Quiz } from '@/types/database';

const mockUseAuth = vi.fn();
const mockUseDashboardData = vi.fn();

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('@/hooks/useDashboardData', () => ({
  useDashboardData: () => mockUseDashboardData(),
}));

vi.mock('@/components/layout/Layout', () => ({
  Layout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const sampleQuizzes: Quiz[] = [
  {
    id: 'quiz-math-1',
    user_id: 'user-1',
    document_id: 'doc-1',
    title: 'Mathematics — Practice Test 01',
    description: null,
    mode: 'exam',
    exam_type: 'gate',
    difficulty: 'medium',
    question_count: 30,
    time_limit_minutes: 45,
    source_type: 'pdf',
    topic_name: null,
    subject: 'Mathematics',
    is_template: true,
    created_at: '2026-12-20T10:00:00Z',
  },
  {
    id: 'quiz-phy-2',
    user_id: 'user-1',
    document_id: null,
    title: 'Thermodynamics Quick Drill',
    description: null,
    mode: 'practice',
    exam_type: 'general',
    difficulty: 'easy',
    question_count: 10,
    time_limit_minutes: null,
    source_type: 'topic',
    topic_name: 'Physics',
    subject: 'Physics',
    is_template: false,
    created_at: '2026-12-22T10:00:00Z',
  },
];

const sampleAttempts: DashboardAttempt[] = [
  {
    id: 'att-1',
    quiz_id: 'quiz-math-1',
    score: 21,
    total_questions: 30,
    answered_count: 26,
    correct_count: 21,
    max_score: 60,
    duration_seconds: 1475, // 24 min 35 sec
    status: 'graded',
    started_at: '2026-12-20T10:00:00Z',
    submitted_at: '2026-12-20T10:24:35Z',
    completed_at: '2026-12-20T10:24:35Z',
    deadline_at: '2026-12-20T10:45:00Z',
    share_link_id: null,
    feedback: {
      marks_obtained: 42,
      max_marks: 60,
      weak_topics: ['Eigenvalues'],
      strong_topics: ['Calculus'],
    },
  },
  {
    id: 'att-2',
    quiz_id: 'quiz-phy-2',
    score: 8,
    total_questions: 10,
    answered_count: 10,
    correct_count: 8,
    max_score: 10,
    duration_seconds: 300,
    status: 'graded',
    started_at: '2026-12-22T12:00:00Z',
    submitted_at: '2026-12-22T12:05:00Z',
    completed_at: '2026-12-22T12:05:00Z',
    deadline_at: null,
    share_link_id: null,
    feedback: null,
  },
  {
    id: 'att-3',
    quiz_id: 'quiz-phy-2',
    score: null,
    total_questions: 10,
    answered_count: 3,
    correct_count: null,
    max_score: 10,
    duration_seconds: null,
    status: 'in_progress',
    started_at: '2026-12-25T12:00:00Z',
    submitted_at: null,
    completed_at: null,
    deadline_at: '2099-01-01T00:00:00Z',
    share_link_id: null,
    feedback: null,
  },
];

describe('Module 1: Analytics helpers & page', () => {
  it('formats durations into readable min/sec strings', () => {
    expect(formatDurationCompact(1475)).toBe('24 min 35 sec');
    expect(formatDurationCompact(300)).toBe('5 min');
    expect(formatDurationCompact(0)).toBe('0 sec');
    expect(formatDurationCompact(null)).toBe('—');
  });

  it('computes attended record metrics including accuracy and score accurately', () => {
    const records = buildAttendedQuizRecords(sampleAttempts, sampleQuizzes);
    const math = records.find((r) => r.attemptId === 'att-1');
    expect(math).toBeDefined();
    expect(math!.totalQuestions).toBe(30);
    expect(math!.attempted).toBe(26);
    expect(math!.correct).toBe(21);
    expect(math!.incorrect).toBe(5);
    expect(math!.unanswered).toBe(4);
    expect(math!.accuracyPct).toBe(80.77);
    expect(math!.scoreObtained).toBe(42);
    expect(math!.totalMarks).toBe(60);
    expect(math!.timeSpentSeconds).toBe(1475);
    expect(math!.status).toBe('completed');
  });

  it('computes summary stats and supports filtering & sorting', () => {
    const records = buildAttendedQuizRecords(sampleAttempts, sampleQuizzes);
    const summary = computeAnalyticsSummary(records);
    expect(summary.totalQuizzesAttended).toBe(3);
    expect(summary.completedCount).toBe(2);
    expect(summary.totalQuestionsAttempted).toBe(39);
    // Completed: (21 + 8) / (26 + 10) = 29 / 36 = 80.56%
    expect(summary.overallAccuracy).toBe(80.56);
    expect(summary.bestPerformingQuiz?.attemptId).toBe('att-1');

    const baseFilters: AnalyticsFilterState = {
      status: 'completed',
      dateRange: 'all',
      customFrom: '',
      customTo: '',
      subject: 'Mathematics',
      quizType: 'all',
      search: '',
      sortBy: 'highest_accuracy',
    };
    const filtered = filterAndSortAttendedQuizzes(records, baseFilters);
    expect(filtered).toHaveLength(1);
    expect(filtered[0].attemptId).toBe('att-1');
  });

  it('renders Analytics page with Attended Quizzes heading and clickable attempt links', () => {
    mockUseAuth.mockReturnValue({ user: { id: 'user-1', email: 'test@example.com' }, loading: false });
    mockUseDashboardData.mockReturnValue({
      quizzes: sampleQuizzes,
      attempts: sampleAttempts,
      loading: false,
      error: null,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Analytics />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Attended Quizzes' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mathematics — Practice Test 01' })).toBeInTheDocument();
    expect(screen.getAllByText('80.77%').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/24 min 35 sec/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('42 / 60')).toBeInTheDocument();

    const links = screen.getAllByRole('link');
    expect(links.some((a) => a.getAttribute('href') === '/analytics/attempt/att-1')).toBe(true);
  });
});
