import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Crown,
  Flame,
  GitBranch,
  Home,
  RotateCcw,
  Share2,
  ShieldAlert,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import { ACHIEVEMENTS, AchievementId, StageStars } from '../types/game';
import { soundEngine } from '../lib/audio';
import { createSeededRng, hashString } from '../lib/prng';
import {
  BRANCH_LEVELS_PER_TIER,
  evaluateReactionStageStars,
  getReactionStageConfig,
  isBossStage,
} from '../lib/stages';
import { ConfettiCanvas } from './ConfettiCanvas';

type Phase = 'IDLE' | 'WAITING' | 'DECOY' | 'GO' | 'TOO_EARLY' | 'HIT' | 'DONE';

const ROUND_LEVELS: Array<{ count: 3 | 5 | 7 | 10; label: string }> = [
  { count: 3, label: '3 سريع' },
  { count: 5, label: '5 كلاسيك' },
  { count: 7, label: '7 تركيز' },
  { count: 10, label: '10 ماراثون' },
];

function evaluateReaction(avgMs: number): { title: string; line: string; color: string } {
  if (avgMs <= 210) {
    return {
      title: 'أسرع من الصقر',
      line: 'رد فعلك مش بشري.. لو دخلت سباق فورمولا 1 هتكسبه!',
      color: '#16A34A',
    };
  }
  if (avgMs <= 260) {
    return {
      title: 'سرعة خارقة',
      line: 'عينك وصبعك متوصلين بكابل فايبر مباشر!',
      color: '#0EA5E9',
    };
  }
  if (avgMs <= 325) {
    return {
      title: 'طبيعي ومصحصح',
      line: 'مستوى ممتاز.. جولة كمان وهتنزل تحت الـ 260ms!',
      color: '#FACC15',
    };
  }
  return {
    title: 'البنج عالي شوية',
    line: 'صبعك وصل متأخر.. اشرب قهوة وجرب تاني!',
    color: '#FB2C5A',
  };
}

interface ReactionScreenProps {
  bestSingleMs: number;
  bestAvgMs: number;
  playerName?: string;
  initialRounds?: 3 | 5 | 7 | 10;
  initialStage?: number | null;
  onFinish: (data: {
    bestSingleMs: number;
    avgMs: number;
    trapDodges: number;
    rounds: 3 | 5 | 7 | 10;
    stageNumber?: number;
    stars?: StageStars | 0;
  }) => {
    isNewRecord: boolean;
    xpEarned: number;
    newlyUnlocked: AchievementId[];
  };
  onOpenMap?: (rounds: 3 | 5 | 7 | 10) => void;
  onExit: () => void;
}

