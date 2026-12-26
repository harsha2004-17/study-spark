import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { QuizTimer } from '@/components/quiz/QuizTimer';

describe('QuizTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('computes remaining time from server deadlineAt and fires onTimeUp once at 00:00', () => {
    const now = new Date('2026-12-25T10:00:00.000Z').getTime();
    vi.setSystemTime(now);

    const deadlineAt = new Date(now + 3000).toISOString();
    const serverNow = new Date(now).toISOString();
    const onTimeUp = vi.fn();

    render(
      <QuizTimer
        totalMinutes={10}
        deadlineAt={deadlineAt}
        serverNow={serverNow}
        onTimeUp={onTimeUp}
      />
    );

    expect(screen.getByTestId('quiz-timer')).toHaveTextContent('00:03');

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.getByTestId('quiz-timer')).toHaveTextContent('00:00');

    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(onTimeUp).toHaveBeenCalledTimes(1);
  });

  it('does not fire onTimeUp while paused', () => {
    const onTimeUp = vi.fn();
    render(<QuizTimer totalMinutes={1} onTimeUp={onTimeUp} isPaused />);

    act(() => {
      vi.advanceTimersByTime(65_000);
    });

    expect(onTimeUp).not.toHaveBeenCalled();
  });
});
