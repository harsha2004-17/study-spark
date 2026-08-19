import { useCallback, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { trackPDFUpload, trackPDFProcessingStarted, trackPDFProcessingCompleted, trackPDFUploadFailed, trackTiming, trackError } from '@/lib/analytics';
import { SEO } from '@/components/SEO';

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

  const onDrop = useCallback(async (acceptedFiles: File[], fileRejections: any[]) => {
    if (!user) return;

    if (fileRejections.length > 0) {
      for (const rejection of fileRejections) {
        const errorCodes = rejection.errors.map((e: any) => e.code);
        if (errorCodes.includes('file-invalid-type')) {
          toast({
            variant: 'destructive',
            title: 'Unsupported file type',
            description: 'Unsupported file type. Please upload a PDF, DOC, DOCX, JPG, JPEG, or PNG file.',
          });
        } else if (errorCodes.includes('file-too-large')) {
          toast({
            variant: 'destructive',
            title: 'File too large',
            description: `${rejection.file.name} exceeds the 50MB limit.`,
          });
        } else {
          toast({
            variant: 'destructive',
            title: 'Invalid file',
            description: `${rejection.file.name} could not be uploaded.`,
          });
        }
      }
    }

    const validFiles = acceptedFiles.filter(file => {
      if (file.size === 0) {
        toast({
          variant: 'destructive',
          title: 'Empty file',
          description: `${file.name} is empty and cannot be processed.`,
        });
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    const newFiles: UploadedFile[] = validFiles.map(file => ({
      file,
      id: crypto.randomUUID(),
      status: 'uploading' as const,
      progress: 0,
    }));

    setFiles(prev => [...prev, ...newFiles]);

    for (const uploadFile of newFiles) {
      trackPDFUpload(uploadFile.file.name);
      const startTime = performance.now();
      try {
        setFiles(prev => prev.map(f =>
          f.id === uploadFile.id ? { ...f, progress: 30 } : f
        ));

        const filePath = `${user.id}/${Date.now()}-${uploadFile.file.name}`;
        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(filePath, uploadFile.file);

        if (uploadError) throw uploadError;

        setFiles(prev => prev.map(f =>
          f.id === uploadFile.id ? { ...f, progress: 60 } : f
        ));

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

        const { data: { session } } = await supabase.auth.getSession();
        const accessToken = session?.access_token;

        trackPDFProcessingStarted(docData.id);

        const { data: processData, error: processError } = await supabase.functions.invoke('process-document', {
          body: { documentId: docData.id },
          headers: accessToken
            ? {
              Authorization: `Bearer ${accessToken}`,
            }
            : undefined,
        });

        if (processError) {
          console.error('Processing error:', processError);
          trackError('pdf_processing_failed', window.location.pathname, 'pdf_features', processError);
          throw processError;
        }

        if (processData?.error) {
          throw new Error(processData.error);
        }

        setFiles(prev => prev.map(f =>
          f.id === uploadFile.id ? { ...f, status: 'ready', progress: 100 } : f
        ));

        trackPDFProcessingCompleted(docData.id);
        const duration = performance.now() - startTime;
        trackTiming('PDF Processing Time', duration, 'pdf_features');

        toast({
          title: 'Document uploaded',
          description: `${uploadFile.file.name} is being processed.`,
        });

      } catch (error) {
        console.error('Upload error:', error);
        trackPDFUploadFailed(uploadFile.file.name);
        trackError('pdf_upload_failed', window.location.pathname, 'pdf_features', error);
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
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxSize: 50 * 1024 * 1024,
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
          <div className="text-muted-foreground">Loading...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEO
        title="Upload Document | QuizForge"
        description="Upload your documents and study notes to generate practice quizzes."
        robots="noindex, nofollow"
      />
      <div className="container mx-auto px-4 py-12 max-w-2xl">
        {/* Header */}
        <div className="mb-8 animate-fade-in">
          <h1 className="text-2xl font-semibold text-foreground">
            Upload Document
          </h1>
          <p className="mt-1 text-muted-foreground">
            Upload a document to extract knowledge and generate quizzes
          </p>
        </div>

        {/* Dropzone */}
        <div
          {...getRootProps()}
          className={`upload-zone cursor-pointer p-12 text-center ${isDragActive ? 'active' : ''
            }`}
        >
          <input {...getInputProps()} />
          <div>
            <p className="text-foreground mb-2">
              {isDragActive ? 'Drop your files here' : 'Drag & drop your files here'}
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              or click to browse files
            </p>
            <p className="text-xs text-muted-foreground mb-1">
              Supported formats: PDF, DOC, DOCX, JPG, JPEG, PNG
            </p>
            <p className="text-xs text-muted-foreground">
              Maximum file size: 50MB
            </p>
          </div>
        </div>

        {/* File List */}
        {files.length > 0 && (
          <div className="mt-8">
            <h2 className="font-medium text-foreground mb-4">
              Uploaded Files
            </h2>
            <div className="divide-y border rounded-lg">
              {files.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center gap-4 p-4"
                >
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
                      <div className="mt-2 h-1 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full bg-foreground transition-all duration-300"
                          style={{ width: `${file.progress}%` }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {file.status === 'uploading' || file.status === 'processing' ? (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    ) : null}
                    {file.status === 'ready' && file.documentId && (
                      <Button
                        size="sm"
                        onClick={() => viewDocument(file.documentId!)}
                      >
                        View
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFile(file.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
