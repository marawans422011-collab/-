import { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Heart, Pause, Play, RotateCcw, Sparkles, Timer, Crown } from 'lucide-react';
import {
  AnswerLogItem,
  COLORS,
  ColorId,
  DIFFICULTIES,
  Difficulty,
  FEVER_MULTIPLIER,
  FEVER_STREAK_THRESHOLD,
  GameMode,
  POINTS_WRONG,
  Question,
  ROUND_DURATION_MS,
  RoundSummary,
  SURVIVAL_LIVES,
} from '../types/game';
import { QuestionGenerator, getQuestionPaceMs } from '../lib/questions';
import { soundEngine } from '../lib/audio';
import { getDailyChallengeNumber, getTodayKey } from '../lib/prng';
import { BRANCH_LEVELS_PER_TIER, getColorsStageConfig, isBossStage } from '../lib/stages';
import { ColorShape } from './ColorShape';

interface PlayScreenProps {
  mode: GameMode;
  difficulty: Difficulty;
  stageNumber?: number | null;
  onFinish: (
    raw: Omit<RoundSummary, 'isNewRecord' | 'previousBest' | 'newlyUnlocked'>
  ) => void;
  onExit: () => void;
}

interface FloatingFeedback {
  id: number;
  text: string;
  positive: boolean;
  accent?: 'gold' | 'ice';
}

