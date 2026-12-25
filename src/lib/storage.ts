import {
  AchievementId,
  DailyQuestId,
  Difficulty,
  GameMode,
  HistoryEntry,
  StageGameId,
  StageProgressMap,
  StageStars,
  StoredStats,
  ThemeId,
} from '../types/game';
import { getTodayKey, getYesterdayKey } from './prng';
import { getRankFromXp } from './progression';
import {
  clampStageNumber,
  getAllGamesStageSummary,
  isBossStage,
  makeStageKey,
} from './stages';

const STORAGE_KEY = 'mokhak_game_stats_v1';
const MAX_HISTORY = 10;

export function getDefaultStats(): StoredStats {
  const todayKey = getTodayKey();
  return {
    playerName: '',
    bestByDifficulty: {
      easy: 0,
      medium: 0,
      hard: 0,
      insane: 0,
      legend: 0,
    },
    bestSurvival: 0,
    bestBrainScore: 0,
    bestBrainLevel: 0,
    bestMemoryScore: 0,
    bestMemoryMoves: 0,
    bestReactionMs: 0,
    bestReactionAvgMs: 0,
    codeWins: 0,
    codeStreak: 0,
    codeBestGuesses: 0,
    duelMatches: 0,
    bestStreakEver: 0,
    totalGames: 0,
    totalCorrectAllTime: 0,
    xp: 0,
    soundEnabled: true,
    hapticsEnabled: true,
    theme: 'obsidian',
    unlockedAchievements: [],
    history: [],
    quests: {
      todayKey,
      completedIds: [],
    },
    daily: {
      lastCompletedKey: null,
      todayKey,
      todayBest: 0,
      todayPlayed: false,
      dayStreak: 0,
    },
    stageProgress: {},
  };
}

export function loadStats(): StoredStats {
  if (typeof window === 'undefined') return getDefaultStats();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultStats();
    const parsed = JSON.parse(raw) as Partial<StoredStats>;
    const todayKey = getTodayKey();
    const yesterdayKey = getYesterdayKey();

    const savedDaily = parsed.daily;
    const isSameDay = savedDaily?.todayKey === todayKey;
    const activeDayStreak =
      savedDaily?.lastCompletedKey === todayKey ||
      savedDaily?.lastCompletedKey === yesterdayKey
        ? savedDaily?.dayStreak ?? 0
        : 0;

    const savedTheme: ThemeId =
      parsed.theme === 'obsidian' || parsed.theme === 'midnight' || parsed.theme === 'paper'
        ? parsed.theme
        : 'obsidian';

    const savedQuests = parsed.quests;
    const questIds: DailyQuestId[] =
      savedQuests?.todayKey === todayKey && Array.isArray(savedQuests.completedIds)
        ? (savedQuests.completedIds as DailyQuestId[])
        : [];

    return {
      playerName: typeof parsed.playerName === 'string' ? parsed.playerName.slice(0, 20) : '',
      bestByDifficulty: {
        easy: Number(parsed.bestByDifficulty?.easy) || 0,
        medium: Number(parsed.bestByDifficulty?.medium) || 0,
        hard: Number(parsed.bestByDifficulty?.hard) || 0,
        insane: Number(parsed.bestByDifficulty?.insane) || 0,
        legend: Number(parsed.bestByDifficulty?.legend) || 0,
      },
      bestSurvival: Number(parsed.bestSurvival) || 0,
      bestBrainScore: Number(parsed.bestBrainScore) || 0,
      bestBrainLevel: Number(parsed.bestBrainLevel) || 0,
      bestMemoryScore: Number(parsed.bestMemoryScore) || 0,
      bestMemoryMoves: Number(parsed.bestMemoryMoves) || 0,
      bestReactionMs: Number(parsed.bestReactionMs) || 0,
      bestReactionAvgMs: Number(parsed.bestReactionAvgMs) || 0,
      codeWins: Number(parsed.codeWins) || 0,
      codeStreak: Number(parsed.codeStreak) || 0,
      codeBestGuesses: Number(parsed.codeBestGuesses) || 0,
      duelMatches: Number(parsed.duelMatches) || 0,
      bestStreakEver: Number(parsed.bestStreakEver) || 0,
      totalGames: Number(parsed.totalGames) || 0,
      totalCorrectAllTime: Number(parsed.totalCorrectAllTime) || 0,
      xp: Number(parsed.xp) || 0,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      hapticsEnabled:
        typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : true,
      theme: savedTheme,
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? (parsed.unlockedAchievements as AchievementId[])
        : [],
      history: Array.isArray(parsed.history)
        ? (parsed.history as HistoryEntry[]).slice(0, MAX_HISTORY)
        : [],
      quests: {
        todayKey,
        completedIds: questIds,
      },
      daily: {
        lastCompletedKey: savedDaily?.lastCompletedKey ?? null,
        todayKey,
        todayBest: isSameDay ? Number(savedDaily?.todayBest) || 0 : 0,
        todayPlayed: isSameDay ? Boolean(savedDaily?.todayPlayed) : false,
        dayStreak: activeDayStreak,
      },
      stageProgress:
        parsed.stageProgress && typeof parsed.stageProgress === 'object'
          ? (parsed.stageProgress as StageProgressMap)
          : {},
    };
  } catch {
    return getDefaultStats();
  }
}

