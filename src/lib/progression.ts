import { DailyQuestId } from '../types/game';

export interface RankInfo {
  level: number;
  title: string;
  currentXp: number;
  nextLevelXp: number;
  progressPct: number;
}

const RANK_TITLES: string[] = [
  'مبتدئ فضولي',
  'مصحصح',
  'عين صاحية',
  'مخ فايق',
  'صياد الألوان',
  'بطل الإيقاع',
  'سريع البديهة',
  'كاسر الروتين',
  'حافظ الرموز',
  'محترف التركيز',
  'عقل منظم',
  'قنّاص الدقة',
  'فارس الألغاز',
  'مخ كهربائي',
  'دكتور منطق',
  'عبقري الحساب',
  'ذاكرة حديدية',
  'صانع الأرقام',
  'نجم الصالة',
  'أستاذ البديهة',
  'قائد العقول',
  'أسطورة السرعة',
  'فيلسوف الأرقام',
  'سيد الألغاز',
  'أسطورة المجرة',
];

const XP_PER_LEVEL = 120;

export function getRankFromXp(xp: number): RankInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const titleIdx = Math.min(RANK_TITLES.length - 1, level - 1);
  const currentXp = safeXp % XP_PER_LEVEL;
  const progressPct = Math.min(100, Math.round((currentXp / XP_PER_LEVEL) * 100));
  return {
    level,
    title: RANK_TITLES[titleIdx],
    currentXp,
    nextLevelXp: XP_PER_LEVEL,
    progressPct,
  };
}

export interface DailyQuestDef {
  id: DailyQuestId;
  title: string;
  xpReward: number;
}

export const DAILY_QUESTS: DailyQuestDef[] = [
  {
    id: 'colors_acc',
    title: 'انهِ جولة ألوان بدقة 85%+ (10 أسئلة فأكثر)',
    xpReward: 50,
  },
  {
    id: 'brain_lv4',
    title: 'وصل للمستوى 4 في لعبة «فكّر قبل الوقت»',
    xpReward: 50,
  },
  {
    id: 'memory_win',
    title: 'أكمل لوحة كاملة في «ذاكرة الكروت»',
    xpReward: 50,
  },
];
