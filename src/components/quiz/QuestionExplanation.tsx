import { Loader2 } from 'lucide-react';

interface ExamExplanation {
  correct_explanation: string;
  options_analysis: Record<string, string>;
}

interface PracticeExplanation {
  question_summary: string;
  options_analysis: Record<string, { explanation: string; use_case: string }>;
  final_takeaway: string;
}

interface QuestionExplanationProps {
  mode: 'exam' | 'practice';
  explanation: ExamExplanation | PracticeExplanation | null;
  loading: boolean;
  options: string[] | null;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
}

export function QuestionExplanation({
  mode,
  explanation,
  loading,
  options,
  userAnswer,
  correctAnswer,
  isCorrect,
}: QuestionExplanationProps) {
  if (loading) {
    return (
      <div className="mt-6 p-4 rounded border bg-muted/50">
        <div className="flex items-center gap-3">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          <span className="text-muted-foreground text-sm">Generating explanation...</span>
        </div>
      </div>
    );
  }

  if (!explanation) return null;

  const isExamExplanation = (exp: ExamExplanation | PracticeExplanation): exp is ExamExplanation => {
    return 'correct_explanation' in exp;
  };

  return (
    <div className={`mt-6 rounded border ${
      isCorrect ? 'bg-success/5 border-success/20' : 'bg-destructive/5 border-destructive/20'
    }`}>
      {/* Result Banner */}
      <div className={`p-4 border-b ${
        isCorrect ? 'border-success/20' : 'border-destructive/20'
      }`}>
        {isCorrect ? (
          <span className="font-medium text-success">Correct</span>
        ) : (
          <div>
            <span className="font-medium text-destructive">Incorrect</span>
            <div className="text-sm text-muted-foreground mt-1">
              Your answer: {userAnswer || 'Not answered'} · Correct: {correctAnswer}
            </div>
          </div>
        )}
      </div>

      <div className="p-4">
        {mode === 'exam' && isExamExplanation(explanation) ? (
          <div className="space-y-4">
            <p className="text-foreground">{explanation.correct_explanation}</p>

            {options && Object.keys(explanation.options_analysis).length > 0 && (
              <div className="space-y-2">
                <div className="text-sm font-medium text-muted-foreground">Options:</div>
                <div className="space-y-2">
                  {options.map((opt, i) => {
                    const letter = String.fromCharCode(65 + i);
                    const analysis = explanation.options_analysis[letter];
                    const isThisCorrect = opt === correctAnswer;
                    
                    return (
                      <div
                        key={letter}
                        className={`p-3 rounded text-sm ${
                          isThisCorrect ? 'bg-success/10' : 'bg-muted/50'
                        }`}
                      >
                        <span className={`font-medium ${isThisCorrect ? 'text-success' : 'text-foreground'}`}>
                          {letter}. {opt}
                        </span>
                        {analysis && (
                          <p className="text-muted-foreground mt-1">{analysis}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          !isExamExplanation(explanation) && (
            <div className="space-y-4">
              {explanation.question_summary && (
                <p className="text-foreground">{explanation.question_summary}</p>
              )}

              {options && Object.keys(explanation.options_analysis).length > 0 && (
                <div className="space-y-3">
                  <div className="text-sm font-medium text-muted-foreground">Detailed Analysis:</div>
                  {options.map((opt, i) => {
                    const letter = String.fromCharCode(65 + i);
                    const analysis = explanation.options_analysis[letter];
                    const isThisCorrect = opt === correctAnswer;
                    
                    return (
                      <div
                        key={letter}
                        className={`p-4 rounded ${
                          isThisCorrect ? 'bg-success/10 border border-success/20' : 'bg-muted/50'
                        }`}
                      >
                        <div className={`font-medium mb-2 ${isThisCorrect ? 'text-success' : 'text-foreground'}`}>
                          {letter}. {opt}
                          {isThisCorrect && <span className="ml-2 text-xs">(Correct)</span>}
                        </div>
                        {analysis && (
                          <div className="space-y-1 text-sm">
                            <p className="text-foreground">{analysis.explanation}</p>
                            {analysis.use_case && (
                              <p className="text-muted-foreground italic">{analysis.use_case}</p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {explanation.final_takeaway && (
                <div className="p-4 rounded bg-muted border">
                  <div className="text-sm font-medium text-foreground mb-1">Key Takeaway</div>
                  <p className="text-muted-foreground">{explanation.final_takeaway}</p>
                </div>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
}