export function saveStats(stats: StoredStats) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function hasPlayedMainGames(stats: StoredStats): boolean {
  const playedColors =
    stats.bestByDifficulty.easy > 0 ||
    stats.bestByDifficulty.medium > 0 ||
    stats.bestByDifficulty.hard > 0 ||
    stats.bestByDifficulty.insane > 0 ||
    stats.bestByDifficulty.legend > 0 ||
    stats.daily.todayPlayed ||
    stats.bestSurvival > 0;
  return (
    playedColors &&
    stats.bestBrainScore > 0 &&
    stats.bestMemoryScore > 0 &&
    stats.bestReactionAvgMs > 0 &&
    stats.codeWins > 0
  );
}

function applyQuest(
  current: StoredStats,
  questId: DailyQuestId,
  condition: boolean
): { completedIds: DailyQuestId[]; bonusXp: number } {
  const todayKey = getTodayKey();
  const base = current.quests.todayKey === todayKey ? current.quests.completedIds : [];
  if (condition && !base.includes(questId)) {
    return { completedIds: [...base, questId], bonusXp: 50 };
  }
  return { completedIds: base, bonusXp: 0 };
}

export function recordRoundResult(
  current: StoredStats,
  params: {
    mode: GameMode;
    difficulty: Difficulty;
    score: number;
    correctCount: number;
    totalAnswered: number;
    accuracy: number;
    avgReactionMs: number;
    bestStreak: number;
    tricksCleared: number;
  }
): {
  stats: StoredStats;
  isNewRecord: boolean;
  previousBest: number;
  newlyUnlocked: AchievementId[];
  xpEarned: number;
} {
  const {
    mode,
    difficulty,
    score,
    correctCount,
    totalAnswered,
    accuracy,
    avgReactionMs,
    bestStreak,
    tricksCleared,
  } = params;
  const todayKey = getTodayKey();
  const yesterdayKey = getYesterdayKey();

  const questRes = applyQuest(current, 'colors_acc', totalAnswered >= 10 && accuracy >= 85);
  const xpEarned = Math.max(15, Math.round(score * 0.35 + correctCount * 2)) + questRes.bonusXp;
  const nextXp = current.xp + xpEarned;

  const unlockedSet = new Set<AchievementId>(current.unlockedAchievements);
  const newlyUnlocked: AchievementId[] = [];
  const checkUnlock = (id: AchievementId, condition: boolean) => {
    if (condition && !unlockedSet.has(id)) {
      unlockedSet.add(id);
      newlyUnlocked.push(id);
    }
  };

  checkUnlock('first_game', true);
  checkUnlock('streak_10', bestStreak >= 10);
  checkUnlock('score_200', score >= 200);
  checkUnlock('trick_hunter', tricksCleared >= 5);
  checkUnlock('speed_demon', correctCount >= 10 && avgReactionMs > 0 && avgReactionMs <= 650);
  checkUnlock('daily_player', mode === 'daily');
  checkUnlock('survivor_20', mode === 'survival' && correctCount >= 20);
  checkUnlock('surgeon_accuracy', totalAnswered >= 15 && accuracy >= 95);
  checkUnlock('rank_5', getRankFromXp(nextXp).level >= 5);
  checkUnlock(
    'arcade_allstar',
    current.bestBrainScore > 0 &&
      current.bestMemoryScore > 0 &&
      current.bestReactionAvgMs > 0 &&
      current.codeWins > 0
  );

  const historyEntry: HistoryEntry = {
    id: Date.now(),
    mode,
    difficulty,
    score,
    accuracy,
    bestStreak,
    playedAt: new Date().toISOString(),
  };
  const nextHistory = [historyEntry, ...current.history].slice(0, MAX_HISTORY);

  if (mode === 'daily') {
    const isSameDay = current.daily.todayKey === todayKey;
    const previousBest = isSameDay ? current.daily.todayBest : 0;
    const isNewRecord = score > previousBest && score > 0;
    const alreadyPlayedToday = current.daily.lastCompletedKey === todayKey;
    const continuedStreak = current.daily.lastCompletedKey === yesterdayKey;

    const nextDayStreak = alreadyPlayedToday
      ? Math.max(1, current.daily.dayStreak)
      : continuedStreak
      ? current.daily.dayStreak + 1
      : 1;

    const nextStats: StoredStats = {
      ...current,
      bestStreakEver: Math.max(current.bestStreakEver, bestStreak),
      totalGames: current.totalGames + 1,
      totalCorrectAllTime: current.totalCorrectAllTime + correctCount,
      xp: nextXp,
      quests: { todayKey, completedIds: questRes.completedIds },
      unlockedAchievements: Array.from(unlockedSet),
      history: nextHistory,
      daily: {
        lastCompletedKey: todayKey,
        todayKey,
        todayBest: Math.max(previousBest, score),
        todayPlayed: true,
        dayStreak: nextDayStreak,
      },
    };
    saveStats(nextStats);
    return { stats: nextStats, isNewRecord, previousBest, newlyUnlocked, xpEarned };
  }

  if (mode === 'survival') {
    const previousBest = current.bestSurvival || 0;
    const isNewRecord = score > previousBest && score > 0;
    const nextStats: StoredStats = {
      ...current,
      bestSurvival: Math.max(previousBest, score),
      bestStreakEver: Math.max(current.bestStreakEver, bestStreak),
      totalGames: current.totalGames + 1,
      totalCorrectAllTime: current.totalCorrectAllTime + correctCount,
      xp: nextXp,
      quests: { todayKey, completedIds: questRes.completedIds },
      unlockedAchievements: Array.from(unlockedSet),
      history: nextHistory,
    };
    saveStats(nextStats);
    return { stats: nextStats, isNewRecord, previousBest, newlyUnlocked, xpEarned };
  }

  const previousBest = current.bestByDifficulty[difficulty] || 0;
  const isNewRecord = score > previousBest && score > 0;

  const nextStats: StoredStats = {
    ...current,
    bestByDifficulty: {
      ...current.bestByDifficulty,
      [difficulty]: Math.max(previousBest, score),
    },
    bestStreakEver: Math.max(current.bestStreakEver, bestStreak),
    totalGames: current.totalGames + 1,
    totalCorrectAllTime: current.totalCorrectAllTime + correctCount,
    xp: nextXp,
    quests: { todayKey, completedIds: questRes.completedIds },
    unlockedAchievements: Array.from(unlockedSet),
    history: nextHistory,
  };
  saveStats(nextStats);
  return { stats: nextStats, isNewRecord, previousBest, newlyUnlocked, xpEarned };
}

