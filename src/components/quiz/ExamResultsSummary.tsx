import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { QuizShareCard } from './QuizShareCard';

interface ExamResultsSummaryProps {
  score: number;
  total: number;
  percentage: number;
  timeTaken?: string;
  quizTitle: string;
  documentId?: string;
  proctored?: boolean;
  anomaliesCount?: number;
  onViewAnalysis: () => void;
}

export function ExamResultsSummary({
  score,
  total,
  percentage,
  timeTaken,
  quizTitle,
  documentId,
  proctored = false,
  anomaliesCount = 0,
  onViewAnalysis,
}: ExamResultsSummaryProps) {
  return (
    <div className="max-w-xl mx-auto space-y-5">
      <QuizShareCard
        quizTitle={quizTitle}
        score={score}
        total={total}
        percentage={percentage}
        timeTaken={timeTaken}
        mode="exam"
        proctored={proctored}
        anomaliesCount={anomaliesCount}
      />

      {/* Actions */}
      <div className="space-y-3">
        <Button onClick={onViewAnalysis} className="w-full">
          View Detailed Analysis
        </Button>

        <div className="flex flex-col sm:flex-row gap-3">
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
  );
}
