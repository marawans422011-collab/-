import {
  DIFFICULTIES,
  Difficulty,
  StageGameId,
  StageProgressMap,
  StageStars,
} from '../types/game';

/** Every main tier across all 5 games branches into 300 playable sub-levels. */
export const BRANCH_LEVELS_PER_TIER = 300;
export const STAGE_PAGE_SIZE = 30;

export interface StageTierDef {
  id: string;
  label: string;
  shortLabel: string;
  accent: string;
  textColor: string;
  hint: string;
}

export interface StageGameDef {
  id: StageGameId;
  title: string;
  accent: string;
  textColor: string;
  tiers: StageTierDef[];
}

export const STAGE_GAMES: Record<StageGameId, StageGameDef> = {
  colors: {
    id: 'colors',
    title: 'تحدي الألوان',
    accent: 'var(--accent-primary)',
    textColor: '#FFFFFF',
    tiers: [
      { id: 'easy', label: 'سهل', shortLabel: 'سهل', accent: '#16A34A', textColor: '#FFFFFF', hint: '٤ ألوان · سرعة متدرجة' },
      { id: 'medium', label: 'متوسط', shortLabel: 'متوسط', accent: '#FACC15', textColor: '#111318', hint: '٦ ألوان · خدع متنوعة' },
      { id: 'hard', label: 'صعب', shortLabel: 'صعب', accent: '#F97316', textColor: '#FFFFFF', hint: '٦ ألوان · وتيرة سريعة' },
      { id: 'insane', label: 'مجنون', shortLabel: 'مجنون', accent: '#E11D48', textColor: '#FFFFFF', hint: '٦ ألوان · خدع متتالية' },
      { id: 'legend', label: 'أسطوري', shortLabel: 'أسطوري', accent: '#7C3AED', textColor: '#FFFFFF', hint: '٦ ألوان · أقصى تحدٍ' },
    ],
  },
  brain: {
    id: 'brain',
    title: 'فكّر قبل الوقت',
    accent: '#0EA5E9',
    textColor: '#FFFFFF',
    tiers: [
      { id: '1', label: 'مبتدئ', shortLabel: 'مبتدئ', accent: '#16A34A', textColor: '#FFFFFF', hint: 'انطلاقة من م1' },
      { id: '5', label: 'متصاعد', shortLabel: 'متصاعد', accent: '#0EA5E9', textColor: '#FFFFFF', hint: 'انطلاقة من م5' },
      { id: '10', label: 'خبير', shortLabel: 'خبير', accent: '#F59E0B', textColor: '#111318', hint: 'شبكة 5×5 وأنماط جديدة' },
      { id: '15', label: 'أسطوري', shortLabel: 'أسطوري', accent: '#E11D48', textColor: '#FFFFFF', hint: 'سرعة عالية وتنويع ذكي' },
      { id: '20', label: 'خارق', shortLabel: 'خارق', accent: '#7C3AED', textColor: '#FFFFFF', hint: 'أصعب ألغاز المنطق' },
    ],
  },
  memory: {
    id: 'memory',
    title: 'ذاكرة الكروت',
    accent: '#10B981',
    textColor: '#FFFFFF',
    tiers: [
      { id: '4x2', label: '4 أزواج', shortLabel: '4 أزواج', accent: '#16A34A', textColor: '#FFFFFF', hint: 'لوحة 4×2 · 300 ترتيب' },
      { id: '4x3', label: '6 أزواج', shortLabel: '6 أزواج', accent: '#10B981', textColor: '#FFFFFF', hint: 'لوحة 4×3 · 300 ترتيب' },
      { id: '4x4', label: '8 أزواج', shortLabel: '8 أزواج', accent: '#0EA5E9', textColor: '#FFFFFF', hint: 'لوحة 4×4 · 300 ترتيب' },
      { id: '5x4', label: '10 أزواج', shortLabel: '10 أزواج', accent: '#F59E0B', textColor: '#111318', hint: 'لوحة 5×4 · 300 ترتيب' },
      { id: '6x4', label: '12 زوج', shortLabel: '12 زوج', accent: '#F97316', textColor: '#FFFFFF', hint: 'لوحة 6×4 · 300 ترتيب' },
      { id: '7x4', label: '14 زوج', shortLabel: '14 زوج', accent: '#7C3AED', textColor: '#FFFFFF', hint: 'لوحة 7×4 · 300 ترتيب' },
    ],
  },
  reaction: {
    id: 'reaction',
    title: 'سرعة رد فعلك',
    accent: '#F59E0B',
    textColor: '#111318',
    tiers: [
      { id: '3', label: '3 سريع', shortLabel: '3 سريع', accent: '#16A34A', textColor: '#FFFFFF', hint: '3 جولات · 300 توقيت' },
      { id: '5', label: '5 كلاسيك', shortLabel: '5 كلاسيك', accent: '#F59E0B', textColor: '#111318', hint: '5 جولات · 300 توقيت' },
      { id: '7', label: '7 تركيز', shortLabel: '7 تركيز', accent: '#F97316', textColor: '#FFFFFF', hint: '7 جولات · فخوخ أصعب' },
      { id: '10', label: '10 ماراثون', shortLabel: '10 ماراثون', accent: '#E11D48', textColor: '#FFFFFF', hint: '10 جولات · اختبار أعصاب' },
    ],
  },
  code: {
    id: 'code',
    title: 'الرمز السري',
    accent: '#14B8A6',
    textColor: '#042f2e',
    tiers: [
      { id: '3', label: '3 أرقام', shortLabel: '3 أرقام', accent: '#16A34A', textColor: '#FFFFFF', hint: '300 شيفرة · 7 محاولات' },
      { id: '4', label: '4 أرقام', shortLabel: '4 أرقام', accent: '#14B8A6', textColor: '#FFFFFF', hint: '300 شيفرة · 7 محاولات' },
      { id: '5', label: '5 أرقام', shortLabel: '5 أرقام', accent: '#F59E0B', textColor: '#111318', hint: '300 شيفرة · 8 محاولات' },
      { id: '6', label: '6 أرقام', shortLabel: '6 أرقام', accent: '#7C3AED', textColor: '#FFFFFF', hint: '300 شيفرة · 9 محاولات' },
    ],
  },
};

