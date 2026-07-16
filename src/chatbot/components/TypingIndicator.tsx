import React from 'react';
import { Bot } from 'lucide-react';

export interface TypingIndicatorProps {
  isTyping: boolean;
}

/**
 * TypingIndicator - Premium visual typing indicator representing generation state (Rich Markdown Phase).
 * Fully keyboard accessible, theme-aware, and responsive.
 */
export const TypingIndicator: React.FC<TypingIndicatorProps> = ({ isTyping }) => {
  if (!isTyping) return null;

  return (
    <div 
      className="flex items-start gap-3 w-full animate-in fade-in duration-200 select-none"
      role="status"
      aria-live="polite"
    >
      <span className="sr-only">QuizForge AI is generating a response.</span>
      {/* Bot Avatar */}
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary border border-border mt-0.5 shadow-sm">
        <Bot className="h-4 w-4 text-foreground" />
      </div>

      <div className="flex flex-col items-start gap-1 max-w-[80%]">
        {/* Typing bubble with Glassmorphism */}
        <div className="bg-card border border-border/80 dark:border-border/40 rounded-2xl rounded-tl-none px-4 py-2.5 shadow-sm backdrop-blur-md flex items-center justify-center min-h-[36px]">
          {/* Keyframes style declarations */}
          <style>{`
            @keyframes typing-pulse {
              0%, 100% {
                opacity: 0.3;
                transform: translateY(0);
              }
              50% {
                opacity: 1;
                transform: translateY(-4px);
              }
            }
            .animate-typing-dot-premium {
              animation: typing-pulse 1.4s infinite ease-in-out;
            }
            @media (prefers-reduced-motion: reduce) {
              .animate-typing-dot-premium {
                animation: none !important;
                transform: none !important;
                opacity: 0.8 !important;
              }
            }
          `}</style>
          
          <div className="flex items-center gap-1.5 h-2">
            <span className="w-1.5 h-1.5 bg-foreground/60 rounded-full animate-typing-dot-premium" style={{ animationDelay: '0ms' }} />
            <span className="w-1.5 h-1.5 bg-foreground/60 rounded-full animate-typing-dot-premium" style={{ animationDelay: '150ms' }} />
            <span className="w-1.5 h-1.5 bg-foreground/60 rounded-full animate-typing-dot-premium" style={{ animationDelay: '300ms' }} />
          </div>
        </div>

        {/* Thinking subtext */}
        <span className="text-[10px] text-muted-foreground/80 italic ml-1.5 animate-pulse">
          QuizForge AI is thinking...
        </span>
      </div>
    </div>
  );
};
