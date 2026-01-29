import { useCallback, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import { Upload as UploadIcon, FileText, X, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface UploadedFile {
  file: File;
  id: string;
  status: 'uploading' | 'processing' | 'ready' | 'error';
  progress: number;
  error?: string;
  documentId?: string;
}

export default function UploadPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [files, setFiles] = useState<UploadedFile[]>([]);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (!user) return;

    const newFiles: UploadedFile[] = acceptedFiles.map(file => ({
      file,
      id: crypto.randomUUID(),
      status: 'uploading' as const,
      progress: 0,
    }));

    setFiles(prev => [...prev, ...newFiles]);

    // Upload each file
    for (const uploadFile of newFiles) {
      try {
        // Update progress
        setFiles(prev => prev.map(f => 
          f.id === uploadFile.id ? { ...f, progress: 30 } : f
        ));

        // Upload to storage
        const filePath = `${user.id}/${Date.now()}-${uploadFile.file.name}`;
        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(filePath, uploadFile.file);

        if (uploadError) throw uploadError;

        setFiles(prev => prev.map(f => 
          f.id === uploadFile.id ? { ...f, progress: 60 } : f
        ));

        // Create document record
        const { data: docData, error: docError } = await supabase
          .from('documents')
          .insert({
            user_id: user.id,
            filename: uploadFile.file.name,
            file_path: filePath,
            file_size: uploadFile.file.size,
            status: 'processing',
          })
          .select()
          .single();

        if (docError) throw docError;

        setFiles(prev => prev.map(f => 
          f.id === uploadFile.id ? { ...f, progress: 80, documentId: docData.id } : f
        ));

        // Call processing edge function
        const { error: processError } = await supabase.functions.invoke('process-document', {
          body: { documentId: docData.id },
        });

        if (processError) {
          console.error('Processing error:', processError);
          // Don't throw, document can still be viewed
        }

        setFiles(prev => prev.map(f => 
          f.id === uploadFile.id ? { ...f, status: 'ready', progress: 100 } : f
        ));

        toast({
          title: 'Document uploaded!',
          description: `${uploadFile.file.name} is being processed.`,
        });

      } catch (error) {
        console.error('Upload error:', error);
        setFiles(prev => prev.map(f => 
          f.id === uploadFile.id ? { 
            ...f, 
            status: 'error', 
            error: error instanceof Error ? error.message : 'Upload failed' 
          } : f
        ));
        
        toast({
          variant: 'destructive',
          title: 'Upload failed',
          description: error instanceof Error ? error.message : 'An error occurred',
        });
      }
    }
  }, [user, toast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
    },
    maxSize: 50 * 1024 * 1024, // 50MB
  });

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const viewDocument = (documentId: string) => {
    navigate(`/document/${documentId}`);
  };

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
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-display text-3xl font-bold text-foreground">
            Upload Document
          </h1>
          <p className="mt-1 text-muted-foreground">
            Upload a PDF to extract knowledge and generate quizzes
          </p>
        </motion.div>

        {/* Dropzone */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div
            {...getRootProps()}
            className={`upload-zone cursor-pointer p-12 text-center ${
              isDragActive ? 'active' : ''
            }`}
          >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center">
              <div className={`h-16 w-16 rounded-2xl flex items-center justify-center mb-4 transition-colors ${
                isDragActive ? 'bg-accent text-accent-foreground' : 'bg-secondary text-muted-foreground'
              }`}>
                <UploadIcon className="h-8 w-8" />
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground mb-2">
                {isDragActive ? 'Drop your PDF here' : 'Drag & drop your PDF'}
              </h3>
              <p className="text-muted-foreground mb-4">
                or click to browse files
              </p>
              <p className="text-sm text-muted-foreground">
                Maximum file size: 50MB
              </p>
            </div>
          </div>
        </motion.div>

        {/* File List */}
        {files.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold text-foreground">
              Uploaded Files
            </h2>
            <div className="space-y-3">
              {files.map((file) => (
                <div 
                  key={file.id}
                  className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border"
                >
                  <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                    file.status === 'ready' ? 'bg-success/10 text-success' :
                    file.status === 'error' ? 'bg-destructive/10 text-destructive' :
                    'bg-accent/10 text-accent'
                  }`}>
                    {file.status === 'ready' ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : file.status === 'error' ? (
                      <AlertCircle className="h-5 w-5" />
                    ) : file.status === 'uploading' || file.status === 'processing' ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <FileText className="h-5 w-5" />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-foreground truncate">
                      {file.file.name}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {file.status === 'uploading' && `Uploading... ${file.progress}%`}
                      {file.status === 'processing' && 'Processing document...'}
                      {file.status === 'ready' && 'Ready to generate quiz'}
                      {file.status === 'error' && (file.error || 'Upload failed')}
                    </div>
                    
                    {(file.status === 'uploading' || file.status === 'processing') && (
                      <div className="mt-2 h-1.5 rounded-full bg-secondary overflow-hidden">
                        <div 
                          className="h-full bg-accent transition-all duration-300"
                          style={{ width: `${file.progress}%` }}
                        />
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {file.status === 'ready' && file.documentId && (
                      <Button 
                        variant="accent" 
                        size="sm"
                        onClick={() => viewDocument(file.documentId!)}
                      >
                        View
                      </Button>
                    )}
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => removeFile(file.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </Layout>
  );
}
