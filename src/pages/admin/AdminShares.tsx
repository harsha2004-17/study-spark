import { useCallback, useEffect, useState } from 'react';
import { Loader2, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SEO } from '@/components/SEO';
import { adminApi } from '@/features/admin/adminApi';
import { AdminAuthGate } from '@/features/admin/AdminAuthGate';

interface AdminShareRow {
  id: string;
  quiz_id: string;
  quizTitle: string;
  creatorEmail: string;
  share_token: string;
  is_enabled: boolean;
  access_mode: string;
  expires_at: string | null;
  max_participants: number | null;
  visit_count: number;
  signups: number;
  attemptsStarted: number;
  attemptsCompleted: number;
  created_at: string;
}

function AdminSharesContent() {
  const [items, setItems] = useState<AdminShareRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.request<{ items: AdminShareRow[] }>('/shares');
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleLink = async (id: string, current: boolean) => {
    await adminApi.request('/shares/toggle', {
      method: 'POST',
      body: JSON.stringify({ id, isEnabled: !current }),
    });
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, is_enabled: !current } : x)));
  };

  return (
    <div className="space-y-6">
      <SEO title="Shared Quizzes | QuizForge Admin" description="Monitor shared quiz templates." robots="noindex, nofollow" />
      <div className="border-b pb-4">
        <h1 className="font-display text-2xl font-semibold text-foreground">Shared Quizzes</h1>
        <p className="text-xs text-muted-foreground">{items.length} share links created</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="rounded-xl border bg-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b bg-muted/30 text-left text-muted-foreground">
                <th className="p-3">Quiz</th>
                <th className="p-3">Creator</th>
                <th className="p-3 text-right">Visits</th>
                <th className="p-3 text-right">Signups</th>
                <th className="p-3 text-right">Started</th>
                <th className="p-3 text-right">Completed</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((l) => (
                <tr key={l.id} className="hover:bg-muted/20">
                  <td className="p-3">
                    <div className="font-medium text-foreground max-w-[200px] truncate">{l.quizTitle}</div>
                    <a
                      href={`/share/${l.share_token}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-mono-tabular text-primary hover:underline"
                    >
                      /share/{l.share_token.slice(0, 10)}… <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                  <td className="p-3 text-muted-foreground truncate max-w-[160px]">{l.creatorEmail}</td>
                  <td className="p-3 text-right font-mono-tabular">{l.visit_count}</td>
                  <td className="p-3 text-right font-mono-tabular">{l.signups}</td>
                  <td className="p-3 text-right font-mono-tabular">{l.attemptsStarted}</td>
                  <td className="p-3 text-right font-mono-tabular">{l.attemptsCompleted}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${l.is_enabled ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'}`}>
                      {l.is_enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => void toggleLink(l.id, l.is_enabled)}>
                      {l.is_enabled ? 'Disable' : 'Enable'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AdminShares() {
  return (
    <AdminAuthGate>
      <AdminSharesContent />
    </AdminAuthGate>
  );
}
