import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, XCircle, Clock, BookOpen, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Quiz, Question, QuizFeedback } from '@/types/database';

interface QuizState {
  currentIndex: number;
  answers: Record<string, string>;
  submitted: boolean;
  feedback: QuizFeedback | null;
}

export default function QuizTaking() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [state, setState] = useState<QuizState>({
    currentIndex: 0,
    answers: {},
    submitted: false,
    feedback: null,
  });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (id && user) {
      fetchQuiz();
    }
  }, [id, user]);

  const fetchQuiz = async () => {
    try {
      const [quizRes, questionsRes] = await Promise.all([
        supabase
          .from('quizzes')
          .select('*')
          .eq('id', id)
          .single(),
        supabase
          .from('quiz_questions')
          .select(`
            order_index,
            question:questions(*)
          `)
          .eq('quiz_id', id)
          .order('order_index'),
      ]);

      if (quizRes.error) throw quizRes.error;
      
      setQuiz(quizRes.data as Quiz);
      
      if (questionsRes.data) {
        const qs = questionsRes.data
          .map((qq) => {
            const item = qq as { order_index: number; question: Record<string, unknown> | Record<string, unknown>[] | null };
            const q = Array.isArray(item.question) ? item.question[0] : item.question;
            if (!q) return null;
            return { 
              id: q.id as string,
              knowledge_unit_id: q.knowledge_unit_id as string,
              question_type: q.question_type as Question['question_type'],
              question_text: q.question_text as string,
              options: q.options as string[] | null,
              correct_answer: q.correct_answer as string,
              explanation: q.explanation as string | null,
              difficulty: q.difficulty as Question['difficulty'],
              created_at: q.created_at as string,
              order_index: item.order_index,
            };
          })
          .filter(Boolean) as Question[];
        setQuestions(qs);
      }
    } catch (error) {
      console.error('Error fetching quiz:', error);
      toast({
        variant: 'destructive',
        title: 'Error loading quiz',
        description: 'Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (questionId: string, answer: string) => {
    setState(prev => ({
      ...prev,
      answers: { ...prev.answers, [questionId]: answer },
    }));
  };

  const handleNext = () => {
    if (state.currentIndex < questions.length - 1) {
      setState(prev => ({ ...prev, currentIndex: prev.currentIndex + 1 }));
    }
  };

  const handlePrev = () => {
    if (state.currentIndex > 0) {
      setState(prev => ({ ...prev, currentIndex: prev.currentIndex - 1 }));
    }
  };

  const handleSubmit = async () => {
    if (!quiz || !user) return;

    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('evaluate-quiz', {
        body: {
          quizId: quiz.id,
          answers: state.answers,
        },
      });

      if (error) throw error;

      setState(prev => ({
        ...prev,
        submitted: true,
        feedback: data.feedback as QuizFeedback,
      }));

      toast({
        title: 'Quiz submitted!',
        description: `You scored ${data.feedback.score} out of ${data.feedback.total}`,
      });
    } catch (error) {
      console.error('Submit error:', error);
      toast({
        variant: 'destructive',
        title: 'Submission failed',
        description: 'Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-accent" />
        </div>
      </Layout>
    );
  }

  if (!quiz || questions.length === 0) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8 text-center">
          <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h1 className="font-display text-2xl font-bold text-foreground mb-2">
            Quiz not found
          </h1>
          <p className="text-muted-foreground mb-4">
            This quiz may not exist or has no questions.
          </p>
          <Link to="/dashboard">
            <Button variant="accent">Go to Dashboard</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  // Results View
  if (state.submitted && state.feedback) {
    const { feedback } = state;
    const percentage = Math.round((feedback.score / feedback.total) * 100);

    return (
      <Layout>
        <div className="container mx-auto px-4 py-8 max-w-3xl">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card rounded-2xl p-8 text-center mb-8"
          >
            <div className={`inline-flex h-20 w-20 items-center justify-center rounded-full mb-4 ${
              percentage >= 70 ? 'bg-success/10 text-success' :
              percentage >= 50 ? 'bg-warning/10 text-warning' :
              'bg-destructive/10 text-destructive'
            }`}>
              <span className="font-display text-3xl font-bold">{percentage}%</span>
            </div>
            
            <h1 className="font-display text-2xl font-bold text-foreground mb-2">
              {percentage >= 70 ? 'Great job!' : percentage >= 50 ? 'Good effort!' : 'Keep learning!'}
            </h1>
            <p className="text-muted-foreground mb-4">
              You scored {feedback.score} out of {feedback.total} questions correctly
            </p>

            <div className="flex justify-center gap-3">
              <Link to={`/document/${quiz.document_id}`}>
                <Button variant="outline">Review Document</Button>
              </Link>
              <Link to="/dashboard">
                <Button variant="accent">Back to Dashboard</Button>
              </Link>
            </div>
          </motion.div>

          {/* Suggestions */}
          {feedback.suggestions.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="glass-card rounded-xl p-6 mb-6"
            >
              <h2 className="font-display text-lg font-semibold text-foreground mb-3">
                Improvement Suggestions
              </h2>
              <ul className="space-y-2">
                {feedback.suggestions.map((suggestion, i) => (
                  <li key={i} className="flex items-start gap-2 text-muted-foreground">
                    <span className="text-accent mt-1">•</span>
                    {suggestion}
                  </li>
                ))}
              </ul>
            </motion.div>
          )}

          {/* Question Review */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h2 className="font-display text-lg font-semibold text-foreground mb-4">
              Question Review
            </h2>
            <div className="space-y-4">
              {feedback.question_feedback.map((qf, index) => {
                const question = questions.find(q => q.id === qf.question_id);
                if (!question) return null;

                return (
                  <div 
                    key={qf.question_id}
                    className={`p-4 rounded-xl border ${
                      qf.correct 
                        ? 'bg-success/5 border-success/20' 
                        : 'bg-destructive/5 border-destructive/20'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 ${qf.correct ? 'text-success' : 'text-destructive'}`}>
                        {qf.correct ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-foreground mb-2">
                          {index + 1}. {question.question_text}
                        </div>
                        {!qf.correct && (
                          <div className="text-sm space-y-1">
                            <div className="text-destructive">Your answer: {qf.user_answer || 'Not answered'}</div>
                            <div className="text-success">Correct answer: {qf.correct_answer}</div>
                          </div>
                        )}
                        {qf.explanation && (
                          <div className="mt-2 text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                            {qf.explanation}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </Layout>
    );
  }

  // Quiz Taking View
  const currentQuestion = questions[state.currentIndex];
  const answeredCount = Object.keys(state.answers).length;
  const progress = ((state.currentIndex + 1) / questions.length) * 100;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-6"
        >
          <Link to={`/document/${quiz.document_id}`} className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            Exit Quiz
          </Link>
          <div className="flex items-center gap-2 text-muted-foreground">
            <BookOpen className="h-4 w-4" />
            <span>{quiz.title}</span>
          </div>
        </motion.div>

        {/* Progress */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
            <span>Question {state.currentIndex + 1} of {questions.length}</span>
            <span>{answeredCount} answered</span>
          </div>
          <div className="h-2 rounded-full bg-secondary overflow-hidden">
            <motion.div 
              className="h-full bg-accent"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </motion.div>

        {/* Question */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="glass-card rounded-2xl p-8 mb-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                currentQuestion.question_type === 'mcq' ? 'bg-accent/10 text-accent' :
                currentQuestion.question_type === 'true_false' ? 'bg-success/10 text-success' :
                'bg-warning/10 text-warning'
              }`}>
                {currentQuestion.question_type === 'mcq' ? 'Multiple Choice' :
                 currentQuestion.question_type === 'true_false' ? 'True / False' :
                 'Fill in the Blank'}
              </span>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                currentQuestion.difficulty === 'easy' ? 'bg-success/10 text-success' :
                currentQuestion.difficulty === 'medium' ? 'bg-warning/10 text-warning' :
                'bg-destructive/10 text-destructive'
              }`}>
                {currentQuestion.difficulty}
              </span>
            </div>

            <h2 className="font-display text-xl font-semibold text-foreground mb-6">
              {currentQuestion.question_text}
            </h2>

            {/* Answer Options */}
            <div className="space-y-3">
              {currentQuestion.question_type === 'mcq' && currentQuestion.options && (
                currentQuestion.options.map((option, index) => {
                  const optionStr = String(option);
                  const isSelected = state.answers[currentQuestion.id] === optionStr;
                  
                  return (
                    <button
                      key={index}
                      onClick={() => handleAnswer(currentQuestion.id, optionStr)}
                      className={`w-full text-left p-4 rounded-xl border transition-all ${
                        isSelected 
                          ? 'border-accent bg-accent/5 ring-2 ring-accent/20' 
                          : 'border-border hover:border-accent/50 hover:bg-secondary/50'
                      }`}
                    >
                      <span className="font-medium text-foreground">{optionStr}</span>
                    </button>
                  );
                })
              )}

              {currentQuestion.question_type === 'true_false' && (
                <>
                  {['True', 'False'].map((option) => {
                    const isSelected = state.answers[currentQuestion.id] === option;
                    
                    return (
                      <button
                        key={option}
                        onClick={() => handleAnswer(currentQuestion.id, option)}
                        className={`w-full text-left p-4 rounded-xl border transition-all ${
                          isSelected 
                            ? 'border-accent bg-accent/5 ring-2 ring-accent/20' 
                            : 'border-border hover:border-accent/50 hover:bg-secondary/50'
                        }`}
                      >
                        <span className="font-medium text-foreground">{option}</span>
                      </button>
                    );
                  })}
                </>
              )}

              {currentQuestion.question_type === 'fill_blank' && (
                <input
                  type="text"
                  value={state.answers[currentQuestion.id] || ''}
                  onChange={(e) => handleAnswer(currentQuestion.id, e.target.value)}
                  placeholder="Type your answer..."
                  className="w-full p-4 rounded-xl border border-border bg-background focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                />
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex items-center justify-between"
        >
          <Button
            variant="outline"
            onClick={handlePrev}
            disabled={state.currentIndex === 0}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>

          {state.currentIndex === questions.length - 1 ? (
            <Button
              variant="accent"
              onClick={handleSubmit}
              disabled={submitting || answeredCount < questions.length}
              className="gap-2"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Submit Quiz
            </Button>
          ) : (
            <Button
              variant="accent"
              onClick={handleNext}
              className="gap-2"
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </motion.div>

        {/* Question Navigator */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-8 p-4 rounded-xl bg-card border border-border"
        >
          <div className="text-sm text-muted-foreground mb-3">Jump to question:</div>
          <div className="flex flex-wrap gap-2">
            {questions.map((q, index) => {
              const isAnswered = state.answers[q.id];
              const isCurrent = state.currentIndex === index;
              
              return (
                <button
                  key={q.id}
                  onClick={() => setState(prev => ({ ...prev, currentIndex: index }))}
                  className={`h-8 w-8 rounded-lg text-sm font-medium transition-all ${
                    isCurrent
                      ? 'bg-accent text-accent-foreground'
                      : isAnswered
                      ? 'bg-success/10 text-success border border-success/20'
                      : 'bg-muted text-muted-foreground hover:bg-secondary'
                  }`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
        </motion.div>
      </div>
    </Layout>
  );
}
