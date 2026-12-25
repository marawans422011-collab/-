import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Crown,
  Delete,
  GitBranch,
  Home,
  KeyRound,
  RotateCcw,
  Share2,
  Star,
  Trophy,
} from 'lucide-react';
import { ACHIEVEMENTS, AchievementId, StageStars } from '../types/game';
import { soundEngine } from '../lib/audio';
import { createSeededRng, hashString, shuffleWithRng } from '../lib/prng';
import { BRANCH_LEVELS_PER_TIER, evaluateCodeStageStars, isBossStage } from '../lib/stages';
import { ConfettiCanvas } from './ConfettiCanvas';

type DigitStatus = 'exact' | 'present' | 'absent';
type CodeLevel = 3 | 4 | 5 | 6;

interface GuessRow {
  digits: string[];
  statuses: DigitStatus[];
}

const CODE_LEVELS: CodeLevel[] = [3, 4, 5, 6];

function getMaxAttempts(len: CodeLevel): number {
  if (len === 6) return 9;
  if (len === 5) return 8;
  return 7;
}

function generateSecret(length: CodeLevel, stageNumber?: number | null): string[] {
  const pool = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const rng = stageNumber
    ? createSeededRng(hashString(`mokhak-stage-code-${length}-${stageNumber}`))
    : Math.random;
  return shuffleWithRng(pool, rng).slice(0, length);
}

function evaluateGuess(guess: string[], secret: string[]): DigitStatus[] {
  const statuses: DigitStatus[] = Array(guess.length).fill('absent');
  const secretCopy: Array<string | null> = [...secret];

  // First pass: exact position matches
  for (let i = 0; i < guess.length; i += 1) {
    if (guess[i] === secretCopy[i]) {
      statuses[i] = 'exact';
      secretCopy[i] = null;
    }
  }
  // Second pass: present in wrong position
  for (let i = 0; i < guess.length; i += 1) {
    if (statuses[i] === 'exact') continue;
    const foundIdx = secretCopy.indexOf(guess[i]);
    if (foundIdx !== -1) {
      statuses[i] = 'present';
      secretCopy[foundIdx] = null;
    }
  }
  return statuses;
}

interface CodebreakerScreenProps {
  wins: number;
  streak: number;
  bestGuesses: number;
  playerName?: string;
  initialDigits?: CodeLevel;
  initialStage?: number | null;
  onFinish: (data: {
    won: boolean;
    guesses: number;
    digitsCount: CodeLevel;
    stageNumber?: number;
    stars?: StageStars | 0;
  }) => {
    xpEarned: number;
    newlyUnlocked: AchievementId[];
  };
  onOpenMap?: (len: CodeLevel) => void;
  onExit: () => void;
}

