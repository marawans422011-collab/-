import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Brain,
  Check,
  Crown,
  Download,
  GitBranch,
  Home,
  RotateCcw,
  Share2,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import { ACHIEVEMENTS, BrainSummary } from '../types/game';
import { evaluateBrainResult } from '../lib/brainEngine';
import { generateBrainStoryImage } from '../lib/messages';
import { BRANCH_LEVELS_PER_TIER, isBossStage } from '../lib/stages';
import { ConfettiCanvas } from './ConfettiCanvas';

interface BrainResultScreenProps {
  summary: BrainSummary;
  playerName?: string;
  onPlayAgain: () => void;
  onNextStage?: () => void;
  onOpenMap?: () => void;
  onPlayColors: () => void;
  onGoHome: () => void;
}

export function BrainResultScreen({
  summary,
  playerName,
  onPlayAgain,
  onNextStage,
  onOpenMap,
  onPlayColors,
  onGoHome,
}: BrainResultScreenProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const evalData = evaluateBrainResult(summary.score, summary.levelReached);
  const newBadges = ACHIEVEMENTS.filter((a) => summary.newlyUnlocked.includes(a.id));
  const isBoss = Boolean(summary.stageNumber && isBossStage(summary.stageNumber));
  const canNextStage = Boolean(
    summary.stageNumber &&
      summary.stageNumber < BRANCH_LEVELS_PER_TIER &&
      (summary.stageStars || 0) > 0 &&
      onNextStage
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return;
      if (canNextStage && onNextStage) onNextStage();
      else onPlayAgain();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canNextStage, onNextStage, onPlayAgain]);

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
    const text = [
      playerName?.trim() ? `تحدي من: ${playerName.trim()}` : null,
      `لعبة «فكّر قبل الوقت» — مخك بيضحك عليك`,
      `وصلت للمستوى ${summary.levelReached} وجبت ${summary.score} نقطة (${evalData.title})`,
      `الدقة: ${summary.accuracy}% · أطول سلسلة: ${summary.bestStreak}`,
      `تقدر تعديني؟`,
      url,
    ]
      .filter(Boolean)
      .join('\n');

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: 'فكّر قبل الوقت', text });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // Ignore
    }
  };

  const handleDownloadStory = async () => {
    setDownloading(true);
    try {
      const blob = await generateBrainStoryImage(
        summary,
        evalData.title,
        evalData.funnyLine,
        playerName
      );
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mokhak-brain-lv${summary.levelReached}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <main className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-3 pb-10">
      <ConfettiCanvas
        active={
          summary.isNewRecord ||
          summary.levelReached >= 8 ||
          (isBoss && (summary.stageStars || 0) > 0)
        }
      />

      <div className="arcade-card rounded-3xl p-6 sm:p-8 animate-result-enter">
        <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-[var(--text-muted)] pb-4 border-b border-[var(--border-ink)]">
          <span className="flex items-center gap-1.5 text-[#0EA5E9]">
            <Brain className="w-4 h-4" />
            <span>نتيجة فكّر قبل الوقت</span>
          </span>
          <span className="tabular-nums">
            المستوى {summary.levelReached}
            {summary.xpEarned ? ` · +${summary.xpEarned} XP` : ''}
          </span>
        </div>

        <div className="pt-6 pb-5 text-center">
          {summary.isNewRecord && (
            <div className="inline-flex items-center gap-1.5 mb-2 font-display font-black text-sm text-[var(--text-gold)]">
              <Trophy className="w-4 h-4" />
              <span>رقم قياسي جديد في الذكاء!</span>
            </div>
          )}

          <div className="font-display font-black text-[clamp(4rem,14vw,6rem)] leading-none tabular-nums text-[var(--text-main)]">
            {summary.score}
          </div>
          <p className="text-sm font-bold text-[var(--text-muted)] mt-1">نقطة</p>

          <div
            className="mt-4 inline-flex items-center px-4 py-1.5 rounded-xl border border-[#0b0e14] font-display font-black text-lg"
            style={{ backgroundColor: evalData.badgeColor, color: evalData.badgeText }}
          >
            {evalData.title}
          </div>

          <p className="mt-3 text-base font-bold text-[var(--text-subtle)] max-w-md mx-auto">
            {evalData.funnyLine}
          </p>

          {summary.stageNumber && summary.stageTargetSolved !== undefined && (
            <div className="mt-4 pt-4 border-t border-[var(--border-ink)] flex flex-col items-center gap-1.5">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-6 h-6 ${
                      s <= (summary.stageStars || 0)
                        ? 'text-[#FACC15] fill-[#FACC15]'
                        : 'text-[var(--text-muted)] opacity-30'
                    }`}
                  />
                ))}
              </div>
              {isBoss && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#FACC15] text-[#111318] text-[11px] font-display font-black">
                  <Crown className="w-3.5 h-3.5" />
                  {(summary.stageStars || 0) > 0 ? 'هزمت مرحلة التتويج · ×2 XP!' : 'مرحلة تتويج · ×2 XP عند الفوز'}
                </span>
              )}
              <p className="text-xs font-bold text-[var(--text-muted)] tabular-nums">
                فرع {summary.stageNumber}/{BRANCH_LEVELS_PER_TIER} ·{' '}
                {(summary.stageStars || 0) > 0
                  ? `اجتزت ${summary.stageTargetSolved} ألغاز بنجاح!`
                  : `الهدف: حل ${summary.stageTargetSolved} ألغاز قبل خسارة الأرواح`}
              </p>
            </div>
          )}
        </div>

        {newBadges.length > 0 && (
          <div className="mb-5 p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-strong)]">
            <p className="text-xs font-display font-black text-[var(--text-gold)] flex items-center gap-1.5 mb-2">
              <Award className="w-4 h-4" />
              <span>وسام جديد!</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {newBadges.map((b) => (
                <span
                  key={b.id}
                  className="px-3 py-1 rounded-xl font-display font-bold text-xs"
                  style={{ backgroundColor: b.accent, color: b.textColor }}
                >
                  {b.title}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-4 gap-3 py-5 border-y border-[var(--border-ink)] text-center">
          <div>
            <div className="font-display font-black text-2xl tabular-nums text-[#0EA5E9]">
              {summary.levelReached}
            </div>
            <div className="text-xs font-bold text-[var(--text-muted)]">المستوى</div>
          </div>
          <div>
            <div className="font-display font-black text-2xl tabular-nums text-[#22C55E]">
              {summary.solvedCount}
            </div>
            <div className="text-xs font-bold text-[var(--text-muted)]">صح</div>
          </div>
          <div>
            <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)]">
              {summary.bestStreak}
            </div>
            <div className="text-xs font-bold text-[var(--text-muted)]">السلسلة</div>
          </div>
          <div>
            <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)]">
              {summary.accuracy}%
            </div>
            <div className="text-xs font-bold text-[var(--text-muted)]">الدقة</div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          {summary.stageNumber &&
            summary.stageNumber < BRANCH_LEVELS_PER_TIER &&
            (summary.stageStars || 0) > 0 &&
            onNextStage && (
              <button
                type="button"
                onClick={onNextStage}
                className="arcade-btn-lg w-full py-4 rounded-2xl bg-[#16A34A] text-white font-display font-black text-lg flex items-center justify-center gap-2"
              >
                <span>الفرع التالي #{summary.stageNumber + 1}</span>
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}

          <button
            type="button"
            onClick={onPlayAgain}
            className="arcade-btn-lg w-full py-4 rounded-2xl bg-[#0EA5E9] hover:bg-[#0284C7] text-white font-display font-black text-lg flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-5 h-5" />
            <span>{summary.stageNumber ? 'إعادة هذا الفرع' : 'العب جولة ذكاء تانية'}</span>
          </button>

          {onOpenMap && (
            <button
              type="button"
              onClick={onOpenMap}
              className="arcade-btn w-full py-3 rounded-2xl bg-[var(--bg-surface-soft)] text-[var(--text-main)] border-[var(--border-ink)] font-display font-extrabold text-sm flex items-center justify-center gap-2"
            >
              <GitBranch className="w-4 h-4 text-[#0EA5E9]" />
              <span>خريطة الـ 300 فرع</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleShare}
              className="arcade-btn py-3.5 rounded-2xl bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)] font-display font-extrabold text-sm sm:text-base flex items-center justify-center gap-2"
            >
              {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              <span>{copied ? 'تم النسخ!' : 'تحدى صاحبك'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadStory}
              disabled={downloading}
              className="arcade-btn py-3.5 rounded-2xl bg-[var(--bg-surface-soft)] text-[var(--text-main)] border-[var(--border-ink)] font-display font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? 'تجهيز...' : 'صورة ستوري'}</span>
            </button>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[var(--border-ink)] flex items-center justify-between text-sm font-bold">
          <button
            type="button"
            onClick={onGoHome}
            className="text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center gap-1.5"
          >
            <Home className="w-4 h-4" />
            <span>الرئيسية</span>
          </button>
          <button
            type="button"
            onClick={onPlayColors}
            className="text-[#FB2C5A] hover:underline flex items-center gap-1"
          >
            <Zap className="w-4 h-4" />
            <span>لعبة الألوان</span>
          </button>
        </div>
      </div>
    </main>
  );
}
