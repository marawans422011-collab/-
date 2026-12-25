import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Brain,
  Check,
  Crown,
  Download,
  Flame,
  GitBranch,
  Heart,
  Home,
  RotateCcw,
  Share2,
  Star,
  Trophy,
} from 'lucide-react';
import { ACHIEVEMENTS, RoundSummary } from '../types/game';
import {
  buildShareText,
  evaluateResult,
  generateShareStoryImage,
  getModeDisplayLabel,
} from '../lib/messages';
import { BRANCH_LEVELS_PER_TIER, isBossStage } from '../lib/stages';
import { ConfettiCanvas } from './ConfettiCanvas';

interface ResultScreenProps {
  summary: RoundSummary;
  playerName?: string;
  onPlayAgain: () => void;
  onNextStage?: () => void;
  onOpenMap?: () => void;
  onSwitchToDaily: () => void;
  onSwitchToSurvival: () => void;
  onSwitchToBrain: () => void;
  onGoHome: () => void;
}

export function ResultScreen({
  summary,
  playerName,
  onPlayAgain,
  onNextStage,
  onOpenMap,
  onSwitchToDaily,
  onSwitchToSurvival,
  onSwitchToBrain,
  onGoHome,
}: ResultScreenProps) {
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'shared'>('idle');
  const [downloading, setDownloading] = useState(false);

  const evaluation = evaluateResult(summary);
  const modeLabel = getModeDisplayLabel(summary);
  const delta = summary.score - summary.previousBest;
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
    const text = buildShareText(summary, evaluation.title, playerName);

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'مخك بيضحك عليك',
          text,
        });
        setShareStatus('shared');
        window.setTimeout(() => setShareStatus('idle'), 2600);
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(text);
      setShareStatus('copied');
      window.setTimeout(() => setShareStatus('idle'), 2600);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
        setShareStatus('copied');
        window.setTimeout(() => setShareStatus('idle'), 2600);
      } finally {
        document.body.removeChild(area);
      }
    }
  };

  const handleDownloadStory = async () => {
    setDownloading(true);
    try {
      const blob = await generateShareStoryImage(
        summary,
        evaluation.title,
        evaluation.funnyLine,
        playerName
      );
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mokhak-${summary.mode}-${summary.score}.png`;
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
          summary.score >= 205 ||
          newBadges.length > 0 ||
          (isBoss && (summary.stageStars || 0) > 0)
        }
      />

      <div className="arcade-card rounded-3xl p-6 sm:p-8 animate-result-enter">
        {/* Top Meta Line */}
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[var(--text-muted)] pb-4 border-b border-[var(--border-ink)]">
          <span>{modeLabel}</span>
          <span className="tabular-nums">
            {summary.mode === 'survival' ? 'نهاية الأرواح' : 'نتيجة الجولة'}
            {summary.xpEarned ? ` · +${summary.xpEarned} XP` : ''}
          </span>
        </div>

        {/* Hero Score + Evaluation */}
        <div className="pt-6 pb-5 text-center">
          {summary.isNewRecord ? (
            <div className="inline-flex items-center gap-1.5 mb-2 font-display font-black text-sm text-[var(--text-gold)]">
              <Trophy className="w-4.5 h-4.5" />
              <span>
                رقم قياسي جديد!
                {summary.previousBest > 0 ? ` (+${delta} عن السابق)` : ''}
              </span>
            </div>
          ) : (
            summary.previousBest > 0 && (
              <p className="mb-2 text-xs font-bold text-[var(--text-muted)]">
                {delta === 0
                  ? 'عادلت أفضل رقم لك!'
                  : `باقي ${summary.previousBest - summary.score} نقطة وتكسر رقمك القياسي (${summary.previousBest})`}
              </p>
            )
          )}

          <div className="font-display font-black text-[clamp(4rem,15vw,6.25rem)] leading-none tabular-nums text-[var(--text-main)]">
            {summary.score}
          </div>
          <p className="text-sm font-bold text-[var(--text-muted)] mt-1">نقطة</p>

          <div
            className="mt-4 inline-flex items-center px-4 py-1.5 rounded-xl border border-[#0b0e14] font-display font-black text-lg sm:text-xl"
            style={{ backgroundColor: evaluation.badgeColor, color: evaluation.badgeText }}
          >
            {evaluation.title}
          </div>

          <p className="mt-3 text-base sm:text-lg font-bold text-[var(--text-subtle)] max-w-md mx-auto leading-relaxed">
            {evaluation.funnyLine}
          </p>

          {summary.stageNumber && summary.stageTargetScore !== undefined && (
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
                  ? `اجتزت الهدف (${summary.stageTargetScore}) بنجاح!`
                  : `الهدف المطلوب: ${summary.stageTargetScore} نقطة`}
              </p>
            </div>
          )}
        </div>

        {/* Newly Unlocked Achievements */}
        {newBadges.length > 0 && (
          <div className="mb-5 p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-strong)]">
            <p className="text-xs font-display font-black text-[var(--text-gold)] flex items-center gap-1.5 mb-2">
              <Award className="w-4 h-4" />
              <span>وسام جديد مفتوح!</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {newBadges.map((b) => (
                <div
                  key={b.id}
                  className="px-3 py-1 rounded-xl font-display font-bold text-xs"
                  style={{ backgroundColor: b.accent, color: b.textColor }}
                >
                  {b.title} — <span className="font-body font-medium">{b.desc}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Unboxed Clean Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-y border-[var(--border-ink)] text-center">
          <div>
            <div className="font-display font-black text-2xl sm:text-3xl tabular-nums text-[#22C55E]">
              {summary.correctCount}
            </div>
            <div className="text-xs font-bold text-[var(--text-muted)] mt-0.5">صح</div>
          </div>

          <div>
            <div className="font-display font-black text-2xl sm:text-3xl tabular-nums text-[#FB2C5A]">
              {summary.wrongCount + summary.timeoutCount}
            </div>
            <div className="text-xs font-bold text-[var(--text-muted)] mt-0.5">غلط</div>
          </div>

          <div>
            <div className="font-display font-black text-2xl sm:text-3xl tabular-nums text-[var(--text-main)] flex items-center justify-center gap-1">
              <Flame className="w-5 h-5 text-[#FB2C5A]" />
              <span>{summary.bestStreak}</span>
            </div>
            <div className="text-xs font-bold text-[var(--text-muted)] mt-0.5">أطول سلسلة</div>
          </div>

          <div>
            <div className="font-display font-black text-2xl sm:text-3xl tabular-nums text-[var(--text-main)]">
              {summary.accuracy}%
            </div>
            <div className="text-xs font-bold text-[var(--text-muted)] mt-0.5">الدقة</div>
          </div>
        </div>

        {/* Extra Round Highlights */}
        <div className="pt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-bold text-[var(--text-muted)]">
          {summary.avgReactionMs > 0 && (
            <span className="tabular-nums">
              رد الفعل:{' '}
              <strong className="text-[var(--text-main)]">
                {(summary.avgReactionMs / 1000).toFixed(2)}ث
              </strong>
            </span>
          )}
          {summary.tricksCleared > 0 && (
            <span>
              خدع ناجحة:{' '}
              <strong className="text-[var(--text-main)] tabular-nums">
                {summary.tricksCleared}
              </strong>
            </span>
          )}
          {summary.feverHits > 0 && (
            <span>
              ضربات نار:{' '}
              <strong className="text-[#F97316] tabular-nums">{summary.feverHits}</strong>
            </span>
          )}
          {summary.timeBonusesEarned > 0 && (
            <span>
              وقت إضافي:{' '}
              <strong className="text-[#38BDF8] tabular-nums">
                +{summary.timeBonusesEarned * 2}ث
              </strong>
            </span>
          )}
        </div>

        {/* Mini Round Timeline */}
        {summary.answers.length > 0 && (
          <div className="pt-4">
            <div className="flex flex-wrap justify-center gap-1.5" aria-label="ملخص الإجابات">
              {summary.answers.map((a, idx) => (
                <span
                  key={idx}
                  title={a.correct ? 'إجابة صحيحة' : a.timedOut ? 'انتهى الوقت' : 'إجابة خاطئة'}
                  className={`h-3.5 w-3.5 rounded-sm ${
                    a.correct ? 'bg-[#22C55E]' : 'bg-[#FB2C5A]'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Primary Action Buttons */}
        <div className="mt-7 flex flex-col gap-3">
          {summary.stageNumber &&
            summary.stageNumber < BRANCH_LEVELS_PER_TIER &&
            (summary.stageStars || 0) > 0 &&
            onNextStage && (
              <button
                type="button"
                onClick={onNextStage}
                className="arcade-btn-lg w-full py-4 px-6 rounded-2xl bg-[#16A34A] text-white font-display font-black text-lg flex items-center justify-center gap-2"
              >
                <span>الفرع التالي #{summary.stageNumber + 1}</span>
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}

          <button
            type="button"
            onClick={onPlayAgain}
            className="arcade-btn-lg w-full py-4 px-6 rounded-2xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white font-display font-black text-lg flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-5 h-5" />
            <span>{summary.stageNumber ? 'إعادة هذا الفرع' : 'العب مرة أخرى'}</span>
          </button>

          {onOpenMap && (
            <button
              type="button"
              onClick={onOpenMap}
              className="arcade-btn w-full py-3 px-4 rounded-2xl bg-[var(--bg-surface-soft)] text-[var(--text-main)] border-[var(--border-ink)] font-display font-extrabold text-sm flex items-center justify-center gap-2"
            >
              <GitBranch className="w-4 h-4 text-[var(--text-gold)]" />
              <span>خريطة الـ 300 فرع</span>
            </button>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleShare}
              className="arcade-btn py-3.5 px-4 rounded-2xl bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)] font-display font-extrabold text-base flex items-center justify-center gap-2"
            >
              {shareStatus === 'copied' || shareStatus === 'shared' ? (
                <>
                  <Check className="w-5 h-5" />
                  <span>{shareStatus === 'copied' ? 'تم النسخ!' : 'تمت المشاركة!'}</span>
                </>
              ) : (
                <>
                  <Share2 className="w-5 h-5" />
                  <span>تحدى صاحبك</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadStory}
              disabled={downloading}
              className="arcade-btn py-3.5 px-4 rounded-2xl bg-[var(--bg-surface-soft)] text-[var(--text-main)] border-[var(--border-ink)] font-display font-extrabold text-base flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Download className="w-5 h-5" />
              <span>{downloading ? 'جارٍ التجهيز...' : 'حفظ صورة ستوري'}</span>
            </button>
          </div>
        </div>

        {/* Footer Secondary Links */}
        <div className="mt-6 pt-4 border-t border-[var(--border-ink)] flex items-center justify-between gap-2 text-xs sm:text-sm font-bold flex-wrap">
          <button
            type="button"
            onClick={onGoHome}
            className="text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center gap-1.5 transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>الرئيسية</span>
          </button>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onSwitchToBrain}
              className="text-[#0EA5E9] hover:underline flex items-center gap-1 transition-colors"
            >
              <Brain className="w-3.5 h-3.5" />
              <span>لعبة الذكاء</span>
            </button>
            {summary.mode !== 'survival' && (
              <button
                type="button"
                onClick={onSwitchToSurvival}
                className="text-[#FB2C5A] hover:underline flex items-center gap-1 transition-colors"
              >
                <Heart className="w-3.5 h-3.5 fill-current" />
                <span>الموت المفاجئ</span>
              </button>
            )}
            {summary.mode !== 'daily' && (
              <button
                type="button"
                onClick={onSwitchToDaily}
                className="text-[var(--text-gold)] hover:underline transition-colors"
              >
                اليومي
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
