import React, { useMemo } from 'react';
import { Source } from '../types/chat';
import { FileText, ArrowRight } from 'lucide-react';

export interface SourceCardProps {
  source: Source;
}

/**
 * SourceCard - Legacy placeholder knowledge source card (kept for routing exports - Welcome Experience Phase).
 * Accessible, theme-aware, and responsive.
 */
export const SourceCard: React.FC<SourceCardProps> = React.memo(({ source }) => {
  const subtitle = source.document 
    ? source.document.split('/').pop() || source.document 
    : 'Knowledge Base';

  const relevanceScore = useMemo(() => {
    if (typeof source.score !== 'number') return null;
    // Handle both 0.94 and 94 score formats
    const scoreVal = source.score <= 1 ? source.score * 100 : source.score;
    return `${Math.round(scoreVal)}% match`;
  }, [source.score]);

  return (
    <button
      type="button"
      className="flex items-center justify-between w-full p-3 rounded-xl border border-border/80 dark:border-border/40 bg-card/40 dark:bg-card/20 backdrop-blur-md hover:bg-accent/40 dark:hover:bg-accent/5 transition-all duration-250 shadow-sm hover:shadow-md hover:scale-[1.005] active:scale-[0.995] cursor-pointer text-left focus:outline-none focus:ring-1 focus:ring-ring select-none group"
      aria-label={`View knowledge source: ${source.title}`}
    >
      <div className="flex items-start gap-3 min-w-0">
        {/* Document Icon Box */}
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary/80 border border-border/60 shadow-sm mt-0.5">
          <FileText className="h-4.5 w-4.5 text-primary" />
        </div>

        {/* Text Area */}
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-semibold text-foreground truncate group-hover:text-primary transition-colors">
            {source.title}
          </span>
          <span className="text-[10px] text-muted-foreground truncate flex items-center gap-1.5 mt-0.5">
            <span>{subtitle}</span>
            {source.page !== undefined && (
              <>
                <span className="text-muted-foreground/30">•</span>
                <span>Page {source.page}</span>
              </>
            )}
            {source.chunk !== undefined && (
              <>
                <span className="text-muted-foreground/30">•</span>
                <span>Chunk {source.chunk}</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* Right Column: Score & View Action */}
      <div className="flex items-center gap-3 shrink-0 ml-4">
        {relevanceScore && (
          <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-full border border-emerald-100 dark:border-emerald-900/30 select-none">
            {relevanceScore}
          </span>
        )}
        <span className="text-[10px] font-medium text-muted-foreground group-hover:text-primary flex items-center gap-1 transition-colors select-none">
          <span>View Source</span>
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1 duration-200" />
        </span>
      </div>
    </button>
  );
});

SourceCard.displayName = 'SourceCard';
