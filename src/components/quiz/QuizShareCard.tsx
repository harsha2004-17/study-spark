import { useState } from 'react';
import {
  Award,
  Clock,
  CheckCircle2,
  Copy,
  Check,
  Download,
  Share2,
  ShieldCheck,
  Sparkles,
  ExternalLink,
  MessageCircle,
  Instagram,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { notify } from '@/lib/notify';

const QUIZFORGE_URL = 'https://quizforge.in';

export interface QuizShareCardProps {
  quizTitle: string;
  score: number;
  total: number;
  percentage: number;
  timeTaken?: string;
  mode: 'exam' | 'practice';
  proctored?: boolean;
  anomaliesCount?: number;
}

function getPerformanceTier(percentage: number) {
  if (percentage >= 90) return { label: 'Mastery Achieved', accent: 'text-emerald-400', badgeBg: 'bg-emerald-500/20 border-emerald-400/40' };
  if (percentage >= 70) return { label: 'Strong Performance', accent: 'text-emerald-300', badgeBg: 'bg-emerald-500/15 border-emerald-400/30' };
  if (percentage >= 50) return { label: 'Steady Progress', accent: 'text-amber-300', badgeBg: 'bg-amber-500/15 border-amber-400/30' };
  return { label: 'Keep Building', accent: 'text-sky-300', badgeBg: 'bg-sky-500/15 border-sky-400/30' };
}

/**
 * Renders a branded PNG result card on an offscreen canvas so users can
 * download and share it directly to Instagram Stories/Feed or other platforms.
 */
function renderCardToPngBlob(props: QuizShareCardProps): Promise<Blob | null> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(null);
      return;
    }

    // Background gradient (Botanical Forest Atelier)
    const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
    grad.addColorStop(0, '#0B1D14');
    grad.addColorStop(0.55, '#122B1E');
    grad.addColorStop(1, '#08150E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    // Subtle decorative glow circles
    ctx.fillStyle = 'rgba(132, 199, 160, 0.08)';
    ctx.beginPath();
    ctx.arc(920, 180, 260, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(132, 199, 160, 0.05)';
    ctx.beginPath();
    ctx.arc(160, 1180, 240, 0, Math.PI * 2);
    ctx.fill();

    // Outer card border
    ctx.strokeStyle = 'rgba(132, 199, 160, 0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 48, 984, 1254);

    // Brand header
    ctx.fillStyle = '#84C7A0';
    ctx.font = '600 28px sans-serif';
    ctx.fillText('QUIZFORGE · STUDY ATELIER', 96, 135);

    const tier = getPerformanceTier(props.percentage);
    ctx.fillStyle = '#FAF7F2';
    ctx.font = '700 46px serif';
    ctx.fillText(tier.label, 96, 210);

    // Quiz title (wrapped)
    ctx.fillStyle = 'rgba(250, 247, 242, 0.82)';
    ctx.font = '500 34px sans-serif';
    const words = props.quizTitle.split(' ');
    let line = '';
    let y = 285;
    for (const word of words) {
      const testLine = line ? `${line} ${word}` : word;
      if (ctx.measureText(testLine).width > 880) {
        ctx.fillText(line, 96, y);
        line = word;
        y += 46;
        if (y > 390) break;
      } else {
        line = testLine;
      }
    }
    if (line && y <= 390) ctx.fillText(line, 96, y);

    // Circular score ring
    const cx = 540;
    const cy = 620;
    const r = 175;
    ctx.strokeStyle = 'rgba(250, 247, 242, 0.12)';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#84C7A0';
    ctx.lineWidth = 24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (Math.PI * 2 * Math.min(100, Math.max(0, props.percentage))) / 100;
    ctx.arc(cx, cy, r, startAngle, endAngle);
    ctx.stroke();

    ctx.fillStyle = '#FAF7F2';
    ctx.font = '700 96px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${props.percentage}%`, cx, cy + 20);
    ctx.fillStyle = '#84C7A0';
    ctx.font = '600 28px sans-serif';
    ctx.fillText('ACCURACY', cx, cy + 72);
    ctx.textAlign = 'left';

    // Stats boxes
    const stats = [
      { label: 'QUESTIONS', value: `${props.score} / ${props.total}` },
      { label: 'TIME TAKEN', value: props.timeTaken || 'Untimed' },
      { label: 'MODE', value: props.mode === 'exam' ? 'Exam Sim' : 'Practice' },
    ];
    stats.forEach((stat, i) => {
      const bx = 96 + i * 304;
      const by = 890;
      ctx.fillStyle = 'rgba(250, 247, 242, 0.06)';
      ctx.fillRect(bx, by, 280, 150);
      ctx.strokeStyle = 'rgba(132, 199, 160, 0.2)';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, 280, 150);

      ctx.fillStyle = '#84C7A0';
      ctx.font = '600 22px monospace';
      ctx.fillText(stat.label, bx + 24, by + 50);

      ctx.fillStyle = '#FAF7F2';
      ctx.font = '700 34px sans-serif';
      ctx.fillText(stat.value, bx + 24, by + 108);
    });

    // Footer with QuizForge site link
    ctx.strokeStyle = 'rgba(250, 247, 242, 0.15)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(96, 1140);
    ctx.lineTo(984, 1140);
    ctx.stroke();

    ctx.fillStyle = '#FAF7F2';
    ctx.font = '600 30px sans-serif';
    ctx.fillText('Practice smarter on QuizForge', 96, 1205);
    ctx.fillStyle = '#84C7A0';
    ctx.font = '600 28px monospace';
    ctx.fillText(QUIZFORGE_URL, 96, 1250);

    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export function QuizShareCard(props: QuizShareCardProps) {
  const {
    quizTitle,
    score,
    total,
    percentage,
    timeTaken,
    mode,
    proctored = false,
    anomaliesCount = 0,
  } = props;
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const tier = getPerformanceTier(percentage);
  const shareText = `I scored ${score}/${total} (${percentage}%) on "${quizTitle}"${
    timeTaken ? ` in ${timeTaken}` : ''
  } on QuizForge! 🎯\nTry it yourself: ${QUIZFORGE_URL}`;

  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      notify.success('Copied!', 'Result and QuizForge link copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify.error('Copy failed', 'Please copy the link manually.', 'share', 'QuizShareCard');
    }
  };

  const handleWhatsAppShare = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleXShare = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      `I scored ${score}/${total} (${percentage}%) on "${quizTitle}"${timeTaken ? ` in ${timeTaken}` : ''} on QuizForge!`
    )}&url=${encodeURIComponent(QUIZFORGE_URL)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadPng = async (forInstagram = false) => {
    setDownloading(true);
    try {
      const blob = await renderCardToPngBlob(props);
      if (!blob) throw new Error('Could not generate card image.');

      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = `quizforge-result-${percentage}pct.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objectUrl);

      if (forInstagram) {
        await navigator.clipboard.writeText(shareText).catch(() => {});
        notify.success(
          'Ready for Instagram!',
          'Card image downloaded and caption copied. Upload it to your Instagram Story or Post!'
        );
      } else {
        notify.success('Card downloaded', 'Saved as PNG image.');
      }
    } catch {
      notify.error('Download failed', 'Could not export card image.', 'general', 'QuizShareCard');
    } finally {
      setDownloading(false);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `QuizForge Result — ${quizTitle}`,
          text: shareText,
          url: QUIZFORGE_URL,
        });
        return;
      } catch {
        // user cancelled or unsupported
      }
    }
    await handleCopy();
  };

  return (
    <div className="w-full max-w-xl mx-auto space-y-4">
      {/* Attractive Shareable Result Card */}
      <div className="relative overflow-hidden rounded-2xl border border-[#84C7A0]/30 bg-gradient-to-br from-[#0B1D14] via-[#122B1E] to-[#08150E] text-[#FAF7F2] p-5 sm:p-7 shadow-xl">
        {/* Decorative subtle glow */}
        <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#84C7A0]/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 h-44 w-44 rounded-full bg-[#84C7A0]/10 blur-2xl" />

        {/* Top Row: Brand & Performance Tier */}
        <div className="relative flex flex-wrap items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-2 font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#84C7A0] font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            QuizForge
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${tier.badgeBg} ${tier.accent}`}
          >
            <Award className="h-3.5 w-3.5" />
            {tier.label}
          </span>
        </div>

        {/* Center Hero: Circular Score Ring + Title */}
        <div className="relative flex flex-col sm:flex-row items-center gap-5 sm:gap-6 mb-6">
          <div className="relative h-28 w-28 shrink-0 flex items-center justify-center">
            <svg className="h-28 w-28 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="rgba(250,247,242,0.12)"
                strokeWidth="7"
              />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="#84C7A0"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-tabular text-2xl font-bold text-[#FAF7F2]">
                {percentage}%
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[#84C7A0]">
                Score
              </span>
            </div>
          </div>

          <div className="text-center sm:text-left min-w-0 flex-1 space-y-1.5">
            <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#FAF7F2]/60">
              {mode === 'exam' ? 'Exam Simulation' : 'Practice Session'}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#FAF7F2] break-words leading-snug">
              {quizTitle}
            </h2>
            {proctored && (
              <div className="inline-flex items-center gap-1.5 text-xs text-[#84C7A0]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>
                  Proctored · {anomaliesCount === 0 ? 'Verified Clean' : `${anomaliesCount} alert(s)`}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="relative grid grid-cols-3 gap-2.5 sm:gap-3 mb-5">
          <div className="rounded-xl border border-[#FAF7F2]/10 bg-[#FAF7F2]/5 p-3 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-1 text-[10px] font-mono-tabular uppercase tracking-wider text-[#84C7A0] mb-1">
              <CheckCircle2 className="h-3 w-3 shrink-0" />
              Questions
            </div>
            <div className="font-mono-tabular text-sm sm:text-base font-semibold text-[#FAF7F2]">
              {score} / {total}
            </div>
          </div>

          <div className="rounded-xl border border-[#FAF7F2]/10 bg-[#FAF7F2]/5 p-3 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-1 text-[10px] font-mono-tabular uppercase tracking-wider text-[#84C7A0] mb-1">
              <Clock className="h-3 w-3 shrink-0" />
              Time
            </div>
            <div className="font-mono-tabular text-sm sm:text-base font-semibold text-[#FAF7F2] truncate">
              {timeTaken || 'Untimed'}
            </div>
          </div>

          <div className="rounded-xl border border-[#FAF7F2]/10 bg-[#FAF7F2]/5 p-3 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-1 text-[10px] font-mono-tabular uppercase tracking-wider text-[#84C7A0] mb-1">
              <Award className="h-3 w-3 shrink-0" />
              Accuracy
            </div>
            <div className="font-mono-tabular text-sm sm:text-base font-semibold text-[#FAF7F2]">
              {percentage}%
            </div>
          </div>
        </div>

        {/* Card Footer with QuizForge Site Link */}
        <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-[#FAF7F2]/15 pt-3.5 text-xs">
          <span className="text-[#FAF7F2]/70">Challenge yourself on QuizForge</span>
          <a
            href={QUIZFORGE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-[#84C7A0] hover:underline"
          >
            quizforge.in
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Social Share Bar */}
      <div className="rounded-xl border bg-card p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-xs font-medium text-muted-foreground text-center sm:text-left">
          Share your result card
        </span>
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleWhatsAppShare}
            className="gap-1.5 text-xs border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-400"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void handleDownloadPng(true)}
            disabled={downloading}
            className="gap-1.5 text-xs border-pink-500/30 hover:bg-pink-500/10 hover:text-pink-600 dark:hover:text-pink-400"
          >
            <Instagram className="h-3.5 w-3.5" />
            Instagram
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleXShare}
            className="gap-1.5 text-xs"
          >
            <span className="font-bold text-xs leading-none">𝕏</span>
            Post
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void handleDownloadPng(false)}
            disabled={downloading}
            className="gap-1.5 text-xs"
            title="Download Card Image"
          >
            <Download className="h-3.5 w-3.5" />
            Save
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void handleCopy()}
            className="gap-1.5 text-xs"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <Button
              type="button"
              size="sm"
              variant="default"
              onClick={() => void handleNativeShare()}
              className="gap-1.5 text-xs"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
