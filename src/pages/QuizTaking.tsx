import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Loader2, ShieldAlert, Maximize2, Monitor, ShieldCheck, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { invokeEdgeFunction } from '@/lib/edgeClient';
import { normalizeError } from '@/lib/errorNormalizer';
import { notify } from '@/lib/notify';
import { QuizTimer } from '@/components/quiz/QuizTimer';
import { QuestionExplanation } from '@/components/quiz/QuestionExplanation';
import { ExamResultsSummary } from '@/components/quiz/ExamResultsSummary';
import { ExamAnalysis } from '@/components/quiz/ExamAnalysis';
import { QuizShareCard } from '@/components/quiz/QuizShareCard';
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
  const [searchParams] = useSearchParams();
  const requestedAttemptId = searchParams.get('attemptId') || undefined;
  const shareToken = searchParams.get('shareToken') || undefined;
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resultsView, setResultsView] = useState<ResultsView>('summary');
  const [sources, setSources] = useState<{ url: string; domain: string; title?: string | null }[]>([]);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [deadlineAt, setDeadlineAt] = useState<string | null>(null);
  const [serverNow, setServerNow] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const revisionRef = useRef<number>(0);
  const startTimeRef = useRef<Date | null>(null);
  const fillBlankTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastFailedSaveRef = useRef<{ questionId: string; answer: string | undefined; isFlagged?: boolean } | null>(null);
  const [timeTaken, setTimeTaken] = useState<string>('');
  const [testEnvironment, setTestEnvironment] = useState<'normal' | 'proctored'>('normal');
  const [environmentConfirmed, setEnvironmentConfirmed] = useState<boolean>(Boolean(requestedAttemptId));
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [anomalies, setAnomalies] = useState<{ id: string; time: string; type: string; detail: string }[]>([]);
  const [showAnomalyLog, setShowAnomalyLog] = useState<boolean>(false);
  const [resultsHidden, setResultsHidden] = useState<boolean>(false);
  const questionEnteredAtRef = useRef<number>(Date.now());
  const questionTimeMapRef = useRef<Record<string, number>>({});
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

  const fetchQuiz = useCallback(async () => {
    if (!id || !user) return;
    setLoading(true);
    setFetchError(null);
    try {
      const payload = await invokeEdgeFunction<{
        quiz?: Quiz;
        questions?: Question[];
        attempt?: {
          id?: string;
          started_at: string;
          completed_at?: string | null;
          deadline_at?: string | null;
          server_now?: string | null;
          status?: string;
          current_index?: number;
          results_hidden?: boolean;
          feedback?: QuizFeedback | null;
        };
        sources?: { title: string; url: string; domain?: string }[];
        savedAnswers?: { question_id: string; answer: unknown; is_flagged?: boolean }[];
      }>(
        'start-quiz-attempt',
        {
          quizId: id,
          ...(requestedAttemptId ? { attemptId: requestedAttemptId } : {}),
          ...(shareToken ? { shareToken } : {}),
        },
        { hint: shareToken ? 'share' : 'quiz' }
      );

      if (!payload?.quiz || !Array.isArray(payload?.questions)) {
        setFetchError('Unable to load this quiz right now. Please try again.');
        return;
      }

      setQuiz(payload.quiz as Quiz);
      const loadedQuestions = payload.questions as Question[];
      setQuestions(loadedQuestions);

      if (payload.attempt?.id) {
        setAttemptId(payload.attempt.id);
        startTimeRef.current = new Date(payload.attempt.started_at);
        setDeadlineAt(payload.attempt.deadline_at ?? null);
        setServerNow(payload.attempt.server_now ?? null);
      }

      if (Array.isArray(payload.sources) && payload.sources.length > 0) {
        setSources(payload.sources);
      }

      const restoredAnswers: Record<string, string> = {};
      const restoredFlags: Record<string, boolean> = {};
      if (Array.isArray(payload.savedAnswers)) {
        for (const row of payload.savedAnswers) {
          if (row.answer !== null && row.answer !== undefined) {
            restoredAnswers[row.question_id] = String(row.answer);
          }
          if (row.is_flagged) {
            restoredFlags[row.question_id] = true;
          }
        }
      }

      // Restore practiceAnswered for questions that already have solutions returned by start-quiz-attempt
      const restoredPracticeAnswered: Record<string, boolean> = {};
      if (payload.quiz.mode === 'practice') {
        for (const q of loadedQuestions) {
          if (q.correct_answer && restoredAnswers[q.id]) {
            restoredPracticeAnswered[q.id] = true;
          }
        }
      }

      // If viewing a completed/graded attempt, transition directly to results view
      const isCompletedAttempt = payload.attempt?.status === 'graded' && (payload.attempt?.feedback || payload.attempt?.results_hidden);
      if (payload.attempt?.results_hidden) {
        setResultsHidden(true);
      }
      if (isCompletedAttempt && payload.attempt?.started_at && payload.attempt?.completed_at) {
        const diffMs = Math.max(
          0,
          new Date(payload.attempt.completed_at).getTime() - new Date(payload.attempt.started_at).getTime()
        );
        const mins = Math.floor(diffMs / 60000);
        const secs = Math.floor((diffMs % 60000) / 1000);
        setTimeTaken(`${mins}m ${secs}s`);
      }

      setFlagged(restoredFlags);
      setState((prev) => ({
        ...prev,
        currentIndex: payload.attempt?.current_index ?? 0,
        answers: restoredAnswers,
        practiceAnswered: restoredPracticeAnswered,
        submitted: Boolean(isCompletedAttempt),
        feedback: isCompletedAttempt ? (payload.attempt.feedback as QuizFeedback) : null,
      }));

      trackQuizOpened(payload.quiz.title);
    } catch (error) {
      const cleanMsg = normalizeError(error, shareToken ? 'share' : 'quiz').userMessage;
      setFetchError(cleanMsg);
      notify.error('Could not load quiz', error, shareToken ? 'share' : 'quiz', 'QuizTaking');
    } finally {
      setLoading(false);
    }
  }, [id, user, requestedAttemptId, shareToken]);

  useEffect(() => {
    if (id && user) {
      fetchQuiz();
      startTimeRef.current = new Date();
      try {
        const stored = sessionStorage.getItem(`quiz_sources_${id}`);
        if (stored) {
          setSources(JSON.parse(stored));
        }
      } catch { /* ignore */ }
    }
  }, [id, user, fetchQuiz]);

  useEffect(() => {
    return () => {
      if (fillBlankTimerRef.current) clearTimeout(fillBlankTimerRef.current);
    };
  }, []);

  const recordAnomaly = useCallback((type: string, detail: string) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setAnomalies((prev) => [{ id: `${Date.now()}-${Math.random()}`, time, type, detail }, ...prev]);
    toast({
      variant: 'destructive',
      title: `Proctor Alert: ${type}`,
      description: detail,
    });
  }, [toast]);

  // Proctored Fullscreen & Cross-Tab Anomaly Monitoring
  useEffect(() => {
    if (!environmentConfirmed || testEnvironment !== 'proctored' || state.submitted) return;

    const handleVisibility = () => {
      if (document.hidden) {
        recordAnomaly('Tab Switch', 'Switched away from the test tab.');
      }
    };
    const handleBlur = () => {
      recordAnomaly('Focus Lost', 'Window lost focus during proctored session.');
    };
    const handleFullscreenChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      if (!fs) {
        recordAnomaly('Fullscreen Exited', 'Exited fullscreen mode during proctored test.');
      }
    };
    const handleCopyOrPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      recordAnomaly('Clipboard Blocked', `Attempted ${e.type} action during proctored test.`);
    };
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      recordAnomaly('Context Menu Blocked', 'Right-click menu blocked in proctored mode.');
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('copy', handleCopyOrPaste);
    document.addEventListener('paste', handleCopyOrPaste);
    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('copy', handleCopyOrPaste);
      document.removeEventListener('paste', handleCopyOrPaste);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [environmentConfirmed, testEnvironment, state.submitted, recordAnomaly]);

  const handleStartEnvironment = async () => {
    if (testEnvironment === 'proctored') {
      try {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
          setIsFullscreen(true);
        }
      } catch {
        toast({
          title: 'Fullscreen blocked by browser',
          description: 'Proctoring & tab-switch monitoring are still active.',
        });
      }
    }
    startTimeRef.current = new Date();
    setEnvironmentConfirmed(true);
  };

  const fetchExplanation = async (question: Question, userAnswer: string) => {
    if (!quiz) return;

    setState(prev => ({ ...prev, loadingExplanation: question.id }));

    try {
      const data = await invokeEdgeFunction<{ explanation: unknown }>(
        'explain-question',
        {
          question_text: question.question_text,
          options: question.options || [],
          correct_answer: question.correct_answer,
          mode: quiz.mode,
        },
        { hint: 'quiz' }
      );

      setState(prev => ({
        ...prev,
        explanations: { ...prev.explanations, [question.id]: data.explanation },
        loadingExplanation: null,
      }));
    } catch {
      // Fall back quietly to stored question explanation below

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



  const persistAnswerToServer = useCallback(async (
    questionId: string,
    answer: string | undefined,
    isFlagged?: boolean,
    revealPracticeFeedback = false,
    overrideIndex?: number
  ) => {
    if (!attemptId) return null;
    setSaveStatus('saving');
    revisionRef.current += 1;
    const rev = revisionRef.current;
    try {
      const currentQId = questions[state.currentIndex]?.id;
      if (currentQId) {
        const elapsed = Math.max(0, Math.round((Date.now() - questionEnteredAtRef.current) / 1000));
        questionTimeMapRef.current[currentQId] = (questionTimeMapRef.current[currentQId] || 0) + elapsed;
        questionEnteredAtRef.current = Date.now();
      }
      const data = await invokeEdgeFunction<{ practiceFeedback?: unknown }>(
        'save-attempt-answer',
        {
          attemptId,
          questionId,
          answer,
          isFlagged,
          currentIndex: overrideIndex ?? state.currentIndex,
          clientRevision: rev,
          revealPracticeFeedback,
          timeSpentSeconds: questionTimeMapRef.current[questionId] ?? undefined,
        },
        { hint: 'quiz' }
      );

      lastFailedSaveRef.current = null;
      setSaveStatus('saved');
      return data?.practiceFeedback ?? null;
    } catch {
      setSaveStatus('error');
      lastFailedSaveRef.current = { questionId, answer, isFlagged };
      return null;
    }
  }, [attemptId, state.currentIndex]);

  const handleAnswer = (questionId: string, answer: string, debounceMs = 0) => {
    setState(prev => ({
      ...prev,
      answers: { ...prev.answers, [questionId]: answer },
    }));
    trackQuestionAnswered(questionId);
    if (fillBlankTimerRef.current) clearTimeout(fillBlankTimerRef.current);
    if (debounceMs > 0) {
      fillBlankTimerRef.current = setTimeout(() => {
        void persistAnswerToServer(questionId, answer, flagged[questionId]);
      }, debounceMs);
    } else {
      void persistAnswerToServer(questionId, answer, flagged[questionId]);
    }
  };

  const handleToggleFlag = (questionId: string) => {
    const nextFlag = !flagged[questionId];
    setFlagged(prev => ({ ...prev, [questionId]: nextFlag }));
    void persistAnswerToServer(questionId, state.answers[questionId], nextFlag);
  };

  const navigateToIndex = (nextIndex: number) => {
    setState(prev => ({ ...prev, currentIndex: nextIndex }));
    const targetQ = questions[nextIndex];
    if (targetQ) {
      void persistAnswerToServer(targetQ.id, state.answers[targetQ.id], flagged[targetQ.id], false, nextIndex);
    }
  };

  const handlePracticeSubmitAnswer = useCallback(async () => {
    const currentQuestion = questions[state.currentIndex];
    if (!currentQuestion || state.practiceAnswered[currentQuestion.id]) return;

    const userAnswer = state.answers[currentQuestion.id] || '';
    const serverFeedback = await persistAnswerToServer(
      currentQuestion.id,
      userAnswer,
      flagged[currentQuestion.id],
      true
    );

    let isCorrect = false;
    let resolvedQuestion = currentQuestion;

    if (serverFeedback) {
      isCorrect = Boolean(serverFeedback.isCorrect);
      resolvedQuestion = {
        ...currentQuestion,
        correct_answer: serverFeedback.correctAnswer || currentQuestion.correct_answer || '',
        explanation: serverFeedback.explanation ?? currentQuestion.explanation,
      };
      setQuestions((prev) =>
        prev.map((q) => (q.id === currentQuestion.id ? resolvedQuestion : q))
      );
    } else if (currentQuestion.correct_answer) {
      const cleanUser = userAnswer.toLowerCase().trim();
      const cleanCorrect = currentQuestion.correct_answer.toLowerCase().trim();
      isCorrect =
        currentQuestion.question_type === 'fill_blank'
          ? cleanUser === cleanCorrect || cleanCorrect.includes(cleanUser) || cleanUser.includes(cleanCorrect)
          : cleanUser === cleanCorrect;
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

    void fetchExplanation(resolvedQuestion, userAnswer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions, state.currentIndex, state.answers, state.practiceAnswered, flagged, persistAnswerToServer]);

  const handleNext = () => {
    if (state.currentIndex < questions.length - 1) {
      navigateToIndex(state.currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (state.currentIndex > 0) {
      navigateToIndex(state.currentIndex - 1);
    }
  };

  const handleSubmit = useCallback(async () => {
    if (!quiz || !user || !attemptId || submitting || state.submitted) return;

    setSubmitting(true);

    if (startTimeRef.current) {
      const endTime = new Date();
      const diffMs = endTime.getTime() - startTimeRef.current.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffSecs = Math.floor((diffMs % 60000) / 1000);
      setTimeTaken(`${diffMins}:${diffSecs.toString().padStart(2, '0')}`);
    }

    try {
      const submitData = await invokeEdgeFunction<{
        feedback?: QuizFeedback;
        resultsHidden?: boolean;
      }>(
        'submit-quiz-attempt',
        {
          attemptId,
          answers: state.answers,
        },
        { hint: 'quiz' }
      );

      if (!submitData?.feedback && !submitData?.resultsHidden) {
        throw new Error('Could not complete quiz submission.');
      }

      if (submitData.resultsHidden) {
        setResultsHidden(true);
        setState((prev) => ({
          ...prev,
          submitted: true,
          feedback: null,
        }));
        if (document.fullscreenElement && document.exitFullscreen) {
          void document.exitFullscreen().catch(() => {});
        }
        notify.success(
          'Quiz submitted',
          'Your answers have been recorded. Results are hidden by the quiz creator.'
        );
        return;
      }

      const rawFeedback = submitData.feedback as QuizFeedback;

      // Merge graded correct_answer and explanation into questions so ExamAnalysis has full data
      const feedbackByQ = new Map(
        rawFeedback.question_feedback.map((qf) => [qf.question_id, qf])
      );
      setQuestions((prev) =>
        prev.map((q) => {
          const match = feedbackByQ.get(q.id);
          if (!match) return q;
          return {
            ...q,
            correct_answer: match.correct_answer || q.correct_answer,
            explanation: match.explanation ?? q.explanation,
          };
        })
      );

      const finalScore = rawFeedback.score;
      const totalQ = rawFeedback.total;

      setState(prev => ({
        ...prev,
        submitted: true,
        feedback: rawFeedback,
      }));

      if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }

      setResultsView('summary');

      trackQuizSubmitted(quiz.id);
      trackQuizCompleted(quiz.id);

      const percentage = totalQ > 0 ? Math.round((finalScore / totalQ) * 100) : 0;
      trackQuizScore(quiz.title, finalScore, percentage, totalQ);

      rawFeedback.question_feedback.forEach(qf => {
        if (qf.correct) {
          trackCorrectAnswer(qf.question_id);
        } else {
          trackWrongAnswer(qf.question_id);
        }
      });

      toast({
        title: 'Quiz submitted',
        description: `You scored ${finalScore} out of ${totalQ}`,
      });
    } catch (error) {
      trackError('quiz_evaluation_failed', window.location.pathname, 'quiz_attempt', error);
      notify.error('Could not submit quiz', error, 'quiz', 'QuizTaking');
    } finally {
      setSubmitting(false);
    }
  }, [quiz, user, attemptId, submitting, state.submitted, state.answers, toast]);

  const handleSubmitRef = useRef(handleSubmit);
  handleSubmitRef.current = handleSubmit;

  const handleTimeUp = useCallback(() => {
    toast({
      variant: 'destructive',
      title: "Time's up!",
      description: 'Your quiz is being submitted automatically.',
    });
    void handleSubmitRef.current();
  }, [toast]);


  const handleQueueWrongAnswers = async () => {
    if (!user || !state.feedback) return;
    const wrongIds = state.feedback.question_feedback.filter((qf) => !qf.correct).map((qf) => qf.question_id);
    if (wrongIds.length === 0) {
      toast({ title: 'No missed questions to queue!' });
      return;
    }
    const rows = wrongIds.map((qid) => ({
      user_id: user.id,
      question_id: qid,
      next_review_at: new Date().toISOString(),
    }));
    const { error } = await supabase
      .from('spaced_repetition_cards')
      .upsert(rows, { onConflict: 'user_id,question_id' });
    if (error) {
      notify.error('Could not update review queue', error, 'review', 'QuizTaking');
      return;
    }
    notify.success('Added to Review Queue', `${wrongIds.length} missed question(s) queued for spaced repetition.`);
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

  if (fetchError) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12 text-center max-w-md">
          <h1 className="text-xl font-semibold text-foreground mb-2">Unable to load quiz</h1>
          <p className="text-muted-foreground mb-6">{fetchError}</p>
          <div className="flex justify-center gap-3">
            <Button onClick={() => void fetchQuiz()}>Retry</Button>
            <Link to="/dashboard">
              <Button variant="outline">Back to Dashboard</Button>
            </Link>
          </div>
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

  // Results Hidden View (Shared Quiz configured with show_results_after_submit = false)
  if (state.submitted && resultsHidden) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12 max-w-lg">
          <div className="rounded-2xl border bg-card p-8 text-center space-y-4">
            <Lock className="h-10 w-10 text-primary mx-auto" />
            <h1 className="font-display text-2xl font-semibold text-foreground">
              Attempt Submitted
            </h1>
            <p className="text-sm text-muted-foreground">
              Your responses for <strong>{quiz.title}</strong> have been saved. Detailed scores and answer keys are hidden by the quiz creator.
            </p>
            {timeTaken && (
              <p className="text-xs font-mono-tabular text-muted-foreground">
                Time taken: {timeTaken}
              </p>
            )}
            <div className="flex justify-center gap-3 pt-2">
              <Link to="/analytics">
                <Button variant="outline">Analytics</Button>
              </Link>
              <Link to="/dashboard">
                <Button>Dashboard</Button>
              </Link>
            </div>
          </div>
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
                  proctored={testEnvironment === 'proctored'}
                  anomaliesCount={anomalies.length}
                  onViewAnalysis={() => setResultsView('analysis')}
                />
                {testEnvironment === 'proctored' && (
                  <div className="max-w-2xl mx-auto mt-6 rounded-xl border p-4 bg-card flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm">
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      <span className="font-medium text-foreground">Proctored Session Integrity:</span>
                      <span className="text-muted-foreground">
                        {anomalies.length === 0 ? 'Clean (0 anomalies detected)' : `${anomalies.length} anomaly event(s) logged`}
                      </span>
                    </div>
                  </div>
                )}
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

    // Practice Mode: Shareable Result Card + Question Review
    return (
      <Layout>
        <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-8">
          <div className="space-y-4">
            <QuizShareCard
              quizTitle={quiz.title}
              score={feedback.score}
              total={feedback.total}
              percentage={percentage}
              timeTaken={timeTaken}
              mode="practice"
              proctored={testEnvironment === 'proctored'}
              anomaliesCount={anomalies.length}
            />

            <div className="max-w-xl mx-auto flex flex-col sm:flex-row flex-wrap justify-center gap-3">
              {feedback.question_feedback.some((qf) => !qf.correct) && (
                <Button variant="outline" onClick={handleQueueWrongAnswers} className="w-full sm:w-auto">
                  Add Missed to Review
                </Button>
              )}
              {quiz.document_id ? (
                <Link to={`/document/${quiz.document_id}`} className="w-full sm:w-auto">
                  <Button variant="outline" className="w-full sm:w-auto">Review Document</Button>
                </Link>
              ) : (
                <Link to="/topic-practice" className="w-full sm:w-auto">
                  <Button variant="outline" className="w-full sm:w-auto">Try Another Topic</Button>
                </Link>
              )}
              <Link to="/dashboard" className="w-full sm:w-auto">
                <Button className="w-full sm:w-auto">Back to Dashboard</Button>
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

  // Pre-Start Test Environment Selector
  if (!environmentConfirmed && !state.submitted) {
    return (
      <Layout>
        <SEO
          title={`${quiz.title} | Select Test Environment`}
          description="Choose your test environment before starting."
          robots="noindex, nofollow"
        />
        <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6">
          <div className="space-y-2 border-b pb-5">
            <div className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-primary font-semibold">
              PRE-TEST SETUP
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground">
              {quiz.title}
            </h1>
            <p className="text-sm text-muted-foreground">
              {questions.length} questions · {quiz.mode === 'exam' ? `Timed Exam (${quiz.time_limit_minutes || 15} min)` : 'Untimed Practice Mode'}
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-foreground">Select Test Environment</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setTestEnvironment('normal')}
                className={`text-left rounded-xl border p-5 space-y-2 transition-colors ${
                  testEnvironment === 'normal'
                    ? 'border-primary bg-primary/5 ring-1 ring-primary'
                    : 'border-border bg-card hover:border-foreground/30'
                }`}
              >
                <Monitor className="h-5 w-5 text-primary" />
                <div className="font-semibold text-foreground text-sm">Normal Browser Mode</div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Standard browser window with flexible navigation. Ideal for casual study and practice.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setTestEnvironment('proctored')}
                className={`text-left rounded-xl border p-5 space-y-2 transition-colors ${
                  testEnvironment === 'proctored'
                    ? 'border-primary bg-primary/5 ring-1 ring-primary'
                    : 'border-border bg-card hover:border-foreground/30'
                }`}
              >
                <ShieldAlert className="h-5 w-5 text-primary" />
                <div className="font-semibold text-foreground text-sm">Serious / Proctored Fullscreen</div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Enters fullscreen, monitors cross-tab & window switches, and logs copy/paste/exit anomalies.
                </p>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link to={quiz.document_id ? `/document/${quiz.document_id}` : '/dashboard'}>
              <Button variant="outline">Back</Button>
            </Link>
            <Button onClick={() => void handleStartEnvironment()} className="gap-2">
              Start {testEnvironment === 'proctored' ? 'Proctored Test' : 'Test'}
            </Button>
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
  const isCurrentCorrect =
    Boolean(currentQuestion.correct_answer) &&
    currentUserAnswer.toLowerCase().trim() === (currentQuestion.correct_answer || '').toLowerCase().trim();

  return (
    <Layout hideNavbar={testEnvironment === 'proctored'} hideFooter={testEnvironment === 'proctored'}>
      <SEO
        title={quiz ? `${quiz.title} | QuizForge` : "Take Quiz | QuizForge"}
        description="Solve practice questions and view detailed explanations."
        robots="noindex, nofollow"
      />
      <div className="w-full px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
        {/* Proctored Integrity Bar */}
        {testEnvironment === 'proctored' && (
          <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono-tabular">
                <ShieldAlert className="h-4 w-4 text-amber-500" />
                <span className="font-semibold text-foreground">PROCTORED FULLSCREEN</span>
                <span className={`px-2 py-0.5 rounded-full ${anomalies.length > 0 ? 'bg-destructive/20 text-destructive font-semibold' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'}`}>
                  Anomalies: {anomalies.length}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {!isFullscreen && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs gap-1"
                    onClick={() => void document.documentElement.requestFullscreen?.().catch(() => {})}
                  >
                    <Maximize2 className="h-3 w-3" /> Re-enter Fullscreen
                  </Button>
                )}
                {anomalies.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAnomalyLog((v) => !v)}
                    className="underline text-muted-foreground hover:text-foreground"
                  >
                    {showAnomalyLog ? 'Hide Log' : 'View Log'}
                  </button>
                )}
              </div>
            </div>
            {showAnomalyLog && anomalies.length > 0 && (
              <div className="border-t border-amber-500/20 pt-2 max-h-28 overflow-y-auto space-y-1 font-mono text-[11px] text-muted-foreground">
                {anomalies.map((a) => (
                  <div key={a.id}>
                    [{a.time}] <span className="text-foreground font-semibold">{a.type}</span> — {a.detail}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <Link to={quiz.document_id ? `/document/${quiz.document_id}` : '/dashboard'} className="text-sm text-muted-foreground hover:text-foreground">
            ← Exit Quiz
          </Link>

          <div className="flex items-center gap-3">
            {saveStatus !== 'idle' && (
              saveStatus === 'error' ? (
                <button
                  type="button"
                  onClick={() => {
                    const pending = lastFailedSaveRef.current;
                    if (pending) {
                      void persistAnswerToServer(pending.questionId, pending.answer, pending.isFlagged);
                    }
                  }}
                  className="text-[11px] font-mono-tabular px-2.5 py-0.5 rounded-full bg-destructive/15 text-destructive hover:bg-destructive/25 transition-colors"
                >
                  Save failed — Retry
                </button>
              ) : (
                <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                  {saveStatus === 'saving' ? 'Saving...' : 'Saved'}
                </span>
              )
            )}
            {quiz.mode === 'exam' && quiz.time_limit_minutes && (
              <QuizTimer
                totalMinutes={quiz.time_limit_minutes}
                deadlineAt={deadlineAt}
                serverNow={serverNow}
                onTimeUp={handleTimeUp}
                isPaused={state.submitted || !environmentConfirmed}
              />
            )}
            <span className="text-xs font-mono-tabular uppercase tracking-wider px-2.5 py-1 rounded-md bg-secondary text-foreground">
              {isPracticeMode ? 'Practice' : 'Exam'}
            </span>
          </div>
        </div>

        {/* Progress & Mobile-Friendly Question Palette */}
        <div className="mb-6 space-y-3">
          <div className="flex items-center justify-between text-xs sm:text-sm text-muted-foreground font-mono-tabular">
            <span>Question {state.currentIndex + 1} / {questions.length}</span>
            <span>{answeredCount} answered</span>
          </div>
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {questions.map((q, idx) => {
              const isCurrent = idx === state.currentIndex;
              const isAns = Boolean(state.answers[q.id]);
              const isFlg = Boolean(flagged[q.id]);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => navigateToIndex(idx)}
                  aria-label={`Jump to question ${idx + 1}`}
                  className={`h-8 min-w-[2rem] px-2 rounded-lg text-xs font-mono-tabular border transition-colors shrink-0 ${
                    isCurrent
                      ? 'border-primary bg-primary text-primary-foreground font-semibold'
                      : isFlg
                        ? 'border-warning bg-warning/15 text-foreground'
                        : isAns
                          ? 'border-primary/40 bg-primary/10 text-foreground'
                          : 'border-border bg-card text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {idx + 1}{isFlg ? '•' : ''}
                </button>
              );
            })}
          </div>
        </div>

        {/* Question */}
        <div className="border rounded-2xl p-4 sm:p-7 mb-6 bg-card shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <span className="text-xs font-mono-tabular uppercase tracking-wider text-muted-foreground">
              {currentQuestion.question_type === 'mcq' && 'Multiple Choice'}
              {currentQuestion.question_type === 'true_false' && 'True / False'}
              {currentQuestion.question_type === 'fill_blank' && 'Fill in the Blank'}
            </span>
            <button
              type="button"
              onClick={() => handleToggleFlag(currentQuestion.id)}
              className={`text-xs px-2.5 py-1 rounded-md border transition-colors ${
                flagged[currentQuestion.id]
                  ? 'border-warning bg-warning/15 text-foreground font-medium'
                  : 'border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              {flagged[currentQuestion.id] ? 'Flagged' : 'Flag for Review'}
            </button>
          </div>

          <h2 className="text-base sm:text-lg font-medium text-foreground mb-5 sm:mb-6 break-words">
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
              onChange={(e) => handleAnswer(currentQuestion.id, e.target.value, 400)}
              placeholder="Type your answer..."
              className="w-full p-4 rounded border bg-background focus:outline-none focus:ring-1 focus:ring-foreground"
              disabled={isCurrentAnswered}
            />
          )}

          {/* Practice mode explanation */}
          {isPracticeMode && (
            <QuestionExplanation
              mode="practice"
              explanation={currentExplanation as Record<string, unknown> | undefined}
              loading={state.loadingExplanation === currentQuestion.id}
              options={currentQuestion.options}
              userAnswer={currentUserAnswer}
              correctAnswer={currentQuestion.correct_answer}
              isCorrect={isCurrentCorrect}
            />
          )}
        </div>

        {/* Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="outline"
            onClick={handlePrev}
            disabled={state.currentIndex === 0}
          >
            Previous
          </Button>

          <div className="flex flex-wrap gap-2">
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
                  onClick={() => navigateToIndex(index)}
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
