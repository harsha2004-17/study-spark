import { motion } from 'framer-motion';
import { Lightbulb, CheckCircle2, XCircle, Loader2 } from 'lucide-react';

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
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-6 p-4 rounded-xl bg-muted/50 border border-border"
      >
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-accent" />
          <span className="text-muted-foreground">Generating explanation...</span>
        </div>
      </motion.div>
    );
  }

  if (!explanation) return null;

  const isExamExplanation = (exp: ExamExplanation | PracticeExplanation): exp is ExamExplanation => {
    return 'correct_explanation' in exp;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`mt-6 rounded-xl border ${
        isCorrect ? 'bg-success/5 border-success/20' : 'bg-destructive/5 border-destructive/20'
      }`}
    >
      {/* Result Banner */}
      <div className={`flex items-center gap-3 p-4 border-b ${
        isCorrect ? 'border-success/20' : 'border-destructive/20'
      }`}>
        {isCorrect ? (
          <>
            <CheckCircle2 className="h-5 w-5 text-success" />
            <span className="font-medium text-success">Correct!</span>
          </>
        ) : (
          <>
            <XCircle className="h-5 w-5 text-destructive" />
            <div className="flex-1">
              <span className="font-medium text-destructive">Incorrect</span>
              <div className="text-sm text-muted-foreground">
                Your answer: <span className="text-foreground">{userAnswer || 'Not answered'}</span>
                {' • '}
                Correct: <span className="text-success">{correctAnswer}</span>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="p-4">
        {mode === 'exam' && isExamExplanation(explanation) ? (
          // Exam Mode - Concise explanations
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <Lightbulb className="h-5 w-5 text-accent mt-0.5" />
              <p className="text-foreground">{explanation.correct_explanation}</p>
            </div>

            {options && Object.keys(explanation.options_analysis).length > 0 && (
              <div className="space-y-2">
                <div className="text-sm font-medium text-muted-foreground">Options Analysis:</div>
                <div className="grid gap-2">
                  {options.map((opt, i) => {
                    const letter = String.fromCharCode(65 + i);
                    const analysis = explanation.options_analysis[letter];
                    const isThisCorrect = opt === correctAnswer;
                    
                    return (
                      <div
                        key={letter}
                        className={`p-3 rounded-lg text-sm ${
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
          // Practice Mode - Detailed explanations
          !isExamExplanation(explanation) && (
            <div className="space-y-4">
              {explanation.question_summary && (
                <div className="flex items-start gap-3">
                  <Lightbulb className="h-5 w-5 text-accent mt-0.5" />
                  <p className="text-foreground">{explanation.question_summary}</p>
                </div>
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
                        className={`p-4 rounded-lg ${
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
                              <p className="text-muted-foreground italic">💡 {analysis.use_case}</p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {explanation.final_takeaway && (
                <div className="p-4 rounded-lg bg-accent/10 border border-accent/20">
                  <div className="text-sm font-medium text-accent mb-1">Key Takeaway</div>
                  <p className="text-foreground">{explanation.final_takeaway}</p>
                </div>
              )}
            </div>
          )
        )}
      </div>
    </motion.div>
  );
}
