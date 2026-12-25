export type ColorId = 'red' | 'blue' | 'green' | 'yellow' | 'orange' | 'purple';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'insane' | 'legend';

export type GameMode = 'classic' | 'daily' | 'survival';

export type ThemeId = 'obsidian' | 'midnight' | 'paper';

export type GameScreen =
  | 'TITLE'
  | 'PLAYING'
  | 'RESULT'
  | 'BRAIN'
  | 'BRAIN_RESULT'
  | 'MEMORY'
  | 'REACTION'
  | 'CODE'
  | 'DUEL';

export type StageGameId = 'colors' | 'brain' | 'memory' | 'reaction' | 'code';

export type StageStars = 1 | 2 | 3;

export type StageProgressMap = Record<string, Record<number, StageStars>>;

export type TrickKind =
  | 'INK'
  | 'MEANING'
  | 'MIRROR'
  | 'COLOR_BG'
  | 'SHUFFLE'
  | 'DOUBLE_POINTS'
  | 'FAKE_HINT'
  | 'ECHO_SHADOW';

export interface ColorDef {
  id: ColorId;
  name: string;
  inkHex: string;
  btnBg: string;
  btnText: string;
  bgTint: string;
  shape: 'circle' | 'square' | 'triangle' | 'diamond' | 'pentagon' | 'star';
}

export const COLORS: Record<ColorId, ColorDef> = {
  red: {
    id: 'red',
    name: 'أحمر',
    inkHex: '#DC2626',
    btnBg: '#E11D48',
    btnText: '#FFFFFF',
    bgTint: '#FEE2E2',
    shape: 'circle',
  },
  blue: {
    id: 'blue',
    name: 'أزرق',
    inkHex: '#1D4ED8',
    btnBg: '#2563EB',
    btnText: '#FFFFFF',
    bgTint: '#DBEAFE',
    shape: 'square',
  },
  green: {
    id: 'green',
    name: 'أخضر',
    inkHex: '#15803D',
    btnBg: '#16A34A',
    btnText: '#FFFFFF',
    bgTint: '#DCFCE7',
    shape: 'triangle',
  },
  yellow: {
    id: 'yellow',
    name: 'أصفر',
    inkHex: '#B45309',
    btnBg: '#FACC15',
    btnText: '#111318',
    bgTint: '#FEF9C3',
    shape: 'diamond',
  },
  orange: {
    id: 'orange',
    name: 'برتقالي',
    inkHex: '#EA580C',
    btnBg: '#FB923C',
    btnText: '#111318',
    bgTint: '#FFEDD5',
    shape: 'pentagon',
  },
  purple: {
    id: 'purple',
    name: 'بنفسجي',
    inkHex: '#7E22CE',
    btnBg: '#7C3AED',
    btnText: '#FFFFFF',
    bgTint: '#F3E8FF',
    shape: 'star',
  },
};

export const THEME_LABELS: Record<ThemeId, string> = {
  obsidian: 'ليل نيون',
  midnight: 'أزرق كهربائي',
  paper: 'إستوديو أبيض',
};

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  tagline: string;
  colorPool: ColorId[];
  basePaceMs: number;
  minPaceMs: number;
  trickChance: number;
  accentBg: string;
  accentText: string;
}

export const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'سهل',
    tagline: '٤ ألوان · سرعة مريحة',
    colorPool: ['red', 'blue', 'green', 'yellow'],
    basePaceMs: 4200,
    minPaceMs: 2200,
    trickChance: 0.16,
    accentBg: '#16A34A',
    accentText: '#FFFFFF',
  },
  medium: {
    id: 'medium',
    label: 'متوسط',
    tagline: '٦ ألوان · مفاجآت متوازنة',
    colorPool: ['red', 'blue', 'green', 'yellow', 'orange', 'purple'],
    basePaceMs: 3600,
    minPaceMs: 1700,
    trickChance: 0.28,
    accentBg: '#FACC15',
    accentText: '#111318',
  },
  hard: {
    id: 'hard',
    label: 'صعب',
    tagline: '٦ ألوان · سرعة أعلى',
    colorPool: ['red', 'blue', 'green', 'yellow', 'orange', 'purple'],
    basePaceMs: 3100,
    minPaceMs: 1350,
    trickChance: 0.38,
    accentBg: '#F97316',
    accentText: '#FFFFFF',
  },
  insane: {
    id: 'insane',
    label: 'مجنون',
    tagline: '٦ ألوان · خدع nonstop',
    colorPool: ['red', 'blue', 'green', 'yellow', 'orange', 'purple'],
    basePaceMs: 2600,
    minPaceMs: 1100,
    trickChance: 0.48,
    accentBg: '#E11D48',
    accentText: '#FFFFFF',
  },
  legend: {
    id: 'legend',
    label: 'أسطوري',
    tagline: '٦ ألوان · أقصى سرعة وخداع',
    colorPool: ['red', 'blue', 'green', 'yellow', 'orange', 'purple'],
    basePaceMs: 2200,
    minPaceMs: 920,
    trickChance: 0.62,
    accentBg: '#7C3AED',
    accentText: '#FFFFFF',
  },
};

