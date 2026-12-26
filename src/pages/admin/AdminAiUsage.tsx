import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { SEO } from '@/components/SEO';
import { adminApi } from '@/features/admin/adminApi';
import { AdminAuthGate } from '@/features/admin/AdminAuthGate';

interface AiUsageResponse {
  summary: {
    logicalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    providerAttempts: number;
    fallbackCount: number;
    fallbackRatePct: number;
    avgResponseMs: number;
    inputTokens: number | null;
    outputTokens: number | null;
    estimatedCostAvailable: boolean;
  };
  dailySeries: { date: string; logicalRequests: number; providerAttempts: number; failures: number }[];
  byProvider: { provider: string; requests: number; attempts: number; failures: number }[];
  byModel: { model: string; provider: string; attempts: number; successes: number; failures: number; avgLatencyMs: number; failureRatePct: number }[];
  recentLogs: {
    id: string;
    operation_type: string;
    provider: string;
    requested_model: string;
    actual_model: string;
    attempt_number: number;
    status: string;
    error_category: string | null;
    http_status: number | null;
    latency_ms: number;
    created_at: string;
  }[];
}

function AdminAiUsageContent() {
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [data, setData] = useState<AiUsageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.request<AiUsageResponse>(`/ai-usage?range=${range}&tz=${encodeURIComponent(tz)}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [range, tz]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <SEO title="AI Usage Telemetry | QuizForge Admin" description="Logical AI requests vs provider attempts." robots="noindex, nofollow" />
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b pb-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-foreground">AI Usage &amp; Model Telemetry</h1>
          <p className="text-xs text-muted-foreground">Distinguishes logical generation requests from individual multi-model fallback attempts.</p>
        </div>
        <div className="flex gap-2">
          {(['7d', '30d', '90d'] as const).map((r) => (
            <Button key={r} size="sm" variant={range === r ? 'default' : 'outline'} onClick={() => setRange(r)} className="h-8 text-xs">
              Last {r}
            </Button>
          ))}
          <Button size="sm" variant="outline" onClick={() => void load()} className="h-8 gap-1 text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>
      </div>

      {loading && !data ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : data ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="rounded-xl border bg-card p-4">
              <div className="text-xs text-muted-foreground">Logical Requests</div>
              <div className="font-mono-tabular text-2xl font-bold">{data.summary.logicalRequests}</div>
              <div className="text-[11px] text-muted-foreground">{data.summary.successfulRequests} OK · {data.summary.failedRequests} failed</div>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <div className="text-xs text-muted-foreground">Provider Attempts</div>
              <div className="font-mono-tabular text-2xl font-bold">{data.summary.providerAttempts}</div>
              <div className="text-[11px] text-muted-foreground">Includes retries &amp; fallbacks</div>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <div className="text-xs text-muted-foreground">Fallback Frequency</div>
              <div className="font-mono-tabular text-2xl font-bold">{data.summary.fallbackRatePct}%</div>
              <div className="text-[11px] text-muted-foreground">{data.summary.fallbackCount} requests needed fallback</div>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <div className="text-xs text-muted-foreground">Avg Response Time</div>
              <div className="font-mono-tabular text-2xl font-bold">{data.summary.avgResponseMs} ms</div>
              <div className="text-[11px] text-muted-foreground">End-to-end logical latency</div>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <div className="text-xs text-muted-foreground">Tokens Tracked</div>
              <div className="font-mono-tabular text-xl font-bold">
                {data.summary.inputTokens !== null ? `${data.summary.inputTokens + (data.summary.outputTokens || 0)}` : 'N/A'}
              </div>
              <div className="text-[11px] text-muted-foreground">Cost pricing not configured</div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4 sm:p-5 space-y-3">
            <h2 className="font-semibold text-sm">Daily AI Calls (Logical vs Provider Attempts)</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} minTickGap={20} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="logicalRequests" name="Logical Requests" fill="#2f6f4e" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="providerAttempts" name="Provider Attempts" fill="#63b384" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="failures" name="Failed Requests" fill="#dc2626" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl border bg-card p-4 space-y-3 overflow-x-auto">
              <h2 className="font-semibold text-sm">Breakdown by Model</h2>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b text-muted-foreground text-left">
                    <th className="py-2">Model</th>
                    <th className="py-2 text-right">Attempts</th>
                    <th className="py-2 text-right">Fail %</th>
                    <th className="py-2 text-right">Avg Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.byModel.map((m) => (
                    <tr key={m.model}>
                      <td className="py-2 font-mono-tabular">{m.model}</td>
                      <td className="py-2 text-right font-mono-tabular">{m.attempts}</td>
                      <td className="py-2 text-right font-mono-tabular">{m.failureRatePct}%</td>
                      <td className="py-2 text-right font-mono-tabular">{m.avgLatencyMs}ms</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border bg-card p-4 space-y-3 overflow-x-auto">
              <h2 className="font-semibold text-sm">Recent Provider Attempts</h2>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b text-muted-foreground text-left">
                    <th className="py-2">Operation</th>
                    <th className="py-2">Model</th>
                    <th className="py-2">Status</th>
                    <th className="py-2 text-right">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.recentLogs.slice(0, 15).map((l) => (
                    <tr key={l.id}>
                      <td className="py-2">{l.operation_type} (#{l.attempt_number})</td>
                      <td className="py-2 font-mono-tabular truncate max-w-[160px]">{l.actual_model}</td>
                      <td className={`py-2 font-medium ${l.status === 'success' ? 'text-success' : 'text-destructive'}`}>
                        {l.status}{l.error_category ? ` (${l.error_category})` : ''}
                      </td>
                      <td className="py-2 text-right font-mono-tabular">{l.latency_ms}ms</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

export default function AdminAiUsage() {
  return (
    <AdminAuthGate>
      <AdminAiUsageContent />
    </AdminAuthGate>
  );
}
