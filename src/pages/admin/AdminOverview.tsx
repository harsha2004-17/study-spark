import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  BookOpen,
  Activity,
  Cpu,
  Target,
  RefreshCw,
  Loader2,
  Clock,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SEO } from '@/components/SEO';
import { adminApi } from '@/features/admin/adminApi';
import { AdminAuthGate } from '@/features/admin/AdminAuthGate';
import { formatDurationCompact } from '@/lib/analyticsHelpers';

interface OverviewResponse {
  timezone: string;
  generatedAt: string;
  users: {
    total: number;
    activeUsers: number;
    dau: number;
    wau: number;
    mau: number;
    newSignupsToday: number;
    newSignupsWeek: number;
    newSignupsMonth: number;
    returningUsers: number;
    avgQuizzesPerUser: number;
    recentRegistrations: { id: string; email: string | null; created_at: string }[];
  };
  quizzes: {
    totalTemplates: number;
    totalCreated: number;
    totalAttempts: number;
    completedAttempts: number;
    inProgressAttempts: number;
    shareLinksCount: number;
  };
  today: {
    quizzesAttended: number;
    uniqueUsers: number;
    completions: number;
    avgTimeSeconds: number;
  };
  ai: {
    totalRequests: number;
    callsToday: number;
    successfulRequests: number;
    failedRequests: number;
    totalModelAttempts: number;
    avgResponseMs: number;
    topModels: { model: string; count: number }[];
  };
  performance: {
    avgCompletionTimeSeconds: number;
    avgScorePct: number;
    avgAccuracy: number;
    completionRate: number;
    avgAiResponseMs: number;
  };
  timeseries: {
    date: string;
    signups: number;
    attempts: number;
    completions: number;
    abandoned: number;
    uniqueAttendees: number;
    aiRequests: number;
    aiProviderAttempts: number;
  }[];
  quizPerformance: {
    mostAttended: { id: string; title: string; subject: string; attempts: number; completions: number; completionRate: number; avgScorePct: number }[];
    mostCompleted: { id: string; title: string; subject: string; attempts: number; completions: number; completionRate: number; avgScorePct: number }[];
    highestAvgScore: { id: string; title: string; subject: string; attempts: number; completions: number; completionRate: number; avgScorePct: number }[];
    lowestAvgScore: { id: string; title: string; subject: string; attempts: number; completions: number; completionRate: number; avgScorePct: number }[];
    popularSubjects: { subject: string; count: number }[];
  };
  recentActivity: {
    id: string;
    type: string;
    title: string;
    detail: string;
    timestamp: string;
    href?: string;
  }[];
}

