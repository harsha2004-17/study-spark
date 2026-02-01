import { useEffect, useState } from 'react';

interface QuizTimerProps {
  totalMinutes: number;
  onTimeUp: () => void;
  isPaused?: boolean;
}

export function QuizTimer({ totalMinutes, onTimeUp, isPaused = false }: QuizTimerProps) {
  const [secondsLeft, setSecondsLeft] = useState(totalMinutes * 60);

  useEffect(() => {
    if (isPaused || secondsLeft <= 0) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPaused, secondsLeft, onTimeUp]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const percentLeft = (secondsLeft / (totalMinutes * 60)) * 100;
  
  const isLowTime = percentLeft < 20;

  return (
    <div className={`text-sm font-mono ${isLowTime ? 'text-destructive' : 'text-muted-foreground'}`}>
      {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
    </div>
  );
}