export function makeStageKey(game: StageGameId, tier: string): string {
  return `${game}:${tier}`;
}

export function clampStageNumber(stage: number): number {
  if (!Number.isFinite(stage)) return 1;
  return Math.max(1, Math.min(BRANCH_LEVELS_PER_TIER, Math.floor(stage)));
}

export function getStageBandLabel(stage: number): string {
  if (stage <= 60) return 'تسخين';
  if (stage <= 120) return 'إيقاع';
  if (stage <= 180) return 'تحدي';
  if (stage <= 240) return 'نخبة';
  return 'أسطورة';
}

export function getTierStageStats(
  progress: StageProgressMap,
  game: StageGameId,
  tier: string
): { cleared: number; stars: number; maxStars: number; nextStage: number } {
  const bucket = progress[makeStageKey(game, tier)] || {};
  let cleared = 0;
  let stars = 0;
  let firstUnplayed = BRANCH_LEVELS_PER_TIER;
  let foundUnplayed = false;

  for (let i = 1; i <= BRANCH_LEVELS_PER_TIER; i += 1) {
    const s = bucket[i] || 0;
    if (s > 0) {
      cleared += 1;
      stars += s;
    } else if (!foundUnplayed) {
      firstUnplayed = i;
      foundUnplayed = true;
    }
  }

  return {
    cleared,
    stars,
    maxStars: BRANCH_LEVELS_PER_TIER * 3,
    nextStage: firstUnplayed,
  };
}

export function getGameTotalCleared(
  progress: StageProgressMap,
  game: StageGameId
): { cleared: number; total: number; stars: number } {
  const def = STAGE_GAMES[game];
  let cleared = 0;
  let stars = 0;
  def.tiers.forEach((tier) => {
    const st = getTierStageStats(progress, game, tier.id);
    cleared += st.cleared;
    stars += st.stars;
  });
  return {
    cleared,
    total: def.tiers.length * BRANCH_LEVELS_PER_TIER,
    stars,
  };
}

