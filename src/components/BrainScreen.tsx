import { useCallback, useEffect, useRef, useState } from 'react';
import { Brain, Crown, Flame, Heart, RotateCcw } from 'lucide-react';
import {
  BRAIN_LIVES,
  BrainPuzzle,
  BrainPuzzleKind,
  BrainSummary,
} from '../types/game';
import { generateBrainPuzzle } from '../lib/brainEngine';
import { soundEngine } from '../lib/audio';
import { createSeededRng, hashString } from '../lib/prng';
import { BRANCH_LEVELS_PER_TIER, getBrainStageConfig, isBossStage } from '../lib/stages';

const START_LEVELS = [1, 5, 10, 15, 20] as const;

function getBrainTierLabel(lvl: number): string {
  if (lvl >= 20) return 'خارق';
  if (lvl >= 15) return 'أسطوري';
  if (lvl >= 10) return 'خبير';
  if (lvl >= 5) return 'متصاعد';
  return 'مبتدئ';
}

interface BrainScreenProps {
  initialStartLevel?: number;
  stageNumber?: number | null;
  onFinish: (
    raw: Omit<BrainSummary, 'isNewRecord' | 'previousBest' | 'newlyUnlocked'>
  ) => void;
}

export function BrainScreen({
  initialStartLevel = 1,
  stageNumber,
  onFinish,
}: BrainScreenProps) {
  const stageCfg = stageNumber ? getBrainStageConfig(initialStartLevel, stageNumber) : null;
  const effectiveStart = stageCfg ? stageCfg.effectiveLevel : initialStartLevel;
  const rngRef = useRef<() => number>(
    stageNumber
      ? createSeededRng(hashString(`mokhak-stage-brain-${initialStartLevel}-${stageNumber}`))
      : Math.random
  );

  const [startLevel, setStartLevel] = useState<number>(effectiveStart);
  const [puzzle, setPuzzle] = useState<BrainPuzzle>(() =>
    generateBrainPuzzle(0, effectiveStart, null, rngRef.current)
  );
  const [level, setLevel] = useState(effectiveStart);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [solvedShown, setSolvedShown] = useState(0);
  const [lives, setLives] = useState(BRAIN_LIVES);
  const [pacePct, setPacePct] = useState(100);
  const [feedback, setFeedback] = useState<'none' | 'good' | 'bad'>('none');
  const [floater, setFloater] = useState<{ id: number; text: string; good: boolean } | null>(null);

  // Memory phase state
  const [memoryPhase, setMemoryPhase] = useState<'show' | 'input'>('show');
  const [memoryProgress, setMemoryProgress] = useState<number[]>([]);

  const idRef = useRef(1);
  const levelRef = useRef(effectiveStart);
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const bestStreakRef = useRef(0);
  const livesRef = useRef(BRAIN_LIVES);
  const solvedRef = useRef(0);
  const wrongRef = useRef(0);
  const solvedByKindRef = useRef<Record<BrainPuzzleKind, number>>({
    SEQUENCE: 0,
    COMPARE: 0,
    ODD_ONE: 0,
    MEMORY: 0,
  });
  const puzzleRef = useRef<BrainPuzzle>(puzzle);
  const puzzleStartRef = useRef<number>(performance.now());
  const finishedRef = useRef(false);
  const lockedRef = useRef(false);
  const floaterSeqRef = useRef(0);

  const triggerFloater = useCallback((text: string, good: boolean) => {
    floaterSeqRef.current += 1;
    setFloater({ id: floaterSeqRef.current, text, good });
  }, []);

  const finishGame = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const total = solvedRef.current + wrongRef.current;
    const accuracy = total > 0 ? Math.round((solvedRef.current / total) * 100) : 0;
    onFinish({
      score: scoreRef.current,
      levelReached: levelRef.current,
      solvedCount: solvedRef.current,
      wrongCount: wrongRef.current,
      bestStreak: bestStreakRef.current,
      accuracy,
      solvedByKind: { ...solvedByKindRef.current },
      stageTier: stageNumber ? String(initialStartLevel) : undefined,
      stageNumber: stageNumber ?? undefined,
      stageTargetSolved: stageCfg?.targetSolved,
    });
  }, [initialStartLevel, onFinish, stageCfg, stageNumber]);

  const loadNextPuzzle = useCallback(() => {
    const next = generateBrainPuzzle(
      idRef.current,
      levelRef.current,
      puzzleRef.current.kind,
      rngRef.current
    );
    idRef.current += 1;
    puzzleRef.current = next;
    setPuzzle(next);
    setMemoryPhase('show');
    setMemoryProgress([]);
    setPacePct(100);
    puzzleStartRef.current = performance.now();
    lockedRef.current = false;
  }, []);

  // Reset memory show -> input timer whenever a MEMORY puzzle loads
  useEffect(() => {
    if (puzzle.kind !== 'MEMORY') {
      puzzleStartRef.current = performance.now();
      return;
    }
    setMemoryPhase('show');
    setMemoryProgress([]);
    const timer = window.setTimeout(() => {
      setMemoryPhase('input');
      puzzleStartRef.current = performance.now();
    }, puzzle.flashMs);
    return () => window.clearTimeout(timer);
  }, [puzzle]);

  const markCorrect = useCallback(() => {
    if (lockedRef.current || finishedRef.current) return;
    lockedRef.current = true;

    const elapsed = performance.now() - puzzleStartRef.current;
    const fastBonus = elapsed < puzzleRef.current.paceMs * 0.45 ? 5 : 0;
    const pts = 15 + fastBonus + Math.min(10, Math.floor(levelRef.current / 2) * 2);

    scoreRef.current += pts;
    streakRef.current += 1;
    solvedRef.current += 1;
    solvedByKindRef.current[puzzleRef.current.kind] += 1;
    if (streakRef.current > bestStreakRef.current) {
      bestStreakRef.current = streakRef.current;
    }
    // Level up every 2 solved puzzles from chosen starting level
    const nextLevel = startLevel + Math.floor(solvedRef.current / 2);
    levelRef.current = nextLevel;

    setScore(scoreRef.current);
    setStreak(streakRef.current);
    setBestStreak(bestStreakRef.current);
    setSolvedShown(solvedRef.current);
    setLevel(nextLevel);
    setFeedback('good');
    triggerFloater(fastBonus > 0 ? `+${pts} سريع!` : `+${pts}`, true);
    soundEngine.playCorrect(streakRef.current, fastBonus > 0, streakRef.current >= 5);

    if (stageCfg && solvedRef.current >= stageCfg.targetSolved) {
      window.setTimeout(() => finishGame(), 320);
      return;
    }

    window.setTimeout(() => {
      setFeedback('none');
      loadNextPuzzle();
    }, 260);
  }, [finishGame, loadNextPuzzle, stageCfg, startLevel, triggerFloater]);

  const markWrong = useCallback(
    (timedOut = false) => {
      if (lockedRef.current || finishedRef.current) return;
      lockedRef.current = true;

      streakRef.current = 0;
      wrongRef.current += 1;
      livesRef.current = Math.max(0, livesRef.current - 1);

      setStreak(0);
      setLives(livesRef.current);
      setFeedback('bad');
      triggerFloater(timedOut ? 'انتهى الوقت!' : 'إجابة غلط!', false);
      soundEngine.playWrong();

      if (livesRef.current <= 0) {
        window.setTimeout(() => finishGame(), 420);
        return;
      }

      window.setTimeout(() => {
        setFeedback('none');
        loadNextPuzzle();
      }, 420);
    },
    [finishGame, loadNextPuzzle, triggerFloater]
  );

  // Per-puzzle countdown timer (paused during MEMORY flash display)
  useEffect(() => {
    let rafId = 0;
    const loop = (now: number) => {
      if (finishedRef.current) return;
      const p = puzzleRef.current;
      const isShowingMemory = p.kind === 'MEMORY' && memoryPhase === 'show';

      if (!lockedRef.current && !isShowingMemory) {
        const elapsed = now - puzzleStartRef.current;
        const pct = Math.max(0, 100 - (elapsed / p.paceMs) * 100);
        setPacePct(pct);
        if (elapsed >= p.paceMs) {
          markWrong(true);
        }
      } else if (isShowingMemory) {
        setPacePct(100);
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [markWrong, memoryPhase]);

  // Keyboard shortcuts for desktop speed play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (lockedRef.current || finishedRef.current) return;
      const p = puzzleRef.current;

      if (p.kind === 'SEQUENCE') {
        const idxMap: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3 };
        if (e.key in idxMap) {
          const val = p.options[idxMap[e.key]];
          if (typeof val === 'number') {
            if (val === p.answer) markCorrect();
            else markWrong(false);
          }
        }
      } else if (p.kind === 'COMPARE') {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          if (p.answer === 'left') markCorrect();
          else markWrong(false);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (p.answer === 'right') markCorrect();
          else markWrong(false);
        } else if (e.key === 'ArrowDown' || e.key === '=') {
          e.preventDefault();
          if (p.answer === 'equal') markCorrect();
          else markWrong(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [markCorrect, markWrong]);

  const handleRestartAtLevel = (targetLvl: number) => {
    soundEngine.playStart();
    if (stageNumber) {
      rngRef.current = createSeededRng(
        hashString(`mokhak-stage-brain-${initialStartLevel}-${stageNumber}`)
      );
    } else {
      rngRef.current = Math.random;
    }
    setStartLevel(targetLvl);
    finishedRef.current = false;
    lockedRef.current = false;
    idRef.current = 1;
    levelRef.current = targetLvl;
    scoreRef.current = 0;
    streakRef.current = 0;
    bestStreakRef.current = 0;
    livesRef.current = BRAIN_LIVES;
    solvedRef.current = 0;
    wrongRef.current = 0;
    solvedByKindRef.current = { SEQUENCE: 0, COMPARE: 0, ODD_ONE: 0, MEMORY: 0 };
    const first = generateBrainPuzzle(0, targetLvl, null, rngRef.current);
    puzzleRef.current = first;
    setPuzzle(first);
    setLevel(targetLvl);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setSolvedShown(0);
    setLives(BRAIN_LIVES);
    setFeedback('none');
    setFloater(null);
    setMemoryPhase('show');
    setMemoryProgress([]);
    setPacePct(100);
    puzzleStartRef.current = performance.now();
  };

  const handleRestart = () => handleRestartAtLevel(stageCfg ? effectiveStart : startLevel);

  const handleMemoryTileClick = (tileIdx: number) => {
    if (puzzle.kind !== 'MEMORY' || memoryPhase !== 'input' || lockedRef.current) return;
    if (memoryProgress.includes(tileIdx)) return;

    const expectedIdx = puzzle.sequenceIndices[memoryProgress.length];
    if (tileIdx === expectedIdx) {
      soundEngine.playCorrect(memoryProgress.length + 1, false, false);
      const next = [...memoryProgress, tileIdx];
      setMemoryProgress(next);
      if (next.length === puzzle.sequenceIndices.length) {
        markCorrect();
      }
    } else {
      markWrong(false);
    }
  };

  const kindTitleMap: Record<BrainPuzzleKind, string> = {
    SEQUENCE: 'متتالية ذكية',
    COMPARE: 'أيهما أكبر؟',
    ODD_ONE: 'طلّع المختلف',
    MEMORY: 'ذاكرة الترتيب',
  };

  return (
    <main className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-2 pb-8 flex flex-col min-h-[calc(100dvh-68px)] justify-between">
      {/* Top HUD */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="text-xs font-bold text-[var(--text-muted)]">النقاط</span>
            <span className="font-display font-black text-3xl sm:text-4xl tabular-nums text-[var(--text-main)] leading-none">
              {score}
            </span>
          </div>

          <div
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border border-[var(--border-ink)] bg-[var(--bg-surface)]"
            aria-label={`الأرواح المتبقية: ${lives}`}
          >
            {Array.from({ length: BRAIN_LIVES }).map((_, idx) => (
              <Heart
                key={idx}
                className={`w-5 h-5 transition-transform ${
                  idx < lives
                    ? 'text-[#FB2C5A] fill-[#FB2C5A]'
                    : 'text-[var(--border-ink)] scale-90'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-[var(--text-main)]">
              <Flame className={`w-4 h-4 ${streak >= 3 ? 'text-[#FB2C5A] fill-[#FB2C5A]' : 'text-[var(--text-muted)]'}`} />
              <span className="font-display font-black text-xl tabular-nums">{streak}</span>
            </div>

            <button
              type="button"
              onClick={handleRestart}
              className="w-9 h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ink)] flex items-center justify-center text-[var(--text-main)] hover:border-[var(--accent-secondary)] shrink-0"
              aria-label="إعادة اللعبة"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="w-full h-2.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-ink)] overflow-hidden">
          <div
            className="h-full transition-[width] duration-75 ease-linear"
            style={{
              width: `${pacePct}%`,
              backgroundColor: pacePct < 30 ? '#FB2C5A' : '#0EA5E9',
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--text-muted)] px-0.5 flex-wrap">
          <span className="flex items-center gap-1.5 text-[#0EA5E9]">
            <Brain className="w-3.5 h-3.5" />
            <span>{kindTitleMap[puzzle.kind]}</span>
          </span>
          {stageNumber && stageCfg ? (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-display font-bold tabular-nums ${
                isBossStage(stageNumber)
                  ? 'bg-[#FACC15] text-[#111318]'
                  : 'bg-[#0EA5E9] text-white'
              }`}
            >
              {isBossStage(stageNumber) && <Crown className="w-3 h-3 shrink-0" />}
              <span>
                فرع {stageNumber}/{BRANCH_LEVELS_PER_TIER} · {solvedShown}/{stageCfg.targetSolved}
                {isBossStage(stageNumber) ? ' · ×2' : ''}
              </span>
            </span>
          ) : (
            <div className="flex items-center gap-1">
              {START_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => handleRestartAtLevel(lvl)}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-display font-bold transition-colors tabular-nums ${
                    startLevel === lvl
                      ? 'bg-[#0EA5E9] text-white'
                      : 'bg-[var(--pill-track)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                  title={`البدء من المستوى ${lvl}`}
                >
                  م{lvl}
                </button>
              ))}
            </div>
          )}
          <span className="tabular-nums text-[var(--text-main)]">
            المستوى {level} · {getBrainTierLabel(level)}
          </span>
        </div>
      </div>

      {/* Puzzle Stage */}
      <div className="my-5 relative flex-1 flex flex-col justify-center">
        {floater && (
          <div
            key={floater.id}
            className={`pointer-events-none select-none absolute -top-2 left-1/2 z-20 font-display font-black text-3xl whitespace-nowrap animate-score-float ${
              floater.good ? 'text-[#22C55E]' : 'text-[#FB2C5A]'
            }`}
          >
            {floater.text}
          </div>
        )}

        <div
          className={`arcade-card rounded-3xl p-5 sm:p-8 ${
            feedback === 'bad'
              ? 'animate-stage-shake !border-[#FB2C5A]'
              : feedback === 'good'
              ? 'animate-stage-good !border-[#22C55E]'
              : ''
          }`}
        >
          <p className="text-center font-display font-black text-xl sm:text-2xl text-[var(--text-main)] mb-2">
            {puzzle.kind === 'MEMORY' && memoryPhase === 'input'
              ? 'اضغط المربعات بالترتيب اللي شفته!'
              : puzzle.prompt}
          </p>

          {puzzle.kind === 'SEQUENCE' && (
            <div className="space-y-6 mt-5">
              <p className="text-center text-xs font-bold text-[var(--text-muted)]">{puzzle.hint}</p>
              <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap" dir="ltr">
                {puzzle.sequence.map((num, idx) => (
                  <div
                    key={`${puzzle.id}-${idx}`}
                    className={`min-w-[54px] h-14 sm:min-w-[66px] sm:h-16 px-2 rounded-2xl font-display font-black text-xl sm:text-2xl tabular-nums flex items-center justify-center border-2 ${
                      num === null
                        ? 'bg-[#0EA5E9] border-[#0EA5E9] text-white'
                        : 'bg-[var(--bg-surface-soft)] border-[var(--border-ink)] text-[var(--text-main)]'
                    }`}
                  >
                    {num === null ? '؟' : num}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                {puzzle.options.map((opt) => (
                  <button
                    key={`${puzzle.id}-${opt}`}
                    type="button"
                    onClick={() => (opt === puzzle.answer ? markCorrect() : markWrong(false))}
                    className="arcade-btn py-4 rounded-2xl bg-[var(--bg-surface-soft)] hover:bg-[#0EA5E9] text-[var(--text-main)] hover:text-white border-[var(--border-ink)] font-display font-black text-2xl tabular-nums"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {puzzle.kind === 'COMPARE' && (
            <div className="space-y-4 mt-6">
              <div className="grid grid-cols-2 gap-3 sm:gap-4" dir="ltr">
                <button
                  type="button"
                  onClick={() => (puzzle.answer === 'left' ? markCorrect() : markWrong(false))}
                  className="arcade-btn min-h-[112px] sm:min-h-[130px] rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-display font-black text-2xl sm:text-3xl tabular-nums flex flex-col items-center justify-center gap-1"
                >
                  <span>{puzzle.leftExpr}</span>
                </button>
                <button
                  type="button"
                  onClick={() => (puzzle.answer === 'right' ? markCorrect() : markWrong(false))}
                  className="arcade-btn min-h-[112px] sm:min-h-[130px] rounded-2xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-display font-black text-2xl sm:text-3xl tabular-nums flex flex-col items-center justify-center gap-1"
                >
                  <span>{puzzle.rightExpr}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => (puzzle.answer === 'equal' ? markCorrect() : markWrong(false))}
                className="arcade-btn w-full py-3.5 rounded-2xl bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)] font-display font-black text-base"
              >
                متساويين (=)
              </button>
            </div>
          )}

          {puzzle.kind === 'ODD_ONE' && (
            <div className="space-y-4 mt-4">
              <p className="text-center text-xs font-bold text-[var(--text-muted)]">
                {puzzle.ruleLabel}
              </p>
              <div
                className={`grid mx-auto ${
                  puzzle.gridCols === 5
                    ? 'grid-cols-5 gap-1.5 max-w-md'
                    : puzzle.gridCols === 4
                    ? 'grid-cols-4 gap-2 max-w-sm'
                    : 'grid-cols-3 gap-2.5 max-w-sm'
                }`}
              >
                {puzzle.cells.map((cell, idx) => (
                  <button
                    key={`${puzzle.id}-${idx}`}
                    type="button"
                    onClick={() => (cell.isOdd ? markCorrect() : markWrong(false))}
                    className={`arcade-btn aspect-square rounded-2xl bg-[var(--bg-surface-soft)] hover:bg-[#0EA5E9] hover:text-white border-[var(--border-ink)] text-[var(--text-main)] font-display font-black tabular-nums flex items-center justify-center ${
                      puzzle.gridCols === 5 ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl'
                    }`}
                  >
                    {cell.value}
                  </button>
                ))}
              </div>
            </div>
          )}

          {puzzle.kind === 'MEMORY' && (
            <div className="space-y-4 mt-4">
              <p className="text-center text-xs font-bold text-[var(--text-muted)]">
                {memoryPhase === 'show'
                  ? 'ركز كويس.. الأرقام هتختفي!'
                  : `اخترت ${memoryProgress.length} من ${puzzle.sequenceIndices.length}`}
              </p>
              <div
                className={`grid gap-2.5 max-w-xs mx-auto ${
                  puzzle.gridSize === 4 ? 'grid-cols-4' : 'grid-cols-3'
                }`}
              >
                {Array.from({ length: puzzle.gridSize * puzzle.gridSize }).map((_, tileIdx) => {
                  const seqPos = puzzle.sequenceIndices.indexOf(tileIdx);
                  const foundPos = memoryProgress.indexOf(tileIdx);
                  const isRevealed = memoryPhase === 'show' && seqPos !== -1;
                  const isFound = memoryPhase === 'input' && foundPos !== -1;

                  return (
                    <button
                      key={`${puzzle.id}-${tileIdx}`}
                      type="button"
                      disabled={memoryPhase === 'show'}
                      onClick={() => handleMemoryTileClick(tileIdx)}
                      className={`arcade-btn aspect-square rounded-2xl font-display font-black text-2xl tabular-nums flex items-center justify-center transition-colors ${
                        isRevealed
                          ? 'bg-[#0EA5E9] text-white'
                          : isFound
                          ? 'bg-[#16A34A] text-white'
                          : 'bg-[var(--bg-surface-soft)] text-[var(--text-main)] hover:border-[#0EA5E9]'
                      }`}
                    >
                      {isRevealed ? seqPos + 1 : isFound ? foundPos + 1 : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-xs font-bold text-[var(--text-muted)]">
        الإجابة السريعة تمنحك مكافأة <strong className="text-[#0EA5E9]">+5 نقاط</strong> · كل سؤالين تطلع مستوى جديد
      </p>
    </main>
  );
}
