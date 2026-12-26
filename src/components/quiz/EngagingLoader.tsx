import { useEffect, useState } from 'react';
import { Brain, FileSearch, Sparkles } from 'lucide-react';

const QUIZ_THOUGHTS = [
  'Active recall strengthens memory pathways up to 2x more than passive re-reading.',
  'Testing yourself before you feel ready is one of the fastest ways to spot blind spots.',
  'We are balancing conceptual clarity with exam-style distractors for deeper mastery.',
  'Spacing out your retrieval sessions turns short-term facts into long-term fluency.',
  'Great questions do not just test memory — they train how you reason under pressure.',
  'Connecting definitions to real-world examples makes concepts stick effortlessly.',
];

const DOC_THOUGHTS = [
  'Breaking dense material into structured knowledge units improves comprehension speed.',
  'Distilling key definitions and core formulas first builds a mental scaffold for details.',
  'Clean text chunking lets you target specific chapters without losing context.',
  'Scanning for cause-and-effect relationships helps predict high-yield exam questions.',
  'Organizing notes into testable concepts makes revision 3x faster before exams.',
  'Every great quiz starts with crisp, well-structured source material.',
];

export interface EngagingLoaderProps {
  mode: 'quiz' | 'doc';
  title?: string;
  subtitle?: string;
  progress?: number;
  variant?: 'card' | 'inline';
}

/**
 * Engaging circular progress/orbital loader with rotating study thoughts
 * shown during document analysis and quiz creation.
 */
export function EngagingLoader({
  mode,
  title,
  subtitle,
  progress,
  variant = 'card',
}: EngagingLoaderProps) {
  const thoughts = mode === 'quiz' ? QUIZ_THOUGHTS : DOC_THOUGHTS;
  const [thoughtIndex, setThoughtIndex] = useState(() =>
    Math.floor(Math.random() * thoughts.length)
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setThoughtIndex((prev) => (prev + 1) % thoughts.length);
    }, 3200);
    return () => clearInterval(interval);
  }, [thoughts.length]);

  const clampedProgress =
    typeof progress === 'number' ? Math.min(100, Math.max(0, Math.round(progress))) : null;
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    clampedProgress !== null
      ? circumference - (clampedProgress / 100) * circumference
      : circumference * 0.68;

  const Icon = mode === 'quiz' ? Sparkles : FileSearch;

  return (
    <div
      className={
        variant === 'card'
          ? 'rounded-2xl border bg-card/95 p-5 sm:p-8 text-center space-y-5 shadow-sm'
          : 'rounded-xl border bg-muted/30 p-4 sm:p-6 text-center space-y-4'
      }
      role="status"
      aria-live="polite"
    >
      {/* Circular Orbital UI */}
      <div className="relative mx-auto h-24 w-24 flex items-center justify-center">
        <div className="absolute inset-1 rounded-full bg-primary/10 animate-pulse" />
        <svg
          className={`h-24 w-24 -rotate-90 ${clampedProgress === null ? 'animate-spin' : ''}`}
          style={clampedProgress === null ? { animationDuration: '2.4s' } : undefined}
          viewBox="0 0 96 96"
          aria-hidden="true"
        >
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            className="text-muted/60"
          />
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="text-primary transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {clampedProgress !== null ? (
            <span className="font-mono-tabular text-base font-bold text-foreground">
              {clampedProgress}%
            </span>
          ) : (
            <Icon className="h-6 w-6 text-primary animate-pulse" />
          )}
        </div>
      </div>

      {/* Status Title & Subtitle */}
      <div className="space-y-1">
        <p className="text-sm sm:text-base font-semibold text-foreground">
          {title || (mode === 'quiz' ? 'Crafting your quiz...' : 'Analyzing your document...')}
        </p>
        {subtitle && (
          <p className="text-xs sm:text-sm text-muted-foreground">{subtitle}</p>
        )}
      </div>

      {/* Rotating Random Thought */}
      <div className="mx-auto max-w-md rounded-xl border border-primary/15 bg-primary/5 px-4 py-3 text-left">
        <div className="flex items-start gap-2.5">
          <Brain className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <p
            key={thoughtIndex}
            className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed animate-fade-in"
          >
            {thoughts[thoughtIndex]}
          </p>
        </div>
      </div>
    </div>
  );
}
