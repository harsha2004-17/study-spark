import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { QuizTimer } from '@/components/quiz/QuizTimer';
import { QuestionExplanation } from '@/components/quiz/QuestionExplanation';
import { ExamResultsSummary } from '@/components/quiz/ExamResultsSummary';
import { ExamAnalysis } from '@/components/quiz/ExamAnalysis';
import type { Quiz, Question, QuizFeedback } from '@/types/database';
import { QuizSources } from '@/components/quiz/QuizSources';
import { trackQuizOpened, trackQuestionAnswered, trackCorrectAnswer, trackWrongAnswer, trackQuizSubmitted, trackQuizCompleted, trackQuizScore, trackError } from '@/lib/analytics';

type ResultsView = 'summary' | 'analysis';

interface QuizState {
  currentIndex: number;
  answers: Record<string, string>;
  submitted: boolean;
  feedback: QuizFeedback | null;
  practiceAnswered: Record<string, boolean>;
  explanations: Record<string, unknown>;
  loadingExplanation: string | null;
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
  const [resultsView, setResultsView] = useState<ResultsView>('summary');
  const [sources, setSources] = useState<{ url: string; domain: string; title?: string | null }[]>([]);
  const startTimeRef = useRef<Date | null>(null);
  const [timeTaken, setTimeTaken] = useState<string>('');
  const [state, setState] = useState<QuizState>({
    currentIndex: 0,
    answers: {},
    submitted: false,
    feedback: null,
    practiceAnswered: {},
    explanations: {},
    loadingExplanation: null,
  });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (id && user) {
      fetchQuiz();
      startTimeRef.current = new Date();
      // Load source attribution: sessionStorage first, then DB fallback
      try {
        const stored = sessionStorage.getItem(`quiz_sources_${id}`);
        if (stored) {
          setSources(JSON.parse(stored));
        } else {
          // Fallback: load from DB for revisited quizzes
          (supabase as unknown as { from: (t: string) => any })
            .from('scraped_sources')
            .select('url, domain, title')
            .eq('quiz_id', id)
            .then(({ data }: { data: { url: string; domain: string; title?: string | null }[] | null }) => {
              if (data && data.length > 0) setSources(data as { url: string; domain: string; title?: string | null }[]);
            });
        }
      } catch { /* ignore */ }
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

      const quizData = quizRes.data;
      setQuiz({
        ...quizData,
        mode: (quizData.mode === 'exam' || quizData.mode === 'practice' ? quizData.mode : 'practice') as 'exam' | 'practice',
      } as Quiz);

      trackQuizOpened(quizData.title);

      if (questionsRes.data) {
        const qs = questionsRes.data
          .map((qq) => {
            const item = qq as { order_index: number; question: Record<string, unknown> | Record<string, unknown>[] | null };
            const q = Array.isArray(item.question) ? item.question[0] : item.question;
            if (!q) return null;
            return {
              id: q.id as string,
              knowledge_unit_id: (q.knowledge_unit_id as string | null) || null,
              question_type: q.question_type as Question['question_type'],
              question_text: q.question_text as string,
              options: q.options
                ? (q.options as string[]).map((opt: string) =>
                  // Strip leading letter-prefixes like "A)", "A.", "a)", "1)", "1." etc.
                  opt.replace(/^[A-Da-d1-4][.)]\s*/, '').trim()
                )
                : null,
              correct_answer: ((q.correct_answer as string) || '').replace(/^[A-Da-d1-4][.)]\s*/, '').trim(),
              explanation: q.explanation as string | null,
              difficulty: q.difficulty as Question['difficulty'],
              exam_relevance: (q.exam_relevance as string | null) || null,
              source_chunk_id: (q.source_chunk_id as string | null) || null,
              created_at: q.created_at as string,
              order_index: item.order_index,
            };
          })
          .filter(Boolean) as Question[];
        setQuestions(qs);
        console.log('Loaded quiz:', { quizId: quizData.id, title: quizData.title, questionCount: qs.length });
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