export function recordBrainResult(
  current: StoredStats,
  params: {
    score: number;
    levelReached: number;
    solvedCount: number;
    accuracy: number;
    bestStreak: number;
  }
): {
  stats: StoredStats;
  isNewRecord: boolean;
  previousBest: number;
  newlyUnlocked: AchievementId[];
  xpEarned: number;
} {
  const { score, levelReached, solvedCount, accuracy, bestStreak } = params;
  const todayKey = getTodayKey();
  const previousBest = current.bestBrainScore || 0;
  const isNewRecord = score > previousBest && score > 0;

  const questRes = applyQuest(current, 'brain_lv4', levelReached >= 4);
  const xpEarned = Math.max(20, Math.round(score * 0.4 + levelReached * 6)) + questRes.bonusXp;
  const nextXp = current.xp + xpEarned;

  const unlockedSet = new Set<AchievementId>(current.unlockedAchievements);
  const newlyUnlocked: AchievementId[] = [];
  const checkUnlock = (id: AchievementId, condition: boolean) => {
    if (condition && !unlockedSet.has(id)) {
      unlockedSet.add(id);
      newlyUnlocked.push(id);
    }
  };

  checkUnlock('first_game', true);
  checkUnlock('brain_lv8', levelReached >= 8);
  checkUnlock('streak_10', bestStreak >= 10);
  checkUnlock('score_200', score >= 200);
  checkUnlock('rank_5', getRankFromXp(nextXp).level >= 5);
  checkUnlock(
    'arcade_allstar',
    hasPlayedMainGames({ ...current, bestBrainScore: Math.max(previousBest, score) })
  );

  const historyEntry: HistoryEntry = {
    id: Date.now(),
    mode: 'brain',
    difficulty: 'medium',
    score,
    accuracy,
    bestStreak,
    playedAt: new Date().toISOString(),
  };

  const nextStats: StoredStats = {
    ...current,
    bestBrainScore: Math.max(previousBest, score),
    bestBrainLevel: Math.max(current.bestBrainLevel, levelReached),
    bestStreakEver: Math.max(current.bestStreakEver, bestStreak),
    totalGames: current.totalGames + 1,
    totalCorrectAllTime: current.totalCorrectAllTime + solvedCount,
    xp: nextXp,
    quests: { todayKey, completedIds: questRes.completedIds },
    unlockedAchievements: Array.from(unlockedSet),
    history: [historyEntry, ...current.history].slice(0, MAX_HISTORY),
  };
  saveStats(nextStats);
  return { stats: nextStats, isNewRecord, previousBest, newlyUnlocked, xpEarned };
}

