import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Search, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { normalizeError } from '@/lib/errorNormalizer';
import { notify } from '@/lib/notify';
import type { Quiz, Document } from '@/types/database';
import { QuizShareModal } from '@/components/quiz/QuizShareModal';

interface QuizWithDocument extends Quiz {
  document?: Document;
}

type QuizFilter = 'all' | 'pdf' | 'topic' | 'practice' | 'exam';

export default function QuizList() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState<QuizWithDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<QuizFilter>('all');
  const [shareTarget, setShareTarget] = useState<{ id: string; title: string } | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchQuizzes();
    }
  }, [user]);

  const fetchQuizzes = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const { data, error } = await supabase
        .from('quizzes')
        .select(`
          *,
          document:documents(id, filename, title)
        `)
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setQuizzes(
        data.map((q) => ({
          ...q,
          mode: (q.mode === 'exam' || q.mode === 'practice' ? q.mode : 'practice') as 'exam' | 'practice',
          document: Array.isArray(q.document) ? q.document[0] : q.document,
        })) as QuizWithDocument[]
      );
    } catch (error) {
      setFetchError(normalizeError(error, 'quiz').userMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteQuiz = async (quizId: string, title: string) => {
    if (!window.confirm(`Delete "${title}"?`)) return;
    const { error } = await supabase.from('quizzes').delete().eq('id', quizId);
    if (error) {
      notify.error('Could not delete quiz', error, 'quiz', 'QuizList');
      return;
    }
    setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
    notify.success('Quiz deleted');
  };

  const filteredQuizzes = useMemo(() => {
    return quizzes.filter((q) => {
      if (filter === 'pdf' && q.source_type === 'topic') return false;
      if (filter === 'topic' && q.source_type !== 'topic') return false;
      if (filter === 'practice' && q.mode !== 'practice') return false;
      if (filter === 'exam' && q.mode !== 'exam') return false;
      if (search.trim()) {
        const needle = search.toLowerCase();
        const hay = `${q.title} ${q.topic_name || ''} ${q.document?.title || q.document?.filename || ''}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [quizzes, filter, search]);

  if (authLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-muted-foreground">Loading...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEO
        title="My Quizzes | QuizForge"
        description="Browse and review your personalized practice tests."
        robots="noindex, nofollow"
      />
      <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-5 mb-6">
          <div>
            <div className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-primary font-semibold mb-1">
              QUIZ ARCHIVE
            </div>
            <h1 className="font-display text-3xl font-semibold text-foreground">My Quizzes</h1>
          </div>
          <div className="flex gap-2">
            <Link to="/topic-practice">
              <Button variant="outline" className="rounded-none">Topic Practice</Button>
            </Link>
            <Link to="/upload">
              <Button className="rounded-none">Import Material</Button>
            </Link>
          </div>
        </div>

        {fetchError && (
          <div className="border border-destructive/40 bg-destructive/5 rounded-lg p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-destructive">{fetchError}</p>
            <Button variant="outline" size="sm" onClick={() => void fetchQuizzes()}>Retry</Button>
          </div>
        )}

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search quizzes by title, topic, or document..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'pdf', 'topic', 'practice', 'exam'] as QuizFilter[]).map((f) => (
              <Button
                key={f}
                type="button"
                size="sm"
                variant={filter === f ? 'default' : 'outline'}
                onClick={() => setFilter(f)}
                className="capitalize"
              >
                {f === 'pdf' ? 'Document' : f}
              </Button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded bg-muted animate-pulse" />
            ))}
          </div>
        ) : filteredQuizzes.length === 0 ? (
          <div className="text-center py-16 border rounded-lg">
            <h2 className="font-semibold text-foreground mb-2">
              {quizzes.length === 0 ? 'No quizzes yet' : 'No matching quizzes'}
            </h2>
            <p className="text-muted-foreground mb-6 text-sm">
              {quizzes.length === 0
                ? 'Import study material or practice a topic to generate your first quiz.'
                : 'Try clearing your search or changing filters.'}
            </p>
            {quizzes.length === 0 && (
              <Link to="/upload">
                <Button>Import Study Material</Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="divide-y border-y">
            {filteredQuizzes.map((quiz) => (
              <div key={quiz.id} className="flex items-center justify-between py-4 px-2 hover:bg-muted/30 transition-colors gap-3">
                <Link to={`/quiz/${quiz.id}`} className="min-w-0 flex-1">
                  <div className="font-medium text-foreground truncate">{quiz.title}</div>
                  <div className="text-xs text-muted-foreground mt-0.5 flex flex-wrap gap-2">
                    <span>{quiz.question_count} questions</span>
                    <span>· {quiz.mode === 'exam' ? 'Timed Exam' : 'Practice'}</span>
                    {quiz.exam_type && quiz.exam_type !== 'general' && (
                      <span className="uppercase">· {quiz.exam_type}</span>
                    )}
                    {quiz.document && <span>· {quiz.document.title || quiz.document.filename}</span>}
                  </div>
                </Link>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-muted-foreground hidden sm:inline">
                    {new Date(quiz.created_at).toLocaleDateString()}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShareTarget({ id: quiz.id, title: quiz.title })}
                    className="h-8 gap-1.5 text-xs"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Share</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${quiz.title}`}
                    onClick={() => handleDeleteQuiz(quiz.id, quiz.title)}
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <QuizShareModal
          quizId={shareTarget?.id ?? null}
          quizTitle={shareTarget?.title ?? ''}
          open={Boolean(shareTarget)}
          onOpenChange={(open) => {
            if (!open) setShareTarget(null);
          }}
        />
      </div>
    </Layout>
  );
}
