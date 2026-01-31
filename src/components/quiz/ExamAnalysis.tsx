import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCircle2, XCircle, Lightbulb, Loader2, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import type { Question, QuizFeedback } from '@/types/database';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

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
  const [explanations, setExplanations] = useState<Record<string, ExamAnalysisExplanation | null>>({});
  const [loadingQuestions, setLoadingQuestions] = useState<Set<string>>(new Set());
  const [expandedQuestions, setExpandedQuestions] = useState<Set<string>>(new Set());
  const [allLoaded, setAllLoaded] = useState(false);

  // Fetch all explanations on mount
  useEffect(() => {
    fetchAllExplanations();
  }, []);

  const fetchAllExplanations = async () => {
    const questionIds = questions.map(q => q.id);
    setLoadingQuestions(new Set(questionIds));

    // Fetch explanations in parallel batches
    const batchSize = 3;
    for (let i = 0; i < questions.length; i += batchSize) {
      const batch = questions.slice(i, i + batchSize);
      await Promise.all(batch.map(fetchExplanation));
    }

    setAllLoaded(true);
  };

  const fetchExplanation = async (question: Question) => {
    try {
      const { data, error } = await supabase.functions.invoke('explain-question', {
        body: {
          question_text: question.question_text,
          options: question.options || [],
          correct_answer: question.correct_answer,
          mode: 'exam',
        },
      });

      if (error) throw error;

      setExplanations(prev => ({
        ...prev,
        [question.id]: data.explanation as ExamAnalysisExplanation,
      }));
    } catch (error) {
      console.error('Explanation fetch error:', error);
      setExplanations(prev => ({
        ...prev,
        [question.id]: null,
      }));
    } finally {
      setLoadingQuestions(prev => {
        const next = new Set(prev);
        next.delete(question.id);
        return next;
      });
    }
  };

  const toggleQuestion = (questionId: string) => {
    setExpandedQuestions(prev => {
      const next = new Set(prev);
      if (next.has(questionId)) {
        next.delete(questionId);
      } else {
        next.add(questionId);
      }
      return next;
    });
  };

  const expandAll = () => {
    setExpandedQuestions(new Set(questions.map(q => q.id)));
  };

  const collapseAll = () => {
    setExpandedQuestions(new Set());
  };

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-6"
      >
        <Button variant="ghost" onClick={onBack} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Results
        </Button>
        
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={expandAll}>
            Expand All
          </Button>
          <Button variant="outline" size="sm" onClick={collapseAll}>
            Collapse All
          </Button>
        </div>
      </motion.div>

      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mb-6"
      >
        <h1 className="font-display text-2xl font-bold text-foreground mb-2">
          Detailed Question Analysis
        </h1>
        <p className="text-muted-foreground">
          Review each question with explanations for all options to strengthen your understanding.
        </p>
      </motion.div>

      {/* Loading indicator */}
      {!allLoaded && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center gap-3 p-4 rounded-xl bg-accent/10 border border-accent/20 mb-6"
        >
          <Loader2 className="h-5 w-5 animate-spin text-accent" />
          <span className="text-sm text-muted-foreground">
            Generating AI analysis for {loadingQuestions.size} question(s)...
          </span>
        </motion.div>
      )}

      {/* Questions List */}
      <div className="space-y-4">
        {questions.map((question, index) => {
          const qf = feedback.question_feedback.find(f => f.question_id === question.id);
          const isCorrect = qf?.correct ?? false;
          const userAnswer = qf?.user_answer || '';
          const explanation = explanations[question.id];
          const isLoading = loadingQuestions.has(question.id);
          const isExpanded = expandedQuestions.has(question.id);

          return (
            <motion.div
              key={question.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.05 }}
            >
              <Collapsible open={isExpanded} onOpenChange={() => toggleQuestion(question.id)}>
                <div className={`rounded-xl border overflow-hidden ${
                  isCorrect ? 'bg-success/5 border-success/20' : 'bg-destructive/5 border-destructive/20'
                }`}>
                  {/* Question Header - Always visible */}
                  <CollapsibleTrigger className="w-full">
                    <div className="p-4 flex items-start gap-3 cursor-pointer hover:bg-secondary/30 transition-colors">
                      <div className={`mt-0.5 ${isCorrect ? 'text-success' : 'text-destructive'}`}>
                        {isCorrect ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                      </div>
                      <div className="flex-1 text-left">
                        <div className="font-medium text-foreground mb-1">
                          Q{index + 1}. {question.question_text}
                        </div>
                        {!isCorrect && (
                          <div className="text-sm text-muted-foreground">
                            Your answer: <span className="text-destructive">{userAnswer || 'Not answered'}</span>
                            {' • '}
                            Correct: <span className="text-success">{question.correct_answer}</span>
                          </div>
                        )}
                      </div>
                      <div className="text-muted-foreground">
                        {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                      </div>
                    </div>
                  </CollapsibleTrigger>

                  {/* Expanded Content */}
                  <CollapsibleContent>
                    <AnimatePresence>
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="border-t border-border/50"
                      >
                        {isLoading ? (
                          <div className="p-6 flex items-center justify-center gap-3">
                            <Loader2 className="h-5 w-5 animate-spin text-accent" />
                            <span className="text-muted-foreground">Generating analysis...</span>
                          </div>
                        ) : explanation ? (
                          <div className="p-4 space-y-4">
                            {/* Question Concept */}
                            {explanation.question_concept && (
                              <div className="flex items-start gap-3 p-3 rounded-lg bg-accent/10 border border-accent/20">
                                <Lightbulb className="h-5 w-5 text-accent mt-0.5 shrink-0" />
                                <div>
                                  <div className="text-sm font-medium text-accent mb-1">Concept Tested</div>
                                  <p className="text-sm text-foreground">{explanation.question_concept}</p>
                                </div>
                              </div>
                            )}

                            {/* Options Analysis */}
                            <div className="space-y-2">
                              <div className="text-sm font-medium text-muted-foreground">Options Analysis:</div>
                              {question.options?.map((opt, optIndex) => {
                                const letter = String.fromCharCode(65 + optIndex);
                                const optionAnalysis = explanation.options_analysis?.[letter];
                                const isThisCorrect = opt === question.correct_answer;
                                const isUserAnswer = opt === userAnswer;

                                return (
                                  <div
                                    key={letter}
                                    className={`p-3 rounded-lg ${
                                      isThisCorrect 
                                        ? 'bg-success/10 border border-success/30' 
                                        : isUserAnswer && !isThisCorrect
                                          ? 'bg-destructive/10 border border-destructive/30'
                                          : 'bg-muted/30 border border-border/50'
                                    }`}
                                  >
                                    <div className="flex items-start gap-2">
                                      <span className={`font-medium ${
                                        isThisCorrect ? 'text-success' : 
                                        isUserAnswer && !isThisCorrect ? 'text-destructive' :
                                        'text-foreground'
                                      }`}>
                                        {letter}.
                                      </span>
                                      <div className="flex-1">
                                        <div className={`font-medium ${
                                          isThisCorrect ? 'text-success' : 
                                          isUserAnswer && !isThisCorrect ? 'text-destructive' :
                                          'text-foreground'
                                        }`}>
                                          {opt}
                                          {isThisCorrect && (
                                            <CheckCircle2 className="inline-block ml-2 h-4 w-4" />
                                          )}
                                          {isUserAnswer && !isThisCorrect && (
                                            <span className="ml-2 text-xs">(Your answer)</span>
                                          )}
                                        </div>
                                        {optionAnalysis?.explanation && (
                                          <p className="text-sm text-muted-foreground mt-1">
                                            {optionAnalysis.explanation}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Exam Tip */}
                            {explanation.exam_tip && (
                              <div className="flex items-start gap-3 p-3 rounded-lg bg-warning/10 border border-warning/20">
                                <AlertTriangle className="h-5 w-5 text-warning mt-0.5 shrink-0" />
                                <div>
                                  <div className="text-sm font-medium text-warning mb-1">Exam Tip</div>
                                  <p className="text-sm text-foreground">{explanation.exam_tip}</p>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-6 text-center text-muted-foreground">
                            <p>Unable to load analysis for this question.</p>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="mt-2"
                              onClick={() => fetchExplanation(question)}
                            >
                              Try Again
                            </Button>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            </motion.div>
          );
        })}
      </div>

      {/* Bottom Actions */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-8 flex justify-center"
      >
        <Button variant="accent" onClick={onBack} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Results Summary
        </Button>
      </motion.div>
    </div>
  );
}
