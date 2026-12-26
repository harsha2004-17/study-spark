import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { adminApi } from '@/features/admin/adminApi';
import { AdminAuthGate } from '@/features/admin/AdminAuthGate';

interface ActivityResponse {
  auditLogs: { id: string; action: string; target_type: string | null; target_id: string | null; ip_address: string | null; created_at: string }[];
  failedAiRequests: { id: string; operation_type: string; requested_model: string | null; failure_category: string | null; created_at: string }[];
  recentDocumentJobs: { id: string; job_type: string; status: string; last_error_code: string | null; created_at: string }[];
}

function AdminActivityContent() {
  const [data, setData] = useState<ActivityResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.request<ActivityResponse>('/activity').then(setData).finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <SEO title="Activity & Audit Logs | QuizForge Admin" description="Security audit logs and job failures." robots="noindex, nofollow" />
      <div className="border-b pb-4">
        <h1 className="font-display text-2xl font-semibold text-foreground">Activity &amp; Audit Logs</h1>
      </div>

      {loading || !data ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl border bg-card p-4 space-y-3">
            <h2 className="font-semibold text-sm">Admin Security Audit Logs</h2>
            <div className="divide-y max-h-96 overflow-y-auto text-xs">
              {data.auditLogs.map((a) => (
                <div key={a.id} className="py-2.5 flex justify-between gap-2">
                  <div>
                    <div className="font-mono-tabular font-semibold text-foreground">{a.action}</div>
                    <div className="text-muted-foreground">IP: {a.ip_address || 'unknown'}{a.target_type ? ` · ${a.target_type}` : ''}</div>
                  </div>
                  <span className="text-muted-foreground shrink-0">{new Date(a.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4 space-y-3">
            <h2 className="font-semibold text-sm">Failed AI Requests &amp; Document Jobs</h2>
            <div className="divide-y max-h-96 overflow-y-auto text-xs">
              {data.failedAiRequests.map((f) => (
                <div key={f.id} className="py-2.5 flex justify-between gap-2">
                  <div>
                    <div className="font-semibold text-destructive">{f.operation_type}</div>
                    <div className="text-muted-foreground">{f.requested_model || 'unknown'} · {f.failure_category || 'error'}</div>
                  </div>
                  <span className="text-muted-foreground shrink-0">{new Date(f.created_at).toLocaleString()}</span>
                </div>
              ))}
              {data.recentDocumentJobs.slice(0, 15).map((j) => (
                <div key={j.id} className="py-2.5 flex justify-between gap-2">
                  <div>
                    <div className="font-medium text-foreground">Job: {j.job_type}</div>
                    <div className="text-muted-foreground">Status: {j.status}{j.last_error_code ? ` (${j.last_error_code})` : ''}</div>
                  </div>
                  <span className="text-muted-foreground shrink-0">{new Date(j.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminActivity() {
  return (
    <AdminAuthGate>
      <AdminActivityContent />
    </AdminAuthGate>
  );
}
