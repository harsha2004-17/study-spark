import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import type { Quiz, Document } from '@/types/database';

interface QuizWithDocument extends Quiz {
  document?: Document;
}

export default function QuizList() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState<QuizWithDocument[]>([]);
  const [loading, setLoading] = useState(true);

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
    try {
      const { data, error } = await supabase
        .from('quizzes')
        .select(`
          *,
          document:documents(*)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setQuizzes(data.map((q) => ({
        ...q,
        mode: (q.mode === 'exam' || q.mode === 'practice' ? q.mode : 'practice') as 'exam' | 'practice',
        document: Array.isArray(q.document) ? q.document[0] : q.document,
      })) as QuizWithDocument[]);
    } catch (error) {
      console.error('Error fetching quizzes:', error);
    } finally {
      setLoading(false);
    }
  };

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
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">
              My Quizzes
            </h1>
            <p className="mt-1 text-muted-foreground">
              View and take your generated quizzes
            </p>
          </div>
          <Link to="/upload">
            <Button>Upload New PDF</Button>
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded bg-muted animate-pulse" />
            ))}
          </div>
        ) : quizzes.length === 0 ? (
          <div className="text-center py-16 border rounded-lg">
            <h2 className="font-semibold text-foreground mb-2">
              No quizzes yet
            </h2>
            <p className="text-muted-foreground mb-6">
              Upload a PDF document to generate your first quiz
            </p>
            <Link to="/upload">
              <Button>Upload PDF</Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y border rounded-lg">
            {quizzes.map((quiz) => (
              <Link 
                key={quiz.id}
                to={`/quiz/${quiz.id}`}
                className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-foreground truncate">
                    {quiz.title}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {quiz.question_count} questions
                    {quiz.document && ` · ${quiz.document.filename}`}
                  </div>
                </div>
                <div className="flex items-center gap-4 ml-4">
                  {quiz.time_limit_minutes && (
                    <span className="text-xs text-muted-foreground">
                      {quiz.time_limit_minutes} min
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground">
                    {new Date(quiz.created_at).toLocaleDateString()}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