export function PlayScreen({
  mode,
  difficulty,
  stageNumber,
  onFinish,
  onExit,
}: PlayScreenProps) {
  const isSurvival = mode === 'survival';
  const activeStage = !isSurvival && mode === 'classic' && stageNumber ? stageNumber : null;
  const stageCfg = activeStage ? getColorsStageConfig(difficulty, activeStage) : null;
  const stageSeed = activeStage ? `mokhak-stage-colors-${difficulty}-${activeStage}` : null;
  const dailyKey = mode === 'daily' ? getTodayKey() : null;
  const dailyNumber = mode === 'daily' ? getDailyChallengeNumber() : null;

  const generatorRef = useRef<QuestionGenerator | null>(null);
  if (!generatorRef.current) {
    generatorRef.current = new QuestionGenerator(
      difficulty,
      dailyKey,
      stageSeed,
      stageCfg?.trickBonus ?? 0
    );
  }

  // Snappy 3-2-1 countdown before start (tap anywhere to skip)
  const [countdownStep, setCountdownStep] = useState<number>(3);
  const countingRef = useRef(true);

  const [question, setQuestion] = useState<Question>(() => generatorRef.current!.next());
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [lives, setLives] = useState(SURVIVAL_LIVES);
  const [timeLeftMs, setTimeLeftMs] = useState(ROUND_DURATION_MS);
  const [paceLeftPct, setPaceLeftPct] = useState(100);
  const [paused, setPaused] = useState(false);
  const [feedback, setFeedback] = useState<'none' | 'good' | 'bad'>('none');
  const [floater, setFloater] = useState<FloatingFeedback | null>(null);
  const [pressedIdx, setPressedIdx] = useState<number | null>(null);
  const [speedLabel, setSpeedLabel] = useState('عادي');

  // Mutable refs for drift-free animation loop and instant handlers
  const finishedRef = useRef(false);
  const pausedRef = useRef(false);
  const remainingRef = useRef(ROUND_DURATION_MS);
  const elapsedTotalRef = useRef(0);
  const livesRef = useRef(SURVIVAL_LIVES);
  const questionStartRef = useRef<number>(performance.now());
  const lastFrameRef = useRef<number>(performance.now());
  const lastTickSecRef = useRef<number>(30);
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const bestStreakRef = useRef(0);
  const correctRef = useRef(0);
  const wrongRef = useRef(0);
  const timeoutRef = useRef(0);
  const tricksClearedRef = useRef(0);
  const feverHitsRef = useRef(0);
  const timeBonusesRef = useRef(0);
  const answersRef = useRef<AnswerLogItem[]>([]);
  const questionRef = useRef<Question>(question);
  const floaterSeqRef = useRef(0);

  const isFever = streak >= FEVER_STREAK_THRESHOLD;

  // Countdown sequence: 3 -> 2 -> 1 -> play (480ms each for ultra-snappy feel)
  useEffect(() => {
    if (countdownStep <= 0) {
      countingRef.current = false;
      lastFrameRef.current = performance.now();
      questionStartRef.current = performance.now();
      return;
    }

    countingRef.current = true;
    soundEngine.playCountdownBeep(countdownStep === 1);
    const id = window.setTimeout(() => {
      setCountdownStep((prev) => prev - 1);
    }, 460);
    return () => window.clearTimeout(id);
  }, [countdownStep]);

  const skipCountdown = useCallback(() => {
    if (countingRef.current) {
      countingRef.current = false;
      setCountdownStep(0);
      soundEngine.playStart();
      lastFrameRef.current = performance.now();
      questionStartRef.current = performance.now();
    }
  }, []);

  useEffect(() => {
    pausedRef.current = paused;
    if (!paused && !countingRef.current) {
      lastFrameRef.current = performance.now();
    }
  }, [paused]);

  const finishRound = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;

    const totalAnswered = correctRef.current + wrongRef.current + timeoutRef.current;
    const accuracy =
      totalAnswered > 0 ? Math.round((correctRef.current / totalAnswered) * 100) : 0;
    const reactionItems = answersRef.current.filter((a) => !a.timedOut);
    const avgReactionMs =
      reactionItems.length > 0
        ? Math.round(
            reactionItems.reduce((sum, a) => sum + a.reactionMs, 0) / reactionItems.length
          )
        : 0;

    onFinish({
      mode,
      difficulty,
      score: scoreRef.current,
      correctCount: correctRef.current,
      wrongCount: wrongRef.current,
      timeoutCount: timeoutRef.current,
      bestStreak: bestStreakRef.current,
      accuracy,
      avgReactionMs,
      dailyKey,
      dailyNumber,
      answers: answersRef.current,
      tricksCleared: tricksClearedRef.current,
      feverHits: feverHitsRef.current,
      timeBonusesEarned: timeBonusesRef.current,
      livesRemaining: isSurvival ? livesRef.current : undefined,
      stageNumber: activeStage ?? undefined,
      stageTargetScore: stageCfg?.targetScore,
    });
  }, [activeStage, dailyKey, dailyNumber, difficulty, isSurvival, mode, onFinish, stageCfg]);

  const triggerFloater = useCallback(
    (text: string, positive: boolean, accent?: 'gold' | 'ice') => {
      floaterSeqRef.current += 1;
      setFloater({ id: floaterSeqRef.current, text, positive, accent });
    },
    []
  );

  const advanceQuestion = useCallback(() => {
    const nextQ = generatorRef.current!.next();
    questionRef.current = nextQ;
    questionStartRef.current = performance.now();
    setQuestion(nextQ);
    setPaceLeftPct(100);
    if (nextQ.trick !== 'INK') {
      soundEngine.playTrick();
    }
  }, []);

  const handleMiss = useCallback(
    (timedOut: boolean, reactionMs: number) => {
      const currentQ = questionRef.current;
      scoreRef.current = Math.max(0, scoreRef.current + POINTS_WRONG);
      streakRef.current = 0;
      if (timedOut) {
        timeoutRef.current += 1;
      } else {
        wrongRef.current += 1;
      }
      answersRef.current.push({
        correct: false,
        timedOut,
        trick: currentQ.trick,
        reactionMs,
      });

      setScore(scoreRef.current);
      setStreak(0);
      setFeedback('bad');
      soundEngine.playWrong();

      if (isSurvival) {
        livesRef.current = Math.max(0, livesRef.current - 1);
        setLives(livesRef.current);
        triggerFloater(timedOut ? 'فاتت! -قلب' : '-قلب', false);
        if (livesRef.current <= 0) {
          window.setTimeout(() => finishRound(), 220);
          return;
        }
      } else {
        triggerFloater(timedOut ? 'فاتت -5' : '-5', false);
      }

      window.setTimeout(() => setFeedback('none'), 280);
      advanceQuestion();
    },
    [advanceQuestion, finishRound, isSurvival, triggerFloater]
  );

  const handleAnswer = useCallback(
    (chosenColor: ColorId, buttonIndex?: number) => {
      if (
        finishedRef.current ||
        pausedRef.current ||
        countingRef.current ||
        (isSurvival && livesRef.current <= 0)
      ) {
        return;
      }

      const currentQ = questionRef.current;
      const reactionMs = Math.max(80, Math.round(performance.now() - questionStartRef.current));
      const isCorrect = chosenColor === currentQ.correctColorId;

      if (typeof buttonIndex === 'number') {
        setPressedIdx(buttonIndex);
        window.setTimeout(() => setPressedIdx(null), 90);
      }

      if (isCorrect) {
        const wasFever = streakRef.current >= FEVER_STREAK_THRESHOLD;
        streakRef.current += 1;
        const nowFever = streakRef.current >= FEVER_STREAK_THRESHOLD;
        const justEnteredFever = !wasFever && nowFever;

        const basePts = currentQ.pointsOnCorrect;
        const earnedPts = nowFever ? Math.round(basePts * FEVER_MULTIPLIER) : basePts;

        scoreRef.current += earnedPts;
        correctRef.current += 1;
        if (nowFever) feverHitsRef.current += 1;
        if (currentQ.trick !== 'INK') tricksClearedRef.current += 1;
        if (streakRef.current > bestStreakRef.current) {
          bestStreakRef.current = streakRef.current;
        }

        // Freeze bonus: +2s when acing a DOUBLE_POINTS round with streak >= 3 in timed modes
        let gotTimeBonus = false;
        if (!isSurvival && currentQ.trick === 'DOUBLE_POINTS' && streakRef.current >= 3) {
          remainingRef.current = Math.min(ROUND_DURATION_MS + 4000, remainingRef.current + 2000);
          setTimeLeftMs(remainingRef.current);
          timeBonusesRef.current += 1;
          gotTimeBonus = true;
          soundEngine.playTimeBonus();
        }

        answersRef.current.push({
          correct: true,
          timedOut: false,
          trick: currentQ.trick,
          reactionMs,
        });

        setScore(scoreRef.current);
        setStreak(streakRef.current);
        setBestStreak(bestStreakRef.current);
        setFeedback('good');

        if (gotTimeBonus) {
          triggerFloater(`+${earnedPts} و+2ث!`, true, 'ice');
        } else if (justEnteredFever) {
          triggerFloater(`نار! +${earnedPts}`, true, 'gold');
          soundEngine.playFeverStart();
        } else if (currentQ.pointsOnCorrect === 20) {
          triggerFloater(`+${earnedPts}!`, true, 'gold');
          soundEngine.playCorrect(streakRef.current, true, nowFever);
        } else {
          triggerFloater(`+${earnedPts}`, true, nowFever ? 'gold' : undefined);
          soundEngine.playCorrect(streakRef.current, false, nowFever);
        }

        window.setTimeout(() => setFeedback('none'), 150);
        advanceQuestion();
      } else {
        handleMiss(false, reactionMs);
      }
    },
    [advanceQuestion, handleMiss, isSurvival, triggerFloater]
  );

  const handleRestart = useCallback(() => {
    soundEngine.unlock();
    finishedRef.current = false;
    pausedRef.current = false;
    countingRef.current = true;
    setPaused(false);
    setCountdownStep(3);
    remainingRef.current = ROUND_DURATION_MS;
    elapsedTotalRef.current = 0;
    livesRef.current = SURVIVAL_LIVES;
    lastFrameRef.current = performance.now();
    questionStartRef.current = performance.now();
    lastTickSecRef.current = 30;
    scoreRef.current = 0;
    streakRef.current = 0;
    bestStreakRef.current = 0;
    correctRef.current = 0;
    wrongRef.current = 0;
    timeoutRef.current = 0;
    tricksClearedRef.current = 0;
    feverHitsRef.current = 0;
    timeBonusesRef.current = 0;
    answersRef.current = [];
    generatorRef.current = new QuestionGenerator(
      difficulty,
      dailyKey,
      stageSeed,
      stageCfg?.trickBonus ?? 0
    );
    const firstQ = generatorRef.current.next();
    questionRef.current = firstQ;
    setQuestion(firstQ);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setLives(SURVIVAL_LIVES);
    setTimeLeftMs(ROUND_DURATION_MS);
    setPaceLeftPct(100);
    setFeedback('none');
    setFloater(null);
    setSpeedLabel('عادي');
  }, [dailyKey, difficulty, stageCfg, stageSeed]);

  // Main drift-free 60fps loop
  useEffect(() => {
    let rafId = 0;
    lastFrameRef.current = performance.now();
    questionStartRef.current = performance.now();

    const tick = (now: number) => {
      if (finishedRef.current) return;

      const dt = Math.min(80, Math.max(0, now - lastFrameRef.current));
      lastFrameRef.current = now;

      if (!pausedRef.current && !countingRef.current && !(isSurvival && livesRef.current <= 0)) {
        elapsedTotalRef.current += dt;
        const elapsedMs = elapsedTotalRef.current;

        const speedRatio = isSurvival
          ? Math.min(1, elapsedMs / 40000)
          : elapsedMs / ROUND_DURATION_MS;
        if (speedRatio > 0.72) setSpeedLabel('خارق');
        else if (speedRatio > 0.45) setSpeedLabel('صاروخ');
        else if (speedRatio > 0.2) setSpeedLabel('سريع');
        else setSpeedLabel('عادي');

        if (!isSurvival) {
          remainingRef.current = Math.max(0, remainingRef.current - dt);
          setTimeLeftMs(remainingRef.current);

          const secCeil = Math.ceil(remainingRef.current / 1000);
          if (secCeil <= 5 && secCeil > 0 && secCeil < lastTickSecRef.current) {
            lastTickSecRef.current = secCeil;
            soundEngine.playTick(secCeil <= 2);
          }

          if (remainingRef.current <= 0) {
            finishRound();
            return;
          }
        }

        // Per-question escalating pace bar
        const paceMs = getQuestionPaceMs(
          difficulty,
          elapsedMs,
          streakRef.current,
          stageCfg?.paceScale ?? 1
        );
        const qElapsed = now - questionStartRef.current;
        const nextPct = Math.max(0, 100 - (qElapsed / paceMs) * 100);
        setPaceLeftPct(nextPct);

        if (qElapsed >= paceMs && (isSurvival || remainingRef.current > 250)) {
          handleMiss(true, paceMs);
        }
      } else {
        questionStartRef.current += dt;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [difficulty, finishRound, handleMiss, isSurvival, stageCfg]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (countingRef.current && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        skipCountdown();
        return;
      }
      if (e.key === ' ' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setPaused((p) => !p);
        return;
      }
      if (pausedRef.current || finishedRef.current || countingRef.current) return;

      const keyMap: Record<string, number> = {
        '1': 0,
        '2': 1,
        '3': 2,
        '4': 3,
      };
      if (e.key in keyMap) {
        const idx = keyMap[e.key];
        const opt = questionRef.current.options[idx];
        if (opt) handleAnswer(opt, idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAnswer, skipCountdown]);

  const timeSec = (timeLeftMs / 1000).toFixed(1);
  const timePct = Math.min(100, (timeLeftMs / ROUND_DURATION_MS) * 100);
  const isUrgent = !isSurvival && timeLeftMs <= 6000;

  const wordDef = COLORS[question.wordColorId];
  const inkDef = COLORS[question.inkColorId];
  const echoDef = question.echoColorId ? COLORS[question.echoColorId] : null;
  const isMeaningTrick = question.trick === 'MEANING';
  const isDouble = question.trick === 'DOUBLE_POINTS';
  const bgTrapDef = question.bgTrapColorId ? COLORS[question.bgTrapColorId] : null;

  const stageBgColor = isDouble
    ? '#FEF9C3'
    : bgTrapDef
    ? bgTrapDef.bgTint
    : '#FFFFFF';

  const wordTransform = question.upsideDown
    ? `rotate(${180 + question.tiltDeg}deg)`
    : question.tiltDeg
    ? `rotate(${question.tiltDeg}deg)`
    : undefined;

  return (
    <main className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-2 pb-6 flex flex-col min-h-[calc(100dvh-68px)] justify-between relative">
      {/* Compact Top Game HUD */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          {/* Score */}
          <div className="flex items-baseline gap-2">
            <span className="text-xs font-bold text-[var(--text-muted)]">النقاط</span>
            <span className="font-display font-black text-3xl sm:text-4xl tabular-nums text-[var(--text-main)] leading-none">
              {score}
            </span>
          </div>

          {/* Center Timer OR Survival Hearts */}
          {isSurvival ? (
            <div
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border border-[var(--border-ink)] bg-[var(--bg-surface)]"
              aria-label={`الأرواح المتبقية: ${lives}`}
            >
              {Array.from({ length: SURVIVAL_LIVES }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`w-5 h-5 transition-transform duration-150 ${
                    idx < lives
                      ? 'text-[#FB2C5A] fill-[#FB2C5A] scale-100'
                      : 'text-[var(--border-ink)] scale-90'
                  }`}
                />
              ))}
            </div>
          ) : (
            <div
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl border transition-colors ${
                isUrgent
                  ? 'bg-[#FB2C5A] border-[#FB2C5A] text-white'
                  : 'bg-[var(--bg-surface)] border-[var(--border-ink)] text-[var(--text-main)]'
              }`}
            >
              <Timer className="w-4 h-4 shrink-0" />
              <span className="font-display font-black text-xl sm:text-2xl tabular-nums leading-none min-w-[3.4rem] text-center">
                {timeSec}
              </span>
            </div>
          )}

          {/* Streak + Controls */}
          <div className="flex items-center gap-2">
            <div
              className={`flex items-center gap-1 px-2 py-1 rounded-xl border transition-colors ${
                isFever
                  ? 'bg-[#EA580C] border-[#FACC15] text-white'
                  : 'border-transparent text-[var(--text-main)]'
              }`}
              title={isFever ? 'وضع النار ×1.5!' : 'سلسلة الإجابات الصحيحة'}
            >
              <Flame
                className={`w-4.5 h-4.5 ${
                  isFever
                    ? 'text-[#FACC15] fill-[#FACC15]'
                    : streak >= 3
                    ? 'text-[#FB2C5A] fill-[#FB2C5A]'
                    : 'text-[var(--text-muted)]'
                }`}
              />
              <span className="font-display font-black text-xl tabular-nums leading-none">
                {streak}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              disabled={countdownStep > 0}
              className="w-9 h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ink)] text-[var(--text-main)] flex items-center justify-center hover:border-[var(--accent-secondary)] shrink-0 disabled:opacity-50"
              aria-label={paused ? 'استكمال' : 'إيقاف مؤقت'}
              title={paused ? 'استكمال' : 'إيقاف مؤقت'}
            >
              {paused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="w-9 h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ink)] text-[var(--text-main)] flex items-center justify-center hover:border-[var(--accent-secondary)] shrink-0"
              aria-label="إعادة الجولة"
              title="إعادة الجولة"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main 30s Depleting Progress Bar (Timed modes) */}
        {!isSurvival && (
          <div className="w-full h-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-ink)] overflow-hidden">
            <div
              className="h-full transition-[width] duration-75 ease-linear"
              style={{
                width: `${timePct}%`,
                backgroundColor: isUrgent ? '#FB2C5A' : timePct < 45 ? '#FACC15' : '#22C55E',
              }}
            />
          </div>
        )}

        {/* Quiet Metadata Line */}
        <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] px-0.5">
          <span>
            {isSurvival
              ? `الموت المفاجئ · ${DIFFICULTIES[difficulty].label}`
              : mode === 'daily' && dailyNumber
              ? `التحدي اليومي #${dailyNumber}`
              : activeStage && stageCfg
              ? (
                <span className="inline-flex items-center gap-1.5 flex-wrap">
                  <span>{`${DIFFICULTIES[difficulty].label} · فرع ${activeStage}/${BRANCH_LEVELS_PER_TIER} · هدف ${stageCfg.targetScore}`}</span>
                  {isBossStage(activeStage) && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#FACC15] text-[#111318] text-[10px] font-display font-black leading-none">
                      <Crown className="w-3 h-3" />
                      تتويج ×2
                    </span>
                  )}
                </span>
              )
              : `مستوى ${DIFFICULTIES[difficulty].label}`}
          </span>
          <div className="flex items-center gap-2">
            {isFever ? (
              <span className="text-[#F97316] font-black">وضع النار ×1.5</span>
            ) : (
              <span>السرعة: {speedLabel}</span>
            )}
            <span aria-hidden="true">·</span>
            <span>
              أطول سلسلة: <strong className="text-[var(--text-main)] tabular-nums">{bestStreak}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Center Stroop Word Stage */}
      <div className="my-4 sm:my-6 relative">
        {/* Floating Score Pop */}
        {floater && (
          <div
            key={floater.id}
            className={`pointer-events-none select-none absolute -top-6 left-1/2 z-20 font-display font-black text-3xl sm:text-4xl whitespace-nowrap animate-score-float ${
              floater.accent === 'ice'
                ? 'text-[#2563EB]'
                : floater.accent === 'gold'
                ? 'text-[#EA580C]'
                : floater.positive
                ? 'text-[#15803D]'
                : 'text-[#E11D48]'
            }`}
          >
            {floater.text}
          </div>
        )}

        <div
          className={`stroop-stage rounded-3xl overflow-hidden relative transition-colors duration-150 ${
            feedback === 'bad'
              ? 'animate-stage-shake !border-[#FB2C5A]'
              : feedback === 'good'
              ? 'animate-stage-good !border-[#22C55E]'
              : isFever
              ? 'animate-fever-card'
              : isMeaningTrick
              ? '!border-[#7C3AED]'
              : ''
          }`}
          style={{ backgroundColor: stageBgColor }}
        >
          {/* Instruction / Trick Announcement Strip */}
          <div
            className={`px-4 py-2.5 flex items-center justify-center gap-2 text-sm sm:text-base font-display font-extrabold border-b-2 border-[#111318] ${
              isMeaningTrick
                ? 'bg-[#7C3AED] text-white'
                : isDouble
                ? 'bg-[#111318] text-[#FACC15]'
                : question.trick !== 'INK'
                ? 'bg-[#FACC15] text-[#111318]'
                : isFever
                ? 'bg-[#EA580C] text-white'
                : 'bg-[#F4F3EE] text-[#111318]'
            }`}
          >
            {(isDouble || isFever) && <Sparkles className="w-4 h-4 shrink-0" />}
            <span className={question.ribbonLabel ? 'animate-ribbon-drop' : ''}>
              {question.ribbonLabel
                ? `${question.ribbonLabel} — ${question.instructionLabel}`
                : isFever
                ? `${question.instructionLabel} · نار ×1.5`
                : question.instructionLabel}
            </span>
          </div>

          {/* Giant High-Contrast Word */}
          <div
            className="min-h-[190px] sm:min-h-[240px] px-4 py-10 flex items-center justify-center relative select-none"
            onClick={countdownStep > 0 ? skipCountdown : undefined}
          >
            <div className="relative inline-flex items-center justify-center">
              {echoDef && (
                <span
                  aria-hidden="true"
                  className="font-display font-black text-[clamp(3.6rem,13vw,6.2rem)] leading-none tracking-tight absolute pointer-events-none opacity-45"
                  style={{
                    color: echoDef.inkHex,
                    transform: 'translate(14px, -10px) rotate(-4deg)',
                  }}
                >
                  {wordDef.name}
                </span>
              )}

              <span
                key={question.id}
                className="font-display font-black text-[clamp(3.6rem,13vw,6.2rem)] leading-none tracking-tight animate-word-pop inline-block relative"
                style={{
                  color: inkDef.inkHex,
                  transform: wordTransform,
                  textShadow: bgTrapDef ? '0 2px 0 rgba(255,255,255,0.9)' : undefined,
                }}
              >
                {wordDef.name}
              </span>
            </div>

            {/* 3-2-1 Countdown Overlay */}
            {countdownStep > 0 && (
              <div className="absolute inset-0 bg-white/95 backdrop-blur-[2px] flex flex-col items-center justify-center z-20 cursor-pointer">
                <span
                  key={countdownStep}
                  className="font-display font-black text-8xl sm:text-9xl tabular-nums text-[#E11D48] animate-countdown-pop leading-none"
                >
                  {countdownStep}
                </span>
                <span className="mt-4 text-xs font-bold text-[#525866]">
                  اضغط في أي مكان للبدء فورًا
                </span>
              </div>
            )}

            {paused && countdownStep <= 0 && (
              <div className="absolute inset-0 bg-white/92 backdrop-blur-[2px] flex flex-col items-center justify-center gap-4 z-10 p-6">
                <p className="font-display font-black text-2xl text-[#111318]">
                  الجولة موقوفة مؤقتًا
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPaused(false)}
                    className="arcade-btn px-6 py-3 rounded-2xl bg-[#16A34A] text-white font-display font-extrabold text-base flex items-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>كمّل لعب</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExit}
                    className="arcade-btn px-5 py-3 rounded-2xl bg-white text-[#111318] font-display font-bold text-base"
                  >
                    خروج
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Per-Question Pace Bar */}
          <div className="w-full h-2 bg-[#ECEAE2] overflow-hidden">
            <div
              className="h-full transition-[width] duration-75 ease-linear"
              style={{
                width: `${countdownStep > 0 ? 100 : paceLeftPct}%`,
                backgroundColor:
                  paceLeftPct < 30 ? '#E11D48' : isFever ? '#EA580C' : '#111318',
              }}
            />
          </div>
        </div>
      </div>

      {/* 2×2 High-Contrast Tactile Buzzer Grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4" role="group" aria-label="اختيارات الألوان">
        {question.options.map((colorId, idx) => {
          const def = COLORS[colorId];
          const isPressed = pressedIdx === idx;
          return (
            <button
              key={`${question.id}-${colorId}-${idx}`}
              type="button"
              onClick={() => handleAnswer(colorId, idx)}
              disabled={paused || countdownStep > 0}
              className={`arcade-btn relative min-h-[82px] sm:min-h-[104px] rounded-2xl px-4 py-4 flex items-center justify-center gap-2.5 sm:gap-3 font-display font-black text-2xl sm:text-3xl select-none disabled:opacity-75 ${
                isPressed ? 'translate-y-[3px] translate-x-[3px] !shadow-[1px_1px_0_#111318]' : ''
              }`}
              style={{
                backgroundColor: def.btnBg,
                color: def.btnText,
              }}
            >
              <ColorShape shape={def.shape} className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 opacity-95" />
              <span>{def.name}</span>
              <span
                className="hidden sm:inline-flex items-center justify-center w-6 h-6 rounded-md text-xs font-bold tabular-nums opacity-70 absolute top-2.5 left-2.5 border border-current/40"
                aria-hidden="true"
              >
                {idx + 1}
              </span>
            </button>
          );
        })}
      </div>
    </main>
  );
}
