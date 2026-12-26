import { useCallback, useEffect, useState } from 'react';
import { Search, Loader2, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SEO } from '@/components/SEO';
import { adminApi } from '@/features/admin/adminApi';
import { AdminAuthGate } from '@/features/admin/AdminAuthGate';
import { formatDurationCompact } from '@/lib/analyticsHelpers';

interface AdminUserRow {
  id: string;
  email: string | null;
  displayName: string | null;
  targetExam: string | null;
  currentStreak: number;
  createdAt: string;
  lastActivity: string;
  emailConfirmed: boolean;
  quizzesAttended: number;
  quizzesCompleted: number;
}

interface UserDetailResponse {
  user: {
    id: string;
    email: string | null;
    createdAt: string;
    lastSignInAt: string | null;
    emailConfirmedAt: string | null;
    profile: Record<string, unknown> | null;
  };
  quizzesCreated: { id: string; title: string; mode: string; question_count: number; created_at: string }[];
  attempts: { id: string; quizTitle: string; status: string; score: number | null; total_questions: number | null; duration_seconds: number | null; started_at: string }[];
}

function AdminUsersContent() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<UserDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ search, page: String(page), pageSize: '20' });
      const res = await adminApi.request<{ total: number; items: AdminUserRow[] }>(`/users?${params.toString()}`);
      setTotal(res.total);
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const openUserDetail = async (userId: string) => {
    setLoadingDetail(true);
    try {
      const res = await adminApi.request<UserDetailResponse>(`/users/${userId}`);
      setSelectedUser(res);
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <div className="space-y-6">
      <SEO title="Admin Users | QuizForge" description="Registered users directory." robots="noindex, nofollow" />
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b pb-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-foreground">Users</h1>
          <p className="text-xs text-muted-foreground">{total} registered users</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search email, name, or ID..."
            value={search}
            onChange={(e) => { setPage(1); setSearch(e.target.value); }}
            className="pl-9 h-9 text-xs"
          />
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
                <th className="p-3">Registered</th>
                <th className="p-3">Last Activity</th>
                <th className="p-3 text-right">Attended</th>
                <th className="p-3 text-right">Completed</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((u) => (
                <tr
                  key={u.id}
                  onClick={() => void openUserDetail(u.id)}
                  className="hover:bg-muted/30 cursor-pointer transition-colors"
                >
                  <td className="p-3">
                    <div className="font-medium text-foreground">{u.email || 'No email'}</div>
                    <div className="text-[11px] text-muted-foreground">{u.displayName || u.id}</div>
                  </td>
                  <td className="p-3 text-muted-foreground">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="p-3 text-muted-foreground">{new Date(u.lastActivity).toLocaleString()}</td>
                  <td className="p-3 text-right font-mono-tabular">{u.quizzesAttended}</td>
                  <td className="p-3 text-right font-mono-tabular">{u.quizzesCompleted}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${u.emailConfirmed ? 'bg-success/15 text-success' : 'bg-amber-500/15 text-amber-600'}`}>
                      {u.emailConfirmed ? 'Verified' : 'Unverified'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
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

      {/* User Detail Modal/Drawer */}
      {(selectedUser || loadingDetail) && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
          <div className="w-full max-w-xl bg-background border-l h-full overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="font-display text-xl font-semibold">User Activity Detail</h2>
              <Button size="icon" variant="ghost" onClick={() => setSelectedUser(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            {loadingDetail || !selectedUser ? (
              <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
            ) : (
              <div className="space-y-5 text-xs">
                <div className="rounded-xl border bg-card p-4 space-y-1">
                  <div className="text-sm font-semibold text-foreground">{selectedUser.user.email}</div>
                  <div className="text-muted-foreground">ID: {selectedUser.user.id}</div>
                  <div className="text-muted-foreground">Registered: {new Date(selectedUser.user.createdAt).toLocaleString()}</div>
                  <div className="text-muted-foreground">
                    Target Exam: {String(selectedUser.user.profile?.target_exam || 'Not set')} · Streak: {String(selectedUser.user.profile?.current_streak ?? 0)}d
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="font-semibold text-sm">Quizzes Created ({selectedUser.quizzesCreated.length})</h3>
                  <div className="divide-y border rounded-xl bg-card">
                    {selectedUser.quizzesCreated.slice(0, 10).map((q) => (
                      <div key={q.id} className="p-3 flex justify-between gap-2">
                        <span className="font-medium truncate">{q.title}</span>
                        <span className="text-muted-foreground shrink-0">{q.question_count} Qs</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="font-semibold text-sm">Attempt History ({selectedUser.attempts.length})</h3>
                  <div className="divide-y border rounded-xl bg-card">
                    {selectedUser.attempts.slice(0, 20).map((a) => (
                      <div key={a.id} className="p-3 flex justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-medium truncate">{a.quizTitle}</div>
                          <div className="text-muted-foreground">{new Date(a.started_at).toLocaleString()} · {formatDurationCompact(a.duration_seconds)}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono-tabular font-semibold">{a.status === 'graded' ? `${a.score ?? 0}/${a.total_questions ?? 0}` : a.status}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminUsers() {
  return (
    <AdminAuthGate>
      <AdminUsersContent />
    </AdminAuthGate>
  );
}
