import { Loader2 } from 'lucide-react';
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
    <div className="border rounded-lg p-6">
      <h3 className="font-semibold text-foreground mb-4">
        Generate Quiz
      </h3>

      <div className="space-y-4">
        {/* Mode Selection */}
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Select Mode</p>
          
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="radio"
              checked={mode === 'exam'}
              onChange={() => onModeChange('exam')}
              className="mt-1"
            />
            <div>
              <div className="font-medium text-foreground">Exam Mode</div>
              <div className="text-sm text-muted-foreground">Timed quiz with analysis after completion</div>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="radio"
              checked={mode === 'practice'}
              onChange={() => onModeChange('practice')}
              className="mt-1"
            />
            <div>
              <div className="font-medium text-foreground">Practice Mode</div>
              <div className="text-sm text-muted-foreground">Learn at your pace with immediate feedback</div>
            </div>
          </label>
        </div>

        {/* Time Limit */}
        {mode === 'exam' && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Time Limit (minutes)</p>
            <div className="flex flex-wrap gap-2">
              {[10, 15, 20, 30, 45, 60].map((mins) => (
                <button
                  key={mins}
                  onClick={() => onTimeLimitChange(mins)}
                  className={`px-3 py-1.5 rounded text-sm transition-colors ${
                    timeLimit === mins
                      ? 'bg-foreground text-background'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  {mins}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Generate Button */}
        <Button
          className="w-full"
          onClick={onGenerate}
          disabled={generating || disabled}
        >
          {generating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Generating...
            </>
          ) : (
            'Generate Quiz'
          )}
        </Button>
      </div>
    </div>
  );
}
