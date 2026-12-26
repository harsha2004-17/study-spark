import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Brain, CheckCircle2, Clock, Loader2, RotateCcw, Bookmark } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { invokeEdgeFunction } from '@/lib/edgeClient';
import { normalizeError } from '@/lib/errorNormalizer';
import { notify } from '@/lib/notify';

interface ReviewCardItem {
  id: string;
  question_id: string;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_at: string;
  question: {
    id: string;
    question_text: string;
    options: string[] | null;
    correct_answer: string;
    explanation: string | null;
    topic_tag: string | null;
  } | null;
}

export default function Review() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [cards, setCards] = useState<ReviewCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate('/auth');
  }, [user, authLoading, navigate]);

  const fetchDueCards = async () => {
    if (!user) return;
    setLoading(true);
    setFetchError(null);
    try {
      const { data, error } = await supabase
        .from('spaced_repetition_cards')
        .select(`
          id,
          question_id,
          ease_factor,
          interval_days,
          repetitions,
          next_review_at,
          question:questions(id, question_text, options, correct_answer, explanation, topic_tag)
        `)
        .eq('user_id', user.id)
        .lte('next_review_at', new Date().toISOString())
        .order('next_review_at', { ascending: true })
        .limit(50);

      if (error) throw error;
      const rows = (data || []) as unknown as Array<
        Omit<ReviewCardItem, 'question'> & { question: ReviewCardItem['question'] | ReviewCardItem['question'][] }
      >;
      const normalized: ReviewCardItem[] = rows.map((row) => ({
        ...row,
        question: Array.isArray(row.question) ? row.question[0] ?? null : row.question,
      }));
      setCards(normalized.filter((c) => c.question));
      setCurrentIdx(0);
      setRevealed(false);
    } catch (err) {
      setFetchError(normalizeError(err, 'review').userMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) void fetchDueCards();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleRate = async (rating: 'again' | 'hard' | 'good' | 'easy') => {
    const card = cards[currentIdx];
    if (!card) return;
    setSubmitting(true);
    try {
      await invokeEdgeFunction('review-card', { cardId: card.id, rating }, { hint: 'review' });

      setRevealed(false);
      if (currentIdx + 1 < cards.length) {
        setCurrentIdx((i) => i + 1);
      } else {
        setCards([]);
      }
    } catch (err) {
      notify.error('Could not save review', err, 'review', 'Review');
    } finally {
      setSubmitting(false);
    }
  };

  const currentCard = cards[currentIdx];

  return (
    <Layout>
      <SEO title="Spaced Repetition Review | QuizForge" description="Review missed and bookmarked questions." robots="noindex, nofollow" />
      <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="flex items-end justify-between border-b pb-5 mb-8">
          <div>
            <div className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-primary font-semibold mb-1">
              SPACED REPETITION · SM-2
            </div>
            <h1 className="font-display text-3xl font-semibold text-foreground">
              Review Centre
            </h1>
          </div>
          <Button variant="outline" size="sm" onClick={fetchDueCards} className="gap-1.5 rounded-none">
            <RotateCcw className="h-4 w-4" />
            Refresh
          </Button>
        </div>

        {loading || authLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : fetchError ? (
          <div className="border border-destructive/40 rounded-2xl p-10 text-center bg-destructive/5 space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Unable to load review queue</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">{fetchError}</p>
            <Button variant="outline" onClick={() => void fetchDueCards()}>Retry</Button>
          </div>
        ) : !currentCard ? (
          <div className="border rounded-2xl p-12 text-center bg-card space-y-4">
            <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
            <h2 className="text-lg font-semibold text-foreground">All caught up!</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              You have no questions due for review right now. Take a quiz or bookmark tricky questions to build your retention deck.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link to="/quizzes">
                <Button variant="outline">My Quizzes</Button>
              </Link>
              <Link to="/topic-practice">
                <Button>Practice a Topic</Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="border-t-2 border-t-primary border-x border-b p-6 sm:p-8 bg-card space-y-6">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Card {currentIdx + 1} of {cards.length}
              </span>
              {currentCard.question?.topic_tag && (
                <span className="px-2.5 py-0.5 rounded-full bg-muted font-medium text-foreground">
                  {currentCard.question.topic_tag}
                </span>
              )}
            </div>

            <h2 className="text-lg font-medium text-foreground leading-relaxed">
              {currentCard.question?.question_text}
            </h2>

            {Array.isArray(currentCard.question?.options) && currentCard.question.options.length > 0 && (
              <ul className="space-y-2 text-sm text-muted-foreground">
                {currentCard.question.options.map((opt, idx) => (
                  <li key={idx} className="border rounded-lg px-3.5 py-2">
                    {opt}
                  </li>
                ))}
              </ul>
            )}

            {!revealed ? (
              <Button onClick={() => setRevealed(true)} className="w-full">
                Show Answer & Explanation
              </Button>
            ) : (
              <div className="space-y-5 pt-2 border-t">
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1">
                    Correct Answer
                  </div>
                  <div className="text-sm font-medium text-foreground">
                    {currentCard.question?.correct_answer}
                  </div>
                  {currentCard.question?.explanation && (
                    <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                      {currentCard.question.explanation}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs text-center text-muted-foreground">How well did you recall this?</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <Button variant="outline" disabled={submitting} onClick={() => handleRate('again')} className="border-destructive/40 text-destructive hover:bg-destructive/10">
                      Again (1d)
                    </Button>
                    <Button variant="outline" disabled={submitting} onClick={() => handleRate('hard')}>
                      Hard
                    </Button>
                    <Button variant="outline" disabled={submitting} onClick={() => handleRate('good')} className="border-primary/40 text-primary hover:bg-primary/10">
                      Good
                    </Button>
                    <Button disabled={submitting} onClick={() => handleRate('easy')}>
                      Easy
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