export function ReactionScreen({
  bestSingleMs,
  bestAvgMs,
  playerName,
  initialRounds = 5,
  initialStage = null,
  onFinish,
  onOpenMap,
  onExit,
}: ReactionScreenProps) {
  const [phase, setPhase] = useState<Phase>('IDLE');
  const [totalRounds, setTotalRounds] = useState<3 | 5 | 7 | 10>(initialRounds);
  const [stageNum, setStageNum] = useState<number | null>(initialStage);
  const [decoyMode, setDecoyMode] = useState(true);
  const [times, setTimes] = useState<number[]>([]);
  const [trapDodges, setTrapDodges] = useState(0);
  const [lastMs, setLastMs] = useState<number | null>(null);
  const [earlyReason, setEarlyReason] = useState<'early' | 'decoy'>('early');
  const [copied, setCopied] = useState(false);
  const [resultInfo, setResultInfo] = useState<{
    isNewRecord: boolean;
    xpEarned: number;
    newlyUnlocked: AchievementId[];
    stars?: StageStars | 0;
  } | null>(null);

  const stageCfg = stageNum ? getReactionStageConfig(totalRounds, stageNum) : null;
  const rngRef = useRef<() => number>(
    initialStage
      ? createSeededRng(hashString(`mokhak-stage-reaction-${initialRounds}-${initialStage}`))
      : Math.random
  );

  const timerRef = useRef<number | null>(null);
  const decoyTimerRef = useRef<number | null>(null);
  const goTimeRef = useRef<number>(0);
  const decoyActiveRef = useRef(false);

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (decoyTimerRef.current !== null) {
      window.clearTimeout(decoyTimerRef.current);
      decoyTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const scheduleNextFlash = useCallback(
    (allowDecoy: boolean) => {
      clearTimers();
      decoyActiveRef.current = false;
      setPhase('WAITING');

      const rng = rngRef.current;
      const delay = 1400 + Math.floor(rng() * 2100);
      const decoyProb = stageCfg ? stageCfg.decoyChance : 0.45;
      if (allowDecoy && decoyMode && rng() < decoyProb) {
        // Show a mischievous decoy flash first (DO NOT TAP!)
        timerRef.current = window.setTimeout(() => {
          decoyActiveRef.current = true;
          setPhase('DECOY');
          soundEngine.playTrick();

          decoyTimerRef.current = window.setTimeout(() => {
            if (!decoyActiveRef.current) return;
            decoyActiveRef.current = false;
            setTrapDodges((d) => d + 1);
            setPhase('WAITING');
            timerRef.current = window.setTimeout(() => {
              goTimeRef.current = performance.now();
              setPhase('GO');
              soundEngine.playCountdownBeep(true);
            }, 900 + Math.floor(rng() * 1400));
          }, 1250);
        }, delay);
      } else {
        timerRef.current = window.setTimeout(() => {
          goTimeRef.current = performance.now();
          setPhase('GO');
          soundEngine.playCountdownBeep(true);
        }, delay);
      }
    },
    [clearTimers, decoyMode, stageCfg]
  );

  const startTest = (nextRounds: 3 | 5 | 7 | 10 = totalRounds, nextStage: number | null = stageNum) => {
    soundEngine.unlock();
    rngRef.current = nextStage
      ? createSeededRng(hashString(`mokhak-stage-reaction-${nextRounds}-${nextStage}`))
      : Math.random;
    setTotalRounds(nextRounds);
    setStageNum(nextStage);
    setTimes([]);
    setTrapDodges(0);
    setLastMs(null);
    setCopied(false);
    setResultInfo(null);
    scheduleNextFlash(true);
  };

  const handlePadPress = useCallback(() => {
    soundEngine.unlock();
    if (phase === 'IDLE') {
      startTest();
      return;
    }
    if (phase === 'WAITING' || phase === 'DECOY') {
      clearTimers();
      const wasDecoy = phase === 'DECOY';
      decoyActiveRef.current = false;
      setEarlyReason(wasDecoy ? 'decoy' : 'early');
      setPhase('TOO_EARLY');
      soundEngine.playWrong();
      return;
    }
    if (phase === 'TOO_EARLY' || phase === 'HIT') {
      scheduleNextFlash(true);
      return;
    }
    if (phase === 'GO') {
      const ms = Math.max(85, Math.round(performance.now() - goTimeRef.current));
      setLastMs(ms);
      const nextTimes = [...times, ms];
      setTimes(nextTimes);
      soundEngine.playCorrect(nextTimes.length, ms <= 220, false);

      if (nextTimes.length >= totalRounds) {
        const avgMs = Math.round(
          nextTimes.reduce((sum, t) => sum + t, 0) / nextTimes.length
        );
        const single = Math.min(...nextTimes);
        const stars = stageCfg ? evaluateReactionStageStars(avgMs, stageCfg.targetAvgMs) : undefined;
        const info = onFinish({
          bestSingleMs: single,
          avgMs,
          trapDodges,
          rounds: totalRounds,
          stageNumber: stageNum ?? undefined,
          stars,
        });
        setResultInfo({ ...info, stars });
        setPhase('DONE');
        soundEngine.playGameOver(info.isNewRecord || info.newlyUnlocked.length > 0);
      } else {
        setPhase('HIT');
      }
    }
  }, [clearTimers, onFinish, phase, scheduleNextFlash, stageCfg, stageNum, times, totalRounds, trapDodges]);

  // Spacebar support on desktop
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' && phase !== 'DONE') {
        e.preventDefault();
        handlePadPress();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handlePadPress, phase]);

  const avgMs =
    times.length > 0 ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
  const evalData = evaluateReaction(avgMs);
  const newBadges = resultInfo
    ? ACHIEVEMENTS.filter((a) => resultInfo.newlyUnlocked.includes(a.id))
    : [];

  let padBg = 'var(--bg-surface)';
  let padColor = 'var(--text-main)';
  if (phase === 'WAITING') {
    padBg = '#1E293B';
    padColor = '#FFFFFF';
  } else if (phase === 'DECOY') {
    padBg = '#FACC15';
    padColor = '#111318';
  } else if (phase === 'GO') {
    padBg = '#16A34A';
    padColor = '#FFFFFF';
  } else if (phase === 'TOO_EARLY') {
    padBg = '#E11D48';
    padColor = '#FFFFFF';
  } else if (phase === 'HIT') {
    padBg = '#0EA5E9';
    padColor = '#FFFFFF';
  }

  return (
    <main className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-2 pb-10">
      <ConfettiCanvas active={phase === 'DONE' && Boolean(resultInfo?.isNewRecord)} />

      {/* Round Level Selector + Decoy Toggle */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 mb-3">
        <div className="inline-grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[var(--pill-track)] border border-[var(--border-ink)]">
          {ROUND_LEVELS.map((lvl) => (
            <button
              key={lvl.count}
              type="button"
              disabled={phase === 'WAITING' || phase === 'GO' || phase === 'DECOY'}
              onClick={() => {
                setTotalRounds(lvl.count);
                setStageNum(null);
                rngRef.current = Math.random;
                setTimes([]);
                setTrapDodges(0);
                setLastMs(null);
                setPhase('IDLE');
              }}
              className={`px-2 py-1.5 rounded-xl text-[11px] font-display font-bold whitespace-nowrap transition-colors disabled:opacity-50 ${
                totalRounds === lvl.count
                  ? 'bg-[#F59E0B] text-[#111318]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              {lvl.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <button
            type="button"
            onClick={() => setDecoyMode((d) => !d)}
            disabled={phase === 'WAITING' || phase === 'GO' || phase === 'DECOY'}
            className={`px-3 py-1.5 rounded-xl border text-xs font-display font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap ${
              decoyMode
                ? 'bg-[#FACC15]/20 border-[#FACC15] text-[var(--text-gold)]'
                : 'bg-[var(--bg-surface)] border-[var(--border-ink)] text-[var(--text-muted)]'
            }`}
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>فخ: {decoyMode ? 'شغّال' : 'موقوف'}</span>
          </button>

          {onOpenMap && (
            <button
              type="button"
              onClick={() => onOpenMap(totalRounds)}
              disabled={phase === 'WAITING' || phase === 'GO' || phase === 'DECOY'}
              className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ink)] text-xs font-display font-bold text-[#F59E0B] hover:border-[#F59E0B] flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>{stageNum ? `${stageNum}/${BRANCH_LEVELS_PER_TIER}` : '300 فرع'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ink)] text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center gap-1 shrink-0"
          >
            <Home className="w-3.5 h-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {/* Round Progress */}
      <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] mb-3 px-1 flex-wrap gap-2">
        <span className="flex items-center gap-1.5">
          <Zap className="w-4 h-4 text-[#F59E0B]" />
          <span>
            الجولة <strong className="text-[var(--text-main)] tabular-nums">{Math.min(totalRounds, times.length + (phase === 'DONE' ? 0 : 1))}/{totalRounds}</strong>
          </span>
        </span>
        {stageNum && stageCfg && (
          <span className="inline-flex items-center gap-1.5 text-[#F59E0B] tabular-nums">
            <span>
              فرع {stageNum}/{BRANCH_LEVELS_PER_TIER} · الهدف ≤ {stageCfg.targetAvgMs}ms
            </span>
            {isBossStage(stageNum) && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#FACC15] text-[#111318] text-[10px] font-display font-black leading-none">
                <Crown className="w-3 h-3" />
                تتويج ×2
              </span>
            )}
          </span>
        )}
        {trapDodges > 0 && (
          <span className="text-[#22C55E]">
            تفاديت <strong className="tabular-nums">{trapDodges}</strong> فخ!
          </span>
        )}
      </div>

      {/* Big Interactive Tap Zone OR Final Result */}
      {phase === 'DONE' && resultInfo ? (
        <div className="arcade-card rounded-3xl p-6 sm:p-8 text-center animate-result-enter">
          <Trophy className="w-11 h-11 text-[#FACC15] mx-auto mb-2" />
          <p className="text-xs font-bold text-[var(--text-muted)]">
            {resultInfo.isNewRecord ? 'متوسط قياسي جديد!' : `نتيجة ${totalRounds} جولات`} · +{resultInfo.xpEarned} XP
          </p>
          <div className="font-display font-black text-5xl sm:text-6xl tabular-nums text-[var(--text-main)] mt-1">
            {avgMs}
            <span className="text-xl text-[var(--text-muted)] mr-1">ms</span>
          </div>
          <div
            className="mt-3 inline-flex items-center px-4 py-1.5 rounded-xl font-display font-black text-base text-[#0b0e14]"
            style={{ backgroundColor: evalData.color, color: evalData.color === '#FACC15' ? '#111318' : '#FFFFFF' }}
          >
            {evalData.title}
          </div>
          <p className="mt-3 text-sm sm:text-base font-bold text-[var(--text-subtle)]">
            {evalData.line}
          </p>

          <div className="mt-5 space-y-2 text-right max-w-sm mx-auto" dir="ltr">
            {(() => {
              const fastest = Math.min(...times);
              const maxT = Math.max(400, ...times);
              return times.map((t, i) => {
                const pct = Math.max(18, Math.min(100, Math.round((t / maxT) * 100)));
                const isFastest = t === fastest;
                return (
                  <div key={i} className="flex items-center gap-2.5">
                    <span className="text-[11px] font-bold text-[var(--text-muted)] w-6 shrink-0">
                      #{i + 1}
                    </span>
                    <div className="flex-1 h-5 rounded-lg bg-[var(--pill-track)] overflow-hidden">
                      <div
                        className="h-full rounded-lg transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isFastest ? '#16A34A' : '#0EA5E9',
                        }}
                      />
                    </div>
                    <span
                      className={`text-xs font-display font-black tabular-nums w-14 text-right shrink-0 ${
                        isFastest ? 'text-[#22C55E]' : 'text-[var(--text-main)]'
                      }`}
                    >
                      {t}ms
                    </span>
                  </div>
                );
              });
            })()}
          </div>

          {newBadges.length > 0 && (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {newBadges.map((b) => (
                <span
                  key={b.id}
                  className="px-3 py-1 rounded-xl font-display font-bold text-xs"
                  style={{ backgroundColor: b.accent, color: b.textColor }}
                >
                  وسام جديد: {b.title}
                </span>
              ))}
            </div>
          )}

          {stageNum && stageCfg && (
            <div className="mt-4 flex flex-col items-center gap-1">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-6 h-6 ${
                      s <= (resultInfo.stars || 0)
                        ? 'text-[#FACC15] fill-[#FACC15]'
                        : 'text-[var(--text-muted)] opacity-30'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-bold text-[var(--text-muted)] tabular-nums">
                {(resultInfo.stars || 0) > 0
                  ? `اجتزت الفرع #${stageNum} بنجاح!`
                  : `هدف الفرع #${stageNum}: أقل من ${stageCfg.targetAvgMs}ms`}
              </span>
            </div>
          )}

          <div className="mt-6 flex flex-col sm:flex-row gap-3 flex-wrap">
            {stageNum && stageNum < BRANCH_LEVELS_PER_TIER && (resultInfo.stars || 0) > 0 && (
              <button
                type="button"
                onClick={() => startTest(totalRounds, stageNum + 1)}
                className="arcade-btn-lg flex-1 py-3.5 px-6 rounded-2xl bg-[#F59E0B] text-[#111318] font-display font-black text-base flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <span>الفرع التالي #{stageNum + 1}</span>
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => startTest(totalRounds, stageNum)}
              className="arcade-btn-lg flex-1 py-3.5 px-6 rounded-2xl bg-[#16A34A] text-white font-display font-black text-base flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <RotateCcw className="w-5 h-5" />
              <span>{stageNum ? 'إعادة الفرع' : 'جرّب تاني'}</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const url =
                  typeof window !== 'undefined'
                    ? window.location.origin + window.location.pathname
                    : '';
                const fastest = Math.min(...times);
                const text = [
                  playerName?.trim() ? `تحدي من: ${playerName.trim()}` : null,
                  `«سرعة رد فعلك» — متوسط ${avgMs}ms (أسرع ضغطة ${fastest}ms)`,
                  `التقييم: ${evalData.title}`,
                  url,
                ]
                  .filter(Boolean)
                  .join('\n');
                if (typeof navigator !== 'undefined' && navigator.share) {
                  try {
                    await navigator.share({ title: 'سرعة رد فعلك', text });
                    return;
                  } catch {
                    // Fallback copy
                  }
                }
                try {
                  await navigator.clipboard.writeText(text);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2200);
                } catch {
                  // Ignore
                }
              }}
              className="arcade-btn py-3.5 px-6 rounded-2xl bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)] font-display font-black text-base flex items-center justify-center gap-2"
            >
              {copied ? <Check className="w-5 h-5" /> : <Share2 className="w-5 h-5" />}
              <span>{copied ? 'تم النسخ!' : 'شارك سرعتك'}</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="arcade-btn py-3.5 px-5 rounded-2xl bg-[var(--bg-surface-soft)] text-[var(--text-main)] border-[var(--border-ink)] font-display font-bold text-base"
            >
              الرئيسية
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            handlePadPress();
          }}
          className="w-full min-h-[300px] sm:min-h-[360px] rounded-3xl border-2 border-[#0b0e14] shadow-[0_12px_32px_-12px_rgba(0,0,0,0.5)] p-6 flex flex-col items-center justify-center text-center select-none transition-colors duration-100 active:scale-[0.99]"
          style={{ backgroundColor: padBg, color: padColor }}
        >
          {phase === 'IDLE' && (
            <>
              <Zap className="w-14 h-14 text-[#F59E0B] mb-4" />
              <span className="font-display font-black text-2xl sm:text-3xl">
                اضغط لما الشاشة تبقى خضرا!
              </span>
              <span className="mt-3 text-sm opacity-75 font-bold">
                {decoyMode
                  ? 'خلي بالك: الأصفر فخ! متضغطش غير على الأخضر'
                  : 'اضغط في أي مكان للبدء'}
              </span>
            </>
          )}
          {phase === 'WAITING' && (
            <>
              <span className="font-display font-black text-3xl sm:text-4xl">
                انتظر الأخضر...
              </span>
              <span className="mt-2 text-xs opacity-75 font-bold">متستعجلش!</span>
            </>
          )}
          {phase === 'DECOY' && (
            <>
              <ShieldAlert className="w-16 h-16 mb-3" />
              <span className="font-display font-black text-3xl sm:text-4xl">
                لأ! ده فخ أصفر!
              </span>
              <span className="mt-2 text-sm font-bold">متضغطش.. استنى الأخضر</span>
            </>
          )}
          {phase === 'GO' && (
            <>
              <Flame className="w-16 h-16 mb-2" />
              <span className="font-display font-black text-4xl sm:text-5xl">
                اضغط دلوقتي!
              </span>
            </>
          )}
          {phase === 'TOO_EARLY' && (
            <>
              <span className="font-display font-black text-3xl sm:text-4xl">
                {earlyReason === 'decoy' ? 'مخك اتخدع بالفخ!' : 'ضغطت بدري أوي!'}
              </span>
              <span className="mt-3 text-sm font-bold opacity-90">
                اضغط عشان تعيد الجولة دي
              </span>
            </>
          )}
          {phase === 'HIT' && lastMs !== null && (
            <>
              <span className="font-display font-black text-6xl sm:text-7xl tabular-nums leading-none">
                {lastMs}
                <span className="text-2xl mr-1">ms</span>
              </span>
              <span className="mt-3 text-sm font-bold opacity-90">
                اضغط للجولة اللي بعدها
              </span>
            </>
          )}
        </button>
      )}

      {/* Personal Best Strip */}
      <div className="mt-4 flex items-center justify-between text-xs font-bold text-[var(--text-muted)] px-1">
        <span>
          أسرع ضغطة:{' '}
          <strong className="text-[var(--text-main)] tabular-nums">
            {bestSingleMs > 0 ? `${bestSingleMs}ms` : '—'}
          </strong>
        </span>
        <span>
          أفضل متوسط:{' '}
          <strong className="text-[var(--text-main)] tabular-nums">
            {bestAvgMs > 0 ? `${bestAvgMs}ms` : '—'}
          </strong>
        </span>
      </div>
    </main>
  );
}