export function recordMemoryWin(
  current: StoredStats,
  params: {
    score: number;
    moves: number;
    bestStreak: number;
    pairsCount: number;
  }
): {
  stats: StoredStats;
  isNewRecord: boolean;
  xpEarned: number;
  newlyUnlocked: AchievementId[];
} {
  const { score, moves, bestStreak, pairsCount } = params;
  const todayKey = getTodayKey();
  const isNewRecord = score > current.bestMemoryScore;
  const bestMoves =
    current.bestMemoryMoves === 0 ? moves : Math.min(current.bestMemoryMoves, moves);

  const questRes = applyQuest(current, 'memory_win', true);
  const xpEarned = Math.max(25, Math.round(score * 0.35 + pairsCount * 4)) + questRes.bonusXp;
  const nextXp = current.xp + xpEarned;

  const unlockedSet = new Set<AchievementId>(current.unlockedAchievements);
  const newlyUnlocked: AchievementId[] = [];
  const checkUnlock = (id: AchievementId, condition: boolean) => {
    if (condition && !unlockedSet.has(id)) {
      unlockedSet.add(id);
      newlyUnlocked.push(id);
    }
  };

  checkUnlock('first_game', true);
  checkUnlock('memory_master', pairsCount >= 8 && moves <= 16);
  checkUnlock('rank_5', getRankFromXp(nextXp).level >= 5);
  checkUnlock(
    'arcade_allstar',
    hasPlayedMainGames({ ...current, bestMemoryScore: Math.max(current.bestMemoryScore, score) })
  );

  const historyEntry: HistoryEntry = {
    id: Date.now(),
    mode: 'memory',
    difficulty: 'medium',
    score,
    accuracy: Math.min(100, Math.round((pairsCount / Math.max(1, moves)) * 100)),
    bestStreak,
    playedAt: new Date().toISOString(),
  };

  const nextStats: StoredStats = {
    ...current,
    bestMemoryScore: Math.max(current.bestMemoryScore, score),
    bestMemoryMoves: bestMoves,
    bestStreakEver: Math.max(current.bestStreakEver, bestStreak),
    totalGames: current.totalGames + 1,
    totalCorrectAllTime: current.totalCorrectAllTime + pairsCount,
    xp: nextXp,
    quests: { todayKey, completedIds: questRes.completedIds },
    unlockedAchievements: Array.from(unlockedSet),
    history: [historyEntry, ...current.history].slice(0, MAX_HISTORY),
  };
  saveStats(nextStats);
  return { stats: nextStats, isNewRecord, xpEarned, newlyUnlocked };
}

