import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TopicPractice from '@/pages/TopicPractice';
import UploadPage from '@/pages/Upload';
import { QuizShareCard } from '@/components/quiz/QuizShareCard';
import { EngagingLoader } from '@/components/quiz/EngagingLoader';
import { ThemeProvider } from '@/context/ThemeProvider';

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'user-1', email: 'student@quizforge.in' },
    loading: false,
    signOut: vi.fn(),
  }),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: {
      invoke: vi.fn().mockResolvedValue({ data: { configured: false }, error: null }),
    },
  },
}));

describe('TopicPractice Coming Soon, Upload UI, Share Card & EngagingLoader', () => {
  it('renders Topic Practice Coming Soon when SerpAPI is not configured', async () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <TopicPractice />
        </MemoryRouter>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Coming Soon')).toBeInTheDocument();
    });
    expect(screen.getByText('Smart Topic Practice')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Import Material/i })).toHaveAttribute('href', '/upload');
  });

  it('renders Upload page advertising PDF, DOCX, PPTX, XLSX, TXT, MD, and image support', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <UploadPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByText(/Supports PDF, DOCX, PPTX, XLSX/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Paste Notes/i })).toBeInTheDocument();
  });

  it('renders QuizShareCard with score, time, title, QuizForge link, and social share buttons', () => {
    render(
      <ThemeProvider>
        <QuizShareCard
          quizTitle="Operating Systems: Deadlocks"
          score={8}
          total={10}
          percentage={80}
          timeTaken="4m 12s"
          mode="exam"
        />
      </ThemeProvider>
    );

    expect(screen.getByText('Operating Systems: Deadlocks')).toBeInTheDocument();
    expect(screen.getByText('8 / 10')).toBeInTheDocument();
    expect(screen.getByText('4m 12s')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /quizforge\.in/i })).toHaveAttribute('href', 'https://quizforge.in');
    expect(screen.getByRole('button', { name: /WhatsApp/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Instagram/i })).toBeInTheDocument();
  });

  it('renders EngagingLoader with circular UI and study thought', () => {
    render(<EngagingLoader mode="quiz" title="Creating your quiz..." progress={45} />);
    expect(screen.getByText('Creating your quiz...')).toBeInTheDocument();
    expect(screen.getByText('45%')).toBeInTheDocument();
  });
});
