import { useEffect, useRef, useState } from 'react';

interface QuizTimerProps {
  totalMinutes: number;
  deadlineAt?: string | null;
  serverNow?: string | null;
  onTimeUp: () => void;
  isPaused?: boolean;
}

export function QuizTimer({
  totalMinutes,
  deadlineAt,
  serverNow,
  onTimeUp,
  isPaused = false,
}: QuizTimerProps) {
  const onTimeUpRef = useRef(onTimeUp);
  onTimeUpRef.current = onTimeUp;

  const firedRef = useRef(false);
  const serverOffsetMsRef = useRef<number>(0);

  useEffect(() => {
    serverOffsetMsRef.current = serverNow ? new Date(serverNow).getTime() - Date.now() : 0;
  }, [serverNow]);

  const computeRemainingSeconds = () => {
    if (deadlineAt) {
      const targetMs = new Date(deadlineAt).getTime();
      const approxServerNowMs = Date.now() + serverOffsetMsRef.current;
      return Math.max(0, Math.ceil((targetMs - approxServerNowMs) / 1000));
    }
    return Math.max(0, totalMinutes * 60);
  };

  const [secondsLeft, setSecondsLeft] = useState<number>(computeRemainingSeconds);

  useEffect(() => {
    firedRef.current = false;
    setSecondsLeft(computeRemainingSeconds());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadlineAt, totalMinutes]);

  useEffect(() => {
    if (isPaused) return;

    const tick = () => {
      const next = deadlineAt
        ? Math.max(0, Math.ceil((new Date(deadlineAt).getTime() - (Date.now() + serverOffsetMsRef.current)) / 1000))
        : null;

      setSecondsLeft((prev) => {
        const resolved = next !== null ? next : Math.max(0, prev - 1);
        if (resolved <= 0 && !firedRef.current) {
          firedRef.current = true;
          setTimeout(() => onTimeUpRef.current(), 0);
        }
        return resolved;
      });
    };

    // Immediate check in case deadline already expired on mount
    if (computeRemainingSeconds() <= 0 && !firedRef.current) {
      firedRef.current = true;
      setSecondsLeft(0);
      setTimeout(() => onTimeUpRef.current(), 0);
      return;
    }

    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaused, deadlineAt]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const totalSeconds = Math.max(1, totalMinutes * 60);
  const percentLeft = (secondsLeft / totalSeconds) * 100;
  const isLowTime = percentLeft < 20;

  return (
    <div
      data-testid="quiz-timer"
      className={`text-sm font-mono ${isLowTime ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}
    >
      {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
    </div>
  );
}