export function recordReactionResult(
  current: StoredStats,
  params: {
    bestSingleMs: number;
    avgMs: number;
    trapDodges: number;
  }
): {
  stats: StoredStats;
  isNewRecord: boolean;
  xpEarned: number;
  newlyUnlocked: AchievementId[];
} {
  const { bestSingleMs, avgMs, trapDodges } = params;
  const prevBest = current.bestReactionMs;
  const prevAvg = current.bestReactionAvgMs;
  const isNewRecord = prevAvg === 0 || avgMs < prevAvg;
  const nextBestSingle = prevBest === 0 ? bestSingleMs : Math.min(prevBest, bestSingleMs);
  const nextBestAvg = prevAvg === 0 ? avgMs : Math.min(prevAvg, avgMs);

  const xpEarned = 25 + trapDodges * 8 + (avgMs < 250 ? 20 : avgMs < 320 ? 10 : 0);
  const nextXp = current.xp + xpEarned;

  const unlockedSet = new Set<AchievementId>(current.unlockedAchievements);
  const newlyUnlocked: AchievementId[] = [];
  const checkUnlock = (id: AchievementId, condition: boolean) => {
    if (condition && !unlockedSet.has(id)) {
      unlockedSet.add(id);
      newlyUnlocked.push(id);
    }
  };

  checkUnlock('first_game', true);
  checkUnlock('flash_reflex', avgMs > 0 && avgMs <= 230);
  checkUnlock('rank_5', getRankFromXp(nextXp).level >= 5);
  checkUnlock(
    'arcade_allstar',
    hasPlayedMainGames({ ...current, bestReactionAvgMs: nextBestAvg })
  );

  const historyEntry: HistoryEntry = {
    id: Date.now(),
    mode: 'reaction',
    difficulty: 'medium',
    score: avgMs,
    accuracy: 100,
    bestStreak: trapDodges,
    playedAt: new Date().toISOString(),
  };

  const nextStats: StoredStats = {
    ...current,
    bestReactionMs: nextBestSingle,
    bestReactionAvgMs: nextBestAvg,
    totalGames: current.totalGames + 1,
    xp: nextXp,
    unlockedAchievements: Array.from(unlockedSet),
    history: [historyEntry, ...current.history].slice(0, MAX_HISTORY),
  };
  saveStats(nextStats);
  return { stats: nextStats, isNewRecord, xpEarned, newlyUnlocked };
}

export function recordCodeResult(
  current: StoredStats,
  params: {
    won: boolean;
    guesses: number;
    digitsCount: 3 | 4 | 5 | 6;
  }
): {
  stats: StoredStats;
  xpEarned: number;
  newlyUnlocked: AchievementId[];
} {
  const { won, guesses, digitsCount } = params;
  const maxAttempts = digitsCount === 6 ? 9 : digitsCount === 5 ? 8 : 7;
  const nextWins = won ? current.codeWins + 1 : current.codeWins;
  const nextStreak = won ? current.codeStreak + 1 : 0;
  const nextBestGuesses = won
    ? current.codeBestGuesses === 0
      ? guesses
      : Math.min(current.codeBestGuesses, guesses)
    : current.codeBestGuesses;

  const bonusByLen = digitsCount === 6 ? 50 : digitsCount === 5 ? 35 : digitsCount === 4 ? 20 : 0;
  const xpEarned = won ? Math.max(30, (maxAttempts + 1 - guesses) * 12 + bonusByLen) : 10;
  const nextXp = current.xp + xpEarned;

  const unlockedSet = new Set<AchievementId>(current.unlockedAchievements);
  const newlyUnlocked: AchievementId[] = [];
  const checkUnlock = (id: AchievementId, condition: boolean) => {
    if (condition && !unlockedSet.has(id)) {
      unlockedSet.add(id);
      newlyUnlocked.push(id);
    }
  };

  checkUnlock('first_game', true);
  checkUnlock('hacker_logic', won && digitsCount >= 4 && guesses <= 4);
  checkUnlock('rank_5', getRankFromXp(nextXp).level >= 5);
  checkUnlock('arcade_allstar', hasPlayedMainGames({ ...current, codeWins: nextWins }));

  const historyEntry: HistoryEntry = {
    id: Date.now(),
    mode: 'code',
    difficulty: digitsCount >= 6 ? 'legend' : digitsCount === 5 ? 'insane' : digitsCount === 4 ? 'medium' : 'easy',
    score: won ? guesses : 0,
    accuracy: won ? Math.round(((maxAttempts + 1 - guesses) / maxAttempts) * 100) : 0,
    bestStreak: nextStreak,
    playedAt: new Date().toISOString(),
  };

  const nextStats: StoredStats = {
    ...current,
    codeWins: nextWins,
    codeStreak: nextStreak,
    codeBestGuesses: nextBestGuesses,
    totalGames: current.totalGames + 1,
    xp: nextXp,
    unlockedAchievements: Array.from(unlockedSet),
    history: [historyEntry, ...current.history].slice(0, MAX_HISTORY),
  };
  saveStats(nextStats);
  return { stats: nextStats, xpEarned, newlyUnlocked };
}

