import { motion } from 'framer-motion';
import { Trophy, Clock, Target, ChevronRight, RotateCcw, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

interface ExamResultsSummaryProps {
  score: number;
  total: number;
  percentage: number;
  timeTaken?: string;
  quizTitle: string;
  documentId: string;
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
  const getGrade = () => {
    if (percentage >= 90) return { label: 'Excellent!', color: 'text-success' };
    if (percentage >= 70) return { label: 'Great job!', color: 'text-success' };
    if (percentage >= 50) return { label: 'Good effort!', color: 'text-warning' };
    return { label: 'Keep learning!', color: 'text-destructive' };
  };

  const grade = getGrade();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-2xl mx-auto"
    >
      {/* Main Score Card */}
      <div className="glass-card rounded-2xl p-8 text-center mb-6">
        {/* Trophy Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          className={`inline-flex h-20 w-20 items-center justify-center rounded-full mb-4 ${
            percentage >= 70 ? 'bg-success/10' :
            percentage >= 50 ? 'bg-warning/10' :
            'bg-destructive/10'
          }`}
        >
          <Trophy className={`h-10 w-10 ${
            percentage >= 70 ? 'text-success' :
            percentage >= 50 ? 'text-warning' :
            'text-destructive'
          }`} />
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className={`font-display text-3xl font-bold mb-2 ${grade.color}`}
        >
          {grade.label}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-muted-foreground mb-6"
        >
          Quiz completed: {quizTitle}
        </motion.p>

        {/* Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="grid grid-cols-3 gap-4 mb-8"
        >
          {/* Score */}
          <div className="p-4 rounded-xl bg-secondary/50">
            <Target className="h-5 w-5 text-accent mx-auto mb-2" />
            <div className="font-display text-2xl font-bold text-foreground">
              {score}/{total}
            </div>
            <div className="text-xs text-muted-foreground">Score</div>
          </div>

          {/* Percentage */}
          <div className="p-4 rounded-xl bg-secondary/50">
            <div className={`h-5 w-5 mx-auto mb-2 flex items-center justify-center font-bold text-sm ${
              percentage >= 70 ? 'text-success' :
              percentage >= 50 ? 'text-warning' :
              'text-destructive'
            }`}>
              %
            </div>
            <div className="font-display text-2xl font-bold text-foreground">
              {percentage}%
            </div>
            <div className="text-xs text-muted-foreground">Accuracy</div>
          </div>

          {/* Time */}
          <div className="p-4 rounded-xl bg-secondary/50">
            <Clock className="h-5 w-5 text-accent mx-auto mb-2" />
            <div className="font-display text-2xl font-bold text-foreground">
              {timeTaken || '--'}
            </div>
            <div className="text-xs text-muted-foreground">Time</div>
          </div>
        </motion.div>

        {/* View Analysis Button */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Button
            variant="accent"
            size="lg"
            onClick={onViewAnalysis}
            className="w-full gap-2"
          >
            View Detailed Analysis
            <ChevronRight className="h-4 w-4" />
          </Button>
        </motion.div>
      </div>

      {/* Action Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="flex gap-3"
      >
        <Link to={`/document/${documentId}`} className="flex-1">
          <Button variant="outline" className="w-full gap-2">
            <FileText className="h-4 w-4" />
            Review Document
          </Button>
        </Link>
        <Link to="/dashboard" className="flex-1">
          <Button variant="outline" className="w-full gap-2">
            <RotateCcw className="h-4 w-4" />
            Back to Dashboard
          </Button>
        </Link>
      </motion.div>
    </motion.div>
  );
}
