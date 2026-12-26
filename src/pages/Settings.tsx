import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings as SettingsIcon, Download, Loader2, Save } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { normalizeError } from '@/lib/errorNormalizer';
import { notify } from '@/lib/notify';
import type { ExamType } from '@/types/database';

export default function Settings() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [targetExam, setTargetExam] = useState<ExamType>('general');
  const [dailyGoal, setDailyGoal] = useState(10);

  useEffect(() => {
    if (!authLoading && !user) navigate('/auth');
  }, [user, authLoading, navigate]);

  const loadProfile = async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    const { data, error } = await supabase
      .from('profiles')
      .select('display_name, target_exam, daily_question_goal')
      .eq('id', user.id)
      .maybeSingle();
    if (error) {
      setLoadError(normalizeError(error, 'settings').userMessage);
      setLoading(false);
      return;
    }
    if (data) {
      setDisplayName(data.display_name || '');
      setTargetExam((data.target_exam as ExamType) || 'general');
      setDailyGoal(data.daily_question_goal || 10);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!user) return;
    void loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || loadError) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          display_name: displayName.trim() || null,
          target_exam: targetExam,
          daily_question_goal: Math.max(1, Math.min(500, Number(dailyGoal) || 10)),
        });
      if (error) throw error;
      notify.success('Preferences saved');
    } catch (err) {
      notify.error('Could not save settings', err, 'settings', 'Settings');
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = async () => {
    if (!user) return;
    setExporting(true);
    try {
      const [docs, quizzes, attempts] = await Promise.all([
        supabase.from('documents').select('id, title, filename, source_format, word_count, created_at').eq('user_id', user.id),
        supabase.from('quizzes').select('id, title, mode, exam_type, question_count, created_at').eq('user_id', user.id),
        supabase.from('quiz_attempts').select('id, quiz_id, score, total_questions, started_at, completed_at').eq('user_id', user.id),
      ]);

      const payload = {
        exportedAt: new Date().toISOString(),
        email: user.email,
        documents: docs.data || [],
        quizzes: quizzes.data || [],
        attempts: attempts.data || [],
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `quizforge-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Unable to export data.',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <Layout>
      <SEO title="Settings | QuizForge" description="Manage your study goals and account preferences." robots="noindex, nofollow" />
      <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6">
        <div className="border-b pb-5">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-primary font-semibold mb-1">
            PREFERENCES
          </div>
          <h1 className="font-display text-3xl font-semibold text-foreground">
            Settings & Study Goals
          </h1>
        </div>

        {loading || authLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : loadError ? (
          <div className="border border-destructive/40 rounded-xl p-6 bg-destructive/5 space-y-3">
            <h2 className="font-semibold text-foreground">Unable to load profile settings</h2>
            <p className="text-sm text-muted-foreground">{loadError}</p>
            <Button variant="outline" size="sm" onClick={() => void loadProfile()}>
              Retry
            </Button>
          </div>
        ) : (
          <>
            <form onSubmit={handleSave} className="border-b pb-8 space-y-5">
              <div className="space-y-2">
                <Label htmlFor="display-name">Display Name</Label>
                <Input id="display-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="target-exam">Default Target Exam</Label>
                <select
                  id="target-exam"
                  value={targetExam}
                  onChange={(e) => setTargetExam(e.target.value as ExamType)}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="general">General Practice</option>
                  <option value="gate">GATE</option>
                  <option value="jee">JEE</option>
                  <option value="neet">NEET</option>
                  <option value="upsc">UPSC</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="daily-goal">Daily Question Goal</Label>
                <Input
                  id="daily-goal"
                  type="number"
                  min={1}
                  max={500}
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(Number(e.target.value))}
                />
              </div>

              <Button type="submit" disabled={saving} className="gap-2">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Preferences
              </Button>
            </form>

            <div className="border-b pb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-semibold text-foreground text-sm">Export Your Study Data</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Download your documents metadata, quizzes, and attempt history as JSON.
                </p>
              </div>
              <Button variant="outline" onClick={handleExportData} disabled={exporting} className="gap-2">
                {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                Export JSON
              </Button>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
