import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Sparkles, BookOpen, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { FullScreenLoader } from '@/components/layout/FullScreenLoader';
import { trackTopicPracticeStarted, trackTopicScrapingStarted, trackTopicScrapingCompleted, trackTopicQuizGenerated, trackTopicScrapingFailed, trackSearch, trackTiming, trackError } from '@/lib/analytics';

type Difficulty = 'easy' | 'medium' | 'hard';
type QuestionCountOption = 5 | 10 | 15;

export default function TopicPractice() {
    const { user, loading: authLoading } = useAuth();
    const navigate = useNavigate();
    const { toast } = useToast();

    const [topic, setTopic] = useState('');
    const [difficulty, setDifficulty] = useState<Difficulty>('medium');
    const [questionCount, setQuestionCount] = useState<QuestionCountOption>(10);
    const [quizMode, setQuizMode] = useState<'exam' | 'practice'>('practice');
    const [timeLimit, setTimeLimit] = useState(15);
    const [generating, setGenerating] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    useEffect(() => {
        if (!authLoading && !user) {
            navigate('/auth');
        }
    }, [user, authLoading, navigate]);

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
            const { data: { session } } = await supabase.auth.getSession();
            const accessToken = session?.access_token;

            if (!accessToken) {
                throw new Error('Not authenticated');
            }

            const { data, error } = await supabase.functions.invoke(
                'generate-topic-quiz',
                {
                    body: {
                        topic: topic.trim(),
                        difficulty,
                        questionCount,
                        mode: quizMode,
                        timeLimitMinutes: quizMode === 'exam' ? timeLimit : null,
                    },
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                    },
                }
            );


            if (error) throw error;

            console.log('Topic quiz generation response:', data);

            if (!data?.quizId) {
                throw new Error('Quiz was generated but no quiz ID was returned.');
            }

            trackTopicScrapingCompleted(topic.trim());
            trackTopicQuizGenerated(data.quizId);
            
            const duration = performance.now() - startTime;
            trackTiming('Topic Scraping Time', duration, 'topic_practice');
            trackTiming('API Response Time', duration, 'api_performance');

            toast({
                title: 'Quiz generated!',
                description: `Your ${questionCount}-question quiz on "${topic.trim()}" is ready.`,
            });

            // Persist source attribution so QuizTaking can display it
            if (data.sources && data.sources.length > 0) {
                sessionStorage.setItem(
                    `quiz_sources_${data.quizId}`,
                    JSON.stringify(data.sources)
                );
            }

            setIsSuccess(true);

            // Add slight delay for animation transition
            setTimeout(() => {
                navigate(`/quiz/${data.quizId}`);
            }, 800);
        } catch (error: unknown) {
            console.error('Topic quiz error:', error);
            trackTopicScrapingFailed(topic.trim());

            // Extract the actual error from the edge function response body
            let errorMessage = 'Please try again later.';
            try {
                // FunctionsHttpError has a .context property with the Response object
                const errObj = error as { context?: { json?: () => Promise<{ error?: string }> }; message?: string };
                if (errObj?.context?.json) {
                    const body = await errObj.context.json();
                    console.error('Edge function response body:', body);
                    if (body?.error) errorMessage = body.error;
                } else if (errObj?.message) {
                    errorMessage = errObj.message;
                }
            } catch (parseErr) {
                console.error('Could not parse error body:', parseErr);
                if (error instanceof Error) errorMessage = error.message;
            }

            let errorType = 'topic_scraping_failed';
            const errorMsg = errorMessage.toLowerCase();
            if (errorMsg.includes('firecrawl')) {
                errorType = 'firecrawl_error';
            } else if (errorMsg.includes('serpapi')) {
                errorType = 'serpapi_error';
            } else if (errorMsg.includes('llm') || errorMsg.includes('ai') || errorMsg.includes('model')) {
                errorType = 'llm_error';
            }
            trackError(errorType, window.location.pathname, 'topic_practice', errorMessage);

            toast({
                variant: 'destructive',
                title: 'Quiz generation failed',
                description: errorMessage,
            });
            setGenerating(false);
        }
    };

    if (authLoading) {
        return (
            <Layout>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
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
            <div className="container mx-auto px-4 py-12 max-w-2xl">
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
