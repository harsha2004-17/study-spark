import { useEffect, useRef } from 'react';
import { Loader2, CheckCircle2, AlertTriangle, Terminal } from 'lucide-react';

export interface GenerationLogEntry {
  id: string;
  time: string;
  level: 'info' | 'success' | 'warn' | 'error';
  message: string;
}

interface GenerationLogPanelProps {
  logs: GenerationLogEntry[];
  isRunning: boolean;
  isComplete?: boolean;
  hasError?: boolean;
  title?: string;
}

export function GenerationLogPanel({
  logs,
  isRunning,
  isComplete = false,
  hasError = false,
  title = 'Live AI Generation Logs',
}: GenerationLogPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [logs.length]);

  if (logs.length === 0) return null;

  return (
    <div
      data-testid="generation-log-panel"
      className="rounded-xl border bg-zinc-950 text-zinc-100 p-4 space-y-3 shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-zinc-300">
          <Terminal className="h-3.5 w-3.5 text-emerald-400" />
          <span>{title}</span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-mono">
          {isRunning ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
              <span className="text-emerald-400">RUNNING</span>
            </>
          ) : hasError ? (
            <>
              <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
              <span className="text-rose-400">FAILED</span>
            </>
          ) : isComplete ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-400">COMPLETED</span>
            </>
          ) : null}
        </div>
      </div>

      <div className="max-h-48 overflow-y-auto space-y-1.5 font-mono text-xs leading-relaxed pr-1">
        {logs.map((entry) => {
          const colorClass =
            entry.level === 'error'
              ? 'text-rose-400'
              : entry.level === 'warn'
                ? 'text-amber-300'
                : entry.level === 'success'
                  ? 'text-emerald-400'
                  : 'text-zinc-300';
          return (
            <div key={entry.id} className="flex gap-2.5">
              <span className="text-zinc-500 shrink-0">[{entry.time}]</span>
              <span className={colorClass}>{entry.message}</span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