export function getColorsStageConfig(difficulty: Difficulty, stage: number): {
  targetScore: number;
  paceScale: number;
  trickBonus: number;
} {
  const s = clampStageNumber(stage);
  const ratio = (s - 1) / (BRANCH_LEVELS_PER_TIER - 1);
  const baseByDiff: Record<Difficulty, number> = {
    easy: 60,
    medium: 75,
    hard: 90,
    insane: 105,
    legend: 120,
  };
  const stepByDiff: Record<Difficulty, number> = {
    easy: 110,
    medium: 130,
    hard: 145,
    insane: 160,
    legend: 180,
  };
  // Mild wave scaling so milestones feel rewarding every 10–30 stages
  const wave = Math.sin((s / 10) * Math.PI) * 5;
  const targetScore = Math.max(
    40,
    Math.round((baseByDiff[difficulty] + ratio * stepByDiff[difficulty] + wave) / 5) * 5
  );
  const paceScale = Math.max(0.68, 1.06 - ratio * 0.36);
  const trickBonus = Math.min(0.24, ratio * 0.24);
  return { targetScore, paceScale, trickBonus };
}

export function evaluateColorsStageStars(
  score: number,
  targetScore: number
): StageStars | 0 {
  if (score >= Math.round(targetScore * 1.35)) return 3;
  if (score >= Math.round(targetScore * 1.12)) return 2;
  if (score >= targetScore) return 1;
  return 0;
}

export function getBrainStageConfig(tierBaseLevel: number, stage: number): {
  effectiveLevel: number;
  targetSolved: number;
} {
  const s = clampStageNumber(stage);
  // Gently escalates inside each 300-stage branch
  const extraLevel = Math.floor((s - 1) / 30);
  const targetSolved = 3 + Math.min(7, Math.floor((s - 1) / 45));
  return {
    effectiveLevel: tierBaseLevel + extraLevel,
    targetSolved,
  };
}

export function evaluateBrainStageStars(
  solvedCount: number,
  targetSolved: number,
  wrongCount: number
): StageStars | 0 {
  if (solvedCount < targetSolved) return 0;
  if (wrongCount === 0) return 3;
  if (wrongCount === 1) return 2;
  return 1;
}

export function getMemoryStagePeekMs(basePeekMs: number, stage: number): number {
  const s = clampStageNumber(stage);
  const ratio = (s - 1) / (BRANCH_LEVELS_PER_TIER - 1);
  return Math.max(900, Math.round(basePeekMs * (1 - ratio * 0.35)));
}

export function evaluateMemoryStageStars(
  moves: number,
  pairsCount: number
): StageStars {
  const perfectLimit = Math.ceil(pairsCount * 1.45);
  const goodLimit = Math.ceil(pairsCount * 2.05);
  if (moves <= perfectLimit) return 3;
  if (moves <= goodLimit) return 2;
  return 1;
}

export function getReactionStageConfig(rounds: number, stage: number): {
  targetAvgMs: number;
  decoyChance: number;
} {
  const s = clampStageNumber(stage);
  const ratio = (s - 1) / (BRANCH_LEVELS_PER_TIER - 1);
  const baseTarget = rounds === 10 ? 390 : rounds === 7 ? 380 : rounds === 5 ? 375 : 370;
  const targetAvgMs = Math.round(baseTarget - ratio * 130); // drops ~375ms -> ~245ms
  const decoyChance = Math.min(0.68, 0.3 + ratio * 0.38);
  return { targetAvgMs, decoyChance };
}

export function evaluateReactionStageStars(
  avgMs: number,
  targetAvgMs: number
): StageStars | 0 {
  if (avgMs <= Math.max(185, targetAvgMs - 55)) return 3;
  if (avgMs <= Math.max(210, targetAvgMs - 25)) return 2;
  if (avgMs <= targetAvgMs) return 1;
  return 0;
}

export function evaluateCodeStageStars(
  won: boolean,
  guesses: number,
  maxAttempts: number
): StageStars | 0 {
  if (!won) return 0;
  if (guesses <= Math.max(3, maxAttempts - 3)) return 3;
  if (guesses <= Math.max(4, maxAttempts - 1)) return 2;
  return 1;
}

export function getDifficultyLabelSafe(tier: string): string {
  return tier in DIFFICULTIES ? DIFFICULTIES[tier as Difficulty].label : tier;
}

