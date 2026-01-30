import { motion } from 'framer-motion';
import { Clock, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface QuizModeSelectorProps {
  mode: 'exam' | 'practice';
  onModeChange: (mode: 'exam' | 'practice') => void;
  timeLimit: number;
  onTimeLimitChange: (minutes: number) => void;
  onGenerate: () => void;
  generating: boolean;
  disabled: boolean;
}

export function QuizModeSelector({
  mode,
  onModeChange,
  timeLimit,
  onTimeLimitChange,
  onGenerate,
  generating,
  disabled,
}: QuizModeSelectorProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card rounded-xl p-6"
    >
      <h3 className="font-display text-lg font-semibold text-foreground mb-4">
        Generate Quiz
      </h3>

      <div className="space-y-4">
        {/* Mode Selection */}
        <div className="space-y-3">
          <label className="text-sm font-medium text-muted-foreground">
            Select Mode
          </label>
          
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => onModeChange('exam')}
              className={`p-4 rounded-xl border-2 text-left transition-all ${
                mode === 'exam'
                  ? 'border-accent bg-accent/5 ring-2 ring-accent/20'
                  : 'border-border hover:border-accent/50'
              }`}
            >
              <div className="flex items-center gap-3 mb-2">
                <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                  mode === 'exam' ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'
                }`}>
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-medium text-foreground">Exam Mode</div>
                  <div className="text-xs text-muted-foreground">With Timer</div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Timed quiz with concise feedback after completion
              </p>
            </button>

            <button
              onClick={() => onModeChange('practice')}
              className={`p-4 rounded-xl border-2 text-left transition-all ${
                mode === 'practice'
                  ? 'border-accent bg-accent/5 ring-2 ring-accent/20'
                  : 'border-border hover:border-accent/50'
              }`}
            >
              <div className="flex items-center gap-3 mb-2">
                <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                  mode === 'practice' ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'
                }`}>
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-medium text-foreground">Practice Mode</div>
                  <div className="text-xs text-muted-foreground">No Timer</div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Learn at your pace with detailed explanations
              </p>
            </button>
          </div>
        </div>

        {/* Time Limit (only for exam mode) */}
        {mode === 'exam' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2"
          >
            <label className="text-sm font-medium text-muted-foreground">
              Time Limit (minutes)
            </label>
            <div className="flex gap-2">
              {[10, 15, 20, 30, 45, 60].map((mins) => (
                <button
                  key={mins}
                  onClick={() => onTimeLimitChange(mins)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    timeLimit === mins
                      ? 'bg-accent text-accent-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  {mins}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Generate Button */}
        <Button
          variant="accent"
          className="w-full gap-2"
          onClick={onGenerate}
          disabled={generating || disabled}
        >
          {generating ? (
            <>
              <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              Generating...
            </>
          ) : (
            <>
              Generate Quiz
            </>
          )}
        </Button>
      </div>
    </motion.div>
  );
}