function AdminOverviewContent() {
  const [range, setRange] = useState<'7d' | '30d' | '90d' | 'custom'>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [tz] = useState(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  });
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ range, tz });
      if (range === 'custom' && customFrom) params.set('from', customFrom);
      if (range === 'custom' && customTo) params.set('to', customTo);
      const res = await adminApi.request<OverviewResponse>(`/overview?${params.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin overview.');
    } finally {
      setLoading(false);
    }
  }, [range, customFrom, customTo, tz]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <SEO title="Admin Overview | QuizForge" description="Platform statistics and telemetry." robots="noindex, nofollow" />

      {/* Header & Range Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b pb-5">
        <div>
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-primary font-semibold">
            PLATFORM COMMAND CENTER
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground">
            Admin Overview
          </h1>
          {data && (
            <p className="text-xs text-muted-foreground mt-1">
              Timezone: <span className="font-mono-tabular">{data.timezone}</span> · Last updated:{' '}
              {new Date(data.generatedAt).toLocaleTimeString()}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['7d', '30d', '90d', 'custom'] as const).map((r) => (
            <Button
              key={r}
              type="button"
              size="sm"
              variant={range === r ? 'default' : 'outline'}
              onClick={() => setRange(r)}
              className="h-8 text-xs"
            >
              {r === 'custom' ? 'Custom' : `Last ${r}`}
            </Button>
          ))}
          {range === 'custom' && (
            <>
              <Input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="h-8 w-36 text-xs" />
              <Input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="h-8 w-36 text-xs" />
            </>
          )}
          <Button type="button" size="sm" variant="outline" onClick={() => void load()} className="h-8 gap-1.5 text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {loading && !data ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-6 text-center space-y-3">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={() => void load()}>Retry</Button>
        </div>
      ) : data ? (
        <>
          {/* Primary KPI Sections */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5">
            {/* Users */}
            <div className="rounded-xl border bg-card p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-mono-tabular uppercase tracking-wider">Users</span>
                <Users className="h-4 w-4 text-primary" />
              </div>
              <div className="font-mono-tabular text-2xl font-bold text-foreground">{data.users.total}</div>
              <div className="text-xs text-muted-foreground space-y-0.5">
                <div>Active (30d): <strong className="text-foreground">{data.users.activeUsers}</strong></div>
                <div>Today: +{data.users.newSignupsToday} · 7d: +{data.users.newSignupsWeek} · 30d: +{data.users.newSignupsMonth}</div>
              </div>
            </div>

            {/* Quizzes */}
            <div className="rounded-xl border bg-card p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-mono-tabular uppercase tracking-wider">Quizzes &amp; Attempts</span>
                <BookOpen className="h-4 w-4 text-primary" />
              </div>
              <div className="font-mono-tabular text-2xl font-bold text-foreground">{data.quizzes.totalAttempts}</div>
              <div className="text-xs text-muted-foreground space-y-0.5">
                <div>Templates: <strong className="text-foreground">{data.quizzes.totalTemplates}</strong> · Created: <strong className="text-foreground">{data.quizzes.totalCreated}</strong></div>
                <div>Completed: {data.quizzes.completedAttempts} · In progress: {data.quizzes.inProgressAttempts}</div>
              </div>
            </div>

            {/* Today's Activity */}
            <div className="rounded-xl border bg-card p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-mono-tabular uppercase tracking-wider">Today&apos;s Activity</span>
                <Activity className="h-4 w-4 text-primary" />
              </div>
              <div className="font-mono-tabular text-2xl font-bold text-foreground">{data.today.quizzesAttended}</div>
              <div className="text-xs text-muted-foreground space-y-0.5">
                <div>Unique attendees: <strong className="text-foreground">{data.today.uniqueUsers}</strong></div>
                <div>Completions: {data.today.completions} · Avg: {formatDurationCompact(data.today.avgTimeSeconds)}</div>
              </div>
            </div>

            {/* AI Usage */}
            <div className="rounded-xl border bg-card p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-mono-tabular uppercase tracking-wider">AI Requests</span>
                <Cpu className="h-4 w-4 text-primary" />
              </div>
              <div className="font-mono-tabular text-2xl font-bold text-foreground">{data.ai.totalRequests}</div>
              <div className="text-xs text-muted-foreground space-y-0.5">
                <div>Today: {data.ai.callsToday} · Provider attempts: <strong className="text-foreground">{data.ai.totalModelAttempts}</strong></div>
                <div>OK: {data.ai.successfulRequests} · Failed: {data.ai.failedRequests}</div>
              </div>
            </div>

            {/* Performance */}
            <div className="rounded-xl border bg-card p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-mono-tabular uppercase tracking-wider">Performance</span>
                <Target className="h-4 w-4 text-primary" />
              </div>
              <div className="font-mono-tabular text-2xl font-bold text-foreground">{data.performance.avgAccuracy}%</div>
              <div className="text-xs text-muted-foreground space-y-0.5">
                <div>Completion rate: <strong className="text-foreground">{data.performance.completionRate}%</strong></div>
                <div>Avg time: {formatDurationCompact(data.performance.avgCompletionTimeSeconds)} · AI: {data.performance.avgAiResponseMs}ms</div>
              </div>
            </div>
          </div>

          {/* Charts Row: User Growth & Quiz Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl border bg-card p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-sm text-foreground flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  User Registrations Over Time
                </h2>
                <span className="text-xs text-muted-foreground font-mono-tabular">{range}</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.timeseries}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} minTickGap={20} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="signups" name="Signups" stroke="#2f6f4e" fill="#2f6f4e" fillOpacity={0.22} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border bg-card p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-sm text-foreground flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  Quiz Activity Per Day
                </h2>
                <span className="text-xs text-muted-foreground font-mono-tabular">Attempts vs Completions</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.timeseries}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} minTickGap={20} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="attempts" name="Attempts" fill="#2f6f4e" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="completions" name="Completions" fill="#63b384" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="uniqueAttendees" name="Unique Users" fill="#d97706" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Engagement + Top AI Models + Popular Subjects */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="rounded-xl border bg-card p-4 sm:p-5 space-y-3">
              <h2 className="font-semibold text-sm text-foreground">User Engagement</h2>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border bg-muted/20 p-2.5">
                  <div className="text-[11px] text-muted-foreground">DAU</div>
                  <div className="font-mono-tabular text-lg font-bold">{data.users.dau}</div>
                </div>
                <div className="rounded-lg border bg-muted/20 p-2.5">
                  <div className="text-[11px] text-muted-foreground">WAU</div>
                  <div className="font-mono-tabular text-lg font-bold">{data.users.wau}</div>
                </div>
                <div className="rounded-lg border bg-muted/20 p-2.5">
                  <div className="text-[11px] text-muted-foreground">MAU</div>
                  <div className="font-mono-tabular text-lg font-bold">{data.users.mau}</div>
                </div>
              </div>
              <div className="text-xs space-y-1.5 pt-1 text-muted-foreground">
                <div className="flex justify-between">
                  <span>Avg Quizzes / User</span>
                  <span className="font-mono-tabular font-semibold text-foreground">{data.users.avgQuizzesPerUser}</span>
                </div>
                <div className="flex justify-between">
                  <span>Returning Users (2+ attempts)</span>
                  <span className="font-mono-tabular font-semibold text-foreground">{data.users.returningUsers}</span>
                </div>
              </div>
              <div className="border-t pt-2.5 space-y-1">
                <div className="text-xs font-medium text-foreground">Recent Registrations</div>
                {data.users.recentRegistrations.slice(0, 4).map((u) => (
                  <div key={u.id} className="flex justify-between text-xs text-muted-foreground gap-2">
                    <span className="truncate">{u.email || u.id}</span>
                    <span className="shrink-0">{new Date(u.created_at).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border bg-card p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-sm text-foreground">Top AI Models</h2>
                <Link to="/admin/ai-usage" className="text-xs text-primary hover:underline">Full AI Telemetry →</Link>
              </div>
              {data.ai.topModels.length === 0 ? (
                <p className="text-xs text-muted-foreground py-6 text-center">No AI requests logged yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.ai.topModels.map((m) => (
                    <div key={m.model} className="flex items-center justify-between text-xs border-b pb-2 last:border-b-0">
                      <span className="font-mono-tabular truncate text-foreground">{m.model}</span>
                      <span className="font-mono-tabular font-semibold text-primary shrink-0">{m.count} req</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="border-t pt-2.5 text-xs text-muted-foreground">
                Logical requests count 1 per user generation, distinct from multi-model fallback attempts ({data.ai.totalModelAttempts} total provider attempts).
              </div>
            </div>

            <div className="rounded-xl border bg-card p-4 sm:p-5 space-y-3">
              <h2 className="font-semibold text-sm text-foreground">Popular Subjects</h2>
              {data.quizPerformance.popularSubjects.length === 0 ? (
                <p className="text-xs text-muted-foreground py-6 text-center">No subject activity yet.</p>
              ) : (
                <div className="space-y-2">
                  {data.quizPerformance.popularSubjects.map((s) => (
                    <div key={s.subject} className="flex items-center justify-between text-xs border-b pb-1.5 last:border-b-0">
                      <span className="truncate text-foreground">{s.subject}</span>
                      <span className="font-mono-tabular font-semibold text-foreground">{s.count} attempts</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quiz Performance Leaderboards & Recent Activity Feed */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl border bg-card p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-sm text-foreground">Most Attended Quizzes</h2>
                <Link to="/admin/quizzes" className="text-xs text-primary hover:underline">Manage Quizzes →</Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-muted-foreground text-left">
                      <th className="py-2 pr-2">Quiz</th>
                      <th className="py-2 px-2 text-right">Attempts</th>
                      <th className="py-2 px-2 text-right">Done %</th>
                      <th className="py-2 pl-2 text-right">Avg Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.quizPerformance.mostAttended.map((q) => (
                      <tr key={q.id}>
                        <td className="py-2 pr-2 font-medium text-foreground max-w-[200px] truncate">{q.title}</td>
                        <td className="py-2 px-2 text-right font-mono-tabular">{q.attempts}</td>
                        <td className="py-2 px-2 text-right font-mono-tabular">{q.completionRate}%</td>
                        <td className="py-2 pl-2 text-right font-mono-tabular">{q.avgScorePct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border bg-card p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-sm text-foreground">Recent Activity Feed</h2>
                <Link to="/admin/activity" className="text-xs text-primary hover:underline">All Logs →</Link>
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {data.recentActivity.map((ev) => (
                  <Link
                    key={ev.id}
                    to={ev.href || '/admin/activity'}
                    className="flex items-start justify-between gap-3 rounded-lg border p-2.5 hover:bg-muted/30 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground">{ev.title}</div>
                      <div className="text-xs text-muted-foreground truncate">{ev.detail}</div>
                    </div>
                    <span className="text-[11px] font-mono-tabular text-muted-foreground shrink-0">
                      {new Date(ev.timestamp).toLocaleString()}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

export default function AdminOverview() {
  return (
    <AdminAuthGate>
      <AdminOverviewContent />
    </AdminAuthGate>
  );
}
