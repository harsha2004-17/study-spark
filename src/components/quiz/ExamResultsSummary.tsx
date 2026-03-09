import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

interface ExamResultsSummaryProps {
  score: number;
  total: number;
  percentage: number;
  timeTaken?: string;
  quizTitle: string;
  documentId?: string;
  onViewAnalysis: () => void;
}

export function ExamResultsSummary({
  score,
  total,
  percentage,
  timeTaken,
  quizTitle,
  documentId,
  onViewAnalysis,
}: ExamResultsSummaryProps) {
  return (
    <div className="max-w-md mx-auto">
      <div className="border rounded-lg p-8 text-center">
        <h1 className="text-xl font-semibold text-foreground mb-6">
          Exam Complete
        </h1>

        {/* Score */}
        <div className="text-5xl font-semibold text-foreground mb-2">
          {score}/{total}
        </div>
        <div className="text-lg text-muted-foreground mb-6">
          {percentage}% accuracy
        </div>

        {/* Time */}
        {timeTaken && (
          <div className="text-sm text-muted-foreground mb-8">
            Time taken: {timeTaken}
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3">
          <Button onClick={onViewAnalysis} className="w-full">
            View Detailed Analysis
          </Button>

          <div className="flex gap-3">
            {documentId ? (
              <Link to={`/document/${documentId}`} className="flex-1">
                <Button variant="outline" className="w-full">
                  Back to Document
                </Button>
              </Link>
            ) : (
              <Link to="/topic-practice" className="flex-1">
                <Button variant="outline" className="w-full">
                  Try Another Topic
                </Button>
              </Link>
            )}
            <Link to="/dashboard" className="flex-1">
              <Button variant="outline" className="w-full">
                Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
