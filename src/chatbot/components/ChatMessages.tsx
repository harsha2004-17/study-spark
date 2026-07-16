import React, { useEffect, useRef } from 'react';
import { ChatMessage } from '../types/chat';
import { MessageBubble } from './MessageBubble';
import { TypingIndicator } from './TypingIndicator';
import { Sparkles } from 'lucide-react';
import { SuggestedQuestions } from './SuggestedQuestions';

export interface ChatMessagesProps {
  messages: ChatMessage[];
  isLoading?: boolean;
  isTyping?: boolean;
  onSelectSuggested?: (question: string) => void;
}

/**
 * ChatMessages - Renders the message list container or the onboarding welcome screen (Rich Markdown Phase).
 */
export const ChatMessages: React.FC<ChatMessagesProps> = ({
  messages,
  isLoading = false,
  isTyping = false,
  onSelectSuggested,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to latest message on render updates (e.g. streaming or new appends)
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container) {
      // Small timeout ensures layout rendering finishes before scrolling
      const scrollTimeout = setTimeout(() => {
        container.scrollTo({
          top: container.scrollHeight,
          behavior: 'smooth',
        });
      }, 50);

      return () => clearTimeout(scrollTimeout);
    }
  }, [messages, isTyping, isLoading]);

  const hasLoadingMessage = messages.some((msg) => msg.type === 'loading');
  const isEmpty = messages.length === 0;

  // Detect local time to calculate greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      return "Good Morning!";
    } else if (hour >= 12 && hour < 17) {
      return "Good Afternoon!";
    } else if (hour >= 17 && hour < 22) {
      return "Good Evening!";
    } else {
      return "Good Evening!";
    }
  };

  if (isEmpty) {
    return (
      <div className="flex-1 overflow-y-auto chat-scrollbar px-5 py-6 flex flex-col items-center justify-center text-center select-none animate-in fade-in duration-300">
        {/* Scrollbar styles for empty view */}
        <style>{`
          .chat-scrollbar::-webkit-scrollbar {
            width: 4px;
          }
          .chat-scrollbar::-webkit-scrollbar-track {
            background: transparent;
          }
          .chat-scrollbar::-webkit-scrollbar-thumb {
            background: hsl(var(--border) / 0.6);
            border-radius: 99px;
          }
        `}</style>
        
        {/* Animated Icon */}
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 border border-primary/20 text-primary mb-3 shrink-0">
          <Sparkles className="h-5.5 w-5.5" />
        </div>
        
        {/* Dynamic Welcome Heading */}
        <h2 className="text-base font-bold text-foreground tracking-tight">
          👋 {getGreeting()}
        </h2>
        <p className="text-xs text-muted-foreground mt-1 max-w-[280px]">
          Welcome to QuizForge AI.
        </p>

        {/* Conversational Prompt Box (Replaces Documentation Box) */}
        <div className="mt-4 text-left border border-border/50 bg-secondary/35 dark:bg-card/25 rounded-2xl p-4 w-full max-w-[320px] text-xs leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground text-xs block mb-1.5">I'm your AI study assistant.</span>
          <p className="text-[11px] leading-relaxed">
            Ask me anything about QuizForge, competitive exams (JEE, NEET, UPSC, GATE), or AI quiz generation.
          </p>
          <div className="w-full border-t border-border/20 mt-3 pt-2.5">
            <span className="font-semibold text-foreground text-[11px] block mb-1.5">Need help getting started? Try asking me:</span>
            {onSelectSuggested && (
              <SuggestedQuestions onSelect={onSelectSuggested} disabled={isLoading || isTyping} />
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      ref={scrollContainerRef}
      role="log"
      aria-live="polite"
      aria-relevant="additions"
      className="flex-1 overflow-y-auto chat-scrollbar px-4 pt-6 pb-4 space-y-4 animate-in fade-in duration-300"
    >
      {/* Subtle Scrollbar styles */}
      <style>{`
        .chat-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .chat-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .chat-scrollbar::-webkit-scrollbar-thumb {
          background: hsl(var(--border) / 0.6);
          border-radius: 99px;
        }
        .chat-scrollbar::-webkit-scrollbar-thumb:hover {
          background: hsl(var(--muted-foreground) / 0.6);
        }
      `}</style>
      {messages.map((message) => (
        <MessageBubble key={message.id} message={message} />
      ))}
      
      {/* Typing Indicator */}
      {!hasLoadingMessage && <TypingIndicator isTyping={isTyping} />}

      {/* Loading Indicator */}
      {isLoading && !hasLoadingMessage && (
        <div className="flex justify-start pl-11">
          <div className="flex h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      )}
    </div>
  );
};
