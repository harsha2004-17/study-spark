import React, { useEffect, useRef } from 'react';
import { BubbleAnimationState, getBubbleStyles } from '../utils/chatbotAnimation';

export interface ChatbotWelcomeBubbleProps {
  bubbleState: BubbleAnimationState;
  onStartChat: () => void;
  onDismiss: () => void;
}

/**
 * ChatbotWelcomeBubble - Presentation component for the floating onboarding helper card.
 */
export const ChatbotWelcomeBubble: React.FC<ChatbotWelcomeBubbleProps> = ({
  bubbleState,
  onStartChat,
  onDismiss,
}) => {
  const bubbleRef = useRef<HTMLDivElement>(null);
  const startBtnRef = useRef<HTMLButtonElement>(null);
  const isVisible = bubbleState === 'visible';

  // Focus the primary button when the bubble appears for accessibility
  useEffect(() => {
    if (isVisible && startBtnRef.current) {
      const timer = setTimeout(() => {
        startBtnRef.current?.focus();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isVisible]);

  // Accessibility: Escape key dismiss handler
  useEffect(() => {
    if (!isVisible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onDismiss();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, onDismiss]);

  const customStyles = getBubbleStyles(bubbleState);

  return (
    <div
      ref={bubbleRef}
      role="dialog"
      aria-label="Welcome to QuizForge AI Assistant"
      aria-hidden={!isVisible}
      style={customStyles}
      className="fixed bottom-24 right-4 sm:bottom-24 sm:right-6 z-50 w-[300px] sm:w-[320px] p-5 rounded-2xl border border-border/80 dark:border-border/40 bg-background/95 dark:bg-background/98 backdrop-blur-md shadow-2xl mb-[env(safe-area-inset-bottom)] mr-[env(safe-area-inset-right)]"
    >
      {/* Welcome Greeting Header */}
      <div className="flex flex-col select-none">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5 leading-none">
          <span>👋</span> Welcome to QuizForge!
        </h3>
        <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
          I'm your AI Assistant. I can help you:
        </p>
      </div>

      {/* Interactive Helper List */}
      <ul className="mt-3.5 space-y-2 text-xs text-foreground font-medium select-none">
        <li className="flex items-center gap-2">
          <span className="text-primary text-sm">✨</span>
          <span>Generate quizzes</span>
        </li>
        <li className="flex items-center gap-2">
          <span className="text-primary text-sm">📚</span>
          <span>Practice MCQs</span>
        </li>
        <li className="flex items-center gap-2">
          <span className="text-primary text-sm">❓</span>
          <span>Answer questions</span>
        </li>
        <li className="flex items-center gap-2">
          <span className="text-primary text-sm">🚀</span>
          <span>Help you explore QuizForge</span>
        </li>
      </ul>

      {/* Actions buttons container */}
      <div className="mt-5 flex items-center gap-2">
        <button
          ref={startBtnRef}
          type="button"
          onClick={onStartChat}
          className="flex-1 h-9 flex items-center justify-center rounded-xl bg-primary text-xs font-bold text-primary-foreground shadow-sm hover:bg-primary/95 transition-all duration-200 cursor-pointer active:scale-[0.97] focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:focus:ring-offset-background"
          aria-label="Start chat session now"
        >
          Start Chat
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="px-3.5 h-9 flex items-center justify-center rounded-xl bg-secondary text-xs font-bold text-secondary-foreground hover:bg-secondary/80 transition-all duration-200 cursor-pointer active:scale-[0.97] focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 dark:focus:ring-offset-background"
          aria-label="Maybe Later"
        >
          Maybe Later
        </button>
      </div>
    </div>
  );
};
