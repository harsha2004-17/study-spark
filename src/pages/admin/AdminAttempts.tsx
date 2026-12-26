import { useCallback, useEffect, useState } from 'react';
import { Search, Loader2, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SEO } from '@/components/SEO';
import { adminApi } from '@/features/admin/adminApi';
import { AdminAuthGate } from '@/features/admin/AdminAuthGate';
import { formatDurationCompact } from '@/lib/analyticsHelpers';

interface AdminAttemptRow {
  id: string;
  userId: string;
  userEmail: string;
  quizId: string;
  quizTitle: string;
  startedAt: string;
  submittedAt: string | null;
  durationSeconds: number | null;
  score: number | null;
  totalQuestions: number | null;
  accuracy: number | null;
  status: string;
}

interface AttemptSnapshotDetail {
  attempt: Record<string, unknown>;
  quiz: { title: string } | null;
  userEmail: string;
  snapshots: {
    id: string;
    order_index: number;
    question_text: string;
    correct_answer: string;
    user_answer: string | null;
    is_correct: boolean | null;
    marks_awarded: number;
  }[];
}

function AdminAttemptsContent() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<AdminAttemptRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<AttemptSnapshotDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ search, status, page: String(page), pageSize: '20' });
      const res = await adminApi.request<{ total: number; items: AdminAttemptRow[] }>(`/attempts?${params.toString()}`);
      setTotal(res.total);
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, [search, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const openDetail = async (id: string) => {
    setLoadingDetail(true);
    try {
      const res = await adminApi.request<AttemptSnapshotDetail>(`/attempts/${id}`);
      setDetail(res);
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <div className="space-y-6">
      <SEO title="Quiz Attempts | QuizForge Admin" description="Attempt logs and historical review." robots="noindex, nofollow" />
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b pb-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-foreground">Quiz Attempts</h1>
          <p className="text-xs text-muted-foreground">{total} total attempts (click row to inspect historical snapshot)</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search user or quiz..."
              value={search}
              onChange={(e) => { setPage(1); setSearch(e.target.value); }}
              className="pl-9 h-9 text-xs"
            />
          </div>
          <select
            value={status}
            onChange={(e) => { setPage(1); setStatus(e.target.value); }}
            className="h-9 rounded-md border bg-background px-2.5 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="graded">Graded</option>
            <option value="in_progress">In Progress</option>
            <option value="expired">Expired</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="rounded-xl border bg-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b bg-muted/30 text-left text-muted-foreground">
                <th className="p-3">User</th>
                <th className="p-3">Quiz</th>
                <th className="p-3">Started</th>
                <th className="p-3 text-right">Duration</th>
                <th className="p-3 text-right">Score</th>
                <th className="p-3 text-right">Accuracy</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((a) => (
                <tr key={a.id} onClick={() => void openDetail(a.id)} className="hover:bg-muted/30 cursor-pointer">
                  <td className="p-3 truncate max-w-[180px]">{a.userEmail}</td>
                  <td className="p-3 font-medium truncate max-w-[200px]">{a.quizTitle}</td>
                  <td className="p-3 text-muted-foreground">{new Date(a.startedAt).toLocaleString()}</td>
                  <td className="p-3 text-right font-mono-tabular">{formatDurationCompact(a.durationSeconds)}</td>
                  <td className="p-3 text-right font-mono-tabular">{a.status === 'graded' ? `${a.score ?? 0}/${a.totalQuestions ?? 0}` : '—'}</td>
                  <td className="p-3 text-right font-mono-tabular">{a.accuracy !== null ? `${a.accuracy}%` : '—'}</td>
                  <td className="p-3 capitalize">{a.status.replace('_', ' ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Page {page} of {Math.max(1, Math.ceil(total / 20))}</span>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="h-8 gap-1">
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </Button>
          <Button size="sm" variant="outline" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)} className="h-8 gap-1">
            Next <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {(detail || loadingDetail) && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
          <div className="w-full max-w-2xl bg-background border-l h-full overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="font-display text-xl font-semibold">{detail?.quiz?.title || 'Attempt Snapshot'}</h2>
                {detail && <p className="text-xs text-muted-foreground">{detail.userEmail}</p>}
              </div>
              <Button size="icon" variant="ghost" onClick={() => setDetail(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            {loadingDetail || !detail ? (
              <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
            ) : detail.snapshots.length === 0 ? (
              <p className="text-xs text-muted-foreground">No historical question snapshots recorded for this attempt.</p>
            ) : (
              <div className="space-y-3">
                {detail.snapshots.map((s, i) => (
                  <div key={s.id} className="rounded-xl border bg-card p-4 space-y-2 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span>Q{i + 1}. {s.question_text}</span>
                      <span className={s.is_correct ? 'text-success' : s.user_answer ? 'text-destructive' : 'text-muted-foreground'}>
                        {s.is_correct ? 'Correct' : s.user_answer ? 'Incorrect' : 'Unanswered'}
                      </span>
                    </div>
                    <div className="text-muted-foreground">User Answer: <strong className="text-foreground">{s.user_answer || 'Unanswered'}</strong></div>
                    <div className="text-muted-foreground">Correct Answer: <strong className="text-success">{s.correct_answer}</strong></div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminAttempts() {
  return (
    <AdminAuthGate>
      <AdminAttemptsContent />
    </AdminAuthGate>
  );
}
