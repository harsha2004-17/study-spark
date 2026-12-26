import { useCallback, useEffect, useState } from 'react';
import {
  Copy,
  Check,
  Share2,
  Mail,
  MessageCircle,
  Loader2,
  Users,
  Eye,
  Play,
  CheckCircle2,
  Link as LinkIcon,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { invokeEdgeFunction } from '@/lib/edgeClient';
import { normalizeError } from '@/lib/errorNormalizer';
import { notify } from '@/lib/notify';
import type { QuizShareLink } from '@/types/database';

interface ShareAnalyticsStats {
  visits: number;
  signups: number;
  attemptsStarted: number;
  attemptsCompleted: number;
}

interface QuizShareModalProps {
  quizId: string | null;
  quizTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QuizShareModal({ quizId, quizTitle, open, onOpenChange }: QuizShareModalProps) {
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [shareLink, setShareLink] = useState<QuizShareLink | null>(null);
  const [stats, setStats] = useState<ShareAnalyticsStats | null>(null);
  const [copied, setCopied] = useState(false);

  // Settings form state
  const [isEnabled, setIsEnabled] = useState(true);
  const [accessMode, setAccessMode] = useState<'link_only' | 'public'>('link_only');
  const [expiresAtLocal, setExpiresAtLocal] = useState('');
  const [maxParticipants, setMaxParticipants] = useState('');
  const [allowMultipleAttempts, setAllowMultipleAttempts] = useState(true);
  const [allowTemplateReuse, setAllowTemplateReuse] = useState(true);
  const [showResultsAfterSubmit, setShowResultsAfterSubmit] = useState(true);

  const syncFormFromLink = (link: QuizShareLink) => {
    setShareLink(link);
    setIsEnabled(link.is_enabled);
    setAccessMode(link.access_mode);
    setExpiresAtLocal(link.expires_at ? new Date(link.expires_at).toISOString().slice(0, 16) : '');
    setMaxParticipants(link.max_participants ? String(link.max_participants) : '');
    setAllowMultipleAttempts(link.allow_multiple_attempts);
    setAllowTemplateReuse(link.allow_template_reuse);
    setShowResultsAfterSubmit(link.show_results_after_submit);
  };

  const ensureShareLink = useCallback(async () => {
    if (!quizId) return;
    setLoading(true);
    setLoadError(null);
    try {
      const createData = await invokeEdgeFunction<{ shareLink?: QuizShareLink }>(
        'quiz-share',
        { action: 'create', quizId },
        { hint: 'share' }
      );

      if (!createData?.shareLink) {
        throw new Error('Unable to generate share link.');
      }

      const createdLink = createData.shareLink;
      syncFormFromLink(createdLink);

      // Load share analytics for this quiz (non-blocking)
      try {
        const analyticsData = await invokeEdgeFunction<{
          links?: Array<QuizShareLink & { stats?: ShareAnalyticsStats }>;
        }>('quiz-share', { action: 'analytics', quizId }, { hint: 'share' });
        const match = (analyticsData?.links || []).find((l) => l.id === createdLink.id);
        if (match?.stats) setStats(match.stats);
      } catch {
        // Ignore analytics load error when link itself succeeded
      }
    } catch (err) {
      const normalized = normalizeError(err, 'share');
      setLoadError(normalized.userMessage);
      notify.error('Could not open share settings', err, 'share', 'QuizShareModal');
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    if (open && quizId) {
      void ensureShareLink();
    }
  }, [open, quizId, ensureShareLink]);

  const shareUrl = shareLink
    ? `${window.location.origin}/share/${shareLink.share_token}`
    : '';

  const handleSaveSettings = async () => {
    if (!shareLink) return;
    setSaving(true);
    try {
      const parsedMax = maxParticipants.trim() ? Number(maxParticipants.trim()) : null;
      const updData = await invokeEdgeFunction<{ shareLink?: QuizShareLink }>(
        'quiz-share',
        {
          action: 'update',
          shareLinkId: shareLink.id,
          isEnabled,
          accessMode,
          expiresAt: expiresAtLocal ? new Date(expiresAtLocal).toISOString() : null,
          maxParticipants: parsedMax && parsedMax > 0 ? parsedMax : null,
          allowMultipleAttempts,
          allowTemplateReuse,
          showResultsAfterSubmit,
        },
        { hint: 'share' }
      );

      if (!updData?.shareLink) {
        throw new Error('Failed to save share settings.');
      }
      syncFormFromLink(updData.shareLink);
      notify.success('Share settings saved');
    } catch (err) {
      notify.error('Could not save share settings', err, 'share', 'QuizShareModal');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      notify.success('Share link copied!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify.error('Copy failed', 'Please copy the link manually.', 'share', 'QuizShareModal');
    }
  };

  const handleWhatsApp = () => {
    if (!shareUrl) return;
    const text = `Take this quiz "${quizTitle}" on QuizForge: ${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleEmail = () => {
    if (!shareUrl) return;
    const subject = `Quiz Invitation: ${quizTitle}`;
    const body = `You've been invited to attend "${quizTitle}" on QuizForge.\n\nOpen the quiz here: ${shareUrl}`;
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleNativeShare = async () => {
    if (!shareUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: quizTitle,
          text: `Attend "${quizTitle}" on QuizForge`,
          url: shareUrl,
        });
        return;
      } catch {
        // user cancelled
      }
    }
    await handleCopy();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-primary" />
            Share Quiz Template
          </DialogTitle>
          <DialogDescription className="truncate">
            {quizTitle}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="text-xs">Preparing your share link...</span>
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-5 text-center space-y-3">
            <p className="text-sm text-foreground">{loadError}</p>
            <Button type="button" size="sm" variant="outline" onClick={() => void ensureShareLink()}>
              Try Again
            </Button>
          </div>
        ) : shareLink ? (
          <div className="space-y-5">
            {/* Share URL + Copy */}
            <div className="space-y-2">
              <Label htmlFor="share-url-input" className="text-xs font-medium">
                Public Share Link
              </Label>
              <div className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <LinkIcon className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="share-url-input"
                    readOnly
                    value={shareUrl}
                    className="pl-8 text-xs font-mono-tabular"
                  />
                </div>
                <Button type="button" size="sm" variant="outline" onClick={() => void handleCopy()} className="gap-1.5 shrink-0">
                  {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
            </div>

            {/* Quick Social Share Buttons */}
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={handleWhatsApp} className="gap-1.5 text-xs">
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={handleEmail} className="gap-1.5 text-xs">
                <Mail className="h-3.5 w-3.5" />
                Email
              </Button>
              {typeof navigator !== 'undefined' && 'share' in navigator && (
                <Button type="button" size="sm" variant="outline" onClick={() => void handleNativeShare()} className="gap-1.5 text-xs">
                  <Share2 className="h-3.5 w-3.5" />
                  More Options
                </Button>
              )}
            </div>

            {/* Share Analytics Mini-Cards */}
            {stats && (
              <div className="grid grid-cols-4 gap-2 rounded-xl border bg-muted/20 p-3 text-center">
                <div>
                  <div className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
                    <Eye className="h-3 w-3" /> Visits
                  </div>
                  <div className="font-mono-tabular text-sm font-semibold text-foreground">{stats.visits}</div>
                </div>
                <div>
                  <div className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
                    <Users className="h-3 w-3" /> Signups
                  </div>
                  <div className="font-mono-tabular text-sm font-semibold text-foreground">{stats.signups}</div>
                </div>
                <div>
                  <div className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
                    <Play className="h-3 w-3" /> Started
                  </div>
                  <div className="font-mono-tabular text-sm font-semibold text-foreground">{stats.attemptsStarted}</div>
                </div>
                <div>
                  <div className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
                    <CheckCircle2 className="h-3 w-3" /> Done
                  </div>
                  <div className="font-mono-tabular text-sm font-semibold text-foreground">{stats.attemptsCompleted}</div>
                </div>
              </div>
            )}

            {/* Backend-Enforced Share Settings */}
            <div className="space-y-3 border-t pt-4">
              <div className="text-xs font-mono-tabular uppercase tracking-wider text-muted-foreground">
                Access &amp; Rules
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <Label className="text-sm">Enable Share Link</Label>
                  <p className="text-xs text-muted-foreground">Allow participants to open this link</p>
                </div>
                <Switch checked={isEnabled} onCheckedChange={setIsEnabled} />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <Label className="text-sm">Allow Multiple Attempts</Label>
                  <p className="text-xs text-muted-foreground">Participants can retake this quiz</p>
                </div>
                <Switch checked={allowMultipleAttempts} onCheckedChange={setAllowMultipleAttempts} />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <Label className="text-sm">Allow Template Reuse</Label>
                  <p className="text-xs text-muted-foreground">Every recipient gets an independent attempt</p>
                </div>
                <Switch checked={allowTemplateReuse} onCheckedChange={setAllowTemplateReuse} />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <Label className="text-sm">Show Results After Submit</Label>
                  <p className="text-xs text-muted-foreground">Reveal score and answer key upon completion</p>
                </div>
                <Switch checked={showResultsAfterSubmit} onCheckedChange={setShowResultsAfterSubmit} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="space-y-1">
                  <Label htmlFor="share-access-mode" className="text-xs">Visibility</Label>
                  <select
                    id="share-access-mode"
                    value={accessMode}
                    onChange={(e) => setAccessMode(e.target.value as 'link_only' | 'public')}
                    className="w-full h-9 rounded-md border bg-background px-2.5 text-xs"
                  >
                    <option value="link_only">Anyone with link</option>
                    <option value="public">Public</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="share-max-part" className="text-xs">Max Participants</Label>
                  <Input
                    id="share-max-part"
                    type="number"
                    min={1}
                    placeholder="Unlimited"
                    value={maxParticipants}
                    onChange={(e) => setMaxParticipants(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="share-expires" className="text-xs">Expires At</Label>
                  <Input
                    id="share-expires"
                    type="datetime-local"
                    value={expiresAtLocal}
                    onChange={(e) => setExpiresAtLocal(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="button" onClick={() => void handleSaveSettings()} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Save Share Settings
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