/** Every 30th sub-level (30, 60, ..., 300) is a crowned Boss milestone with 2× XP bonus. */
export function isBossStage(stage: number): boolean {
  const s = clampStageNumber(stage);
  return s % STAGE_PAGE_SIZE === 0;
}

export function getPageClearedCount(
  progress: StageProgressMap,
  game: StageGameId,
  tier: string,
  pageIndex: number
): number {
  const bucket = progress[makeStageKey(game, tier)] || {};
  const start = pageIndex * STAGE_PAGE_SIZE + 1;
  const end = Math.min(BRANCH_LEVELS_PER_TIER, start + STAGE_PAGE_SIZE - 1);
  let count = 0;
  for (let i = start; i <= end; i += 1) {
    if ((bucket[i] || 0) > 0) count += 1;
  }
  return count;
}

export function getAllGamesStageSummary(progress: StageProgressMap): {
  cleared: number;
  stars: number;
  total: number;
  maxStars: number;
} {
  let cleared = 0;
  let stars = 0;
  (Object.keys(STAGE_GAMES) as StageGameId[]).forEach((g) => {
    const st = getGameTotalCleared(progress, g);
    cleared += st.cleared;
    stars += st.stars;
  });
  return {
    cleared,
    stars,
    total: TOTAL_ALL_STAGES,
    maxStars: TOTAL_ALL_STAGES * 3,
  };
}

export function getTierBossClearedCount(
  progress: StageProgressMap,
  game: StageGameId,
  tier: string
): number {
  const bucket = progress[makeStageKey(game, tier)] || {};
  let count = 0;
  for (let i = STAGE_PAGE_SIZE; i <= BRANCH_LEVELS_PER_TIER; i += STAGE_PAGE_SIZE) {
    if ((bucket[i] || 0) > 0) count += 1;
  }
  return count;
}

export function getAllBossClearedCount(progress: StageProgressMap): {
  cleared: number;
  total: number;
} {
  let cleared = 0;
  let total = 0;
  (Object.keys(STAGE_GAMES) as StageGameId[]).forEach((g) => {
    STAGE_GAMES[g].tiers.forEach((tier) => {
      cleared += getTierBossClearedCount(progress, g, tier.id);
      total += Math.floor(BRANCH_LEVELS_PER_TIER / STAGE_PAGE_SIZE);
    });
  });
  return { cleared, total };
}

export function getStagePreviewLabel(
  game: StageGameId,
  tier: string,
  stage: number
): string {
  const s = clampStageNumber(stage);
  if (game === 'colors') {
    const cfg = getColorsStageConfig(tier as Difficulty, s);
    return `هدف النقاط: ${cfg.targetScore}+ · سرعة ${Math.round((1 / cfg.paceScale) * 100)}%`;
  }
  if (game === 'brain') {
    const cfg = getBrainStageConfig(Number(tier) || 1, s);
    return `حل ${cfg.targetSolved} ألغاز · صعوبة م${cfg.effectiveLevel}`;
  }
  if (game === 'memory') {
    const pairsMap: Record<string, number> = {
      '4x2': 4,
      '4x3': 6,
      '4x4': 8,
      '5x4': 10,
      '6x4': 12,
      '7x4': 14,
    };
    const pairs = pairsMap[tier] || 8;
    return `${pairs} أزواج · ${Math.ceil(pairs * 1.45)} حركة للـ 3 نجوم`;
  }
  if (game === 'reaction') {
    const rounds = Number(tier) || 5;
    const cfg = getReactionStageConfig(rounds, s);
    return `متوسط ≤ ${cfg.targetAvgMs}ms · فخوخ ${Math.round(cfg.decoyChance * 100)}%`;
  }
  const len = Number(tier) || 4;
  const maxAttempts = len === 6 ? 9 : len === 5 ? 8 : 7;
  return `شيفرة ${len} أرقام · حتى ${maxAttempts} محاولات`;
}

export const TOTAL_ALL_STAGES = (Object.keys(STAGE_GAMES) as StageGameId[]).reduce(
  (sum, g) => sum + STAGE_GAMES[g].tiers.length * BRANCH_LEVELS_PER_TIER,
  0
);
