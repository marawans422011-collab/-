import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BrainSummary,
  Difficulty,
  GameMode,
  GameScreen,
  RoundSummary,
  StageGameId,
  StageStars,
  StoredStats,
  ThemeId,
} from './types/game';
import { soundEngine } from './lib/audio';
import {
  getDefaultStats,
  importStatsCode,
  loadStats,
  recordBrainResult,
  recordCodeResult,
  recordDuelPlayed,
  recordMemoryWin,
  recordReactionResult,
  recordRoundResult,
  recordStageCompletion,
  saveStats,
} from './lib/storage';
import {
  evaluateBrainStageStars,
  evaluateColorsStageStars,
} from './lib/stages';
import { getRankFromXp } from './lib/progression';
import { Header } from './components/Header';
import { TitleScreen } from './components/TitleScreen';
import { PlayScreen } from './components/PlayScreen';
import { ResultScreen } from './components/ResultScreen';
import { BrainScreen } from './components/BrainScreen';
import { BrainResultScreen } from './components/BrainResultScreen';
import { MemoryCardsScreen } from './components/MemoryCardsScreen';
import { ReactionScreen } from './components/ReactionScreen';
import { CodebreakerScreen } from './components/CodebreakerScreen';
import { DuelScreen } from './components/DuelScreen';
import { InfoModal } from './components/InfoModal';
import { StageMapModal } from './components/StageMapModal';

