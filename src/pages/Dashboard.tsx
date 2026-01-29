import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Upload, FileText, BookOpen, Target, TrendingUp, Plus, ArrowRight, Clock } from 'lucide-react';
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
          .limit(5),
        supabase
          .from('quizzes')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(5),
        supabase
          .from('quiz_attempts')
          .select('id, score, total_questions')
          .order('started_at', { ascending: false })
          .limit(5),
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

  const stats = [
    { 
      icon: FileText, 
      label: 'Documents', 
      value: documents.length,
      color: 'bg-blue-500/10 text-blue-600' 
    },
    { 
      icon: BookOpen, 
      label: 'Quizzes', 
      value: quizzes.length,
      color: 'bg-accent/10 text-accent' 
    },
    { 
      icon: Target, 
      label: 'Attempts', 
      value: attempts.length,
      color: 'bg-success/10 text-success' 
    },
    { 
      icon: TrendingUp, 
      label: 'Avg Score', 
      value: calculateAvgScore(),
      color: 'bg-warning/10 text-warning' 
    },
  ];

  if (loading) {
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
        {/* Welcome Header */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-display text-3xl font-bold text-foreground">
            Welcome back!
          </h1>
          <p className="mt-1 text-muted-foreground">
            Here's an overview of your learning progress
          </p>
        </motion.div>

        {/* Stats Grid */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
        >
          {stats.map((stat) => (
            <div 
              key={stat.label}
              className="stat-card"
            >
              <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${stat.color}`}>
                <stat.icon className="h-5 w-5" />
              </div>
              <div className="mt-3">
                <div className="text-2xl font-bold text-foreground">{stat.value}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Quick Actions */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card rounded-2xl p-6 mb-8"
        >
          <h2 className="font-display text-lg font-semibold text-foreground mb-4">
            Quick Actions
          </h2>
          <div className="flex flex-wrap gap-3">
            <Link to="/upload">
              <Button variant="accent" className="gap-2">
                <Upload className="h-4 w-4" />
                Upload PDF
              </Button>
            </Link>
            {documents.length > 0 && (
              <Link to={`/document/${documents[0].id}`}>
                <Button variant="outline" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Generate Quiz
                </Button>
              </Link>
            )}
            {quizzes.length > 0 && (
              <Link to={`/quiz/${quizzes[0].id}`}>
                <Button variant="secondary" className="gap-2">
                  <BookOpen className="h-4 w-4" />
                  Continue Quiz
                </Button>
              </Link>
            )}
          </div>
        </motion.div>

        {/* Recent Activity Grid */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Recent Documents */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-card rounded-2xl p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-foreground">
                Recent Documents
              </h2>
              <Link to="/upload">
                <Button variant="ghost" size="sm" className="gap-1 text-accent">
                  View All <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            {dataLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 rounded-lg bg-muted animate-pulse" />
                ))}
              </div>
            ) : documents.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">No documents yet</p>
                <Link to="/upload" className="mt-3 inline-block">
                  <Button variant="accent" size="sm" className="gap-2">
                    <Upload className="h-4 w-4" />
                    Upload your first PDF
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <Link 
                    key={doc.id} 
                    to={`/document/${doc.id}`}
                    className="flex items-center gap-4 p-3 rounded-lg hover:bg-secondary/50 transition-colors group"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10 text-accent">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-foreground truncate">
                        {doc.filename}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {new Date(doc.created_at).toLocaleDateString()}
                        <span className={`px-2 py-0.5 rounded-full text-xs ${
                          doc.status === 'ready' ? 'bg-success/10 text-success' :
                          doc.status === 'processing' ? 'bg-warning/10 text-warning' :
                          doc.status === 'failed' ? 'bg-destructive/10 text-destructive' :
                          'bg-muted text-muted-foreground'
                        }`}>
                          {doc.status}
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                ))}
              </div>
            )}
          </motion.div>

          {/* Recent Quizzes */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-card rounded-2xl p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-foreground">
                Recent Quizzes
              </h2>
              <Link to="/quizzes">
                <Button variant="ghost" size="sm" className="gap-1 text-accent">
                  View All <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            {dataLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 rounded-lg bg-muted animate-pulse" />
                ))}
              </div>
            ) : quizzes.length === 0 ? (
              <div className="text-center py-8">
                <BookOpen className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">No quizzes yet</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Upload a PDF to generate your first quiz
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {quizzes.map((quiz) => (
                  <Link 
                    key={quiz.id} 
                    to={`/quiz/${quiz.id}`}
                    className="flex items-center gap-4 p-3 rounded-lg hover:bg-secondary/50 transition-colors group"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10 text-accent">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-foreground truncate">
                        {quiz.title}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {quiz.question_count} questions
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}