  const fetchExplanation = async (question: Question, userAnswer: string) => {
    if (!quiz) return;

    setState(prev => ({ ...prev, loadingExplanation: question.id }));

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token;

      const { data, error } = await supabase.functions.invoke('explain-question', {
        body: {
          question_text: question.question_text,
          options: question.options || [],
          correct_answer: question.correct_answer,
          mode: quiz.mode,
        },
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      });

      if (error) throw error;

      setState(prev => ({
        ...prev,
        explanations: { ...prev.explanations, [question.id]: data.explanation },
        loadingExplanation: null,
      }));
    } catch (error) {
      console.warn('Explanation edge function failed, using local fallback:', error);

      // Build a static explanation from question's stored data
      const options = question.options || [];
      const optionsAnalysis: Record<string, { explanation: string; is_correct: boolean }> = {};
      options.forEach((opt, i) => {
        const letter = String.fromCharCode(65 + i);
        const isCorrect = opt === question.correct_answer;
        optionsAnalysis[letter] = {
          explanation: isCorrect
            ? `✓ Correct — ${question.explanation || `"${opt}" is the right answer.`}`
            : `✗ Incorrect — "${opt}" is not the right answer.`,
          is_correct: isCorrect,
        };
      });

      const fallbackExplanation = quiz.mode === 'exam'
        ? {
          question_concept: question.explanation || 'Review the core concept behind this question.',
          options_analysis: optionsAnalysis,
          exam_tip: `The correct answer is: "${question.correct_answer}".`,
        }
        : {
          question_summary: question.question_text,
          options_analysis: optionsAnalysis,
          final_takeaway: question.explanation || `Correct answer: "${question.correct_answer}".`,
        };

      setState(prev => ({
        ...prev,
        explanations: { ...prev.explanations, [question.id]: fallbackExplanation },
        loadingExplanation: null,
      }));
    }
  };



  const handleAnswer = (questionId: string, answer: string) => {
    setState(prev => ({
      ...prev,
      answers: { ...prev.answers, [questionId]: answer },
    }));
    trackQuestionAnswered(questionId);
  };

  const handlePracticeSubmitAnswer = useCallback(() => {
    const currentQuestion = questions[state.currentIndex];
    if (!currentQuestion || state.practiceAnswered[currentQuestion.id]) return;

    const userAnswer = state.answers[currentQuestion.id] || '';
    const cleanUser = userAnswer.toLowerCase().trim();
    const cleanCorrect = currentQuestion.correct_answer.toLowerCase().trim();
    
    let isCorrect: boolean;
    if (currentQuestion.question_type === 'fill_blank') {
      isCorrect = cleanUser === cleanCorrect || cleanCorrect.includes(cleanUser) || cleanUser.includes(cleanCorrect);
    } else {
      isCorrect = cleanUser === cleanCorrect;
    }

    if (isCorrect) {
      trackCorrectAnswer(currentQuestion.id);
    } else {
      trackWrongAnswer(currentQuestion.id);
    }

    setState(prev => ({
      ...prev,
      practiceAnswered: { ...prev.practiceAnswered, [currentQuestion.id]: true },
    }));

    fetchExplanation(currentQuestion, userAnswer);
  }, [questions, state.currentIndex, state.answers, state.practiceAnswered]);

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

  const handleTimeUp = useCallback(() => {
    toast({
      variant: 'destructive',
      title: "Time's up!",
      description: 'Your quiz is being submitted automatically.',
    });
    handleSubmit();
  }, []);

  const handleSubmit = async () => {
    if (!quiz || !user) return;

    setSubmitting(true);

    if (startTimeRef.current) {
      const endTime = new Date();
      const diffMs = endTime.getTime() - startTimeRef.current.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffSecs = Math.floor((diffMs % 60000) / 1000);
      setTimeTaken(`${diffMins}:${diffSecs.toString().padStart(2, '0')}`);
    }

    // Helper: strip letter-prefixes like "A. ", "B) " from answer strings
    const stripPrefix = (s: string) => (s || '').replace(/^[A-Da-d1-4][.)]\s*/, '').trim();

    try {
      const { data, error } = await supabase.functions.invoke('evaluate-quiz', {
        body: {
          quizId: quiz.id,
          answers: state.answers,
        },
      });

      if (error) throw error;

      // Re-evaluate correctness on the frontend using the already-normalized
      // questions array (correct_answer already has prefixes stripped),
      // because the deployed edge function may still use the old comparison logic.
      const rawFeedback = data.feedback as QuizFeedback;
      let recalcScore = 0;

      const fixedQuestionFeedback = rawFeedback.question_feedback.map(qf => {
        // Find the local question (which has the normalized correct_answer)
        const localQ = questions.find(q => q.id === qf.question_id);
        if (!localQ) return qf;

        const normalizedUser = stripPrefix(qf.user_answer || '').toLowerCase();
        const normalizedCorrect = localQ.correct_answer.toLowerCase();

        let isCorrect: boolean;
        if (localQ.question_type === 'fill_blank') {
          isCorrect =
            normalizedUser === normalizedCorrect ||
            normalizedCorrect.includes(normalizedUser) ||
            normalizedUser.includes(normalizedCorrect);
        } else {
          isCorrect = normalizedUser === normalizedCorrect;
        }

        if (isCorrect) recalcScore++;

        return {
          ...qf,
          correct: isCorrect,
          correct_answer: localQ.correct_answer, // use clean version
        };
      });

      const fixedFeedback: QuizFeedback = {
        ...rawFeedback,
        score: recalcScore,
        question_feedback: fixedQuestionFeedback,
      };

      setState(prev => ({
        ...prev,
        submitted: true,
        feedback: fixedFeedback,
      }));

      setResultsView('summary');

      // Track event submissions
      trackQuizSubmitted(quiz.id);
      trackQuizCompleted(quiz.id);
      
      const percentage = Math.round((recalcScore / rawFeedback.total) * 100);
      trackQuizScore(quiz.title, recalcScore, percentage, rawFeedback.total);

      // Track correct/wrong for each question in exam mode
      fixedQuestionFeedback.forEach(qf => {
        if (qf.correct) {
          trackCorrectAnswer(qf.question_id);
        } else {
          trackWrongAnswer(qf.question_id);
        }
      });

      toast({
        title: 'Quiz submitted',
        description: `You scored ${recalcScore} out of ${rawFeedback.total}`,
      });
    } catch (error) {
      console.error('Submit error:', error);
      trackError('quiz_evaluation_failed', window.location.pathname, 'quiz_attempt', error);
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
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </Layout>
    );
  }

  if (!quiz || questions.length === 0) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12 text-center">
          <h1 className="text-xl font-semibold text-foreground mb-2">
            {!quiz ? 'Quiz not found' : 'No questions available'}
          </h1>
          <p className="text-muted-foreground mb-6">
            {!quiz
              ? 'This quiz may have been deleted or does not exist.'
              : 'This quiz exists but has no questions. It may still be generating — please try again in a moment.'}
          </p>
          <Link to="/dashboard">
            <Button>Go to Dashboard</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  // Results View
  if (state.submitted && state.feedback) {
    const { feedback } = state;
    const percentage = Math.round((feedback.score / feedback.total) * 100);
    const isExamMode = quiz.mode === 'exam';

    // Exam Mode: Two-step flow
    if (isExamMode) {
      return (
        <Layout>
          <div className="container mx-auto px-4 py-12">
            {resultsView === 'summary' ? (
              <>
                <ExamResultsSummary
                  score={feedback.score}
                  total={feedback.total}
                  percentage={percentage}
                  timeTaken={timeTaken}
                  quizTitle={quiz.title}
                  documentId={quiz.document_id || undefined}
                  onViewAnalysis={() => setResultsView('analysis')}
                />
                {sources.length > 0 && (
                  <div className="max-w-2xl mx-auto mt-6">
                    <QuizSources sources={sources} />
                  </div>
                )}
              </>
            ) : (
              <ExamAnalysis
                questions={questions}
                feedback={feedback}
                quizMode={quiz.mode}
                onBack={() => setResultsView('summary')}
              />
            )}
          </div>
        </Layout>
      );
    }

    // Practice Mode: Original view
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12 max-w-2xl">
          <div className="border rounded-lg p-8 text-center mb-8">
            <div className="text-4xl font-semibold text-foreground mb-2">
              {percentage}%
            </div>

            <h1 className="text-xl font-semibold text-foreground mb-2">
              {percentage >= 70 ? 'Great job!' : percentage >= 50 ? 'Good effort!' : 'Keep learning!'}
            </h1>
            <p className="text-muted-foreground mb-6">
              You scored {feedback.score} out of {feedback.total} questions correctly
            </p>

            <div className="flex justify-center gap-3">
              {quiz.document_id ? (
                <Link to={`/document/${quiz.document_id}`}>
                  <Button variant="outline">Review Document</Button>
                </Link>
              ) : (
                <Link to="/topic-practice">
                  <Button variant="outline">Try Another Topic</Button>
                </Link>
              )}
              <Link to="/dashboard">
                <Button>Back to Dashboard</Button>
              </Link>
            </div>
          </div>

          {/* Source attribution */}
          <QuizSources sources={sources} />

          {/* Suggestions */}
          {feedback.suggestions.length > 0 && (
            <div className="border rounded-lg p-6 mb-6">
              <h2 className="font-semibold text-foreground mb-3">
                Improvement Suggestions
              </h2>
              <ul className="space-y-2">
                {feedback.suggestions.map((suggestion, i) => (
                  <li key={i} className="text-muted-foreground">
                    • {suggestion}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Question Review */}
          <div>
            <h2 className="font-semibold text-foreground mb-4">
              Question Review
            </h2>
            <div className="space-y-4">
              {feedback.question_feedback.map((qf, index) => {
                const question = questions.find(q => q.id === qf.question_id);
                if (!question) return null;

                return (
                  <div
                    key={qf.question_id}
                    className={`p-4 rounded-lg border ${qf.correct
                      ? 'bg-success/5 border-success/20'
                      : 'bg-destructive/5 border-destructive/20'
                      }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className={`text-sm font-medium ${qf.correct ? 'text-success' : 'text-destructive'}`}>
                        {qf.correct ? '✓' : '✗'}
                      </span>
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
                          <div className="mt-2 text-sm text-muted-foreground bg-muted p-3 rounded">
                            {qf.explanation}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  // Quiz Taking View
  const currentQuestion = questions[state.currentIndex];
  const answeredCount = Object.keys(state.answers).length;
  const progress = ((state.currentIndex + 1) / questions.length) * 100;
  const isPracticeMode = quiz.mode === 'practice';
  const isCurrentAnswered = state.practiceAnswered[currentQuestion.id];
  const currentExplanation = state.explanations[currentQuestion.id];
  const currentUserAnswer = state.answers[currentQuestion.id] || '';
  const isCurrentCorrect = currentUserAnswer.toLowerCase().trim() === currentQuestion.correct_answer.toLowerCase().trim();

  return (
    <Layout>
      <SEO
        title={quiz ? `${quiz.title} | QuizForge` : "Take Quiz | QuizForge"}
        description="Solve practice questions and view detailed explanations."
        robots="noindex, nofollow"
      />
      <div className="container mx-auto px-4 py-12 max-w-2xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Link to={quiz.document_id ? `/document/${quiz.document_id}` : '/dashboard'} className="text-sm text-muted-foreground hover:text-foreground">
            ← Exit Quiz
          </Link>

          {/* Timer for exam mode */}
          {quiz.mode === 'exam' && quiz.time_limit_minutes && (
            <QuizTimer
              totalMinutes={quiz.time_limit_minutes}
              onTimeUp={handleTimeUp}
              isPaused={state.submitted}
            />
          )}

          {/* Mode indicator */}
          <span className="text-sm text-muted-foreground">
            {isPracticeMode ? 'Practice Mode' : 'Exam Mode'}
          </span>
        </div>

        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
            <span>Question {state.currentIndex + 1} of {questions.length}</span>
            <span>{answeredCount} answered</span>
          </div>
          <div className="h-1 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-foreground transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Question */}
        <div className="border rounded-lg p-6 mb-6">
          <div className="text-xs text-muted-foreground mb-4">
            {currentQuestion.question_type === 'mcq' && 'Multiple Choice'}
            {currentQuestion.question_type === 'true_false' && 'True / False'}
            {currentQuestion.question_type === 'fill_blank' && 'Fill in the Blank'}
          </div>

          <h2 className="text-lg font-medium text-foreground mb-6">
            {currentQuestion.question_text}
          </h2>

          {/* Options */}
          {currentQuestion.options && currentQuestion.options.length > 0 ? (
            <div className="space-y-2">
              {currentQuestion.options.map((option, index) => {
                const letter = String.fromCharCode(65 + index);
                const isSelected = state.answers[currentQuestion.id] === option;
                const showResult = isPracticeMode && isCurrentAnswered;
                const isCorrectOption = option === currentQuestion.correct_answer;

                return (
                  <button
                    key={index}
                    onClick={() => !isCurrentAnswered && handleAnswer(currentQuestion.id, option)}
                    disabled={isCurrentAnswered}
                    className={`w-full text-left p-4 rounded border transition-colors ${showResult
                      ? isCorrectOption
                        ? 'border-success bg-success/5'
                        : isSelected
                          ? 'border-destructive bg-destructive/5'
                          : 'border-border'
                      : isSelected
                        ? 'border-foreground bg-muted'
                        : 'border-border hover:border-foreground/30'
                      }`}
                  >
                    <span className="font-medium mr-3">{letter}.</span>
                    {option}
                    {showResult && isCorrectOption && (
                      <span className="ml-2 text-success text-sm">✓ Correct</span>
                    )}
                    {showResult && isSelected && !isCorrectOption && (
                      <span className="ml-2 text-destructive text-sm">✗</span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <input
              type="text"
              value={state.answers[currentQuestion.id] || ''}
              onChange={(e) => handleAnswer(currentQuestion.id, e.target.value)}
              placeholder="Type your answer..."
              className="w-full p-4 rounded border bg-background focus:outline-none focus:ring-1 focus:ring-foreground"
              disabled={isCurrentAnswered}
            />
          )}

          {/* Practice mode explanation */}
          {isPracticeMode && (
            <QuestionExplanation
              mode="practice"
              explanation={currentExplanation as any}
              loading={state.loadingExplanation === currentQuestion.id}
              options={currentQuestion.options}
              userAnswer={currentUserAnswer}
              correctAnswer={currentQuestion.correct_answer}
              isCorrect={isCurrentCorrect}
            />
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={handlePrev}
            disabled={state.currentIndex === 0}
          >
            Previous
          </Button>

          <div className="flex gap-2">
            {/* Practice mode: Submit answer button */}
            {isPracticeMode && !isCurrentAnswered && state.answers[currentQuestion.id] && (
              <Button onClick={handlePracticeSubmitAnswer}>
                Check Answer
              </Button>
            )}

            {state.currentIndex < questions.length - 1 ? (
              <Button onClick={handleNext}>
                Next
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Submitting...
                  </>
                ) : (
                  'Submit Quiz'
                )}
              </Button>
            )}
          </div>
        </div>

        {/* Question Navigator */}
        <div className="mt-8 pt-8 border-t">
          <p className="text-sm text-muted-foreground mb-3">Jump to question</p>
          <div className="flex flex-wrap gap-2">
            {questions.map((q, index) => {
              const isAnswered = !!state.answers[q.id];
              const isCurrent = index === state.currentIndex;

              return (
                <button
                  key={q.id}
                  onClick={() => setState(prev => ({ ...prev, currentIndex: index }))}
                  className={`w-8 h-8 rounded text-sm transition-colors ${isCurrent
                    ? 'bg-foreground text-background'
                    : isAnswered
                      ? 'bg-muted text-foreground'
                      : 'border text-muted-foreground hover:border-foreground/30'
                    }`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Layout>
  );
}
