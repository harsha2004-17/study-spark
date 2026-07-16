import React, { useMemo } from 'react';
import { soundManager } from '../utils/soundManager';

export interface SuggestedQuestionsProps {
  onSelect: (question: string) => void;
  disabled?: boolean;
}

interface SuggestionStarter {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
  prompt: string;
}

// Exactly 3 conversation starter cards requested for onboarding
const SUGGESTED_CARDS: SuggestionStarter[] = [
  {
    id: 'pdf',
    icon: '📄',
    title: 'Generate Quiz from PDF',
    subtitle: 'Upload notes and create quizzes instantly.',
    prompt: 'How do I generate a quiz from my PDF?',
  },
  {
    id: 'practice',
    icon: '🎯',
    title: 'Topic Practice',
    subtitle: 'Practice any subject using AI.',
    prompt: 'How does Topic Practice work and how do I start practicing a subject?',
  },
  {
    id: 'exams',
    icon: '🎓',
    title: 'Supported Exams',
    subtitle: 'JEE • NEET • UPSC • GATE',
    prompt: 'Which competitive exams are supported by QuizForge?',
  }
];

/**
 * SuggestedQuestions - Displays exactly three responsive, horizontal/scrollable onboarding suggested starter cards.
 */
export const SuggestedQuestions: React.FC<SuggestedQuestionsProps> = React.memo(({ onSelect, disabled = false }) => {
  const starters = useMemo(() => SUGGESTED_CARDS, []);

  return (
    <div 
      className="flex sm:grid sm:grid-cols-3 gap-3 w-full mt-3 overflow-x-auto sm:overflow-x-visible pb-2 sm:pb-0 snap-x snap-mandatory scrollbar-none"
      role="group"
      aria-label="Suggested conversation starters"
    >
      {/* Hide scrollbar utility styles */}
      <style>{`
        .scrollbar-none::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-none {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      {starters.map((q) => (
        <button
          key={q.id}
          type="button"
          disabled={disabled}
          onClick={() => {
            if (!disabled) {
              onSelect(q.prompt);
            }
          }}
          onKeyDown={(e) => {
            if (disabled) return;
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              onSelect(q.prompt);
            }
          }}
          className={`p-2 rounded-xl border text-left transition-all duration-200 flex items-center gap-2.5 min-w-[200px] sm:min-w-0 snap-start flex-1 ${
            disabled 
              ? 'bg-muted/20 border-border/40 opacity-50 cursor-not-allowed select-none' 
              : 'bg-card border-border/60 dark:border-border/40 hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5 cursor-pointer active:translate-y-0 active:scale-[0.98] focus:outline-none focus:ring-1 focus:ring-ring'
          }`}
          aria-label={`Ask about ${q.title}`}
          aria-disabled={disabled}
        >
          {/* Card Icon */}
          <div className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-lg bg-secondary/80 shadow-sm border border-border/40 text-sm select-none">
            {q.icon}
          </div>

          {/* Card Content */}
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-semibold text-foreground leading-tight truncate">
              {q.title}
            </span>
            <span className="text-[9px] text-muted-foreground leading-normal line-clamp-1 mt-0.5">
              {q.subtitle}
            </span>
          </div>
        </button>
      ))}
    </div>
  );
});

SuggestedQuestions.displayName = 'SuggestedQuestions';
