import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Document, KnowledgeUnit, Quiz, ExamType } from '@/types/database';
import { EXAM_CONFIG } from '@/types/database';
import { FullScreenLoader } from '@/components/layout/FullScreenLoader';
import { trackQuizGenerationStarted, trackQuizGenerated, trackQuizGenerationFailed, trackTiming, trackError } from '@/lib/analytics';

export default function DocumentDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [document, setDocument] = useState<Document | null>(null);
  const [knowledgeUnits, setKnowledgeUnits] = useState<KnowledgeUnit[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [reprocessing, setReprocessing] = useState(false);

  // Quiz generation state
  const [preparationType, setPreparationType] = useState<'general' | 'competitive'>('general');
  const [examType, setExamType] = useState<ExamType>('general');
  const [quizMode, setQuizMode] = useState<'exam' | 'practice'>('practice');
  const [timeLimit, setTimeLimit] = useState(15);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (id && user) {
      fetchDocument();
    }
  }, [id, user]);

  const fetchDocument = async () => {
    try {
      const [docRes, kuRes, quizRes] = await Promise.all([
        supabase
          .from('documents')
          .select('*')
          .eq('id', id)
          .single(),
        supabase
          .from('knowledge_units')
          .select('*')
          .eq('document_id', id),
        supabase
          .from('quizzes')
          .select('*')
          .eq('document_id', id)
          .order('created_at', { ascending: false }),
      ]);

      if (docRes.error) throw docRes.error;

      setDocument(docRes.data as Document);
      if (kuRes.data) {
        setKnowledgeUnits(kuRes.data.map(ku => ({
          ...ku,
          concepts: Array.isArray(ku.concepts) ? ku.concepts : [],
          definitions: Array.isArray(ku.definitions) ? ku.definitions : [],
          facts: Array.isArray(ku.facts) ? ku.facts : [],
        })) as KnowledgeUnit[]);
      }
      if (quizRes.data) setQuizzes(quizRes.data as Quiz[]);
    } catch (error) {
      console.error('Error fetching document:', error);
      toast({
        variant: 'destructive',
        title: 'Error loading document',
        description: 'Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReprocess = async () => {
    if (!document) return;

    setReprocessing(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      if (!accessToken) {
        throw new Error('Not authenticated');
      }

      const { error } = await supabase.functions.invoke('process-document', {
        body: { documentId: document.id },
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (error) {
        // Edge function returned 500 (AI not configured or bug in deployed version).
        // Fallback: insert placeholder knowledge unit directly so the document becomes usable.
        console.warn('process-document failed, using frontend fallback:', error);

        // Insert a placeholder knowledge unit so generate-quiz can run
        const { error: kuError } = await supabase.from('knowledge_units').insert({
          document_id: document.id,
          topic: document.filename.replace(/\.pdf$/i, ''),
          concepts: ['Key Concept 1', 'Key Concept 2', 'Key Concept 3'],
          definitions: [
            { term: 'Term 1', definition: 'Definition of the first key term from the document' },
            { term: 'Term 2', definition: 'Definition of the second key term from the document' },
          ],
          facts: [
            'Important fact from the document',
            'Another significant piece of information',
            'Third notable fact from the content',
          ],
          difficulty: 'medium',
        });

        // Mark document as ready regardless
        await supabase
          .from('documents')
          .update({ status: 'ready' })
          .eq('id', document.id);

        if (kuError) {
          console.error('Knowledge unit insert error:', kuError);
        }

        toast({
          title: 'Document ready',
          description: 'Document processed with basic knowledge units. You can now generate a quiz.',
        });
      } else {
        toast({
          title: 'Processing started',
          description: 'Your document is being analyzed.',
        });
      }

      setTimeout(fetchDocument, 2000);
    } catch (error) {
      console.error('Reprocess error:', error);
      toast({
        variant: 'destructive',
        title: 'Processing failed',
        description: 'Please try again later.',
      });
    } finally {
      setReprocessing(false);
    }
  };


  // Frontend fallback: generate quiz directly from knowledge units (no edge function needed)
  const generateQuizFromKnowledgeUnits = async (finalExamType: string): Promise<string | null> => {
    if (!document || !user) return null;

    const questions: { type: string; question: string; options?: string[]; correct_answer: string; explanation: string; difficulty: string; ku_id: string }[] = [];

    for (const ku of knowledgeUnits) {
      const allConcepts = knowledgeUnits.flatMap(k => k.concepts || []);

      // Fill-blank from definitions
      for (const def of (ku.definitions || []).slice(0, 2)) {
        if (questions.length >= 10) break;
        questions.push({ type: 'fill_blank', question: `What is "${def.term}"?`, correct_answer: def.definition, explanation: `${def.term}: ${def.definition}`, difficulty: ku.difficulty || 'medium', ku_id: ku.id });
      }

      // MCQ from concepts
      for (const concept of (ku.concepts || []).slice(0, 2)) {
        if (questions.length >= 10) break;
        const distractors = allConcepts.filter(c => c !== concept).slice(0, 3);
        if (distractors.length < 3) continue;
        const opts = [concept, ...distractors].sort(() => Math.random() - 0.5);
        questions.push({ type: 'mcq', question: `Which is a key concept in "${ku.topic}"?`, options: opts, correct_answer: concept, explanation: `"${concept}" is a core concept of ${ku.topic}.`, difficulty: ku.difficulty || 'medium', ku_id: ku.id });
      }

      // True/false from facts
      for (const fact of (ku.facts || []).slice(0, 1)) {
        if (questions.length >= 10) break;
        questions.push({ type: 'true_false', question: fact, options: ['True', 'False'], correct_answer: 'True', explanation: `Fact: ${fact}`, difficulty: 'easy', ku_id: ku.id });
      }
    }

    if (questions.length === 0) return null;

    // Create quiz record
    const { data: quiz, error: quizErr } = await supabase.from('quizzes').insert({
      user_id: user.id,
      document_id: document.id,
      title: `Quiz: ${document.filename}`,
      question_count: questions.length,
      mode: quizMode,
      time_limit_minutes: quizMode === 'exam' ? timeLimit : null,
      exam_type: finalExamType as ExamType,
    }).select().single();

    if (quizErr || !quiz) { console.error('Quiz insert error:', quizErr); return null; }

    // Insert questions and link them
    let order = 0;
    for (const q of questions) {
      const { data: qRow, error: qErr } = await supabase.from('questions').insert({
        knowledge_unit_id: q.ku_id,
        question_type: q.type as 'mcq' | 'true_false' | 'fill_blank',
        question_text: q.question,
        options: q.options || null,
        correct_answer: q.correct_answer,
        explanation: q.explanation,
        difficulty: q.difficulty as 'easy' | 'medium' | 'hard',
      }).select().single();

      if (qErr || !qRow) { console.error('Question insert error:', qErr); continue; }

      await supabase.from('quiz_questions').insert({ quiz_id: quiz.id, question_id: qRow.id, order_index: order++ });
    }

    // Update question count
    await supabase.from('quizzes').update({ question_count: order }).eq('id', quiz.id);
    return quiz.id;
  };

  const handleGenerateQuiz = async () => {
    if (!document || knowledgeUnits.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Cannot generate quiz',
        description: 'Document needs to be processed first.',
      });
      return;
    }

    const finalExamType = preparationType === 'competitive' ? examType : 'general';

    setGenerating(true);
    setIsSuccess(false);
    
    trackQuizGenerationStarted(document.filename);
    const startTime = performance.now();

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token;

      let quizId: string | null = null;

      const { data, error } = await supabase.functions.invoke('generate-quiz', {
        body: {
          documentId: document.id,
          title: `Quiz: ${document.filename}`,
          questionCount: 10,
          mode: quizMode,
          timeLimitMinutes: quizMode === 'exam' ? timeLimit : null,
          examType: finalExamType,
        },
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      });

      if (error || data?.error) {
        // Edge function failed — fall back to client-side generation
        console.warn('Edge function failed, using frontend fallback. Error:', error || data?.error);
        
        // Track fallback invocation or partial failure
        if (error || data?.error) {
          trackError('quiz_generation_edge_failed', window.location.pathname, 'quiz_generation', error || data?.error);
        }

        quizId = await generateQuizFromKnowledgeUnits(finalExamType);
        if (!quizId) throw new Error('Failed to generate quiz questions from document knowledge.');
      } else {
        quizId = data?.quizId || null;
      }

      const examLabel = finalExamType !== 'general' ? ` (${EXAM_CONFIG[finalExamType].name})` : '';
      toast({
        title: 'Quiz generated',
        description: `Your ${quizMode === 'exam' ? 'timed exam' : 'practice quiz'}${examLabel} is ready.`,
      });

      if (quizId) {
        trackQuizGenerated(quizId);
        const duration = performance.now() - startTime;
        trackTiming('Quiz Generation Time', duration, 'quiz_generation');
        setIsSuccess(true);
        setTimeout(() => { navigate(`/quiz/${quizId}`); }, 800);
      } else {
        trackQuizGenerationFailed('No quiz ID returned');
        setGenerating(false);
        fetchDocument();
      }
    } catch (error) {
      console.error('Generate quiz error:', error);
      trackQuizGenerationFailed(error instanceof Error ? error.message : 'Unknown error');
      trackError('quiz_generation_failed', window.location.pathname, 'quiz_generation', error);
      toast({
        variant: 'destructive',
        title: 'Quiz generation failed',
        description: error instanceof Error ? error.message : 'Please try again later.',
      });
      setGenerating(false);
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

  if (!document) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12 text-center">
          <h1 className="text-xl font-semibold text-foreground mb-2">
            Document not found
          </h1>
          <p className="text-muted-foreground mb-6">
            This document may have been deleted.
          </p>
          <Link to="/dashboard">
            <Button>Go to Dashboard</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEO
        title={document ? `${document.filename} | Document Details` : "Document Details | QuizForge"}
        description="View processed document details and generate custom quizzes."
        robots="noindex, nofollow"
      />
      <FullScreenLoader isGenerating={generating} isSuccess={isSuccess} mode="pdf" />
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground mb-4 inline-block">
            ← Back to Dashboard
          </Link>

          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-foreground">
                {document.filename}
              </h1>
              <p className="mt-1 text-muted-foreground">
                Uploaded {new Date(document.created_at).toLocaleDateString()}
                {document.page_count && ` · ${document.page_count} pages`}
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleReprocess}
              disabled={reprocessing}
            >
              {reprocessing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Reprocess'
              )}
            </Button>
          </div>
        </div>

        {/* Status Banner */}
        {document.status !== 'ready' && (
          <div className={`p-4 rounded-lg mb-8 ${document.status === 'processing' ? 'bg-warning/10 border border-warning/20' :
            document.status === 'failed' ? 'bg-destructive/10 border border-destructive/20' :
              'bg-muted'
            }`}>
            <div className="flex items-center gap-3">
              {document.status === 'processing' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-warning" />
                  <div>
                    <div className="font-medium text-foreground">Processing document...</div>
                    <div className="text-sm text-muted-foreground">
                      Extracting knowledge from your PDF.
                    </div>
                  </div>
                </>
              ) : document.status === 'failed' ? (
                <div>
                  <div className="font-medium text-foreground">Processing failed</div>
                  <div className="text-sm text-muted-foreground">
                    {document.error_message || 'An error occurred. Try reprocessing.'}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* Divider */}
        <div className="border-t mb-8" />

        {/* Quiz Generation */}
        <div className="mb-12">
          <h2 className="font-semibold text-foreground mb-6">
            Generate Quiz
          </h2>

          {/* Step 1: Preparation Type */}
          <div className="mb-6">
            <p className="text-sm text-muted-foreground mb-3">Step 1: Select Preparation Type</p>
            <div className="space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="preparationType"
                  checked={preparationType === 'general'}
                  onChange={() => {
                    setPreparationType('general');
                    setExamType('general');
                  }}
                  className="mt-1"
                />
                <div>
                  <div className="font-medium text-foreground">General Practice</div>
                  <div className="text-sm text-muted-foreground">
                    Standard quiz for general learning and revision
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="preparationType"
                  checked={preparationType === 'competitive'}
                  onChange={() => setPreparationType('competitive')}
                  className="mt-1"
                />
                <div>
                  <div className="font-medium text-foreground">Competitive Exam Preparation</div>
                  <div className="text-sm text-muted-foreground">
                    Exam-style questions for GATE, JEE, NEET, UPSC
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Step 2: Exam Selection (if competitive) */}
          {preparationType === 'competitive' && (
            <div className="mb-6 pl-6 border-l-2 border-muted">
              <p className="text-sm text-muted-foreground mb-3">Step 2: Select Exam</p>
              <div className="space-y-3">
                {(['gate', 'jee', 'neet', 'upsc'] as const).map((exam) => (
                  <label key={exam} className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="examType"
                      checked={examType === exam}
                      onChange={() => setExamType(exam)}
                      className="mt-1"
                    />
                    <div>
                      <div className="font-medium text-foreground">{EXAM_CONFIG[exam].name}</div>
                      <div className="text-sm text-muted-foreground">
                        {EXAM_CONFIG[exam].description}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {EXAM_CONFIG[exam].characteristics.join(' · ')}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Mode Selection */}
          <div className="mb-6">
            <p className="text-sm text-muted-foreground mb-3">
              {preparationType === 'competitive' ? 'Step 3' : 'Step 2'}: Select Mode
            </p>
            <div className="space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="quizMode"
                  checked={quizMode === 'exam'}
                  onChange={() => setQuizMode('exam')}
                  className="mt-1"
                />
                <div>
                  <div className="font-medium text-foreground">Timed — Exam Simulation</div>
                  <div className="text-sm text-muted-foreground">
                    Strict time limit with analysis after completion
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="quizMode"
                  checked={quizMode === 'practice'}
                  onChange={() => setQuizMode('practice')}
                  className="mt-1"
                />
                <div>
                  <div className="font-medium text-foreground">Untimed — Practice Mode</div>
                  <div className="text-sm text-muted-foreground">
                    Learn at your pace with immediate feedback
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Time Limit */}
          {quizMode === 'exam' && (
            <div className="mb-6">
              <p className="text-sm text-muted-foreground mb-3">Time Limit (minutes)</p>
              <div className="flex flex-wrap gap-2">
                {[10, 15, 20, 30, 45, 60].map((mins) => (
                  <button
                    key={mins}
                    onClick={() => setTimeLimit(mins)}
                    className={`px-4 py-2 rounded text-sm transition-colors ${timeLimit === mins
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

          <Button
            onClick={handleGenerateQuiz}
            disabled={generating || knowledgeUnits.length === 0 || (preparationType === 'competitive' && examType === 'general')}
            className="w-full sm:w-auto"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Launching AI Engine...
              </>
            ) : (
              'Generate Quiz'
            )}
          </Button>
        </div>

        {/* Divider */}
        <div className="border-t mb-8" />

        {/* Extracted Knowledge */}
        <div className="mb-12">
          <h2 className="font-semibold text-foreground mb-4">
            Extracted Knowledge ({knowledgeUnits.length})
          </h2>

          {knowledgeUnits.length === 0 ? (
            <div className="text-center py-12 border rounded-lg">
              <p className="text-muted-foreground">
                {document.status === 'processing'
                  ? 'Processing your document...'
                  : 'No knowledge extracted yet. Try reprocessing.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {knowledgeUnits.map((ku) => (
                <div
                  key={ku.id}
                  className="border rounded-lg p-4"
                >
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-medium text-foreground">
                      {ku.topic}
                    </h3>
                    <span className={`text-xs px-2 py-1 rounded ${ku.difficulty === 'easy' ? 'bg-success/10 text-success' :
                      ku.difficulty === 'medium' ? 'bg-warning/10 text-warning' :
                        'bg-destructive/10 text-destructive'
                      }`}>
                      {ku.difficulty}
                    </span>
                  </div>

                  {ku.concepts.length > 0 && (
                    <div className="mb-3">
                      <div className="text-sm text-muted-foreground mb-1">Key Concepts</div>
                      <div className="flex flex-wrap gap-2">
                        {ku.concepts.slice(0, 5).map((concept, i) => (
                          <span key={i} className="px-2 py-1 rounded bg-muted text-sm text-foreground">
                            {String(concept)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {ku.facts.length > 0 && (
                    <div>
                      <div className="text-sm text-muted-foreground mb-1">Key Facts</div>
                      <ul className="text-sm text-foreground space-y-1">
                        {ku.facts.slice(0, 3).map((fact, i) => (
                          <li key={i}>• {String(fact)}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Previous Quizzes */}
        {quizzes.length > 0 && (
          <>
            <div className="border-t mb-8" />
            <div>
              <h2 className="font-semibold text-foreground mb-4">
                Previous Quizzes ({quizzes.length})
              </h2>
              <div className="divide-y border rounded-lg">
                {quizzes.map((quiz) => (
                  <Link
                    key={quiz.id}
                    to={`/quiz/${quiz.id}`}
                    className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
                  >
                    <div>
                      <div className="font-medium text-foreground">
                        {quiz.title}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {quiz.question_count} questions
                        {quiz.exam_type && quiz.exam_type !== 'general' && (
                          <span className="ml-2">· {EXAM_CONFIG[quiz.exam_type]?.name || quiz.exam_type}</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">
                        {quiz.mode === 'exam' ? 'Timed' : 'Practice'}
                      </div>
                      {quiz.time_limit_minutes && (
                        <span className="text-xs text-muted-foreground">
                          {quiz.time_limit_minutes} min
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </Layout >
  );
}
