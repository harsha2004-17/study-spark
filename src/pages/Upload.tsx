import { useCallback, useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDropzone, FileRejection } from 'react-dropzone';
import {
  FileText,
  Upload as UploadIcon,
  ClipboardPaste,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { SEO } from '@/components/SEO';
import {
  extractFromFile,
  buildPasteExtraction,
  checkDuplicateDocument,
  saveTextFirstDocument,
  normalizeDocumentText,
  countWords,
  computeSha256Hex,
  type ExtractionResult,
} from '@/lib/documentIngestion';
import { invokeEdgeFunction } from '@/lib/edgeClient';
import { normalizeError } from '@/lib/errorNormalizer';
import { notify } from '@/lib/notify';
import { GenerationLogPanel, type GenerationLogEntry } from '@/components/quiz/GenerationLogPanel';
import { EngagingLoader } from '@/components/quiz/EngagingLoader';

type IngestionStage = 'idle' | 'extracting' | 'preview' | 'saving';

export default function UploadPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [mode, setMode] = useState<'file' | 'paste'>('file');
  const [stage, setStage] = useState<IngestionStage>('idle');
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [extraction, setExtraction] = useState<ExtractionResult | null>(null);
  const [duplicateDoc, setDuplicateDoc] = useState<{ id: string; title: string } | null>(null);
  const [extractionError, setExtractionError] = useState<string | null>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [genLogs, setGenLogs] = useState<GenerationLogEntry[]>([]);
  const [generatingDirect, setGeneratingDirect] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const processingFocusRef = useRef<HTMLDivElement | null>(null);
  const genLogsFocusRef = useRef<HTMLDivElement | null>(null);

  // Paste mode fields
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (stage === 'extracting' || stage === 'preview') {
      processingFocusRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [stage]);

  useEffect(() => {
    if (generatingDirect && genLogs.length === 1) {
      genLogsFocusRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [generatingDirect, genLogs.length]);

  const handleExtractionReady = async (result: ExtractionResult) => {
    setExtraction(result);
    setStage('preview');
    if (user) {
      const dup = await checkDuplicateDocument(user.id, result.contentHash);
      setDuplicateDoc(dup);
    }
  };

  const onDrop = useCallback(
    async (acceptedFiles: File[], fileRejections: FileRejection[]) => {
      if (!user) return;

      if (fileRejections.length > 0) {
        for (const rej of fileRejections) {
          const code = rej.errors[0]?.code;
          toast({
            variant: 'destructive',
            title: code === 'file-too-large' ? 'File too large' : 'Unsupported file',
            description:
              code === 'file-too-large'
                ? `${rej.file.name} exceeds the 25 MB limit.`
                : `${rej.file.name} is not a supported format (PDF, DOCX, PPTX, XLSX, TXT, MD, PNG, JPG, WEBP).`,
          });
        }
      }

      const file = acceptedFiles[0];
      if (!file) return;

      await runFileExtraction(file);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, toast]
  );

  const runFileExtraction = async (file: File) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLastFile(file);
    setExtractionError(null);
    setStage('extracting');
    setProgress(5);
    setProgressLabel('Validating file...');
    setDuplicateDoc(null);

    try {
      const result = await extractFromFile(
        file,
        (pct, label) => {
          setProgress(pct);
          setProgressLabel(label);
        },
        controller.signal
      );
      await handleExtractionReady(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not extract text from file.';
      setStage('idle');
      if (msg !== 'Extraction cancelled.') {
        const cleanMsg = normalizeError(err, 'upload').userMessage;
        setExtractionError(cleanMsg);
        notify.error('Could not read file', cleanMsg, 'upload', 'Upload');
      } else {
        toast({ title: 'Extraction cancelled' });
      }
    }
  };

  const handleCancelExtraction = () => {
    abortControllerRef.current?.abort();
    setStage('idle');
    setProgress(0);
    setProgressLabel('');
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    maxSize: 25 * 1024 * 1024,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'text/plain': ['.txt'],
      'text/markdown': ['.md', '.markdown'],
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/webp': ['.webp'],
    },
  });

  const handlePreparePaste = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const result = await buildPasteExtraction(pasteTitle, pasteText);
      await handleExtractionReady(result);
    } catch (err) {
      notify.error('Invalid study notes', err, 'upload', 'Upload');
    }
  };

  const handleEditedTextChange = async (nextRaw: string) => {
    if (!extraction) return;
    const normalized = normalizeDocumentText(nextRaw);
    const hash = await computeSha256Hex(normalized);

    // Preserve [Page N] markers if still present in edited text
    const pageMatches = [...normalized.matchAll(/\[Page\s+(\d+)\]\s*\n([\s\S]*?)(?=\n\[Page\s+\d+\]|$)/g)];
    const parsedPages =
      pageMatches.length > 0
        ? pageMatches.map((m) => ({
            pageNumber: Math.max(1, Number(m[1]) || 1),
            text: m[2].trim(),
          }))
        : [{ pageNumber: 1, text: normalized }];

    setExtraction({
      ...extraction,
      contentText: normalized,
      charCount: normalized.length,
      wordCount: countWords(normalized),
      contentHash: hash,
      pages: parsedPages,
    });
    if (user) {
      const dup = await checkDuplicateDocument(user.id, hash);
      setDuplicateDoc(dup);
    }
  };

  const handleSave = async () => {
    if (!extraction || !user) return;
    if (extraction.contentText.trim().length < 20) {
      toast({
        variant: 'destructive',
        title: 'Text too short',
        description: 'Please provide at least 20 characters of text before saving.',
      });
      return;
    }

    setStage('saving');
    try {
      const { documentId } = await saveTextFirstDocument(extraction);
      if (customPrompt.trim()) {
        try {
          sessionStorage.setItem(`doc_prompt_${documentId}`, customPrompt.trim());
        } catch {
          // ignore storage errors
        }
      }
      toast({
        title: 'Document saved',
        description: 'Text stored cleanly in your library. Knowledge analysis started.',
      });
      navigate(`/document/${documentId}`, {
        state: customPrompt.trim() ? { customPrompt: customPrompt.trim() } : undefined,
      });
    } catch (err) {
      setStage('preview');
      notify.error('Could not save document', err, 'upload', 'Upload');
    }
  };

  const handleSaveAndGenerateQuiz = async () => {
    if (!extraction || !user) return;
    if (extraction.contentText.trim().length < 20) {
      toast({
        variant: 'destructive',
        title: 'Text too short',
        description: 'Please provide at least 20 characters of text before generating.',
      });
      return;
    }

    const appendLog = (level: GenerationLogEntry['level'], message: string) => {
      const now = new Date();
      const time = `${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
      setGenLogs((prev) => [...prev, { id: `${Date.now()}-${Math.random()}`, time, level, message }]);
    };

    setStage('saving');
    setGeneratingDirect(true);
    setGenLogs([]);
    appendLog('info', `Saving "${extraction.title}" and preparing study notes...`);

    try {
      const { documentId } = await saveTextFirstDocument(extraction);
      appendLog('success', `Document saved (${extraction.wordCount} words). Preparing quiz generator...`);

      if (customPrompt.trim()) {
        appendLog('info', `Applying custom instructions: "${customPrompt.trim().slice(0, 80)}${customPrompt.trim().length > 80 ? '...' : ''}"`);
      }

      appendLog('info', 'Analyzing key concepts and drafting questions...');
      const t1 = setTimeout(() => appendLog('info', 'Reviewing options and verifying answer quality...'), 1800);
      const t2 = setTimeout(() => appendLog('info', 'Finalizing difficulty balance and metadata...'), 4200);

      const data = await invokeEdgeFunction<{
        quizId: string;
        questionCount?: number;
        fallbackMeta?: { fallbackUsed?: boolean };
      }>(
        'generate-quiz',
        {
          documentId,
          title: `Quiz: ${extraction.title}`,
          questionCount: 10,
          questionTypes: 'mixed',
          difficulty: 'mixed',
          additionalInstructions: customPrompt.trim() || undefined,
          mode: 'practice',
          examType: 'general',
        },
        { hint: 'generation' }
      ).catch((err) => {
        clearTimeout(t1);
        clearTimeout(t2);
        const cleanMsg = normalizeError(err, 'generation').userMessage;
        appendLog('error', cleanMsg);
        throw err;
      });

      clearTimeout(t1);
      clearTimeout(t2);

      if (data?.fallbackMeta?.fallbackUsed) {
        appendLog('info', 'Processing took an extra moment, and your quiz is ready.');
      }

      appendLog('success', `Prepared ${data?.questionCount ?? 10} questions. Opening your quiz...`);
      notify.success('Quiz ready!', `${data?.questionCount ?? 10} questions created from your uploaded document.`);

      setTimeout(() => {
        navigate(`/quiz/${data.quizId}`);
      }, 650);
    } catch (err) {
      setGeneratingDirect(false);
      setStage('preview');
      notify.error('Could not create quiz', err, 'generation', 'Upload');
    }
  };

  const handleReset = () => {
    setStage('idle');
    setExtraction(null);
    setDuplicateDoc(null);
    setProgress(0);
    setProgressLabel('');
  };

  return (
    <Layout>
      <SEO
        title="Import Study Material | QuizForge"
        description="Extract text from PDFs, notes, or images directly in your browser without storing bulky files."
        robots="noindex, nofollow"
      />

      <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground mb-3">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Zero-Storage Text-First Ingestion
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Import Study Material
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            We extract and index only the clean text in your database—no raw PDF files are stored in cloud buckets.
          </p>
        </div>

        {/* Mode Switcher */}
        {stage === 'idle' && (
          <div className="flex flex-wrap gap-2 mb-6">
            <Button
              type="button"
              variant={mode === 'file' ? 'default' : 'outline'}
              onClick={() => setMode('file')}
              className="gap-2 flex-1 sm:flex-initial"
            >
              <UploadIcon className="h-4 w-4" />
              Upload File
            </Button>
            <Button
              type="button"
              variant={mode === 'paste' ? 'default' : 'outline'}
              onClick={() => setMode('paste')}
              className="gap-2 flex-1 sm:flex-initial"
            >
              <ClipboardPaste className="h-4 w-4" />
              Paste Notes
            </Button>
          </div>
        )}

        {/* Stage: Idle - File Dropzone */}
        {stage === 'idle' && mode === 'file' && (
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-2xl p-6 sm:p-14 text-center cursor-pointer transition-colors ${
              isDragActive
                ? 'border-primary bg-primary/5'
                : 'border-border hover:border-primary/50 hover:bg-muted/30'
            }`}
          >
            <input {...getInputProps()} />
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4">
              <FileText className="h-7 w-7" />
            </div>
            <p className="text-base font-medium text-foreground">
              {isDragActive ? 'Drop your file here' : 'Drag & drop a file, or click to browse'}
            </p>
            <p className="mt-2 text-xs text-muted-foreground max-w-md mx-auto">
              Supports PDF, DOCX, PPTX, XLSX (up to 25 MB), TXT, Markdown, or PNG/JPG/WEBP images (scanned PDFs & images use transient OCR).
            </p>
          </div>
        )}

        {stage === 'idle' && mode === 'file' && extractionError && (
          <div className="mt-4 rounded-xl border border-destructive/40 bg-destructive/5 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-destructive">{extractionError}</div>
            {lastFile && (
              <Button type="button" size="sm" variant="outline" onClick={() => void runFileExtraction(lastFile)}>
                Retry Extraction
              </Button>
            )}
          </div>
        )}

        {/* Stage: Idle - Paste Notes */}
        {stage === 'idle' && mode === 'paste' && (
          <form onSubmit={handlePreparePaste} className="space-y-4 border rounded-2xl p-6 bg-card">
            <div className="space-y-2">
              <Label htmlFor="paste-title">Document Title</Label>
              <Input
                id="paste-title"
                placeholder="e.g., Operating Systems - Deadlocks & Scheduling"
                value={pasteTitle}
                onChange={(e) => setPasteTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="paste-text">Study Notes / Syllabus Text</Label>
              <Textarea
                id="paste-text"
                rows={10}
                placeholder="Paste your lecture notes, textbook excerpts, or syllabus topics here..."
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full sm:w-auto">
              Preview & Chunk Text
            </Button>
          </form>
        )}

        {/* Stage: Extracting */}
        {stage === 'extracting' && (
          <div ref={processingFocusRef} tabIndex={-1} className="space-y-4 outline-none scroll-mt-16">
            <EngagingLoader
              mode="doc"
              title={progressLabel || 'Analyzing & extracting document...'}
              subtitle="Zero-storage browser extraction — your raw file never leaves your device."
              progress={progress}
            />
            <div className="flex justify-center">
              <Button type="button" variant="outline" size="sm" onClick={handleCancelExtraction}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Stage: Preview & Edit before Save */}
        {(stage === 'preview' || stage === 'saving') && extraction && (
          <div ref={processingFocusRef} tabIndex={-1} className="space-y-6 border rounded-2xl p-4 sm:p-6 bg-card outline-none scroll-mt-16">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  Preview Extracted Text
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Format: <span className="uppercase font-medium">{extraction.sourceFormat}</span>
                  {extraction.pageCount ? ` · ${extraction.pageCount} pages` : ''}
                  {` · ${extraction.wordCount.toLocaleString()} words · ${extraction.charCount.toLocaleString()} chars`}
                  {extraction.usedOcr ? ' · OCR used' : ''}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleReset}
                disabled={stage === 'saving'}
                className="text-muted-foreground hover:text-destructive gap-1.5"
              >
                <Trash2 className="h-4 w-4" />
                Discard
              </Button>
            </div>

            {extraction.warnings.length > 0 && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-300 space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4" />
                  Extraction Warnings
                </div>
                {extraction.warnings.map((w, i) => (
                  <p key={i}>• {w}</p>
                ))}
              </div>
            )}

            {duplicateDoc && (
              <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3.5 text-xs text-blue-700 dark:text-blue-300 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-semibold">Duplicate detected:</span> You already saved identical text as{' '}
                  <span className="underline">{duplicateDoc.title}</span>.
                </div>
                <Link to={`/document/${duplicateDoc.id}`}>
                  <Button size="sm" variant="outline" className="h-7 text-xs gap-1">
                    Open Existing <ExternalLink className="h-3 w-3" />
                  </Button>
                </Link>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="doc-title">Document Title</Label>
              <Input
                id="doc-title"
                value={extraction.title}
                onChange={(e) => setExtraction({ ...extraction, title: e.target.value })}
                disabled={stage === 'saving'}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="doc-text">Extracted Content (editable before saving)</Label>
              <Textarea
                id="doc-text"
                rows={12}
                value={extraction.contentText}
                onChange={(e) => handleEditedTextChange(e.target.value)}
                disabled={stage === 'saving'}
                className="font-mono text-xs leading-relaxed"
              />
            </div>

            {/* Custom AI Question Prompt */}
            <div className="space-y-2.5 rounded-xl border bg-muted/20 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="custom-ai-prompt" className="text-sm font-semibold">
                  Custom Question Prompt (Optional)
                </Label>
                <span className="text-[11px] text-muted-foreground">
                  Tell AI what topics, question types, or focus areas to target
                </span>
              </div>
              <Textarea
                id="custom-ai-prompt"
                rows={3}
                placeholder="e.g., Focus on Chapter 2 deadlock algorithms, create conceptual MCQs and 2 numerical problems with detailed step-by-step explanations..."
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                disabled={stage === 'saving'}
              />
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Focus on conceptual MCQs & exam traps',
                  'Include numerical & problem-solving questions',
                  'Test key definitions and core formulas',
                  'Focus on real-world applications & case studies',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={stage === 'saving'}
                    onClick={() => setCustomPrompt((prev) => (prev ? `${prev.trim()} ${preset}.` : preset))}
                    className="text-[11px] px-2.5 py-1 rounded-full border bg-background text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            {generatingDirect && (
              <EngagingLoader
                mode="quiz"
                title="Creating your custom quiz..."
                subtitle="Analyzing extracted text chunks and building smart questions."
              />
            )}

            {genLogs.length > 0 && (
              <div ref={genLogsFocusRef} className="scroll-mt-16">
                <GenerationLogPanel
                  logs={genLogs}
                  isRunning={generatingDirect}
                  isComplete={!generatingDirect && genLogs.some((l) => l.level === 'success')}
                  hasError={!generatingDirect && genLogs.some((l) => l.level === 'error')}
                />
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={handleReset} disabled={stage === 'saving'} className="w-full sm:w-auto">
                Cancel
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleSave}
                disabled={stage === 'saving' || Boolean(duplicateDoc)}
                className="gap-2"
              >
                {stage === 'saving' && !generatingDirect ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Text & Analyse'
                )}
              </Button>
              <Button
                type="button"
                onClick={handleSaveAndGenerateQuiz}
                disabled={stage === 'saving' || Boolean(duplicateDoc)}
                className="gap-2"
              >
                {generatingDirect ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating Quiz...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Save & Generate Quiz Now
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