export function recordDuelPlayed(current: StoredStats): StoredStats {
  const nextXp = current.xp + 30;
  const unlockedSet = new Set<AchievementId>(current.unlockedAchievements);
  unlockedSet.add('duel_winner');
  if (getRankFromXp(nextXp).level >= 5) unlockedSet.add('rank_5');
  const nextStats: StoredStats = {
    ...current,
    duelMatches: current.duelMatches + 1,
    xp: nextXp,
    unlockedAchievements: Array.from(unlockedSet),
  };
  saveStats(nextStats);
  return nextStats;
}

export function recordStageCompletion(
  current: StoredStats,
  game: StageGameId,
  tier: string,
  stage: number,
  stars: StageStars
): { stats: StoredStats; bonusXp: number; improved: boolean } {
  const safeStage = clampStageNumber(stage);
  const key = makeStageKey(game, tier);
  const prevBucket = current.stageProgress[key] || {};
  const prevStars: number = prevBucket[safeStage] || 0;
  const bestStars = Math.max(prevStars, stars) as StageStars;
  const improved = bestStars > prevStars;
  const boss = isBossStage(safeStage);
  const rawBonusXp = prevStars === 0 ? 15 + stars * 5 : improved ? (bestStars - prevStars) * 5 : 0;
  const bonusXp = boss ? rawBonusXp * 2 : rawBonusXp;

  if (!improved) {
    return { stats: current, bonusXp: 0, improved: false };
  }

  const nextProgress: StageProgressMap = {
    ...current.stageProgress,
    [key]: {
      ...prevBucket,
      [safeStage]: bestStars,
    },
  };
  const nextXp = current.xp + bonusXp;
  const unlockedSet = new Set<AchievementId>(current.unlockedAchievements);
  if (getRankFromXp(nextXp).level >= 5) unlockedSet.add('rank_5');
  const stageTotals = getAllGamesStageSummary(nextProgress);
  if (stageTotals.cleared >= 10) unlockedSet.add('branch_10');
  if (stageTotals.cleared >= 50) unlockedSet.add('branch_50');
  if (boss) unlockedSet.add('boss_slayer');

  const nextStats: StoredStats = {
    ...current,
    xp: nextXp,
    unlockedAchievements: Array.from(unlockedSet),
    stageProgress: nextProgress,
  };
  saveStats(nextStats);
  return { stats: nextStats, bonusXp, improved: true };
}

export function exportStatsCode(stats: StoredStats): string {
  try {
    const json = JSON.stringify(stats);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => {
      bin += String.fromCharCode(b);
    });
    return btoa(bin);
  } catch {
    return '';
  }
}

export function importStatsCode(code: string): StoredStats | null {
  try {
    const clean = code.trim();
    if (!clean) return null;
    const bin = atob(clean);
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<StoredStats>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }
    return loadStats();
  } catch {
    return null;
  }
}

