import React, { useState, useEffect, useRef } from 'react';
import { useChatContext } from '../context/ChatProvider';
import { ChatHeader } from './ChatHeader';
import { ChatMessages } from './ChatMessages';
import { ChatInput } from './ChatInput';

export interface ChatWindowProps {
  // Props for the ChatWindow component
}

/**
 * ChatWindow - Renders the AI Chat Assistant panel overlay/drawer.
 */
export const ChatWindow: React.FC<ChatWindowProps> = () => {
  const { isOpen, closeChat, messages, sendMessage, isLoading, isTyping } = useChatContext();
  const windowRef = useRef<HTMLDivElement>(null);

  // Initialize expanded mode state from localStorage
  const [isExpanded, setIsExpanded] = useState<boolean>(() => {
    try {
      return localStorage.getItem('quizforge_chat_expanded') === 'true';
    } catch {
      return false;
    }
  });

  const toggleExpand = () => {
    setIsExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('quizforge_chat_expanded', String(next));
      } catch {}
      return next;
    });
  };

  // Return focus to the floating launcher widget when closed/unmounted
  useEffect(() => {
    return () => {
      const launcher = document.getElementById('quizforge-chat-launcher');
      launcher?.focus();
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      // Disable background body scroll on mobile only to keep focus within drawer
      const isMobile = window.innerWidth < 640;
      if (isMobile) {
        document.body.style.overflow = 'hidden';
      }
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSend = (msg: string) => {
    sendMessage(msg);
  };

  const handleSuggestedSelect = (question: string) => {
    sendMessage(question);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // Escape key closes the chatbot window
    if (e.key === 'Escape') {
      closeChat();
      return;
    }

    // Trap focus inside the chatbot dialog (WCAG 2.1 AA)
    if (e.key === 'Tab') {
      const container = windowRef.current;
      if (!container) return;

      const focusableSelectors = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
      const focusableElements = Array.from(
        container.querySelectorAll<HTMLElement>(focusableSelectors)
      ).filter((el) => {
        // filter out disabled and hidden elements
        return !el.hasAttribute('disabled') && el.offsetParent !== null;
      });

      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (e.shiftKey) {
        // Shift + Tab: wrap focus to the last element if currently at the first
        if (document.activeElement === firstElement) {
          lastElement.focus();
          e.preventDefault();
        }
      } else {
        // Tab: wrap focus to the first element if currently at the last
        if (document.activeElement === lastElement) {
          firstElement.focus();
          e.preventDefault();
        }
      }
    }
  };

  // Modern AI Chat Widget dimensions & transition animations
  const windowClass = isExpanded
    ? "fixed bottom-0 right-0 w-full h-full sm:bottom-6 sm:right-6 sm:w-[760px] sm:h-[min(750px,85vh)] z-50 flex flex-col rounded-t-[24px] sm:rounded-[24px] border border-border/80 dark:border-border/40 bg-background/95 dark:bg-background/98 backdrop-blur-lg shadow-2xl overflow-hidden transition-all duration-250 ease-in-out animate-in fade-in zoom-in-95"
    : "fixed bottom-0 right-0 w-full h-full sm:bottom-12 sm:right-4 sm:w-[400px] sm:h-[min(580px,80vh)] z-50 flex flex-col rounded-t-[24px] sm:rounded-[24px] border border-border/80 dark:border-border/40 bg-background/95 dark:bg-background/98 backdrop-blur-lg shadow-2xl overflow-hidden transition-all duration-250 ease-in-out animate-in fade-in slide-in-from-bottom duration-300 sm:fade-in sm:zoom-in-95 sm:duration-250 sm:slide-in-from-bottom-6";

  return (
    <div 
      ref={windowRef}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-labelledby="chat-window-title"
      className={windowClass}
    >
      {/* Motion accessibility styles */}
      <style>{`
        @media (prefers-reduced-motion: reduce) {
          .animate-in {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

      {/* Header */}
      <ChatHeader onClose={closeChat} isExpanded={isExpanded} onToggleExpand={toggleExpand} />

      {/* Scrollable messages area */}
      <ChatMessages 
        messages={messages} 
        isTyping={isTyping}
        isLoading={isLoading}
        onSelectSuggested={handleSuggestedSelect}
      />

      {/* Input panel */}
      <ChatInput onSend={handleSend} disabled={isLoading || isTyping} />
    </div>
  );
};
