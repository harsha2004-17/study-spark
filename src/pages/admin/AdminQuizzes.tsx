import { useCallback, useEffect, useState } from 'react';
import { Search, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SEO } from '@/components/SEO';
import { adminApi } from '@/features/admin/adminApi';
import { AdminAuthGate } from '@/features/admin/AdminAuthGate';

interface AdminQuizRow {
  id: string;
  title: string;
  creatorEmail: string;
  subject: string;
  mode: string;
  questionCount: number;
  createdAt: string;
  totalAttempts: number;
  completedAttempts: number;
  completionRate: number;
  status: string;
}

function AdminQuizzesContent() {
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<AdminQuizRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ search, mode, page: String(page), pageSize: '20' });
      const res = await adminApi.request<{ total: number; items: AdminQuizRow[] }>(`/quizzes?${params.toString()}`);
      setTotal(res.total);
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, [search, mode, page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <SEO title="Quiz Management | QuizForge Admin" description="Quiz templates and statistics." robots="noindex, nofollow" />
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b pb-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-foreground">Quiz Management</h1>
          <p className="text-xs text-muted-foreground">{total} quiz templates</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search title, subject, creator..."
              value={search}
              onChange={(e) => { setPage(1); setSearch(e.target.value); }}
              className="pl-9 h-9 text-xs"
            />
          </div>
          <select
            value={mode}
            onChange={(e) => { setPage(1); setMode(e.target.value); }}
            className="h-9 rounded-md border bg-background px-2.5 text-xs"
          >
            <option value="all">All Modes</option>
            <option value="practice">Practice</option>
            <option value="exam">Exam</option>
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
                <th className="p-3">Quiz Title</th>
                <th className="p-3">Creator</th>
                <th className="p-3">Subject</th>
                <th className="p-3 text-right">Questions</th>
                <th className="p-3 text-right">Attempts</th>
                <th className="p-3 text-right">Completion</th>
                <th className="p-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((q) => (
                <tr key={q.id} className="hover:bg-muted/20">
                  <td className="p-3 font-medium text-foreground max-w-[240px] truncate">{q.title}</td>
                  <td className="p-3 text-muted-foreground truncate max-w-[180px]">{q.creatorEmail}</td>
                  <td className="p-3">{q.subject}</td>
                  <td className="p-3 text-right font-mono-tabular">{q.questionCount}</td>
                  <td className="p-3 text-right font-mono-tabular">{q.totalAttempts}</td>
                  <td className="p-3 text-right font-mono-tabular">{q.completionRate}%</td>
                  <td className="p-3 text-muted-foreground">{new Date(q.createdAt).toLocaleDateString()}</td>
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
    </div>
  );
}

export default function AdminQuizzes() {
  return (
    <AdminAuthGate>
      <AdminQuizzesContent />
    </AdminAuthGate>
  );
}
