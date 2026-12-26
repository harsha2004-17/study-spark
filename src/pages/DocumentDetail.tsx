import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { Loader2, Download, Pencil, Check, X, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Document, DocumentChunk, KnowledgeUnit, Quiz, ExamType, Question } from '@/types/database';
import { EXAM_CONFIG } from '@/types/database';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { GenerationLogPanel, type GenerationLogEntry } from '@/components/quiz/GenerationLogPanel';
import { EngagingLoader } from '@/components/quiz/EngagingLoader';
import { QuizShareModal } from '@/components/quiz/QuizShareModal';
import { trackQuizGenerationStarted, trackQuizGenerated, trackQuizGenerationFailed, trackTiming, trackError } from '@/lib/analytics';
import { invokeEdgeFunction } from '@/lib/edgeClient';
import { normalizeError } from '@/lib/errorNormalizer';
import { notify } from '@/lib/notify';

export default function DocumentDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const [document, setDocument] = useState<Document | null>(null);
  const [chunks, setChunks] = useState<DocumentChunk[]>([]);
  const [chunkSearch, setChunkSearch] = useState('');
  const [knowledgeUnits, setKnowledgeUnits] = useState<KnowledgeUnit[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [reprocessing, setReprocessing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const genLogsFocusRef = useRef<HTMLDivElement | null>(null);

  // Quiz generation state
  const [preparationType, setPreparationType] = useState<'general' | 'competitive'>('general');
  const [examType, setExamType] = useState<ExamType>('general');
  const [quizMode, setQuizMode] = useState<'exam' | 'practice'>('practice');
  const [timeLimit, setTimeLimit] = useState(15);
  const [questionCount, setQuestionCount] = useState(10);
  const [questionTypes, setQuestionTypes] = useState<'mixed' | 'mcq' | 'true_false' | 'fill_blank'>('mixed');
  const [difficulty, setDifficulty] = useState<'mixed' | 'easy' | 'medium' | 'hard'>('mixed');
  const [selectedChunkIds, setSelectedChunkIds] = useState<string[]>([]);
  const [subject, setSubject] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [language, setLanguage] = useState('English');
  const [marks, setMarks] = useState(1);
  const [negativeMarks, setNegativeMarks] = useState(0);
  const [additionalInstructions, setAdditionalInstructions] = useState(() => {
    const navPrompt = (location.state as { customPrompt?: string } | null)?.customPrompt;
    if (navPrompt) return navPrompt;
    try {
      return id ? sessionStorage.getItem(`doc_prompt_${id}`) || '' : '';
    } catch {
      return '';
    }
  });
  const [generationNotice, setGenerationNotice] = useState<string | null>(null);
  const [genLogs, setGenLogs] = useState<GenerationLogEntry[]>([]);

  // Generated quiz preview / inline question editor
  const [inspectingQuizId, setInspectingQuizId] = useState<string | null>(null);
  const [inspectedQuestions, setInspectedQuestions] = useState<Question[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    question_text: string;
    correct_answer: string;
    explanation: string;
    difficulty: 'easy' | 'medium' | 'hard';
  } | null>(null);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [shareTarget, setShareTarget] = useState<{ id: string; title: string } | null>(null);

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
      const [docRes, kuRes, quizRes, chunksRes] = await Promise.all([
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
        supabase
          .from('document_chunks')
          .select('id, document_id, user_id, chunk_index, content, char_count, token_estimate, page_start, page_end, chunker_version, created_at')
          .eq('document_id', id)
          .order('chunk_index', { ascending: true }),
      ]);

      if (docRes.error) throw docRes.error;

      setDocument(docRes.data as Document);
      if (chunksRes?.data) setChunks(chunksRes.data as DocumentChunk[]);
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
      notify.error('Could not load document', error, 'document', 'DocumentDetail');
    } finally {
      setLoading(false);
    }
  };

  const handleReprocess = async () => {
    if (!document) return;

    setReprocessing(true);
    try {
      const fnName = chunks.length > 0 ? 'analyse-document' : 'process-document';
      try {
        await invokeEdgeFunction(fnName, { documentId: document.id }, { hint: 'document' });
        notify.success('Analysis complete', 'Key concepts and summary have been updated.');
      } catch (err) {
        notify.error('Could not analyze document', err, 'document', 'DocumentDetail');
      }

      await fetchDocument();
    } catch (error) {
      notify.error('Processing failed', error, 'document', 'DocumentDetail');
    } finally {
      setReprocessing(false);
    }
  };

  const handleDeleteDocument = async () => {
    if (!document) return;
    if (!window.confirm(`Delete "${document.title || document.filename}" and all its extracted chunks?`)) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('documents').delete().eq('id', document.id);
      if (error) throw error;
      notify.success('Document deleted');
      navigate('/dashboard');
    } catch (err) {
      notify.error('Could not delete document', err, 'document', 'DocumentDetail');
      setDeleting(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (!document || (knowledgeUnits.length === 0 && chunks.length === 0)) {
      toast({
        variant: 'destructive',
        title: 'Cannot generate quiz',
        description: 'Document has no extracted text or knowledge units yet.',
      });
      return;
    }

    const finalExamType = preparationType === 'competitive' ? examType : 'general';

    setGenerating(true);
    setIsSuccess(false);
    setGenLogs([]);
    setTimeout(() => {
      genLogsFocusRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);

    const appendLog = (level: GenerationLogEntry['level'], message: string) => {
      const now = new Date();
      const time = `${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
      setGenLogs((prev) => [...prev, { id: `${Date.now()}-${Math.random()}`, time, level, message }]);
    };

    trackQuizGenerationStarted(document.title || document.filename);
    const startTime = performance.now();

    appendLog('info', `Preparing "${document.title || document.filename}" (${selectedChunkIds.length > 0 ? `${selectedChunkIds.length} selected chunks` : `${chunks.length} chunks`})...`);
    appendLog('info', `Settings: ${questionCount} ${questionTypes} questions · ${difficulty} difficulty · ${language} · ${quizMode} mode.`);
    if (additionalInstructions.trim()) {
      appendLog('info', `Custom prompt: "${additionalInstructions.trim().slice(0, 90)}${additionalInstructions.trim().length > 90 ? '...' : ''}"`);
    }

    const t1 = setTimeout(() => appendLog('info', 'Analyzing key concepts and building questions...'), 900);
    const t2 = setTimeout(() => appendLog('info', 'Reviewing answer choices and checking duplicates...'), 2800);
    const t3 = setTimeout(() => appendLog('info', 'Still working — finalizing your question bank...'), 5500);

    try {
      setGenerationNotice('Preparing your study material and crafting questions...');
      const data = await invokeEdgeFunction<{
        quizId?: string;
        questionCount?: number;
        partial?: boolean;
        skippedCount?: number;
        fallbackMeta?: { fallbackUsed?: boolean };
      }>(
        'generate-quiz',
        {
          documentId: document.id,
          title: `Quiz: ${document.title || document.filename}`,
          questionCount,
          questionTypes,
          difficulty,
          selectedChunkIds: selectedChunkIds.length > 0 ? selectedChunkIds : undefined,
          subject: subject.trim() || undefined,
          topic: topicFilter.trim() || undefined,
          language,
          marks,
          negativeMarks,
          additionalInstructions: additionalInstructions.trim() || undefined,
          mode: quizMode,
          timeLimitMinutes: quizMode === 'exam' ? timeLimit : null,
          examType: finalExamType,
        },
        { hint: 'generation' }
      ).catch((err) => {
        const cleanMsg = normalizeError(err, 'generation').userMessage;
        appendLog('error', cleanMsg);
        trackError('quiz_generation_edge_failed', window.location.pathname, 'quiz_generation', err);
        throw err;
      });

      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);

      const quizId: string | null = data?.quizId || null;
      const fallbackUsed = Boolean(data?.fallbackMeta?.fallbackUsed);
      const savedCount = data?.questionCount ?? questionCount;
      const partialNote = data?.partial
        ? ` Saved ${savedCount} of ${questionCount} requested questions.`
        : '';

      if (fallbackUsed) {
        appendLog('info', 'Processing took a little longer, but your quiz is complete.');
        setGenerationNotice(`Your quiz is ready.${partialNote}`);
      } else if (data?.partial) {
        setGenerationNotice(`Partial generation completed:${partialNote}`);
      } else {
        setGenerationNotice(null);
      }

      appendLog('success', `Prepared ${savedCount} questions. Opening your quiz...`);

      const examLabel = finalExamType !== 'general' ? ` (${EXAM_CONFIG[finalExamType].name})` : '';
      notify.success(
        'Quiz generated',
        `Your ${quizMode === 'exam' ? 'timed exam' : 'practice quiz'}${examLabel} (${savedCount} questions) is ready.`
      );

      if (quizId) {
        trackQuizGenerated(quizId);
        const duration = performance.now() - startTime;
        trackTiming('Quiz Generation Time', duration, 'quiz_generation');
        setIsSuccess(true);
        setTimeout(() => { navigate(`/quiz/${quizId}`); }, 750);
      } else {
        trackQuizGenerationFailed('No quiz ID returned');
        setGenerating(false);
        fetchDocument();
      }
    } catch (error) {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      trackQuizGenerationFailed(normalizeError(error, 'generation').safeCode);
      trackError('quiz_generation_failed', window.location.pathname, 'quiz_generation', error);
      notify.error('Could not generate quiz', error, 'generation', 'DocumentDetail');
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
      <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        {/* Header */}
        <div className="mb-8">
          <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground mb-4 inline-block">
            ← Back to Dashboard
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-semibold text-foreground break-words">
                {document.filename}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Uploaded {new Date(document.created_at).toLocaleDateString()}
                {document.page_count && ` · ${document.page_count} pages`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={handleReprocess}
                disabled={reprocessing}
              >
                {reprocessing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  'Re-analyse'
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDeleteDocument}
                disabled={deleting}
                className="text-destructive hover:text-destructive"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </Button>
            </div>
          </div>
        </div>

        {/* Engaging Loader when analysing document */}
        {(reprocessing || document.status === 'processing') && (
          <div className="mb-8">
            <EngagingLoader
              mode="doc"
              title="Analyzing your document..."
              subtitle="Extracting key concepts, definitions, and structured knowledge units."
            />
          </div>
        )}

        {/* Status Banner */}
        {document.status === 'failed' && (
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
                    type="button"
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

          {/* Generation Parameters Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6 p-4 rounded-xl border bg-card">
            <div className="space-y-1.5">
              <Label htmlFor="gen-count">Number of Questions</Label>
              <select
                id="gen-count"
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                {[5, 10, 15, 20, 25, 30].map((n) => (
                  <option key={n} value={n}>{n} questions</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gen-types">Question Type</Label>
              <select
                id="gen-types"
                value={questionTypes}
                onChange={(e) => setQuestionTypes(e.target.value as typeof questionTypes)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="mixed">Mixed (MCQ, True/False, Fill-in)</option>
                <option value="mcq">Multiple Choice (MCQ Only)</option>
                <option value="true_false">True / False Only</option>
                <option value="fill_blank">Fill in the Blank Only</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gen-difficulty">Difficulty</Label>
              <select
                id="gen-difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="mixed">Mixed</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gen-subject">Subject (Optional)</Label>
              <Input
                id="gen-subject"
                placeholder="e.g., Computer Networks"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gen-topic">Focus Topic (Optional)</Label>
              <Input
                id="gen-topic"
                placeholder="e.g., TCP Congestion Control"
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gen-language">Language</Label>
              <select
                id="gen-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
                <option value="German">German</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gen-marks">Marks per Question</Label>
              <Input
                id="gen-marks"
                type="number"
                min={0.5}
                max={20}
                step={0.5}
                value={marks}
                onChange={(e) => setMarks(Math.max(0.5, Number(e.target.value) || 1))}
                className="h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gen-neg-marks">Negative Marks</Label>
              <Input
                id="gen-neg-marks"
                type="number"
                min={0}
                max={10}
                step={0.25}
                value={negativeMarks}
                onChange={(e) => setNegativeMarks(Math.max(0, Number(e.target.value) || 0))}
                className="h-9"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
              <Label htmlFor="gen-instructions">Additional Instructions (Optional)</Label>
              <Textarea
                id="gen-instructions"
                rows={2}
                placeholder="e.g., Focus on numerical problems and edge-case conceptual traps..."
                value={additionalInstructions}
                onChange={(e) => setAdditionalInstructions(e.target.value)}
              />
            </div>

            {chunks.length > 1 && (
              <div className="space-y-2 sm:col-span-2 lg:col-span-3 border-t pt-3">
                <div className="flex items-center justify-between">
                  <Label>Sections / Chunks ({selectedChunkIds.length === 0 ? 'Full Document' : `${selectedChunkIds.length} selected`})</Label>
                  {selectedChunkIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedChunkIds([])}
                      className="text-xs text-primary hover:underline"
                    >
                      Reset to Full Document
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {chunks.map((c) => {
                    const active = selectedChunkIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          setSelectedChunkIds((prev) =>
                            prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                          )
                        }
                        className={`text-xs px-2.5 py-1 rounded border transition-colors ${
                          active
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-background text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Chunk {c.chunk_index + 1}{c.page_start ? ` (p.${c.page_start})` : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {generationNotice && (
            <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
              {generationNotice}
            </div>
          )}

          {generating && !isSuccess && (
            <div className="mb-5">
              <EngagingLoader
                mode="quiz"
                title="Creating your quiz..."
                subtitle="Generating and validating questions from your study material."
              />
            </div>
          )}

          {genLogs.length > 0 && (
            <div ref={genLogsFocusRef} className="mb-5 scroll-mt-16">
              <GenerationLogPanel
                logs={genLogs}
                isRunning={generating && !isSuccess}
                isComplete={isSuccess}
                hasError={!generating && !isSuccess && genLogs.some((l) => l.level === 'error')}
              />
            </div>
          )}

          <Button
            onClick={handleGenerateQuiz}
            disabled={generating || (knowledgeUnits.length === 0 && chunks.length === 0) || (preparationType === 'competitive' && examType === 'general')}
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

        {document.summary && (
          <div className="mb-8 rounded-xl border bg-muted/30 p-4">
            <h2 className="text-sm font-semibold text-foreground mb-1">Executive Summary</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{document.summary}</p>
          </div>
        )}

        <Tabs defaultValue="knowledge" className="mb-12">
          <TabsList className="mb-4 w-full sm:w-auto grid grid-cols-3 sm:inline-flex h-auto">
            <TabsTrigger value="knowledge" className="text-xs sm:text-sm px-2 sm:px-3 py-2 truncate">
              Knowledge ({knowledgeUnits.length})
            </TabsTrigger>
            <TabsTrigger value="chunks" className="text-xs sm:text-sm px-2 sm:px-3 py-2 truncate">
              Chunks ({chunks.length})
            </TabsTrigger>
            <TabsTrigger value="quizzes" className="text-xs sm:text-sm px-2 sm:px-3 py-2 truncate">
              Quizzes ({quizzes.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="knowledge">
          {knowledgeUnits.length === 0 ? (
            <div className="text-center py-12 border rounded-lg">
              <p className="text-muted-foreground">
                {document.status === 'processing'
                  ? 'Analysing your document...'
                  : chunks.length > 0
                    ? 'No knowledge units extracted yet. Click Re-analyse or generate a quiz directly from your stored text chunks.'
                    : 'No knowledge extracted yet. Try re-analysing.'}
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
          </TabsContent>

          <TabsContent value="chunks">
            <div className="mb-4">
              <Input
                placeholder="Search extracted text chunks..."
                value={chunkSearch}
                onChange={(e) => setChunkSearch(e.target.value)}
              />
            </div>
            {chunks.length === 0 ? (
              <div className="text-center py-12 border rounded-lg text-muted-foreground">
                No text chunks stored for this legacy document.
              </div>
            ) : (
              <div className="space-y-3">
                {chunks
                  .filter((c) => !chunkSearch.trim() || c.content.toLowerCase().includes(chunkSearch.toLowerCase()))
                  .map((c) => (
                    <div key={c.id} className="border rounded-lg p-4 bg-card">
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                        <span>Chunk #{c.chunk_index + 1}{c.page_start ? ` · Page ${c.page_start}${c.page_end && c.page_end !== c.page_start ? `-${c.page_end}` : ''}` : ''}</span>
                        <span>{c.char_count} chars (~{c.token_estimate} tokens)</span>
                      </div>
                      <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{c.content}</p>
                    </div>
                  ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="quizzes">
            {quizzes.length === 0 ? (
              <div className="text-center py-12 border rounded-lg text-muted-foreground">
                No quizzes generated from this document yet.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="divide-y border rounded-lg">
                  {quizzes.map((quiz) => (
                    <div key={quiz.id} className="p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <Link to={`/quiz/${quiz.id}`} className="hover:underline">
                          <div className="font-medium text-foreground">{quiz.title}</div>
                          <div className="text-sm text-muted-foreground">
                            {quiz.question_count} questions · {quiz.mode === 'exam' ? `Timed (${quiz.time_limit_minutes || 15}m)` : 'Practice'}
                            {quiz.exam_type && quiz.exam_type !== 'general' && (
                              <span className="ml-2">· {EXAM_CONFIG[quiz.exam_type]?.name || quiz.exam_type}</span>
                            )}
                          </div>
                        </Link>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setShareTarget({ id: quiz.id, title: quiz.title })}
                            className="gap-1.5"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            Share
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              if (inspectingQuizId === quiz.id) {
                                setInspectingQuizId(null);
                                return;
                              }
                              setInspectingQuizId(quiz.id);
                              setLoadingQuestions(true);
                              const { data } = await supabase
                                .from('quiz_questions')
                                .select('order_index, question:questions(*)')
                                .eq('quiz_id', quiz.id)
                                .order('order_index', { ascending: true });
                              const list = (data || [])
                                .map((r) => (Array.isArray(r.question) ? r.question[0] : r.question))
                                .filter(Boolean) as unknown as Question[];
                              setInspectedQuestions(list);
                              setLoadingQuestions(false);
                            }}
                          >
                            {inspectingQuizId === quiz.id ? 'Hide Questions' : 'Preview & Edit'}
                          </Button>
                          <Link to={`/quiz/${quiz.id}`}>
                            <Button size="sm">Open Quiz</Button>
                          </Link>
                        </div>
                      </div>

                      {inspectingQuizId === quiz.id && (
                        <div className="border-t pt-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-muted-foreground">
                              {loadingQuestions ? 'Loading questions...' : `${inspectedQuestions.length} questions loaded`}
                            </span>
                            {inspectedQuestions.length > 0 && (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="gap-1.5 text-xs"
                                onClick={() => {
                                  const blob = new Blob([JSON.stringify(inspectedQuestions, null, 2)], { type: 'application/json' });
                                  const url = URL.createObjectURL(blob);
                                  const a = window.document.createElement('a');
                                  a.href = url;
                                  a.download = `${quiz.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.json`;
                                  a.click();
                                  URL.revokeObjectURL(url);
                                }}
                              >
                                <Download className="h-3.5 w-3.5" />
                                Export JSON
                              </Button>
                            )}
                          </div>

                          {inspectedQuestions.map((q, idx) => {
                            const isEditing = editingQuestionId === q.id && editDraft;
                            return (
                              <div key={q.id} className="rounded-lg border p-3 bg-muted/20 space-y-2">
                                {isEditing ? (
                                  <div className="space-y-2">
                                    <Input
                                      value={editDraft.question_text}
                                      onChange={(e) => setEditDraft({ ...editDraft, question_text: e.target.value })}
                                      placeholder="Question text"
                                    />
                                    <Input
                                      value={editDraft.correct_answer}
                                      onChange={(e) => setEditDraft({ ...editDraft, correct_answer: e.target.value })}
                                      placeholder="Correct answer"
                                    />
                                    <Textarea
                                      rows={2}
                                      value={editDraft.explanation}
                                      onChange={(e) => setEditDraft({ ...editDraft, explanation: e.target.value })}
                                      placeholder="Explanation"
                                    />
                                    <div className="flex items-center justify-between">
                                      <select
                                        value={editDraft.difficulty}
                                        onChange={(e) => setEditDraft({ ...editDraft, difficulty: e.target.value as 'easy' | 'medium' | 'hard' })}
                                        className="h-8 rounded border bg-background px-2 text-xs"
                                      >
                                        <option value="easy">easy</option>
                                        <option value="medium">medium</option>
                                        <option value="hard">hard</option>
                                      </select>
                                      <div className="flex gap-2">
                                        <Button
                                          type="button"
                                          size="sm"
                                          variant="ghost"
                                          onClick={() => {
                                            setEditingQuestionId(null);
                                            setEditDraft(null);
                                          }}
                                        >
                                          <X className="h-3.5 w-3.5 mr-1" /> Cancel
                                        </Button>
                                        <Button
                                          type="button"
                                          size="sm"
                                          disabled={savingQuestion}
                                          onClick={async () => {
                                            setSavingQuestion(true);
                                            const { error } = await supabase
                                              .from('questions')
                                              .update({
                                                question_text: editDraft.question_text,
                                                correct_answer: editDraft.correct_answer,
                                                explanation: editDraft.explanation,
                                                difficulty: editDraft.difficulty,
                                              })
                                              .eq('id', q.id);
                                            setSavingQuestion(false);
                                            if (error) {
                                              notify.error('Could not update question', error, 'quiz', 'DocumentDetail');
                                              return;
                                            }
                                            setInspectedQuestions((prev) =>
                                              prev.map((item) => (item.id === q.id ? { ...item, ...editDraft } : item))
                                            );
                                            setEditingQuestionId(null);
                                            setEditDraft(null);
                                            notify.success('Question updated');
                                          }}
                                        >
                                          <Check className="h-3.5 w-3.5 mr-1" /> Save
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="text-sm font-medium text-foreground">
                                        {idx + 1}. {q.question_text}
                                      </div>
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        className="h-7 px-2"
                                        onClick={() => {
                                          setEditingQuestionId(q.id);
                                          setEditDraft({
                                            question_text: q.question_text,
                                            correct_answer: q.correct_answer,
                                            explanation: q.explanation || '',
                                            difficulty: q.difficulty,
                                          });
                                        }}
                                      >
                                        <Pencil className="h-3.5 w-3.5" />
                                      </Button>
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                      <span className="uppercase">{q.question_type}</span> · {q.difficulty} · Answer:{' '}
                                      <span className="text-foreground font-medium">{q.correct_answer}</span>
                                    </div>
                                    {q.explanation && (
                                      <div className="text-xs text-muted-foreground">{q.explanation}</div>
                                    )}
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
      <QuizShareModal
        quizId={shareTarget?.id ?? null}
        quizTitle={shareTarget?.title ?? ''}
        open={Boolean(shareTarget)}
        onOpenChange={(open) => {
          if (!open) setShareTarget(null);
        }}
      />
    </Layout >
  );
}