export function CodebreakerScreen({
  wins,
  streak,
  bestGuesses,
  playerName,
  initialDigits = 4,
  initialStage = null,
  onFinish,
  onOpenMap,
  onExit,
}: CodebreakerScreenProps) {
  const [digitsCount, setDigitsCount] = useState<CodeLevel>(initialDigits);
  const [stageNum, setStageNum] = useState<number | null>(initialStage);
  const maxAttempts = getMaxAttempts(digitsCount);
  const [secret, setSecret] = useState<string[]>(() =>
    generateSecret(initialDigits, initialStage)
  );
  const [guesses, setGuesses] = useState<GuessRow[]>([]);
  const [current, setCurrent] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [gameState, setGameState] = useState<'playing' | 'won' | 'lost'>('playing');
  const [resultInfo, setResultInfo] = useState<{
    xpEarned: number;
    newlyUnlocked: AchievementId[];
    stars?: StageStars | 0;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const startNew = useCallback((len: CodeLevel, nextStage: number | null = null) => {
    soundEngine.unlock();
    soundEngine.playStart();
    setDigitsCount(len);
    setStageNum(nextStage);
    setSecret(generateSecret(len, nextStage));
    setGuesses([]);
    setCurrent([]);
    setErrorMsg(null);
    setGameState('playing');
    setResultInfo(null);
    setCopied(false);
  }, []);

  const pushDigit = useCallback(
    (d: string) => {
      if (gameState !== 'playing') return;
      if (current.length >= digitsCount) return;
      if (current.includes(d)) {
        setErrorMsg('الأرقام بدون تكرار!');
        window.setTimeout(() => setErrorMsg(null), 1100);
        return;
      }
      soundEngine.unlock();
      soundEngine.playClick();
      setErrorMsg(null);
      setCurrent((prev) => [...prev, d]);
    },
    [current, digitsCount, gameState]
  );

  const popDigit = useCallback(() => {
    if (gameState !== 'playing') return;
    setErrorMsg(null);
    setCurrent((prev) => prev.slice(0, -1));
  }, [gameState]);

  const submitGuess = useCallback(() => {
    if (gameState !== 'playing') return;
    if (current.length !== digitsCount) {
      setErrorMsg(`اكتب ${digitsCount} أرقام أولًا`);
      window.setTimeout(() => setErrorMsg(null), 1100);
      return;
    }

    const statuses = evaluateGuess(current, secret);
    const nextGuesses = [...guesses, { digits: current, statuses }];
    setGuesses(nextGuesses);
    setCurrent([]);
    setErrorMsg(null);

    const won = statuses.every((s) => s === 'exact');
    if (won) {
      setGameState('won');
      const stars = evaluateCodeStageStars(true, nextGuesses.length, maxAttempts);
      const info = onFinish({
        won: true,
        guesses: nextGuesses.length,
        digitsCount,
        stageNumber: stageNum ?? undefined,
        stars,
      });
      setResultInfo({ ...info, stars });
      soundEngine.playGameOver(true);
    } else if (nextGuesses.length >= maxAttempts) {
      setGameState('lost');
      const info = onFinish({
        won: false,
        guesses: nextGuesses.length,
        digitsCount,
        stageNumber: stageNum ?? undefined,
        stars: 0,
      });
      setResultInfo({ ...info, stars: 0 });
      soundEngine.playWrong();
    } else {
      const exactCount = statuses.filter((s) => s === 'exact').length;
      if (exactCount > 0) soundEngine.playCorrect(exactCount, false, false);
      else soundEngine.playClick();
    }
  }, [current, digitsCount, gameState, guesses, maxAttempts, onFinish, secret, stageNum]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (gameState !== 'playing') return;
      if (/^[0-9]$/.test(e.key)) {
        pushDigit(e.key);
      } else if (e.key === 'Backspace') {
        popDigit();
      } else if (e.key === 'Enter') {
        submitGuess();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameState, popDigit, pushDigit, submitGuess]);

  // Track best known status per digit for the keypad
  const keyStatus: Record<string, DigitStatus> = {};
  guesses.forEach((row) => {
    row.digits.forEach((d, idx) => {
      const st = row.statuses[idx];
      const prev = keyStatus[d];
      if (st === 'exact' || (st === 'present' && prev !== 'exact') || !prev) {
        keyStatus[d] = st;
      }
    });
  });

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
    const grid = guesses
      .map((row) =>
        row.statuses
          .map((s) => (s === 'exact' ? '🟩' : s === 'present' ? '🟨' : '⬛'))
          .join('')
      )
      .join('\n');
    const text = [
      playerName?.trim() ? `تحدي من: ${playerName.trim()}` : null,
      `«الرمز السري» (${digitsCount} أرقام) — ${gameState === 'won' ? `${guesses.length}/${maxAttempts}` : `X/${maxAttempts}`}`,
      grid,
      url,
    ]
      .filter(Boolean)
      .join('\n');

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: 'الرمز السري', text });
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
  };

  const newBadges = resultInfo
    ? ACHIEVEMENTS.filter((a) => resultInfo.newlyUnlocked.includes(a.id))
    : [];

  return (
    <main className="w-full max-w-lg mx-auto px-4 pt-2 pb-10">
      <ConfettiCanvas active={gameState === 'won'} />

      {/* Top Controls */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="inline-grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[var(--pill-track)] border border-[var(--border-ink)]">
          {CODE_LEVELS.map((len) => (
            <button
              key={len}
              type="button"
              onClick={() => startNew(len)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-display font-bold transition-colors whitespace-nowrap ${
                digitsCount === len
                  ? 'bg-[#14B8A6] text-white'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              {len} أرقام
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {onOpenMap && (
            <button
              type="button"
              onClick={() => onOpenMap(digitsCount)}
              className={`px-2.5 h-9 rounded-xl border text-xs font-display font-bold flex items-center gap-1 whitespace-nowrap ${
                stageNum && isBossStage(stageNum)
                  ? 'bg-[#FACC15] border-[#FACC15] text-[#111318]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-ink)] text-[#14B8A6] hover:border-[#14B8A6]'
              }`}
              title={stageNum && isBossStage(stageNum) ? 'مرحلة تتويج (خبرة ×2)' : 'خريطة الـ 300 فرع'}
            >
              {stageNum && isBossStage(stageNum) ? (
                <Crown className="w-3.5 h-3.5" />
              ) : (
                <GitBranch className="w-3.5 h-3.5" />
              )}
              <span>
                {stageNum
                  ? isBossStage(stageNum)
                    ? `${stageNum} · ×2`
                    : `${stageNum}/${BRANCH_LEVELS_PER_TIER}`
                  : '300 فرع'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => startNew(digitsCount, stageNum)}
            className="w-9 h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ink)] flex items-center justify-center text-[var(--text-main)]"
            aria-label="رمز جديد"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onExit}
            className="px-3 h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ink)] text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center gap-1"
          >
            <Home className="w-3.5 h-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {/* Legend + Mini Stats */}
      <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-muted)] mb-3 px-1 flex-wrap gap-2">
        <span className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#16A34A]" /> بمكانه
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#FACC15]" /> بمكان تاني
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#334155]" /> مش موجود
          </span>
        </span>
        <span className="tabular-nums">
          انتصارات: <strong className="text-[var(--text-main)]">{wins}</strong> · سلسلة:{' '}
          <strong className="text-[var(--text-main)]">{streak}</strong>
        </span>
      </div>

      {/* Board */}
      <div className="arcade-card rounded-3xl p-4 sm:p-5 space-y-2 mb-4" dir="ltr">
        {Array.from({ length: maxAttempts }).map((_, rowIdx) => {
          const past = guesses[rowIdx];
          const isCurrent = rowIdx === guesses.length && gameState === 'playing';
          const tileCls =
            digitsCount === 6
              ? 'w-10 h-10 sm:w-12 sm:h-11 text-lg sm:text-xl'
              : digitsCount === 5
              ? 'w-11 h-10 sm:w-13 sm:h-11 text-xl'
              : 'w-12 h-11 sm:w-14 sm:h-12 text-2xl';

          return (
            <div key={rowIdx} className="flex items-center justify-center gap-1.5 sm:gap-2">
              {Array.from({ length: digitsCount }).map((__, colIdx) => {
                if (past) {
                  const st = past.statuses[colIdx];
                  const bg =
                    st === 'exact'
                      ? '#16A34A'
                      : st === 'present'
                      ? '#FACC15'
                      : '#334155';
                  const fg = st === 'present' ? '#111318' : '#FFFFFF';
                  return (
                    <div
                      key={colIdx}
                      className={`${tileCls} rounded-xl border border-[#0b0e14] font-display font-black tabular-nums flex items-center justify-center animate-word-pop`}
                      style={{ backgroundColor: bg, color: fg }}
                    >
                      {past.digits[colIdx]}
                    </div>
                  );
                }

                const ch = isCurrent ? current[colIdx] : '';
                return (
                  <div
                    key={colIdx}
                    className={`${tileCls} rounded-xl border-2 font-display font-black tabular-nums flex items-center justify-center ${
                      ch
                        ? 'border-[#14B8A6] bg-[var(--bg-surface-soft)] text-[var(--text-main)]'
                        : 'border-[var(--border-ink)] bg-[var(--bg-surface-muted)] text-[var(--text-muted)]'
                    }`}
                  >
                    {ch}
                  </div>
                );
              })}
            </div>
          );
        })}

        {errorMsg && (
          <p className="pt-1 text-center text-xs font-bold text-[#FB2C5A]" dir="rtl">
            {errorMsg}
          </p>
        )}
      </div>

      {/* End Banner OR Numeric Keypad */}
      {gameState !== 'playing' && resultInfo ? (
        <div className="arcade-card rounded-3xl p-5 text-center animate-result-enter">
          {gameState === 'won' ? (
            <Trophy className="w-10 h-10 text-[#FACC15] mx-auto mb-1" />
          ) : (
            <KeyRound className="w-10 h-10 text-[#FB2C5A] mx-auto mb-1" />
          )}
          <h2 className="font-display font-black text-2xl text-[var(--text-main)]">
            {gameState === 'won'
              ? `فكيت الرمز في ${guesses.length} محاولات!`
              : 'انتهت المحاولات!'}
          </h2>
          <p className="text-sm font-bold text-[var(--text-muted)] mt-1 tabular-nums">
            الرمز السري كان:{' '}
            <strong className="text-[#14B8A6] font-display text-lg tracking-widest" dir="ltr">
              {secret.join('')}
            </strong>{' '}
            · +{resultInfo.xpEarned} XP
          </p>

          {newBadges.length > 0 && (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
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

          {gameState === 'won' && stageNum && (resultInfo.stars || 0) > 0 && (
            <div className="mt-2.5 flex items-center justify-center gap-1">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-5 h-5 ${
                    s <= (resultInfo.stars || 0)
                      ? 'text-[#FACC15] fill-[#FACC15]'
                      : 'text-[var(--text-muted)] opacity-30'
                  }`}
                />
              ))}
              <span className="text-xs font-bold text-[var(--text-muted)] mr-1 tabular-nums">
                فرع {stageNum}/{BRANCH_LEVELS_PER_TIER}
              </span>
            </div>
          )}

          <div className="mt-4 flex flex-col sm:flex-row gap-2.5 flex-wrap">
            {gameState === 'won' && stageNum && stageNum < BRANCH_LEVELS_PER_TIER ? (
              <button
                type="button"
                onClick={() => startNew(digitsCount, stageNum + 1)}
                className="arcade-btn flex-1 py-3 rounded-2xl bg-[#14B8A6] text-white font-display font-black text-sm flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <span>الفرع التالي #{stageNum + 1}</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : gameState === 'won' && digitsCount < 6 ? (
              <button
                type="button"
                onClick={() => startNew((digitsCount + 1) as CodeLevel, stageNum ? 1 : null)}
                className="arcade-btn flex-1 py-3 rounded-2xl bg-[#14B8A6] text-white font-display font-black text-sm flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <span>الأصعب ({digitsCount + 1})</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => startNew(digitsCount, stageNum)}
              className="arcade-btn flex-1 py-3 rounded-2xl bg-[var(--bg-surface-soft)] text-[var(--text-main)] border-[var(--border-ink)] font-display font-black text-sm flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{stageNum ? 'إعادة الفرع' : 'رمز جديد'}</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="arcade-btn flex-1 py-3 rounded-2xl bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)] font-display font-black text-sm flex items-center justify-center gap-1.5"
            >
              {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              <span>{copied ? 'تم النسخ!' : 'شارك نتيجتك'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2" dir="ltr">
          <div className="grid grid-cols-5 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => {
              const st = keyStatus[d];
              const usedInCurrent = current.includes(d);
              const bg =
                st === 'exact'
                  ? '#16A34A'
                  : st === 'present'
                  ? '#FACC15'
                  : st === 'absent'
                  ? '#1E293B'
                  : 'var(--bg-surface)';
              const fg =
                st === 'exact'
                  ? '#FFFFFF'
                  : st === 'present'
                  ? '#111318'
                  : st === 'absent'
                  ? '#64748B'
                  : 'var(--text-main)';
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => pushDigit(d)}
                  disabled={usedInCurrent}
                  className="arcade-btn h-12 rounded-xl font-display font-black text-xl tabular-nums disabled:opacity-40"
                  style={{ backgroundColor: bg, color: fg }}
                >
                  {d}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2" dir="rtl">
            <button
              type="button"
              onClick={submitGuess}
              className="arcade-btn py-3 rounded-2xl bg-[#14B8A6] text-white font-display font-black text-base flex items-center justify-center gap-2"
            >
              <Check className="w-5 h-5" />
              <span>تحقق</span>
            </button>
            <button
              type="button"
              onClick={popDigit}
              className="arcade-btn py-3 rounded-2xl bg-[var(--bg-surface-soft)] text-[var(--text-main)] border-[var(--border-ink)] font-display font-bold text-base flex items-center justify-center gap-2"
            >
              <Delete className="w-5 h-5" />
              <span>مسح</span>
            </button>
          </div>
        </div>
      )}

      {bestGuesses > 0 && (
        <p className="mt-3 text-center text-xs font-bold text-[var(--text-muted)]">
          أفضل فك شيفرة لك: <strong className="text-[var(--text-main)] tabular-nums">{bestGuesses}</strong> محاولات
        </p>
      )}
    </main>
  );
}
