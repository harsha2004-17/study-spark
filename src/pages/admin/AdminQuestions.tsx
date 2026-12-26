import { useCallback, useEffect, useState } from 'react';
import { Search, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SEO } from '@/components/SEO';
import { adminApi } from '@/features/admin/adminApi';
import { AdminAuthGate } from '@/features/admin/AdminAuthGate';

interface AdminQuestionRow {
  id: string;
  question_type: string;
  question_text: string;
  difficulty: string | null;
  topic_tag: string | null;
  marks: number;
  negative_marks: number;
  validation_status: string;
  language: string;
  created_at: string;
}

function AdminQuestionsContent() {
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('all');
  const [qType, setQType] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<AdminQuestionRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ search, difficulty, type: qType, page: String(page), pageSize: '20' });
      const res = await adminApi.request<{ total: number; items: AdminQuestionRow[] }>(`/questions?${params.toString()}`);
      setTotal(res.total);
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, [search, difficulty, qType, page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <SEO title="Question Bank | QuizForge Admin" description="Browse generated questions." robots="noindex, nofollow" />
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b pb-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-foreground">Question Bank</h1>
          <p className="text-xs text-muted-foreground">{total} questions</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search question or topic..."
              value={search}
              onChange={(e) => { setPage(1); setSearch(e.target.value); }}
              className="pl-9 h-9 text-xs"
            />
          </div>
          <select value={difficulty} onChange={(e) => { setPage(1); setDifficulty(e.target.value); }} className="h-9 rounded-md border bg-background px-2.5 text-xs">
            <option value="all">All Difficulty</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
          <select value={qType} onChange={(e) => { setPage(1); setQType(e.target.value); }} className="h-9 rounded-md border bg-background px-2.5 text-xs">
            <option value="all">All Types</option>
            <option value="mcq">MCQ</option>
            <option value="true_false">True/False</option>
            <option value="fill_blank">Fill Blank</option>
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
                <th className="p-3">Question</th>
                <th className="p-3">Type</th>
                <th className="p-3">Difficulty</th>
                <th className="p-3">Topic</th>
                <th className="p-3 text-right">Marks</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((q) => (
                <tr key={q.id} className="hover:bg-muted/20">
                  <td className="p-3 max-w-[380px] truncate font-medium text-foreground">{q.question_text}</td>
                  <td className="p-3 uppercase font-mono-tabular">{q.question_type}</td>
                  <td className="p-3 capitalize">{q.difficulty || 'medium'}</td>
                  <td className="p-3 truncate max-w-[140px]">{q.topic_tag || '—'}</td>
                  <td className="p-3 text-right font-mono-tabular">+{q.marks}{q.negative_marks > 0 ? ` / -${q.negative_marks}` : ''}</td>
                  <td className="p-3 capitalize">{q.validation_status}</td>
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

export default function AdminQuestions() {
  return (
    <AdminAuthGate>
      <AdminQuestionsContent />
    </AdminAuthGate>
  );
}
