import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, FileText, Clock, Target, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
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
          <div className="animate-pulse text-muted-foreground">Loading...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">
              My Quizzes
            </h1>
            <p className="mt-1 text-muted-foreground">
              View and take your generated quizzes
            </p>
          </div>
          <Link to="/upload">
            <Button variant="accent" className="gap-2">
              <FileText className="h-4 w-4" />
              Upload New PDF
            </Button>
          </Link>
        </motion.div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : quizzes.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <BookOpen className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
            <h2 className="font-display text-xl font-semibold text-foreground mb-2">
              No quizzes yet
            </h2>
            <p className="text-muted-foreground mb-6">
              Upload a PDF document to generate your first quiz
            </p>
            <Link to="/upload">
              <Button variant="accent" size="lg" className="gap-2">
                <FileText className="h-5 w-5" />
                Upload PDF
              </Button>
            </Link>
          </motion.div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes.map((quiz, index) => (
              <motion.div
                key={quiz.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Link 
                  to={`/quiz/${quiz.id}`}
                  className="block glass-card rounded-xl p-6 hover:border-accent/50 transition-all group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="h-12 w-12 rounded-xl bg-accent/10 text-accent flex items-center justify-center">
                      <BookOpen className="h-6 w-6" />
                    </div>
                    <ArrowRight className="h-5 w-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>

                  <h3 className="font-display text-lg font-semibold text-foreground mb-2 line-clamp-2">
                    {quiz.title}
                  </h3>

                  {quiz.document && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                      <FileText className="h-4 w-4" />
                      <span className="truncate">{quiz.document.filename}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Target className="h-4 w-4" />
                      {quiz.question_count} questions
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {new Date(quiz.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
