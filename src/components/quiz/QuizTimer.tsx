import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, AlertTriangle } from 'lucide-react';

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
  const isCriticalTime = percentLeft < 10;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex items-center gap-3 px-4 py-2 rounded-xl ${
        isCriticalTime 
          ? 'bg-destructive/10 border border-destructive/30' 
          : isLowTime 
            ? 'bg-warning/10 border border-warning/30'
            : 'bg-muted border border-border'
      }`}
    >
      {isCriticalTime ? (
        <AlertTriangle className="h-5 w-5 text-destructive animate-pulse" />
      ) : (
        <Clock className={`h-5 w-5 ${isLowTime ? 'text-warning' : 'text-muted-foreground'}`} />
      )}
      
      <div className="flex items-baseline gap-1">
        <span className={`font-mono text-xl font-bold ${
          isCriticalTime 
            ? 'text-destructive' 
            : isLowTime 
              ? 'text-warning'
              : 'text-foreground'
        }`}>
          {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
        </span>
        <span className="text-xs text-muted-foreground">remaining</span>
      </div>

      {/* Progress bar */}
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden min-w-[60px]">
        <motion.div
          className={`h-full ${
            isCriticalTime 
              ? 'bg-destructive' 
              : isLowTime 
                ? 'bg-warning'
                : 'bg-accent'
          }`}
          initial={{ width: '100%' }}
          animate={{ width: `${percentLeft}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>
    </motion.div>
  );
}