export const ROUND_DURATION_MS = 30000;
export const SURVIVAL_LIVES = 3;
export const BRAIN_LIVES = 3;
export const DUEL_TARGET_SCORE = 10;
export const FEVER_STREAK_THRESHOLD = 5;
export const FEVER_MULTIPLIER = 1.5;
export const POINTS_CORRECT = 10;
export const POINTS_DOUBLE = 20;
export const POINTS_WRONG = -5;

export type AchievementId =
  | 'first_game'
  | 'streak_10'
  | 'score_200'
  | 'trick_hunter'
  | 'speed_demon'
  | 'daily_player'
  | 'survivor_20'
  | 'surgeon_accuracy'
  | 'brain_lv8'
  | 'duel_winner'
  | 'memory_master'
  | 'rank_5'
  | 'flash_reflex'
  | 'arcade_allstar'
  | 'hacker_logic'
  | 'branch_10'
  | 'branch_50'
  | 'boss_slayer';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  desc: string;
  accent: string;
  textColor: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_game',
    title: 'أول شرارة',
    desc: 'أنهيت أول جولة لك',
    accent: '#2563EB',
    textColor: '#FFFFFF',
  },
  {
    id: 'streak_10',
    title: 'نار شغالة',
    desc: 'سلسلة 10 إجابات صح متتالية',
    accent: '#E11D48',
    textColor: '#FFFFFF',
  },
  {
    id: 'score_200',
    title: 'مخ حديد',
    desc: 'جبت 200 نقطة أو أكتر في جولة',
    accent: '#FACC15',
    textColor: '#111318',
  },
  {
    id: 'trick_hunter',
    title: 'صياد الخدع',
    desc: 'نجحت في 5 جولات مفاجئة في جولة واحدة',
    accent: '#7C3AED',
    textColor: '#FFFFFF',
  },
  {
    id: 'speed_demon',
    title: 'سريع البرق',
    desc: 'متوسط رد فعلك أقل من 0.65 ثانية',
    accent: '#FB923C',
    textColor: '#111318',
  },
  {
    id: 'daily_player',
    title: 'بطل اليوم',
    desc: 'أكملت التحدي اليومي',
    accent: '#16A34A',
    textColor: '#FFFFFF',
  },
  {
    id: 'survivor_20',
    title: 'ناجي الموت',
    desc: '20 إجابة صح في الموت المفاجئ',
    accent: '#111318',
    textColor: '#FACC15',
  },
  {
    id: 'surgeon_accuracy',
    title: 'دقة الجراح',
    desc: 'دقة 95%+ في جولة من 15 سؤال أو أكتر',
    accent: '#0D9488',
    textColor: '#FFFFFF',
  },
  {
    id: 'brain_lv8',
    title: 'دكتور منطق',
    desc: 'وصلت للمستوى 8 في لعبة الذكاء',
    accent: '#0EA5E9',
    textColor: '#FFFFFF',
  },
  {
    id: 'duel_winner',
    title: 'بطل التحدي الثنائي',
    desc: 'لعبتم جولة تحدي صاحبيّن على نفس الجهاز',
    accent: '#F97316',
    textColor: '#111318',
  },
  {
    id: 'memory_master',
    title: 'ذاكرة فولاذية',
    desc: 'أنهيت لوحة كروت في 16 حركة أو أقل',
    accent: '#10B981',
    textColor: '#FFFFFF',
  },
  {
    id: 'rank_5',
    title: 'نجم الصالة',
    desc: 'وصلت إلى الرتبة 5 بخبرتك',
    accent: '#A855F7',
    textColor: '#FFFFFF',
  },
  {
    id: 'flash_reflex',
    title: 'أسرع من الضوء',
    desc: 'متوسط أقل من 230ms في سرعة رد الفعل',
    accent: '#F59E0B',
    textColor: '#111318',
  },
  {
    id: 'arcade_allstar',
    title: 'ملك الصالة',
    desc: 'لعبت وسجلت نتيجة في الألعاب الأساسية كلها',
    accent: '#EC4899',
    textColor: '#FFFFFF',
  },
  {
    id: 'hacker_logic',
    title: 'كاسر الشيفرة',
    desc: 'فككت الرمز السري من 4 أرقام في 4 محاولات أو أقل',
    accent: '#14B8A6',
    textColor: '#FFFFFF',
  },
  {
    id: 'branch_10',
    title: 'مستكشف الفروع',
    desc: 'أنجزت 10 مراحل فرعية عبر أي لعبة',
    accent: '#38BDF8',
    textColor: '#0f172a',
  },
  {
    id: 'branch_50',
    title: 'بطل المراحل',
    desc: 'أنجزت 50 مرحلة فرعية مع نجومها',
    accent: '#F59E0B',
    textColor: '#111318',
  },
  {
    id: 'boss_slayer',
    title: 'قاهر الزعماء',
    desc: 'اجتزت مرحلة تتويج (30 / 60 / 90... / 300)',
    accent: '#A855F7',
    textColor: '#FFFFFF',
  },
];

