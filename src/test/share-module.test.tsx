import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import SharedQuizLanding from '@/pages/SharedQuizLanding';

const mockUseAuth = vi.fn();
const mockInvoke = vi.fn();

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: {
      invoke: (...args: unknown[]) => mockInvoke(...args),
    },
  },
}));

vi.mock('@/components/layout/Layout', () => ({
  Layout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const activePayload = {
  data: {
    availability: 'active',
    share: {
      share_token: 'abc123token',
      access_mode: 'link_only',
      expires_at: null,
      max_participants: 50,
      participant_count: 3,
      allow_multiple_attempts: false,
      allow_template_reuse: true,
      show_results_after_submit: true,
    },
    quiz: {
      id: 'quiz-99',
      title: 'Organic Chemistry Mock 01',
      description: 'Stereochemistry and reaction mechanisms.',
      subject: 'Chemistry',
      mode: 'exam',
      exam_type: 'neet',
      difficulty: 'hard',
      question_count: 25,
      time_limit_minutes: 30,
      creator_name: 'Prof. Sharma',
    },
  },
};

describe('Module 2: SharedQuizLanding', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it('redirects unauthenticated recipient to /auth?next=/share/:token and preserves share intent', async () => {
    mockUseAuth.mockReturnValue({ user: null, loading: false });
    mockInvoke.mockResolvedValue({ data: activePayload, error: null });

    render(
      <MemoryRouter initialEntries={['/share/abc123token']}>
        <Routes>
          <Route path="/share/:shareToken" element={<SharedQuizLanding />} />
          <Route path="/auth" element={<div>Auth Redirected</div>} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Organic Chemistry Mock 01')).toBeInTheDocument();
    });

    const btn = screen.getByRole('button', { name: /Sign In & Attend Quiz/i });
    fireEvent.click(btn);

    await waitFor(() => {
      expect(screen.getByText('Auth Redirected')).toBeInTheDocument();
    });
    expect(sessionStorage.getItem('quizforge_pending_share_token')).toBe('abc123token');
  });

  it('allows authenticated recipient to start an independent attempt with shareToken', async () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'user-2', email: 'student@example.com' },
      loading: false,
    });
    mockInvoke.mockResolvedValue({ data: activePayload, error: null });

    render(
      <MemoryRouter initialEntries={['/share/abc123token']}>
        <Routes>
          <Route path="/share/:shareToken" element={<SharedQuizLanding />} />
          <Route path="/quiz/:id" element={<div>Quiz Started</div>} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Organic Chemistry Mock 01')).toBeInTheDocument();
    });

    const btn = screen.getByRole('button', { name: /^Attend Quiz$/i });
    fireEvent.click(btn);

    await waitFor(() => {
      expect(screen.getByText('Quiz Started')).toBeInTheDocument();
    });
  });

  it('hides attend CTA and shows status notice when share link is expired', async () => {
    mockUseAuth.mockReturnValue({ user: null, loading: false });
    mockInvoke.mockResolvedValue({
      data: {
        data: {
          ...activePayload.data,
          availability: 'expired',
        },
      },
      error: null,
    });

    render(
      <MemoryRouter initialEntries={['/share/abc123token']}>
        <Routes>
          <Route path="/share/:shareToken" element={<SharedQuizLanding />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/This shared quiz link has expired/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /Attend Quiz/i })).not.toBeInTheDocument();
  });
});
