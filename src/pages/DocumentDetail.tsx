import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText, Brain, Sparkles, BookOpen, ArrowLeft, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Document, KnowledgeUnit, Quiz } from '@/types/database';

export default function DocumentDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [document, setDocument] = useState<Document | null>(null);
  const [knowledgeUnits, setKnowledgeUnits] = useState<KnowledgeUnit[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [reprocessing, setReprocessing] = useState(false);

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
      const [docRes, kuRes, quizRes] = await Promise.all([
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
      ]);

      if (docRes.error) throw docRes.error;
      
      setDocument(docRes.data as Document);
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
      console.error('Error fetching document:', error);
      toast({
        variant: 'destructive',
        title: 'Error loading document',
        description: 'Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReprocess = async () => {
    if (!document) return;
    
    setReprocessing(true);
    try {
      const { error } = await supabase.functions.invoke('process-document', {
        body: { documentId: document.id },
      });

      if (error) throw error;

      toast({
        title: 'Processing started',
        description: 'Your document is being analyzed. This may take a moment.',
      });

      // Refresh data after a delay
      setTimeout(fetchDocument, 3000);
    } catch (error) {
      console.error('Reprocess error:', error);
      toast({
        variant: 'destructive',
        title: 'Processing failed',
        description: 'Please try again later.',
      });
    } finally {
      setReprocessing(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (!document || knowledgeUnits.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Cannot generate quiz',
        description: 'Document needs to be processed first.',
      });
      return;
    }

    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-quiz', {
        body: { 
          documentId: document.id,
          title: `Quiz: ${document.filename}`,
          questionCount: 10,
        },
      });

      if (error) throw error;

      toast({
        title: 'Quiz generated!',
        description: 'Your quiz is ready to take.',
      });

      if (data?.quizId) {
        navigate(`/quiz/${data.quizId}`);
      } else {
        fetchDocument();
      }
    } catch (error) {
      console.error('Generate quiz error:', error);
      toast({
        variant: 'destructive',
        title: 'Quiz generation failed',
        description: 'Please try again later.',
      });
    } finally {
      setGenerating(false);
    }
  };

  if (authLoading || loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-accent" />
        </div>
      </Layout>
    );
  }

  if (!document) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8 text-center">
          <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h1 className="font-display text-2xl font-bold text-foreground mb-2">
            Document not found
          </h1>
          <p className="text-muted-foreground mb-4">
            This document may have been deleted or you don't have access.
          </p>
          <Link to="/dashboard">
            <Button variant="accent">Go to Dashboard</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Link to="/dashboard" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-xl bg-accent/10 text-accent flex items-center justify-center">
                <FileText className="h-7 w-7" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold text-foreground">
                  {document.filename}
                </h1>
                <p className="text-muted-foreground">
                  Uploaded {new Date(document.created_at).toLocaleDateString()}
                  {document.page_count && ` • ${document.page_count} pages`}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                className="gap-2"
                onClick={handleReprocess}
                disabled={reprocessing}
              >
                {reprocessing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Reprocess
              </Button>
              <Button 
                variant="accent" 
                className="gap-2"
                onClick={handleGenerateQuiz}
                disabled={generating || knowledgeUnits.length === 0}
              >
                {generating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Generate Quiz
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Status Banner */}
        {document.status !== 'ready' && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-4 rounded-xl mb-8 ${
              document.status === 'processing' ? 'bg-warning/10 border border-warning/20' :
              document.status === 'failed' ? 'bg-destructive/10 border border-destructive/20' :
              'bg-muted'
            }`}
          >
            <div className="flex items-center gap-3">
              {document.status === 'processing' ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-warning" />
                  <div>
                    <div className="font-medium text-foreground">Processing document...</div>
                    <div className="text-sm text-muted-foreground">
                      AI is extracting knowledge from your PDF. This may take a minute.
                    </div>
                  </div>
                </>
              ) : document.status === 'failed' ? (
                <>
                  <AlertCircle className="h-5 w-5 text-destructive" />
                  <div>
                    <div className="font-medium text-foreground">Processing failed</div>
                    <div className="text-sm text-muted-foreground">
                      {document.error_message || 'An error occurred. Try reprocessing the document.'}
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </motion.div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Knowledge Units */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-accent" />
              <h2 className="font-display text-lg font-semibold text-foreground">
                Extracted Knowledge ({knowledgeUnits.length})
              </h2>
            </div>

            {knowledgeUnits.length === 0 ? (
              <div className="glass-card rounded-xl p-8 text-center">
                <Brain className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">
                  {document.status === 'processing' 
                    ? 'Processing your document...' 
                    : 'No knowledge extracted yet. Try reprocessing.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {knowledgeUnits.map((ku, index) => (
                  <motion.div 
                    key={ku.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="glass-card rounded-xl p-5"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="font-display text-lg font-semibold text-foreground">
                        {ku.topic}
                      </h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        ku.difficulty === 'easy' ? 'bg-success/10 text-success' :
                        ku.difficulty === 'medium' ? 'bg-warning/10 text-warning' :
                        'bg-destructive/10 text-destructive'
                      }`}>
                        {ku.difficulty}
                      </span>
                    </div>

                    {ku.concepts.length > 0 && (
                      <div className="mb-3">
                        <div className="text-sm font-medium text-muted-foreground mb-1">Key Concepts</div>
                        <div className="flex flex-wrap gap-2">
                          {ku.concepts.slice(0, 5).map((concept, i) => (
                            <span key={i} className="px-2 py-1 rounded-md bg-accent/10 text-accent text-sm">
                              {String(concept)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {ku.facts.length > 0 && (
                      <div>
                        <div className="text-sm font-medium text-muted-foreground mb-1">Key Facts</div>
                        <ul className="text-sm text-foreground space-y-1">
                          {ku.facts.slice(0, 3).map((fact, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-accent mt-1">•</span>
                              {String(fact)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Quizzes Sidebar */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="h-5 w-5 text-accent" />
              <h2 className="font-display text-lg font-semibold text-foreground">
                Quizzes ({quizzes.length})
              </h2>
            </div>

            {quizzes.length === 0 ? (
              <div className="glass-card rounded-xl p-6 text-center">
                <Sparkles className="h-10 w-10 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground text-sm mb-4">
                  No quizzes yet
                </p>
                <Button 
                  variant="accent" 
                  size="sm"
                  onClick={handleGenerateQuiz}
                  disabled={generating || knowledgeUnits.length === 0}
                  className="w-full"
                >
                  Generate Quiz
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {quizzes.map((quiz) => (
                  <Link 
                    key={quiz.id} 
                    to={`/quiz/${quiz.id}`}
                    className="block glass-card rounded-xl p-4 hover:border-accent/50 transition-colors"
                  >
                    <div className="font-medium text-foreground mb-1">
                      {quiz.title}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {quiz.question_count} questions
                    </div>
                  </Link>
                ))}
                
                <Button 
                  variant="outline" 
                  className="w-full gap-2"
                  onClick={handleGenerateQuiz}
                  disabled={generating}
                >
                  <Sparkles className="h-4 w-4" />
                  Generate Another
                </Button>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}
