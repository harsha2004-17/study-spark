import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, Sparkles, BookOpen, AlertTriangle, FileUp, ArrowRight, Globe, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { invokeEdgeFunction } from '@/lib/edgeClient';
import { normalizeError } from '@/lib/errorNormalizer';
import { notify } from '@/lib/notify';
import { FullScreenLoader } from '@/components/layout/FullScreenLoader';
import { trackTopicPracticeStarted, trackTopicScrapingStarted, trackTopicScrapingCompleted, trackTopicQuizGenerated, trackTopicScrapingFailed, trackSearch, trackTiming, trackError } from '@/lib/analytics';

type Difficulty = 'easy' | 'medium' | 'hard';
type QuestionCountOption = 5 | 10 | 15;

export default function TopicPractice() {
    const { user, loading: authLoading } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { toast } = useToast();

    const [topic, setTopic] = useState(() => searchParams.get('topic') || '');
    const [difficulty, setDifficulty] = useState<Difficulty>('medium');
    const [questionCount, setQuestionCount] = useState<QuestionCountOption>(10);
    const [quizMode, setQuizMode] = useState<'exam' | 'practice'>('practice');
    const [timeLimit, setTimeLimit] = useState(15);
    const [generating, setGenerating] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [checkingStatus, setCheckingStatus] = useState(() => import.meta.env.VITE_TOPIC_PRACTICE_ENABLED !== 'true');
    const [topicPracticeEnabled, setTopicPracticeEnabled] = useState(() => import.meta.env.VITE_TOPIC_PRACTICE_ENABLED === 'true');

    useEffect(() => {
        if (!authLoading && !user) {
            navigate('/auth');
        }
    }, [user, authLoading, navigate]);

    useEffect(() => {
        if (import.meta.env.VITE_TOPIC_PRACTICE_ENABLED === 'true') {
            setTopicPracticeEnabled(true);
            setCheckingStatus(false);
            return;
        }

        let cancelled = false;
        const checkConfig = async () => {
            try {
                const { data, error } = await supabase.functions.invoke('generate-topic-quiz', {
                    body: { action: 'status' },
                });
                if (!cancelled) {
                    setTopicPracticeEnabled(!error && Boolean(data?.configured));
                }
            } catch {
                if (!cancelled) {
                    setTopicPracticeEnabled(false);
                }
            } finally {
                if (!cancelled) {
                    setCheckingStatus(false);
                }
            }
        };

        void checkConfig();
        return () => {
            cancelled = true;
        };
    }, []);

    const handleGenerate = async () => {
        if (!user) return;
        if (!topic.trim()) {
            toast({
                variant: 'destructive',
                title: 'Topic required',
                description: 'Please enter a topic to generate a quiz.',
            });
            return;
        }

        setGenerating(true);
        setIsSuccess(false);

        trackTopicPracticeStarted(topic.trim());
        trackTopicScrapingStarted(topic.trim());
        trackSearch(topic.trim(), difficulty);
        const startTime = performance.now();

        try {
            const data = await invokeEdgeFunction<{ quizId?: string; sources?: unknown[] }>(
                'generate-topic-quiz',
                {
                    topic: topic.trim(),
                    difficulty,
                    questionCount,
                    mode: quizMode,
                    timeLimitMinutes: quizMode === 'exam' ? timeLimit : null,
                },
                { hint: 'generation' }
            );

            if (!data?.quizId) {
                throw new Error('We could not open your generated quiz. Please try again.');
            }

            trackTopicScrapingCompleted(topic.trim());
            trackTopicQuizGenerated(data.quizId);

            const duration = performance.now() - startTime;
            trackTiming('Topic Scraping Time', duration, 'topic_practice');

            notify.success('Quiz ready!', `Your ${questionCount}-question quiz on "${topic.trim()}" is ready.`);

            if (data.sources && data.sources.length > 0) {
                sessionStorage.setItem(
                    `quiz_sources_${data.quizId}`,
                    JSON.stringify(data.sources)
                );
            }

            setIsSuccess(true);
            setTimeout(() => {
                navigate(`/quiz/${data.quizId}`);
            }, 800);
        } catch (error: unknown) {
            trackTopicScrapingFailed(topic.trim());
            const normalized = normalizeError(error, 'generation');
            trackError(normalized.safeCode, window.location.pathname, 'topic_practice', normalized.userMessage);
            notify.error('Could not generate quiz', error, 'generation', 'TopicPractice');
            setGenerating(false);
        }
    };

    if (authLoading || checkingStatus) {
        return (
            <Layout>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
            </Layout>
        );
    }

    if (!topicPracticeEnabled) {
        return (
            <Layout>
                <SEO
                    title="Smart Topic Practice (Coming Soon) | QuizForge"
                    description="Enter any topic and get an AI-generated quiz from trusted educational sources — coming soon to QuizForge."
                    robots="noindex, nofollow"
                />
                <div className="w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 max-w-4xl">
                    <div className="border-b pb-6 space-y-3">
                        <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-mono-tabular uppercase tracking-wider text-primary font-semibold">
                            <Sparkles className="h-3.5 w-3.5" />
                            Coming Soon
                        </div>
                        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-foreground">
                            Smart Topic Practice
                        </h1>
                        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                            Live web-search-grounded topic quizzes from trusted educational sources are coming soon. Once live search indexing is enabled, you will be able to enter any topic and generate source-cited quizzes instantly.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="rounded-xl border bg-card p-5 space-y-2">
                            <Globe className="h-5 w-5 text-primary" />
                            <h2 className="font-semibold text-foreground text-sm">Trusted Web Retrieval</h2>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                Searches curated educational sources, extracts clean study passages, and builds grounded MCQs with citations.
                            </p>
                        </div>
                        <div className="rounded-xl border bg-card p-5 space-y-2">
                            <Search className="h-5 w-5 text-primary" />
                            <h2 className="font-semibold text-foreground text-sm">Source-Linked Questions</h2>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                Every generated question traces back to its retrieved source passage so you can verify concepts anytime.
                            </p>
                        </div>
                    </div>

                    <div className="rounded-xl border bg-muted/30 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <div className="font-semibold text-foreground text-sm">
                                Document Upload &amp; Custom Quiz Generation are fully active
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Import PDF, DOCX, PPTX, XLSX, TXT, or paste your own notes to generate practice quizzes and proctored exams right now.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2 shrink-0">
                            <Link to="/upload">
                                <Button size="sm" className="gap-1.5">
                                    <FileUp className="h-4 w-4" />
                                    Import Material
                                </Button>
                            </Link>
                            <Link to="/dashboard">
                                <Button size="sm" variant="outline" className="gap-1.5">
                                    Dashboard <ArrowRight className="h-3.5 w-3.5" />
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <SEO
                title="Smart Topic Practice | QuizForge"
                description="Enter any topic and get an AI-generated quiz from trusted educational sources."
                robots="noindex, nofollow"
            />
            <FullScreenLoader isGenerating={generating} isSuccess={isSuccess} mode="topic" />
            <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
                {/* Header */}
                <div className="mb-8 animate-fade-in">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 rounded-lg bg-primary/10">
                            <Sparkles className="h-5 w-5 text-primary" />
                        </div>
                        <h1 className="text-2xl font-semibold text-foreground">
                            Smart Topic Practice
                        </h1>
                    </div>
                    <p className="mt-1 text-muted-foreground">
                        Enter any topic and get an AI-generated quiz from trusted educational sources
                    </p>
                </div>

                {/* Topic Input */}
                <div className="mb-6">
                    <label
                        htmlFor="topic-input"
                        className="block text-sm font-medium text-foreground mb-2"
                    >
                        Topic
                    </label>
                    <input
                        id="topic-input"
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="e.g., Deadlock in Operating Systems"
                        className="w-full px-4 py-3 rounded-lg border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                        disabled={generating}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !generating) handleGenerate();
                        }}
                    />
                </div>

                {/* Difficulty */}
                <div className="mb-6">
                    <label className="block text-sm font-medium text-foreground mb-2">
                        Difficulty
                    </label>
                    <div className="flex gap-2">
                        {(['easy', 'medium', 'hard'] as const).map((d) => (
                            <button
                                key={d}
                                onClick={() => setDifficulty(d)}
                                disabled={generating}
                                className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${difficulty === d
                                    ? d === 'easy'
                                        ? 'bg-success/15 text-success border-2 border-success/30'
                                        : d === 'medium'
                                            ? 'bg-warning/15 text-warning border-2 border-warning/30'
                                            : 'bg-destructive/15 text-destructive border-2 border-destructive/30'
                                    : 'bg-muted text-muted-foreground hover:bg-muted/80 border-2 border-transparent'
                                    }`}
                            >
                                {d.charAt(0).toUpperCase() + d.slice(1)}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Number of Questions */}
                <div className="mb-6">
                    <label className="block text-sm font-medium text-foreground mb-2">
                        Number of Questions
                    </label>
                    <div className="flex gap-2">
                        {([5, 10, 15] as const).map((n) => (
                            <button
                                key={n}
                                onClick={() => setQuestionCount(n)}
                                disabled={generating}
                                className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${questionCount === n
                                    ? 'bg-foreground text-background'
                                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                                    }`}
                            >
                                {n} Questions
                            </button>
                        ))}
                    </div>
                </div>

                {/* Mode Selection */}
                <div className="mb-6">
                    <label className="block text-sm font-medium text-foreground mb-2">
                        Mode
                    </label>
                    <div className="space-y-3">
                        <label className="flex items-start gap-3 cursor-pointer">
                            <input
                                type="radio"
                                name="quizMode"
                                checked={quizMode === 'practice'}
                                onChange={() => setQuizMode('practice')}
                                disabled={generating}
                                className="mt-1"
                            />
                            <div>
                                <div className="font-medium text-foreground">
                                    Untimed — Practice Mode
                                </div>
                                <div className="text-sm text-muted-foreground">
                                    Learn at your pace with immediate feedback
                                </div>
                            </div>
                        </label>

                        <label className="flex items-start gap-3 cursor-pointer">
                            <input
                                type="radio"
                                name="quizMode"
                                checked={quizMode === 'exam'}
                                onChange={() => setQuizMode('exam')}
                                disabled={generating}
                                className="mt-1"
                            />
                            <div>
                                <div className="font-medium text-foreground">
                                    Timed — Exam Simulation
                                </div>
                                <div className="text-sm text-muted-foreground">
                                    Strict time limit with analysis after completion
                                </div>
                            </div>
                        </label>
                    </div>
                </div>

                {/* Time Limit */}
                {quizMode === 'exam' && (
                    <div className="mb-6">
                        <label className="block text-sm font-medium text-foreground mb-2">
                            Time Limit (minutes)
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {[10, 15, 20, 30, 45, 60].map((mins) => (
                                <button
                                    key={mins}
                                    onClick={() => setTimeLimit(mins)}
                                    disabled={generating}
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

                {/* Generate Button */}
                <Button
                    onClick={handleGenerate}
                    disabled={generating || !topic.trim()}
                    className="w-full py-6 text-base"
                    size="lg"
                >
                    <div className="flex items-center gap-2">
                        {generating ? <Loader2 className="h-5 w-5 animate-spin" /> : <BookOpen className="h-5 w-5" />}
                        {generating ? 'Launching AI Engine...' : 'Generate Practice Quiz'}
                    </div>
                </Button>

                {/* Disclaimer */}
                <div className="mt-8 p-4 rounded-lg border border-muted bg-muted/30">
                    <div className="flex items-start gap-3">
                        <AlertTriangle className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Content is gathered from publicly available educational sources
                            (Wikipedia, GeeksforGeeks, .edu sites). It is chunked and stored
                            in our database so every question can be traced back to its exact
                            source. Strictly for educational purposes.
                        </p>
                    </div>
                </div>
            </div>
        </Layout>
    );
}
