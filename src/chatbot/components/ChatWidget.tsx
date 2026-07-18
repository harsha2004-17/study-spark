import React, { useState } from 'react';
import { useChatContext } from '../context/ChatProvider';
import { MessageCircle } from 'lucide-react';

export interface ChatWidgetProps {
  visible?: boolean;
}

/**
 * ChatWidget - A premium, floating AI chatbot button (Welcome Experience Phase).
 * Renders in the bottom-right corner and acts as the entry point for the QuizForge AI Assistant.
 */
export const ChatWidget: React.FC<ChatWidgetProps> = ({ visible = true }) => {
  const { isOpen, openChat, closeChat } = useChatContext();
  const [showTooltip, setShowTooltip] = useState(false);

  const handleClick = () => {
    if (isOpen) {
      closeChat();
      // ANALYTICS_PLACEHOLDER: chat_closed
    } else {
      openChat();
      // ANALYTICS_PLACEHOLDER: chat_opened
    }
  };

  return (
    <div className={`fixed bottom-6 right-4 sm:bottom-6 sm:right-6 z-50 animate-chatbot-float mb-[env(safe-area-inset-bottom)] mr-[env(safe-area-inset-right)] transition-all duration-500 ease-out ${
      visible
        ? 'opacity-100 translate-y-0 scale-100'
        : 'opacity-0 translate-y-12 scale-90 pointer-events-none'
    }`}>
      {/* Self-contained float animation styles */}
      <style>{`
        @keyframes chatbot-float {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-5px);
          }
        }
        .animate-chatbot-float {
          animation: chatbot-float 3s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-chatbot-float {
            animation: none;
          }
        }
        .animate-chatbot-float:hover {
          animation-play-state: paused;
        }
      `}</style>

      <div className="relative">
        <button
          id="quizforge-chat-launcher"
          onClick={handleClick}
          onMouseEnter={() => setShowTooltip(true)}
          onMouseLeave={() => setShowTooltip(false)}
          onFocus={() => setShowTooltip(true)}
          onBlur={() => setShowTooltip(false)}
          className="relative flex items-center justify-center w-[52px] h-[52px] sm:w-[56px] sm:h-[56px] md:w-[64px] md:h-[64px] rounded-full border border-border/80 dark:border-border/40 bg-background/80 dark:bg-background/90 backdrop-blur-md shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label="Open QuizForge AI Assistant"
          aria-expanded={isOpen}
          aria-describedby="chat-widget-tooltip"
        >
          <MessageCircle className="h-6 w-6 sm:h-7 sm:w-7 md:h-8 md:w-8 text-foreground transition-transform duration-300" />
          
          {/* Optional small AI badge */}
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-6 items-center justify-center rounded-full bg-primary text-[8px] font-bold text-primary-foreground tracking-wider uppercase border border-background shadow-sm select-none">
            AI
          </span>
        </button>

        {/* Tooltip - Desktop only */}
        <div
          className={`hidden md:block absolute right-full mr-3 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-md border border-border/80 bg-background/95 backdrop-blur-md text-[11px] font-medium text-foreground shadow-md transition-all duration-200 origin-right ${
            showTooltip 
              ? 'opacity-100 translate-x-0 scale-100' 
              : 'opacity-0 translate-x-2 scale-95 pointer-events-none'
          }`}
          role="tooltip"
          id="chat-widget-tooltip"
        >
          Ask QuizForge AI
        </div>
      </div>
    </div>
  );
};
