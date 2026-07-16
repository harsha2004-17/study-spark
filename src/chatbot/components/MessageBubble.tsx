import React, { useState } from 'react';
import { ChatMessage } from '../types/chat';
import { Bot, AlertTriangle, FileText, CheckCircle2, RefreshCw, RotateCcw, BookOpen } from 'lucide-react';
import { SourceCard } from './SourceCard';
import { TypingIndicator } from './TypingIndicator';
import { useChat } from '../hooks/useChat';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { TypewriterMessage } from './TypewriterMessage';
import { useNavigate } from 'react-router-dom';
import { detectNavigation } from '../utils/detectNavigation';
import { soundManager } from '../utils/soundManager';

export interface MessageBubbleProps {
  message: ChatMessage;
}

/**
 * MessageBubble - Encapsulates rendering layout logic for all QuizForge chat message types.
 */
export const MessageBubble: React.FC<MessageBubbleProps> = React.memo(({ message }) => {
  const timeString = message.timestamp instanceof Date 
    ? message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const { messages, isTyping, setTyping } = useChat();
  const navigate = useNavigate();
  const sources = message.metadata?.sources || [];
  const [sourcesExpanded, setSourcesExpanded] = useState(false);

  const isLatestAssistant = messages.length > 0 && messages[messages.length - 1].id === message.id;
  const shouldAnimate = isLatestAssistant && isTyping;
  const cta = detectNavigation(message.content);

  switch (message.type) {
    case 'user': {
      const isSending = message.status === 'sending';
      const isFailed = message.status === 'failed';

      return (
        <div className="flex justify-end w-full animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex flex-col items-end max-w-[85%]">
            <div className={`rounded-[24px] rounded-tr-none px-5 py-2.5 shadow-sm text-sm font-medium break-words border border-border/20 ${
              isFailed 
                ? 'bg-destructive/10 border border-destructive/25 text-destructive-foreground dark:text-red-400' 
                : 'bg-secondary text-secondary-foreground dark:bg-muted dark:text-foreground'
            }`}>
              {message.content}
            </div>
            
            <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground mt-1 px-2 select-none">
              <span>{timeString}</span>
              {isSending && (
                <span className="flex items-center gap-1 italic text-[8px]">
                  <RefreshCw className="h-2 w-2 animate-spin" /> sending...
                </span>
              )}
              {isFailed && (
                <span className="text-destructive font-semibold">Failed to send</span>
              )}
              {message.status === 'sent' && (
                <CheckCircle2 className="h-2.5 w-2.5 text-muted-foreground/60" />
              )}
            </div>
          </div>
        </div>
      );
    }

    case 'assistant': {
      return (
        <div className="flex items-start gap-2.5 w-full animate-in fade-in slide-in-from-bottom-2 duration-200">
          {/* Avatar Icon */}
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary border border-border mt-1 shadow-sm">
            <Bot className="h-4.5 w-4.5 text-foreground" />
          </div>

          <div className="flex flex-col items-start max-w-[85%] w-full">
            {/* Header label above response */}
            <span className="text-[10px] font-semibold text-muted-foreground/75 mb-1 ml-1 select-none">
              QuizForge AI
            </span>
            <div className="bg-card text-foreground rounded-[24px] rounded-tl-none px-4.5 py-3 shadow-sm text-sm break-words leading-relaxed w-full border-0">
              {shouldAnimate ? (
                <TypewriterMessage
                  text={message.content}
                  speed={15}
                  onComplete={() => {
                    setTyping(false);
                  }}
                  markdownComponents={{
                    h1: ({ node, ...props }) => <h1 className="text-base font-bold mt-3 mb-1.5 text-foreground leading-snug" {...props} />,
                    h2: ({ node, ...props }) => <h2 className="text-sm font-bold mt-2.5 mb-1 text-foreground leading-snug" {...props} />,
                    h3: ({ node, ...props }) => <h3 className="text-xs font-bold mt-2 mb-0.5 text-foreground leading-snug" {...props} />,
                    p: ({ node, ...props }) => <p className="text-sm mb-2.5 last:mb-0 leading-relaxed text-foreground" {...props} />,
                    ul: ({ node, ...props }) => <ul className="list-disc pl-5 mb-2.5 space-y-1 text-foreground" {...props} />,
                    ol: ({ node, ...props }) => <ol className="list-decimal pl-5 mb-2.5 space-y-1 text-foreground" {...props} />,
                    li: ({ node, ...props }) => <li className="text-sm leading-relaxed" {...props} />,
                    a: ({ node, ...props }) => <a className="text-primary hover:underline font-medium break-all" target="_blank" rel="noopener noreferrer" {...props} />,
                    code: ({ node, className, children, ...props }) => {
                      const match = /language-(\w+)/.exec(className || '');
                      const isInline = !match;
                      if (isInline) {
                        return (
                          <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono font-semibold text-foreground border border-border/40" {...props}>
                            {children}
                          </code>
                        );
                      }
                      return (
                        <pre className="bg-muted p-3 rounded-lg overflow-x-auto my-2.5 border border-border/40 max-w-full">
                          <code className="text-xs font-mono text-foreground leading-relaxed block" {...props}>
                            {children}
                          </code>
                        </pre>
                      );
                    },
                    table: ({ node, ...props }) => (
                      <div className="overflow-x-auto my-3 max-w-full border border-border/40 rounded-lg">
                        <table className="min-w-full divide-y divide-border/40 text-xs text-left" {...props} />
                      </div>
                    ),
                    thead: ({ node, ...props }) => <thead className="bg-secondary/40" {...props} />,
                    tbody: ({ node, ...props }) => <tbody className="divide-y divide-border/20 bg-background/20" {...props} />,
                    tr: ({ node, ...props }) => <tr {...props} />,
                    th: ({ node, ...props }) => <th className="px-3 py-2 font-semibold text-foreground border-b border-border/40" {...props} />,
                    td: ({ node, ...props }) => <td className="px-3 py-2 text-foreground/90 whitespace-normal break-words" {...props} />,
                    blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-primary/45 pl-3 italic my-2 text-muted-foreground" {...props} />,
                  }}
                />
              ) : (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    h1: ({ node, ...props }) => <h1 className="text-base font-bold mt-3 mb-1.5 text-foreground leading-snug" {...props} />,
                    h2: ({ node, ...props }) => <h2 className="text-sm font-bold mt-2.5 mb-1 text-foreground leading-snug" {...props} />,
                    h3: ({ node, ...props }) => <h3 className="text-xs font-bold mt-2 mb-0.5 text-foreground leading-snug" {...props} />,
                    p: ({ node, ...props }) => <p className="text-sm mb-2.5 last:mb-0 leading-relaxed text-foreground" {...props} />,
                    ul: ({ node, ...props }) => <ul className="list-disc pl-5 mb-2.5 space-y-1 text-foreground" {...props} />,
                    ol: ({ node, ...props }) => <ol className="list-decimal pl-5 mb-2.5 space-y-1 text-foreground" {...props} />,
                    li: ({ node, ...props }) => <li className="text-sm leading-relaxed" {...props} />,
                    a: ({ node, ...props }) => <a className="text-primary hover:underline font-medium break-all" target="_blank" rel="noopener noreferrer" {...props} />,
                    code: ({ node, className, children, ...props }) => {
                      const match = /language-(\w+)/.exec(className || '');
                      const isInline = !match;
                      if (isInline) {
                        return (
                          <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono font-semibold text-foreground border border-border/40" {...props}>
                            {children}
                          </code>
                        );
                      }
                      return (
                        <pre className="bg-muted p-3 rounded-lg overflow-x-auto my-2.5 border border-border/40 max-w-full">
                          <code className="text-xs font-mono text-foreground leading-relaxed block" {...props}>
                            {children}
                          </code>
                        </pre>
                      );
                    },
                    table: ({ node, ...props }) => (
                      <div className="overflow-x-auto my-3 max-w-full border border-border/40 rounded-lg">
                        <table className="min-w-full divide-y divide-border/40 text-xs text-left" {...props} />
                      </div>
                    ),
                    thead: ({ node, ...props }) => <thead className="bg-secondary/40" {...props} />,
                    tbody: ({ node, ...props }) => <tbody className="divide-y divide-border/20 bg-background/20" {...props} />,
                    tr: ({ node, ...props }) => <tr {...props} />,
                    th: ({ node, ...props }) => <th className="px-3 py-2 font-semibold text-foreground border-b border-border/40" {...props} />,
                    td: ({ node, ...props }) => <td className="px-3 py-2 text-foreground/90 whitespace-normal break-words" {...props} />,
                    blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-primary/45 pl-3 italic my-2 text-muted-foreground" {...props} />,
                  }}
                >
                  {message.content}
                </ReactMarkdown>
              )}
            </div>

            {/* ChatGPT-style Collapsible Sources dropdown */}
            {sources.length > 0 && !shouldAnimate && (
              <div className="flex flex-col mt-2 w-full text-left px-1 select-none">
                <button
                  type="button"
                  onClick={() => setSourcesExpanded(!sourcesExpanded)}
                  className="flex items-center gap-1.5 text-muted-foreground/80 hover:text-foreground transition-colors text-[10px] font-semibold uppercase tracking-wider focus:outline-none cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Sources ({sources.length})</span>
                  <span className="text-[8px] text-muted-foreground/60 transition-transform duration-200">
                    {sourcesExpanded ? '▼' : '▶'}
                  </span>
                </button>
                {sourcesExpanded && (
                  <div className="flex flex-wrap gap-1.5 w-full mt-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                    {sources.map((source, index) => {
                      const title = source.title || source.document || 'Source';
                      if (source.url) {
                        return (
                          <a
                            key={source.id || index}
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center rounded-full border border-border/80 dark:border-border/40 px-2.5 py-0.5 text-[10px] font-medium bg-secondary/50 dark:bg-card/20 text-muted-foreground hover:bg-accent/40 hover:text-foreground transition-all duration-200"
                          >
                            {title}
                          </a>
                        );
                      }
                      return (
                        <span
                          key={source.id || index}
                          className="inline-flex items-center rounded-full border border-border/80 dark:border-border/40 px-2.5 py-0.5 text-[10px] font-medium bg-secondary/50 dark:bg-card/20 text-muted-foreground"
                        >
                          {title}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Contextual Smart Navigation CTA Button */}
            {cta.showCTA && !shouldAnimate && (
              <div className="mt-2 px-1">
                <button
                  type="button"
                  onClick={() => {
                    if (cta.route) {
                      navigate(cta.route);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-[11px] font-semibold text-primary-foreground shadow-sm hover:bg-primary/95 hover:scale-[1.02] hover:shadow-md transition-all active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 cursor-pointer select-none"
                  aria-label={`Navigate to ${cta.label}`}
                >
                  <span>{cta.icon}</span>
                  <span>{cta.label}</span>
                  <span className="text-[9px] font-bold leading-none">→</span>
                </button>
              </div>
            )}

            <span className="text-[9px] text-muted-foreground mt-1 px-1">
              {timeString}
            </span>
          </div>
        </div>
      );
    }

    case 'loading': {
      return <TypingIndicator isTyping={true} />;
    }

    case 'error': {
      const { messages, sendMessage, isLoading } = useChat();

      const handleRetry = () => {
        // Search conversation history in reverse to find the user's latest query content
        const lastUserMsg = [...messages]
          .reverse()
          .find((msg) => msg.role === 'user');
        
        if (lastUserMsg && !isLoading) {
          sendMessage(lastUserMsg.content);
        }
      };

      return (
        <div className="flex items-start gap-3 w-full animate-in fade-in duration-200">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-destructive/10 border border-destructive/25 mt-0.5 shadow-sm text-destructive">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="bg-destructive/5 border border-destructive/25 text-destructive rounded-2xl rounded-tl-none px-4 py-2.5 shadow-sm text-xs max-w-[80%] leading-relaxed flex flex-col gap-2">
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold select-none text-[9px] uppercase tracking-wider text-destructive/90">
                Connection Failed
              </span>
              <span>{message.content || "Something went wrong. Please try again."}</span>
            </div>

            {/* Retry Button */}
            <button
              type="button"
              onClick={handleRetry}
              disabled={isLoading}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-destructive/20 bg-background text-[10px] font-semibold transition-all duration-200 shadow-sm max-w-max ${
                isLoading 
                  ? 'opacity-50 cursor-not-allowed' 
                  : 'hover:bg-destructive/10 cursor-pointer active:scale-95'
              }`}
              aria-label="Retry sending last message"
            >
              <RotateCcw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? 'Retrying...' : 'Retry'}</span>
            </button>
          </div>
        </div>
      );
    }

    case 'system': {
      return (
        <div className="flex justify-center w-full my-2 animate-in fade-in duration-200 select-none">
          <div className="bg-secondary/60 border border-border/40 text-[9px] font-medium text-muted-foreground px-3 py-1 rounded-full shadow-sm uppercase tracking-wider">
            {message.content}
          </div>
        </div>
      );
    }

    case 'citation': {
      return (
        <div className="flex items-start gap-3 w-full animate-in fade-in duration-200">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent border border-border mt-0.5 shadow-sm text-accent-foreground">
            <FileText className="h-4 w-4" />
          </div>
          <div className="bg-background border border-border text-foreground rounded-lg p-3 shadow-sm text-xs max-w-[80%] leading-relaxed">
            <span className="font-semibold block text-foreground mb-1 select-none">Knowledge Citation</span>
            <p className="text-[11px] text-muted-foreground">{message.content}</p>
            {message.metadata?.url && (
              <a href={message.metadata.url} className="text-[10px] text-primary hover:underline mt-1.5 block font-medium" target="_blank" rel="noopener noreferrer">
                View Resource Source
              </a>
            )}
          </div>
        </div>
      );
    }

    case 'feedback': {
      return (
        <div className="flex items-start gap-3 w-full animate-in fade-in duration-200">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary border border-border mt-0.5 shadow-sm text-foreground">
            <Bot className="h-4 w-4" />
          </div>
          <div className="bg-muted/40 border border-border/30 text-foreground rounded-2xl rounded-tl-none p-3 shadow-sm text-xs max-w-[80%] flex flex-col gap-2 leading-relaxed">
            <span className="select-none">Was this response helpful?</span>
            <div className="flex gap-2">
              <button className="flex items-center gap-1 px-2.5 py-1 rounded border border-border bg-background hover:bg-accent text-[10px] font-medium transition-colors cursor-not-allowed select-none" disabled>
                👍 Helpful
              </button>
              <button className="flex items-center gap-1 px-2.5 py-1 rounded border border-border bg-background hover:bg-accent text-[10px] font-medium transition-colors cursor-not-allowed select-none" disabled>
                👎 Not Helpful
              </button>
            </div>
          </div>
        </div>
      );
    }

    default:
      return null;
  }
});

MessageBubble.displayName = 'MessageBubble';
