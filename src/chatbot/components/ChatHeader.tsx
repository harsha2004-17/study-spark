import React, { useState } from 'react';
import { Bot, X, MoreVertical } from 'lucide-react';
import { soundManager } from '../utils/soundManager';
import { useChat } from '../hooks/useChat';

export interface ChatHeaderProps {
  onClose: () => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

/**
 * ChatHeader - Renders the top title bar of the AI Chat window with actions & dropdown settings.
 */
export const ChatHeader: React.FC<ChatHeaderProps> = ({
  onClose,
  isExpanded = false,
  onToggleExpand,
}) => {
  const { clearConversation } = useChat();
  const [menuOpen, setMenuOpen] = useState(false);
  const soundsEnabled = soundManager.isEnabled();

  const handleToggleSound = () => {
    soundManager.toggleMute();
    setMenuOpen(false);
  };

  const handleClearChat = () => {
    clearConversation();
    setMenuOpen(false);
  };

  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-border/60 bg-background/95 backdrop-blur-md select-none shrink-0">
      <div className="flex items-center gap-3">
        {/* AI Avatar with Active Pulsing Dot */}
        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform hover:scale-105 duration-200">
          <Bot className="h-5 w-5" />
          <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-background animate-pulse" />
        </div>

        {/* Title and Subtitle */}
        <div className="flex flex-col">
          <span id="chat-window-title" className="text-sm font-bold text-foreground leading-tight">
            QuizForge AI
          </span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-[10px] text-muted-foreground leading-none">
              AI Study Assistant
            </span>
            <span className="text-[9px] font-medium text-emerald-500 leading-none">
              ● Online
            </span>
          </div>
        </div>
      </div>

      {/* Header Actions */}
      <div className="relative flex items-center gap-1">
        {/* More options button */}
        <button
          type="button"
          onClick={() => {
            setMenuOpen(!menuOpen);
          }}
          className="w-8 h-8 flex items-center justify-center text-muted-foreground/60 hover:text-foreground hover:bg-muted rounded-full transition-all active:scale-95 cursor-pointer hover:scale-105"
          aria-label="More options"
          aria-expanded={menuOpen}
          aria-haspopup="true"
        >
          <MoreVertical className="h-4 w-4" />
        </button>

        {/* Options Dropdown settings panel */}
        {menuOpen && (
          <>
            <div 
              className="fixed inset-0 z-40 bg-transparent" 
              onClick={() => setMenuOpen(false)} 
            />
            <div className="absolute right-0 top-9 z-50 bg-background dark:bg-card border border-border/80 dark:border-border/40 rounded-xl shadow-xl py-1.5 min-w-[130px] flex flex-col text-left select-none animate-in fade-in slide-in-from-top-1 duration-150">
              <button
                type="button"
                onClick={handleToggleSound}
                className="px-3.5 py-1.5 text-xs text-foreground hover:bg-accent/50 text-left transition-colors flex items-center justify-between cursor-pointer w-full"
              >
                <span>Sounds</span>
                {soundsEnabled && <span className="text-emerald-500 font-bold">✓</span>}
              </button>
              <button
                type="button"
                onClick={handleClearChat}
                className="px-3.5 py-1.5 text-xs text-foreground hover:bg-accent/50 text-left transition-colors cursor-pointer w-full"
              >
                Clear Chat
              </button>
              <button
                type="button"
                onClick={() => {
                  alert("QuizForge AI - Study Assistant v1.0.0");
                  setMenuOpen(false);
                }}
                className="px-3.5 py-1.5 text-xs text-foreground hover:bg-accent/50 text-left transition-colors cursor-pointer w-full"
              >
                About
              </button>
            </div>
          </>
        )}

        {/* Expand / Collapse toggle button */}
        {onToggleExpand && (
          <button
            type="button"
            onClick={onToggleExpand}
            className="w-8 h-8 flex items-center justify-center text-muted-foreground/60 hover:text-foreground hover:bg-muted rounded-full transition-all active:scale-95 cursor-pointer hover:scale-105"
            aria-label={isExpanded ? "Collapse chat" : "Expand chat"}
          >
            {isExpanded ? (
              <span className="text-base font-semibold leading-none select-none">⤡</span>
            ) : (
              <span className="text-base font-semibold leading-none select-none">⤢</span>
            )}
          </button>
        )}

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 flex items-center justify-center text-muted-foreground/60 hover:text-foreground hover:bg-muted rounded-full transition-all active:scale-95 cursor-pointer hover:scale-105"
          aria-label="Close chat"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
