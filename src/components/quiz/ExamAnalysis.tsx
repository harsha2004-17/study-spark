import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { invokeEdgeFunction } from '@/lib/edgeClient';
import { logger } from '@/lib/logger';
import type { Question, QuizFeedback } from '@/types/database';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

interface ExamAnalysisExplanation {
  question_concept: string;
  options_analysis: Record<string, { explanation: string; is_correct: boolean }>;
  exam_tip: string;
}

interface ExamAnalysisProps {
  questions: Question[];
  feedback: QuizFeedback;
  quizMode: 'exam' | 'practice';
  onBack: () => void;
}

export function ExamAnalysis({ questions, feedback, quizMode, onBack }: ExamAnalysisProps) {
  const [explanations, setExplanations] = useState<Record<string, ExamAnalysisExplanation>>({});
  const [loadingQuestions, setLoadingQuestions] = useState<Record<string, boolean>>({});
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({});

  const fetchExplanation = async (question: Question) => {
    if (explanations[question.id] || loadingQuestions[question.id]) return;

    const qfMatch = feedback.question_feedback.find((f) => f.question_id === question.id);
    const resolvedCorrectAnswer = question.correct_answer || qfMatch?.correct_answer || '';
    if (!resolvedCorrectAnswer) return;

    setLoadingQuestions(prev => ({ ...prev, [question.id]: true }));

    try {
      const data = await invokeEdgeFunction<{ explanation: ExamAnalysisExplanation }>(
        'explain-question',
        {
          question_text: question.question_text,
          options: question.options || [],
          correct_answer: resolvedCorrectAnswer,
          mode: 'exam',
        },
        { hint: 'quiz' }
      );

      if (data?.explanation) {
        setExplanations(prev => ({ ...prev, [question.id]: data.explanation }));
      }
    } catch (error) {
      logger.warn('ExamAnalysis', 'explanation_unavailable', 'Could not fetch detailed question explanation');
    } finally {
      setLoadingQuestions(prev => ({ ...prev, [question.id]: false }));
    }
  };

  const handleOpenChange = (questionId: string, isOpen: boolean) => {
    setOpenItems(prev => ({ ...prev, [questionId]: isOpen }));
    if (isOpen) {
      const question = questions.find(q => q.id === questionId);
      if (question) {
        fetchExplanation(question);
      }
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-xl font-semibold text-foreground">
          Detailed Analysis
        </h1>
        <Button variant="outline" onClick={onBack}>
          Back to Summary
        </Button>
      </div>

      {/* Questions */}
      <div className="space-y-4">
        {questions.map((question, index) => {
          const qf = feedback.question_feedback.find(f => f.question_id === question.id);
          if (!qf) return null;

          const isOpen = openItems[question.id] || false;
          const explanation = explanations[question.id];
          const isLoading = loadingQuestions[question.id];

          return (
            <Collapsible
              key={question.id}
              open={isOpen}
              onOpenChange={(open) => handleOpenChange(question.id, open)}
            >
              <div className={`border rounded-lg overflow-hidden ${
                qf.correct ? 'border-success/30' : 'border-destructive/30'
              }`}>
                <CollapsibleTrigger className="w-full">
                  <div className="flex items-start gap-4 p-4 text-left hover:bg-muted/50 transition-colors">
                    <span className={`text-sm font-medium mt-0.5 ${
                      qf.correct ? 'text-success' : 'text-destructive'
                    }`}>
                      {qf.correct ? '✓' : '✗'}
                    </span>
                    <div className="flex-1">
                      <div className="font-medium text-foreground">
                        {index + 1}. {question.question_text}
                      </div>
                      {!qf.correct && (
                        <div className="text-sm text-muted-foreground mt-1">
                          Your answer: {qf.user_answer || 'Not answered'}
                        </div>
                      )}
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {isOpen ? '−' : '+'}
                    </span>
                  </div>
                </CollapsibleTrigger>

                <CollapsibleContent>
                  <div className="px-4 pb-4 pt-0 border-t">
                    {isLoading ? (
                      <div className="flex items-center gap-2 py-4">
                        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Loading analysis...</span>
                      </div>
                    ) : explanation ? (
                      <div className="pt-4 space-y-4">
                        {/* Concept */}
                        {explanation.question_concept && (
                          <div>
                            <div className="text-sm font-medium text-muted-foreground mb-1">Concept</div>
                            <p className="text-foreground">{explanation.question_concept}</p>
                          </div>
                        )}

                        {/* Options Analysis */}
                        {question.options && Object.keys(explanation.options_analysis).length > 0 && (
                          <div>
                            <div className="text-sm font-medium text-muted-foreground mb-2">Options</div>
                            <div className="space-y-2">
                              {question.options.map((opt, i) => {
                                const letter = String.fromCharCode(65 + i);
                                const analysis = explanation.options_analysis[letter];
                                const isCorrect = analysis?.is_correct;
                                const wasSelected = qf.user_answer === opt;

                                return (
                                  <div
                                    key={letter}
                                    className={`p-3 rounded text-sm ${
                                      isCorrect ? 'bg-success/10' : wasSelected ? 'bg-destructive/10' : 'bg-muted/50'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className={`font-medium ${
                                        isCorrect ? 'text-success' : wasSelected ? 'text-destructive' : 'text-foreground'
                                      }`}>
                                        {letter}. {opt}
                                      </span>
                                      {isCorrect && <span className="text-xs text-success">Correct</span>}
                                      {wasSelected && !isCorrect && <span className="text-xs text-destructive">Your answer</span>}
                                    </div>
                                    {analysis?.explanation && (
                                      <p className="text-muted-foreground">{analysis.explanation}</p>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Exam Tip */}
                        {explanation.exam_tip && (
                          <div className="p-3 rounded bg-muted border">
                            <div className="text-sm font-medium text-foreground mb-1">Tip</div>
                            <p className="text-sm text-muted-foreground">{explanation.exam_tip}</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="py-4 text-sm text-muted-foreground">
                        Unable to load analysis. Please try again.
                      </div>
                    )}
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>
          );
        })}
      </div>
    </div>
  );
}