const THEME_ORDER: ThemeId[] = ['obsidian', 'midnight', 'paper'];

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [mode, setMode] = useState<GameMode>('classic');
  const [roundKey, setRoundKey] = useState(0);
  const [stats, setStats] = useState<StoredStats>(() => loadStats());
  const statsRef = useRef<StoredStats>(stats);
  const [lastSummary, setLastSummary] = useState<RoundSummary | null>(null);
  const [lastBrainSummary, setLastBrainSummary] = useState<BrainSummary | null>(null);
  const [modalMode, setModalMode] = useState<'rules' | 'records' | 'achievements' | null>(null);
  const [stageMapState, setStageMapState] = useState<{ game: StageGameId; tier?: string } | null>(null);

  const [colorsStage, setColorsStage] = useState<number | null>(null);
  const [brainLaunch, setBrainLaunch] = useState<{ startLevel: number; stage: number | null }>({
    startLevel: 1,
    stage: null,
  });
  const [memoryLaunch, setMemoryLaunch] = useState<{
    board: '4x2' | '4x3' | '4x4' | '5x4' | '6x4' | '7x4';
    stage: number | null;
  }>({ board: '4x4', stage: null });
  const [reactionLaunch, setReactionLaunch] = useState<{
    rounds: 3 | 5 | 7 | 10;
    stage: number | null;
  }>({ rounds: 5, stage: null });
  const [codeLaunch, setCodeLaunch] = useState<{
    digits: 3 | 4 | 5 | 6;
    stage: number | null;
  }>({ digits: 4, stage: null });

  useEffect(() => {
    statsRef.current = stats;
  }, [stats]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', stats.theme);
  }, [stats.theme]);

  useEffect(() => {
    soundEngine.setEnabled(stats.soundEnabled);
    soundEngine.setHapticsEnabled(stats.hapticsEnabled);
  }, [stats.soundEnabled, stats.hapticsEnabled]);

  const handleCycleTheme = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    const curIdx = THEME_ORDER.indexOf(statsRef.current.theme);
    const nextTheme = THEME_ORDER[(curIdx + 1) % THEME_ORDER.length];
    const next: StoredStats = { ...statsRef.current, theme: nextTheme };
    statsRef.current = next;
    saveStats(next);
    setStats(next);
  }, []);

  const handleToggleSound = useCallback(() => {
    soundEngine.unlock();
    const next: StoredStats = {
      ...statsRef.current,
      soundEnabled: !statsRef.current.soundEnabled,
    };
    statsRef.current = next;
    soundEngine.setEnabled(next.soundEnabled);
    saveStats(next);
    if (next.soundEnabled) soundEngine.playClick();
    setStats(next);
  }, []);

  const handleToggleHaptics = useCallback(() => {
    soundEngine.unlock();
    const next: StoredStats = {
      ...statsRef.current,
      hapticsEnabled: !statsRef.current.hapticsEnabled,
    };
    statsRef.current = next;
    soundEngine.setHapticsEnabled(next.hapticsEnabled);
    if (next.hapticsEnabled) soundEngine.vibrate(18);
    saveStats(next);
    setStats(next);
  }, []);

  const handleSelectDifficulty = useCallback((d: Difficulty) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setDifficulty(d);
  }, []);

  const startRound = useCallback(
    (nextMode: GameMode, nextDiff: Difficulty, stageNum: number | null = null) => {
      soundEngine.unlock();
      setMode(nextMode);
      setDifficulty(nextDiff);
      setColorsStage(stageNum);
      setRoundKey((k) => k + 1);
      setScreen('PLAYING');
      setModalMode(null);
      setStageMapState(null);
    },
    []
  );

  const startBrain = useCallback((startLevel = 1, stage: number | null = null) => {
    soundEngine.unlock();
    soundEngine.playStart();
    setBrainLaunch({ startLevel, stage });
    setRoundKey((k) => k + 1);
    setScreen('BRAIN');
    setModalMode(null);
    setStageMapState(null);
  }, []);

  const startMemory = useCallback(
    (board: '4x2' | '4x3' | '4x4' | '5x4' | '6x4' | '7x4' = '4x4', stage: number | null = null) => {
      soundEngine.unlock();
      soundEngine.playStart();
      setMemoryLaunch({ board, stage });
      setRoundKey((k) => k + 1);
      setScreen('MEMORY');
      setModalMode(null);
      setStageMapState(null);
    },
    []
  );

  const startReaction = useCallback(
    (rounds: 3 | 5 | 7 | 10 = 5, stage: number | null = null) => {
      soundEngine.unlock();
      soundEngine.playStart();
      setReactionLaunch({ rounds, stage });
      setRoundKey((k) => k + 1);
      setScreen('REACTION');
      setModalMode(null);
      setStageMapState(null);
    },
    []
  );

  const startCode = useCallback(
    (digits: 3 | 4 | 5 | 6 = 4, stage: number | null = null) => {
      soundEngine.unlock();
      soundEngine.playStart();
      setCodeLaunch({ digits, stage });
      setRoundKey((k) => k + 1);
      setScreen('CODE');
      setModalMode(null);
      setStageMapState(null);
    },
    []
  );

  const handleOpenStageMap = useCallback((game: StageGameId, tier?: string) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setStageMapState({ game, tier });
  }, []);

  const handleSelectStage = useCallback(
    (game: StageGameId, tier: string, stage: number) => {
      switch (game) {
        case 'colors':
          startRound('classic', tier as Difficulty, stage);
          break;
        case 'brain':
          startBrain(Number(tier) || 1, stage);
          break;
        case 'memory':
          startMemory(tier as '4x2' | '4x3' | '4x4' | '5x4' | '6x4' | '7x4', stage);
          break;
        case 'reaction':
          startReaction((Number(tier) as 3 | 5 | 7 | 10) || 5, stage);
          break;
        case 'code':
          startCode((Number(tier) as 3 | 4 | 5 | 6) || 4, stage);
          break;
      }
    },
    [startBrain, startCode, startMemory, startReaction, startRound]
  );

  const handleChangePlayerName = useCallback((name: string) => {
    const clean = name.slice(0, 20);
    const next: StoredStats = { ...statsRef.current, playerName: clean };
    statsRef.current = next;
    saveStats(next);
    setStats(next);
  }, []);

  const startDuel = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playStart();
    setRoundKey((k) => k + 1);
    setScreen('DUEL');
    setModalMode(null);
  }, []);

  const handleFinishRound = useCallback(
    (raw: Omit<RoundSummary, 'isNewRecord' | 'previousBest' | 'newlyUnlocked'>) => {
      const totalAnswered = raw.correctCount + raw.wrongCount + raw.timeoutCount;
      const {
        stats: updated,
        isNewRecord,
        previousBest,
        newlyUnlocked,
        xpEarned,
      } = recordRoundResult(statsRef.current, {
        mode: raw.mode,
        difficulty: raw.difficulty,
        score: raw.score,
        correctCount: raw.correctCount,
        totalAnswered,
        accuracy: raw.accuracy,
        avgReactionMs: raw.avgReactionMs,
        bestStreak: raw.bestStreak,
        tricksCleared: raw.tricksCleared,
      });
      let finalStats = updated;
      let totalXpEarned = xpEarned;
      let stageStars: StageStars | 0 | undefined;
      if (raw.stageNumber && raw.stageTargetScore !== undefined) {
        const earnedStars = evaluateColorsStageStars(raw.score, raw.stageTargetScore);
        stageStars = earnedStars;
        if (earnedStars !== 0) {
          const stRes = recordStageCompletion(
            updated,
            'colors',
            raw.difficulty,
            raw.stageNumber,
            earnedStars
          );
          finalStats = stRes.stats;
          totalXpEarned += stRes.bonusXp;
        }
      }
      statsRef.current = finalStats;
      setStats(finalStats);
      setLastSummary({
        ...raw,
        isNewRecord,
        previousBest,
        newlyUnlocked,
        xpEarned: totalXpEarned,
        stageStars,
      });
      soundEngine.playGameOver(isNewRecord || newlyUnlocked.length > 0 || (stageStars || 0) > 0);
      setScreen('RESULT');
    },
    []
  );

  const handleFinishBrain = useCallback(
    (raw: Omit<BrainSummary, 'isNewRecord' | 'previousBest' | 'newlyUnlocked'>) => {
      const {
        stats: updated,
        isNewRecord,
        previousBest,
        newlyUnlocked,
        xpEarned,
      } = recordBrainResult(statsRef.current, {
        score: raw.score,
        levelReached: raw.levelReached,
        solvedCount: raw.solvedCount,
        accuracy: raw.accuracy,
        bestStreak: raw.bestStreak,
      });
      let finalStats = updated;
      let totalXpEarned = xpEarned;
      let stageStars: StageStars | 0 | undefined;
      if (raw.stageNumber && raw.stageTier && raw.stageTargetSolved !== undefined) {
        const earnedStars = evaluateBrainStageStars(
          raw.solvedCount,
          raw.stageTargetSolved,
          raw.wrongCount
        );
        stageStars = earnedStars;
        if (earnedStars !== 0) {
          const stRes = recordStageCompletion(
            updated,
            'brain',
            raw.stageTier,
            raw.stageNumber,
            earnedStars
          );
          finalStats = stRes.stats;
          totalXpEarned += stRes.bonusXp;
        }
      }
      statsRef.current = finalStats;
      setStats(finalStats);
      setLastBrainSummary({
        ...raw,
        isNewRecord,
        previousBest,
        newlyUnlocked,
        xpEarned: totalXpEarned,
        stageStars,
      });
      soundEngine.playGameOver(isNewRecord || newlyUnlocked.length > 0 || (stageStars || 0) > 0);
      setScreen('BRAIN_RESULT');
    },
    []
  );

  const handleMemoryWin = useCallback(
    (data: {
      score: number;
      moves: number;
      bestStreak: number;
      pairsCount: number;
      board: '4x2' | '4x3' | '4x4' | '5x4' | '6x4' | '7x4';
      stageNumber?: number;
      stars: StageStars;
    }) => {
      const res = recordMemoryWin(statsRef.current, {
        score: data.score,
        moves: data.moves,
        bestStreak: data.bestStreak,
        pairsCount: data.pairsCount,
      });
      let finalStats = res.stats;
      let totalXp = res.xpEarned;
      if (data.stageNumber) {
        const stRes = recordStageCompletion(
          res.stats,
          'memory',
          data.board,
          data.stageNumber,
          data.stars
        );
        finalStats = stRes.stats;
        totalXp += stRes.bonusXp;
      }
      statsRef.current = finalStats;
      setStats(finalStats);
      return {
        isNewRecord: res.isNewRecord,
        xpEarned: totalXp,
        newlyUnlocked: res.newlyUnlocked,
      };
    },
    []
  );

  const handleReactionFinish = useCallback(
    (data: {
      bestSingleMs: number;
      avgMs: number;
      trapDodges: number;
      rounds: 3 | 5 | 7 | 10;
      stageNumber?: number;
      stars?: StageStars | 0;
    }) => {
      const res = recordReactionResult(statsRef.current, {
        bestSingleMs: data.bestSingleMs,
        avgMs: data.avgMs,
        trapDodges: data.trapDodges,
      });
      let finalStats = res.stats;
      let totalXp = res.xpEarned;
      if (data.stageNumber && data.stars && data.stars > 0) {
        const stRes = recordStageCompletion(
          res.stats,
          'reaction',
          String(data.rounds),
          data.stageNumber,
          data.stars
        );
        finalStats = stRes.stats;
        totalXp += stRes.bonusXp;
      }
      statsRef.current = finalStats;
      setStats(finalStats);
      return {
        isNewRecord: res.isNewRecord,
        xpEarned: totalXp,
        newlyUnlocked: res.newlyUnlocked,
      };
    },
    []
  );

  const handleCodeFinish = useCallback(
    (data: {
      won: boolean;
      guesses: number;
      digitsCount: 3 | 4 | 5 | 6;
      stageNumber?: number;
      stars?: StageStars | 0;
    }) => {
      const res = recordCodeResult(statsRef.current, {
        won: data.won,
        guesses: data.guesses,
        digitsCount: data.digitsCount,
      });
      let finalStats = res.stats;
      let totalXp = res.xpEarned;
      if (data.stageNumber && data.stars && data.stars > 0) {
        const stRes = recordStageCompletion(
          res.stats,
          'code',
          String(data.digitsCount),
          data.stageNumber,
          data.stars
        );
        finalStats = stRes.stats;
        totalXp += stRes.bonusXp;
      }
      statsRef.current = finalStats;
      setStats(finalStats);
      return {
        xpEarned: totalXp,
        newlyUnlocked: res.newlyUnlocked,
      };
    },
    []
  );

  const handleDuelFinished = useCallback(() => {
    const updated = recordDuelPlayed(statsRef.current);
    statsRef.current = updated;
    setStats(updated);
  }, []);

  const handleResetRecords = useCallback(() => {
    soundEngine.playClick();
    const fresh: StoredStats = {
      ...getDefaultStats(),
      soundEnabled: statsRef.current.soundEnabled,
      hapticsEnabled: statsRef.current.hapticsEnabled,
      theme: statsRef.current.theme,
    };
    statsRef.current = fresh;
    saveStats(fresh);
    setStats(fresh);
  }, []);

  const handleImportStats = useCallback((code: string): boolean => {
    const restored = importStatsCode(code);
    if (!restored) return false;
    statsRef.current = restored;
    setStats(restored);
    soundEngine.playStart();
    return true;
  }, []);

  const handleGoHome = useCallback(() => {
    soundEngine.playClick();
    setScreen('TITLE');
    setModalMode(null);
  }, []);

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <Header
        soundEnabled={stats.soundEnabled}
        theme={stats.theme}
        onCycleTheme={handleCycleTheme}
        onToggleSound={handleToggleSound}
        onOpenRules={() => {
          soundEngine.unlock();
          soundEngine.playClick();
          setModalMode('rules');
        }}
        onOpenRecords={() => {
          soundEngine.unlock();
          soundEngine.playClick();
          setModalMode('records');
        }}
        onGoHome={handleGoHome}
        showHomeLink={screen !== 'TITLE'}
        rankLevel={getRankFromXp(stats.xp).level}
      />

      <div className="flex-1 flex flex-col justify-center">
        {screen === 'TITLE' && (
          <TitleScreen
            difficulty={difficulty}
            onSelectDifficulty={handleSelectDifficulty}
            stats={stats}
            onStartClassic={() => startRound('classic', difficulty, null)}
            onStartDaily={() => startRound('daily', 'medium', null)}
            onStartSurvival={() => startRound('survival', difficulty, null)}
            onStartBrain={() => startBrain(1, null)}
            onStartMemory={() => startMemory('4x4', null)}
            onStartReaction={() => startReaction(5, null)}
            onStartCode={() => startCode(4, null)}
            onStartDuel={startDuel}
            onOpenStageMap={handleOpenStageMap}
            onOpenAchievements={() => {
              soundEngine.unlock();
              soundEngine.playClick();
              setModalMode('achievements');
            }}
            onOpenRecords={() => {
              soundEngine.unlock();
              soundEngine.playClick();
              setModalMode('records');
            }}
          />
        )}

        {screen === 'PLAYING' && (
          <PlayScreen
            key={`play-${roundKey}`}
            mode={mode}
            difficulty={difficulty}
            stageNumber={colorsStage}
            onFinish={handleFinishRound}
            onExit={handleGoHome}
          />
        )}

        {screen === 'RESULT' && lastSummary && (
          <ResultScreen
            summary={lastSummary}
            playerName={stats.playerName}
            onPlayAgain={() =>
              startRound(lastSummary.mode, lastSummary.difficulty, lastSummary.stageNumber ?? null)
            }
            onNextStage={
              lastSummary.stageNumber
                ? () =>
                    startRound('classic', lastSummary.difficulty, lastSummary.stageNumber! + 1)
                : undefined
            }
            onOpenMap={() => handleOpenStageMap('colors', lastSummary.difficulty)}
            onSwitchToDaily={() => startRound('daily', 'medium', null)}
            onSwitchToSurvival={() => startRound('survival', difficulty, null)}
            onSwitchToBrain={() => startBrain(1, null)}
            onGoHome={handleGoHome}
          />
        )}

        {screen === 'BRAIN' && (
          <BrainScreen
            key={`brain-${roundKey}`}
            initialStartLevel={brainLaunch.startLevel}
            stageNumber={brainLaunch.stage}
            onFinish={handleFinishBrain}
          />
        )}

        {screen === 'BRAIN_RESULT' && lastBrainSummary && (
          <BrainResultScreen
            summary={lastBrainSummary}
            playerName={stats.playerName}
            onPlayAgain={() =>
              startBrain(
                lastBrainSummary.stageTier ? Number(lastBrainSummary.stageTier) : brainLaunch.startLevel,
                lastBrainSummary.stageNumber ?? null
              )
            }
            onNextStage={
              lastBrainSummary.stageNumber && lastBrainSummary.stageTier
                ? () =>
                    startBrain(
                      Number(lastBrainSummary.stageTier),
                      lastBrainSummary.stageNumber! + 1
                    )
                : undefined
            }
            onOpenMap={() =>
              handleOpenStageMap('brain', lastBrainSummary.stageTier || String(brainLaunch.startLevel))
            }
            onPlayColors={() => startRound('classic', difficulty, null)}
            onGoHome={handleGoHome}
          />
        )}

        {screen === 'MEMORY' && (
          <MemoryCardsScreen
            key={`memory-${roundKey}`}
            bestScore={stats.bestMemoryScore}
            bestMoves={stats.bestMemoryMoves}
            playerName={stats.playerName}
            initialBoard={memoryLaunch.board}
            initialStage={memoryLaunch.stage}
            onWin={handleMemoryWin}
            onOpenMap={(b) => handleOpenStageMap('memory', b)}
            onExit={handleGoHome}
          />
        )}

        {screen === 'REACTION' && (
          <ReactionScreen
            key={`reaction-${roundKey}`}
            bestSingleMs={stats.bestReactionMs}
            bestAvgMs={stats.bestReactionAvgMs}
            playerName={stats.playerName}
            initialRounds={reactionLaunch.rounds}
            initialStage={reactionLaunch.stage}
            onFinish={handleReactionFinish}
            onOpenMap={(r) => handleOpenStageMap('reaction', String(r))}
            onExit={handleGoHome}
          />
        )}

        {screen === 'CODE' && (
          <CodebreakerScreen
            key={`code-${roundKey}`}
            wins={stats.codeWins}
            streak={stats.codeStreak}
            bestGuesses={stats.codeBestGuesses}
            playerName={stats.playerName}
            initialDigits={codeLaunch.digits}
            initialStage={codeLaunch.stage}
            onFinish={handleCodeFinish}
            onOpenMap={(len) => handleOpenStageMap('code', String(len))}
            onExit={handleGoHome}
          />
        )}

        {screen === 'DUEL' && (
          <DuelScreen
            key={`duel-${roundKey}`}
            difficulty={difficulty}
            onMatchFinished={handleDuelFinished}
            onExit={handleGoHome}
          />
        )}
      </div>

      <InfoModal
        mode={modalMode}
        stats={stats}
        onChangePlayerName={handleChangePlayerName}
        onToggleHaptics={handleToggleHaptics}
        onImportStats={handleImportStats}
        onOpenStageMap={(g) => {
          setModalMode(null);
          handleOpenStageMap(g);
        }}
        onClose={() => setModalMode(null)}
        onResetRecords={handleResetRecords}
      />

      <StageMapModal
        game={stageMapState?.game ?? null}
        initialTier={stageMapState?.tier}
        progress={stats.stageProgress}
        onSelectStage={handleSelectStage}
        onClose={() => setStageMapState(null)}
      />
    </div>
  );
}
