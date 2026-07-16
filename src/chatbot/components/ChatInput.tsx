import React, { useState, useRef, useEffect } from 'react';
import { Paperclip, ArrowUp } from 'lucide-react';

export interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
}

/**
 * ChatInput - Renders the chat message typing panel, character limit, and actions (Rich Markdown Phase).
 */
export const ChatInput: React.FC<ChatInputProps> = ({ onSend, disabled = false }) => {
  const [text, setText] = useState('');
  const maxLength = 500;
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Regain focus automatically the moment disabled becomes false (request completes)
  useEffect(() => {
    if (!disabled) {
      inputRef.current?.focus();
    }
  }, [disabled]);

  const handleTriggerSend = () => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (disabled) {
      e.preventDefault();
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleTriggerSend();
    }
  };

  return (
    <div className="border-t border-border/50 bg-background/95 backdrop-blur-md p-3 sm:px-4 sm:py-3.5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:pb-4 shrink-0 flex flex-col">
      <div className="relative flex items-center bg-secondary/50 rounded-[24px] border border-border/60 dark:border-border/40 focus-within:border-ring/50 focus-within:ring-1 focus-within:ring-ring focus-within:bg-background focus-within:shadow-sm transition-all px-3 py-1.5">
        {/* Attach Button (Disabled Placeholder) */}
        <button
          type="button"
          disabled
          className="w-8 h-8 flex items-center justify-center text-muted-foreground/50 rounded-full transition-colors cursor-not-allowed hover:bg-transparent shrink-0"
          aria-label="Attach file"
        >
          <Paperclip className="h-4 w-4" />
        </button>

        {/* Input Text Field (Auto-growing Textarea) */}
        <textarea
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, maxLength))}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="Ask QuizForge AI..."
          rows={1}
          aria-label="Ask QuizForge AI"
          className="flex-1 bg-transparent border-0 focus:outline-none focus:ring-0 focus-visible:ring-0 px-2 py-1 text-sm placeholder:text-muted-foreground/75 text-foreground resize-none max-h-24 py-1.5 align-middle scrollbar-none"
        />

        {/* Send Button */}
        <button
          type="button"
          onClick={handleTriggerSend}
          disabled={disabled || !text.trim()}
          className={`w-8 h-8 flex items-center justify-center rounded-full transition-all shrink-0 ${
            !text.trim() || disabled
              ? 'bg-muted text-muted-foreground/35 cursor-not-allowed'
              : 'bg-primary text-primary-foreground hover:opacity-90 active:scale-95 hover:scale-105 cursor-pointer shadow-sm'
          }`}
          aria-label="Send message"
        >
          {disabled && text.trim() ? (
            <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
          ) : (
            <ArrowUp className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Footer Helper Text */}
      <div className="flex justify-between items-center text-[9px] text-muted-foreground/50 mt-1.5 px-3 select-none">
        <span>Enter ↵ to send · Shift + Enter for newline</span>
        <span>
          {text.length} / {maxLength}
        </span>
      </div>
    </div>
  );
};