export type DailyQuestId = 'colors_acc' | 'brain_lv4' | 'memory_win';

export interface DailyQuestState {
  todayKey: string;
  completedIds: DailyQuestId[];
}

export interface Question {
  id: number;
  wordColorId: ColorId;
  inkColorId: ColorId;
  bgTrapColorId: ColorId | null;
  fakeHintColorId: ColorId | null;
  echoColorId: ColorId | null;
  trick: TrickKind;
  correctColorId: ColorId;
  options: ColorId[];
  pointsOnCorrect: number;
  tiltDeg: number;
  upsideDown: boolean;
  instructionLabel: string;
  ribbonLabel: string | null;
}

export interface AnswerLogItem {
  correct: boolean;
  timedOut: boolean;
  trick: TrickKind;
  reactionMs: number;
}

export interface HistoryEntry {
  id: number;
  mode: GameMode | 'brain' | 'memory' | 'reaction' | 'code';
  difficulty: Difficulty;
  score: number;
  accuracy: number;
  bestStreak: number;
  playedAt: string;
}

export interface RoundSummary {
  mode: GameMode;
  difficulty: Difficulty;
  score: number;
  correctCount: number;
  wrongCount: number;
  timeoutCount: number;
  bestStreak: number;
  accuracy: number;
  avgReactionMs: number;
  isNewRecord: boolean;
  previousBest: number;
  dailyKey: string | null;
  dailyNumber: number | null;
  answers: AnswerLogItem[];
  tricksCleared: number;
  feverHits: number;
  timeBonusesEarned: number;
  livesRemaining?: number;
  newlyUnlocked: AchievementId[];
  xpEarned?: number;
  stageNumber?: number;
  stageStars?: StageStars | 0;
  stageTargetScore?: number;
}

/* ===== Brain / Intelligence Game Types ===== */
export type BrainPuzzleKind = 'SEQUENCE' | 'COMPARE' | 'ODD_ONE' | 'MEMORY';

export interface SequencePuzzle {
  id: number;
  kind: 'SEQUENCE';
  prompt: string;
  hint: string;
  sequence: Array<number | null>;
  options: number[];
  answer: number;
  paceMs: number;
}

export interface ComparePuzzle {
  id: number;
  kind: 'COMPARE';
  prompt: string;
  leftExpr: string;
  rightExpr: string;
  answer: 'left' | 'right' | 'equal';
  paceMs: number;
}

export interface OddOnePuzzle {
  id: number;
  kind: 'ODD_ONE';
  prompt: string;
  ruleLabel: string;
  cells: Array<{ value: string; isOdd: boolean; accent?: string }>;
  gridCols: 3 | 4 | 5;
  paceMs: number;
}

export interface MemoryPuzzle {
  id: number;
  kind: 'MEMORY';
  prompt: string;
  gridSize: 3 | 4;
  sequenceIndices: number[];
  flashMs: number;
  paceMs: number;
}

export type BrainPuzzle = SequencePuzzle | ComparePuzzle | OddOnePuzzle | MemoryPuzzle;

export interface BrainSummary {
  score: number;
  levelReached: number;
  solvedCount: number;
  wrongCount: number;
  bestStreak: number;
  accuracy: number;
  isNewRecord: boolean;
  previousBest: number;
  newlyUnlocked: AchievementId[];
  solvedByKind: Record<BrainPuzzleKind, number>;
  xpEarned?: number;
  stageTier?: string;
  stageNumber?: number;
  stageStars?: StageStars | 0;
  stageTargetSolved?: number;
}

export interface StoredStats {
  playerName: string;
  bestByDifficulty: Record<Difficulty, number>;
  bestSurvival: number;
  bestBrainScore: number;
  bestBrainLevel: number;
  bestMemoryScore: number;
  bestMemoryMoves: number;
  bestReactionMs: number;
  bestReactionAvgMs: number;
  codeWins: number;
  codeStreak: number;
  codeBestGuesses: number;
  duelMatches: number;
  bestStreakEver: number;
  totalGames: number;
  totalCorrectAllTime: number;
  xp: number;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  theme: ThemeId;
  unlockedAchievements: AchievementId[];
  history: HistoryEntry[];
  quests: DailyQuestState;
  daily: {
    lastCompletedKey: string | null;
    todayKey: string;
    todayBest: number;
    todayPlayed: boolean;
    dayStreak: number;
  };
  stageProgress: StageProgressMap;
}
