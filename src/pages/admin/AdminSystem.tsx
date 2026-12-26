import { useEffect, useState } from 'react';
import { Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { adminApi } from '@/features/admin/adminApi';
import { AdminAuthGate } from '@/features/admin/AdminAuthGate';

interface SystemHealthResponse {
  databaseOk: boolean;
  checkedAt: string;
  tableCounts: {
    documents: number;
    quizzes: number;
    attempts: number;
    attemptSnapshots: number;
  };
  envReadiness: {
    aiConfigured: boolean;
    bootstrapSecretConfigured: boolean;
    serpApiConfigured: boolean;
  };
  activeAdminSessions: {
    id: string;
    ip_address: string | null;
    user_agent: string | null;
    created_at: string;
    last_seen_at: string;
    expires_at: string;
    isCurrent: boolean;
  }[];
}

function AdminSystemContent() {
  const [data, setData] = useState<SystemHealthResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.request<SystemHealthResponse>('/system').then(setData).finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <SEO title="System Health | QuizForge Admin" description="Database and Edge Function readiness." robots="noindex, nofollow" />
      <div className="border-b pb-4">
        <h1 className="font-display text-2xl font-semibold text-foreground">System Health</h1>
      </div>

      {loading || !data ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border bg-card p-4 space-y-1">
              <div className="text-xs text-muted-foreground">PostgreSQL Connectivity</div>
              <div className="flex items-center gap-1.5 text-sm font-semibold">
                {data.databaseOk ? <CheckCircle2 className="h-4 w-4 text-success" /> : <AlertTriangle className="h-4 w-4 text-destructive" />}
                {data.databaseOk ? 'Healthy' : 'Degraded'}
              </div>
            </div>
            <div className="rounded-xl border bg-card p-4 space-y-1">
              <div className="text-xs text-muted-foreground">AI Gateway Secret</div>
              <div className="text-sm font-semibold">{data.envReadiness.aiConfigured ? 'Configured' : 'Not Configured'}</div>
            </div>
            <div className="rounded-xl border bg-card p-4 space-y-1">
              <div className="text-xs text-muted-foreground">Bootstrap Secret</div>
              <div className="text-sm font-semibold">{data.envReadiness.bootstrapSecretConfigured ? 'Configured' : 'Not Configured'}</div>
            </div>
            <div className="rounded-xl border bg-card p-4 space-y-1">
              <div className="text-xs text-muted-foreground">SerpAPI Key</div>
              <div className="text-sm font-semibold">{data.envReadiness.serpApiConfigured ? 'Configured' : 'Coming Soon Mode'}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border bg-card p-4">
              <div className="text-xs text-muted-foreground">Documents</div>
              <div className="font-mono-tabular text-2xl font-bold">{data.tableCounts.documents}</div>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <div className="text-xs text-muted-foreground">Quizzes</div>
              <div className="font-mono-tabular text-2xl font-bold">{data.tableCounts.quizzes}</div>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <div className="text-xs text-muted-foreground">Attempts</div>
              <div className="font-mono-tabular text-2xl font-bold">{data.tableCounts.attempts}</div>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <div className="text-xs text-muted-foreground">Attempt Snapshots</div>
              <div className="font-mono-tabular text-2xl font-bold">{data.tableCounts.attemptSnapshots}</div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4 space-y-3">
            <h2 className="font-semibold text-sm">Active Admin Sessions ({data.activeAdminSessions.length})</h2>
            <div className="divide-y text-xs">
              {data.activeAdminSessions.map((s) => (
                <div key={s.id} className="py-2.5 flex flex-wrap justify-between gap-2">
                  <div>
                    <div className="font-medium text-foreground">
                      IP: {s.ip_address || 'unknown'} {s.isCurrent ? '(Current Session)' : ''}
                    </div>
                    <div className="text-muted-foreground truncate max-w-md">{s.user_agent}</div>
                  </div>
                  <div className="text-muted-foreground text-right">
                    <div>Last seen: {new Date(s.last_seen_at).toLocaleString()}</div>
                    <div>Expires: {new Date(s.expires_at).toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminSystem() {
  return (
    <AdminAuthGate>
      <AdminSystemContent />
    </AdminAuthGate>
  );
}
