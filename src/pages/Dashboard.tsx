import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import type { Document, Quiz } from '@/types/database';

interface DashboardAttempt {
  id: string;
  score: number | null;
  total_questions: number | null;
}

export default function Dashboard() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [attempts, setAttempts] = useState<DashboardAttempt[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      const [docsRes, quizzesRes, attemptsRes] = await Promise.all([
        supabase
          .from('documents')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('quizzes')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('quiz_attempts')
          .select('id, score, total_questions')
          .order('started_at', { ascending: false })
          .limit(10),
      ]);

      if (docsRes.data) setDocuments(docsRes.data as Document[]);
      if (quizzesRes.data) setQuizzes(quizzesRes.data as Quiz[]);
      if (attemptsRes.data) setAttempts(attemptsRes.data as DashboardAttempt[]);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setDataLoading(false);
    }
  };

  const calculateAvgScore = () => {
    const completedAttempts = attempts.filter(a => a.score !== null && a.total_questions !== null);
    if (completedAttempts.length === 0) return '—';
    const totalPercentage = completedAttempts.reduce((acc, a) => {
      return acc + ((a.score || 0) / (a.total_questions || 1)) * 100;
    }, 0);
    return `${Math.round(totalPercentage / completedAttempts.length)}%`;
  };

  if (loading) {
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
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-2xl font-semibold text-foreground">
            Dashboard
          </h1>
          <p className="mt-1 text-muted-foreground">
            Overview of your learning progress
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-border rounded-lg overflow-hidden mb-12">
          <div className="bg-background p-6">
            <div className="text-2xl font-semibold text-foreground">{documents.length}</div>
            <div className="text-sm text-muted-foreground">Documents</div>
          </div>
          <div className="bg-background p-6">
            <div className="text-2xl font-semibold text-foreground">{quizzes.length}</div>
            <div className="text-sm text-muted-foreground">Quizzes</div>
          </div>
          <div className="bg-background p-6">
            <div className="text-2xl font-semibold text-foreground">{attempts.length}</div>
            <div className="text-sm text-muted-foreground">Attempts</div>
          </div>
          <div className="bg-background p-6">
            <div className="text-2xl font-semibold text-foreground">{calculateAvgScore()}</div>
            <div className="text-sm text-muted-foreground">Avg Score</div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-12">
          <div className="flex flex-wrap gap-3">
            <Link to="/upload">
              <Button>Upload PDF</Button>
            </Link>
            {documents.length > 0 && (
              <Link to={`/document/${documents[0].id}`}>
                <Button variant="outline">Generate Quiz</Button>
              </Link>
            )}
            <Link to="/support" className="inline-flex">
              <Button variant="ghost">Need help?</Button>
            </Link>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t mb-12" />

        {/* Two Column Layout */}
        <div className="grid lg:grid-cols-2 gap-12">
          {/* Recent Documents */}
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-semibold text-foreground">
                Recent Documents
              </h2>
              <Link to="/upload" className="text-sm text-muted-foreground hover:text-foreground">
                View all
              </Link>
            </div>

            {dataLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 rounded bg-muted animate-pulse" />
                ))}
              </div>
            ) : documents.length === 0 ? (
              <div className="text-center py-12 border rounded-lg">
                <p className="text-muted-foreground mb-4">No documents yet</p>
                <Link to="/upload">
                  <Button size="sm">Upload your first PDF</Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y border rounded-lg">
                {documents.slice(0, 5).map((doc) => (
                  <Link 
                    key={doc.id} 
                    to={`/document/${doc.id}`}
                    className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-foreground truncate">
                        {doc.filename}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {new Date(doc.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <span className={`ml-4 text-xs px-2 py-1 rounded ${
                      doc.status === 'ready' ? 'bg-success/10 text-success' :
                      doc.status === 'processing' ? 'bg-warning/10 text-warning' :
                      doc.status === 'failed' ? 'bg-destructive/10 text-destructive' :
                      'bg-muted text-muted-foreground'
                    }`}>
                      {doc.status}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Recent Quizzes */}
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-semibold text-foreground">
                Recent Quizzes
              </h2>
              <Link to="/quizzes" className="text-sm text-muted-foreground hover:text-foreground">
                View all
              </Link>
            </div>

            {dataLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 rounded bg-muted animate-pulse" />
                ))}
              </div>
            ) : quizzes.length === 0 ? (
              <div className="text-center py-12 border rounded-lg">
                <p className="text-muted-foreground">No quizzes yet</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Upload a PDF to generate your first quiz
                </p>
              </div>
            ) : (
              <div className="divide-y border rounded-lg">
                {quizzes.slice(0, 5).map((quiz) => (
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
                      </div>
                    </div>
                    {quiz.time_limit_minutes && (
                      <span className="ml-4 text-xs text-muted-foreground">
                        {quiz.time_limit_minutes} min
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
