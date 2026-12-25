import { useEffect, useState } from 'react';
import {
  Brain,
  Calendar,
  Flame,
  GitBranch,
  Heart,
  KeyRound,
  LayoutGrid,
  Play,
  Swords,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  COLORS,
  ColorId,
  DIFFICULTIES,
  Difficulty,
  StageGameId,
  StoredStats,
} from '../types/game';
import { getDailyChallengeNumber } from '../lib/prng';
import { DAILY_QUESTS, getRankFromXp } from '../lib/progression';
import {
  BRANCH_LEVELS_PER_TIER,
  TOTAL_ALL_STAGES,
  getGameTotalCleared,
  getTierStageStats,
} from '../lib/stages';
import { ColorShape } from './ColorShape';

interface TitleScreenProps {
  difficulty: Difficulty;
  onSelectDifficulty: (d: Difficulty) => void;
  stats: StoredStats;
  onStartClassic: () => void;
  onStartDaily: () => void;
  onStartSurvival: () => void;
  onStartBrain: () => void;
  onStartMemory: () => void;
  onStartReaction: () => void;
  onStartCode: () => void;
  onStartDuel: () => void;
  onOpenStageMap: (game: StageGameId, tier?: string) => void;
  onOpenAchievements: () => void;
  onOpenRecords: () => void;
}

const DEMO_PAIRS: Array<{ word: ColorId; ink: ColorId }> = [
  { word: 'red', ink: 'blue' },
  { word: 'green', ink: 'red' },
  { word: 'blue', ink: 'yellow' },
  { word: 'yellow', ink: 'purple' },
  { word: 'purple', ink: 'green' },
];

export function TitleScreen({
  difficulty,
  onSelectDifficulty,
  stats,
  onStartClassic,
  onStartDaily,
  onStartSurvival,
  onStartBrain,
  onStartMemory,
  onStartReaction,
  onStartCode,
  onStartDuel,
  onOpenStageMap,
  onOpenAchievements,
  onOpenRecords,
}: TitleScreenProps) {
  const [hubTab, setHubTab] = useState<'colors' | 'brain' | 'memory' | 'reaction' | 'code'>('colors');
  const [demoIdx, setDemoIdx] = useState(0);
  const [demoFlash, setDemoFlash] = useState<'none' | 'good' | 'bad'>('none');

  useEffect(() => {
    const id = window.setInterval(() => {
      setDemoIdx((prev) => (prev + 1) % DEMO_PAIRS.length);
      setDemoFlash('none');
    }, 2800);
    return () => window.clearInterval(id);
  }, []);

  const currentDemo = DEMO_PAIRS[demoIdx];
  const wordDef = COLORS[currentDemo.word];
  const inkDef = COLORS[currentDemo.ink];
  const dailyNumber = getDailyChallengeNumber();
  const selectedBest = stats.bestByDifficulty[difficulty] || 0;
  const rank = getRankFromXp(stats.xp);
  const questsDone = stats.quests.completedIds.length;
  const playedColors =
    stats.bestByDifficulty.easy > 0 ||
    stats.bestByDifficulty.medium > 0 ||
    stats.bestByDifficulty.hard > 0 ||
    stats.bestByDifficulty.insane > 0 ||
    stats.bestByDifficulty.legend > 0 ||
    stats.daily.todayPlayed ||
    stats.bestSurvival > 0;
  const gamesMastered = [
    playedColors,
    stats.bestBrainScore > 0,
    stats.bestMemoryScore > 0,
    stats.bestReactionAvgMs > 0,
    stats.codeWins > 0,
  ].filter(Boolean).length;

  const colorsTierSt = getTierStageStats(stats.stageProgress, 'colors', difficulty);
  const brainSt = getGameTotalCleared(stats.stageProgress, 'brain');
  const memorySt = getGameTotalCleared(stats.stageProgress, 'memory');
  const reactionSt = getGameTotalCleared(stats.stageProgress, 'reaction');
  const codeSt = getGameTotalCleared(stats.stageProgress, 'code');
  const colorsAllSt = getGameTotalCleared(stats.stageProgress, 'colors');
  const totalClearedStages =
    colorsAllSt.cleared + brainSt.cleared + memorySt.cleared + reactionSt.cleared + codeSt.cleared;

  const handleDemoPick = (picked: ColorId) => {
    if (picked === currentDemo.ink) {
      setDemoFlash('good');
      window.setTimeout(() => {
        setDemoIdx((prev) => (prev + 1) % DEMO_PAIRS.length);
        setDemoFlash('none');
      }, 360);
    } else {
      setDemoFlash('bad');
      window.setTimeout(() => setDemoFlash('none'), 350);
    }
  };

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-3 pb-10 sm:pt-5">
      {/* Top Game Hub Switcher */}
      <div className="mb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs sm:text-sm font-bold text-[var(--text-muted)] mb-2 flex items-center gap-2 flex-wrap">
            <span>صالة ألعاب سرعة البديهة والذكاء</span>
            <span aria-hidden="true">·</span>
            <span className="text-[var(--text-gold)] tabular-nums">
              {TOTAL_ALL_STAGES.toLocaleString('en-US')} مستوى فرعي (300 لكل مستوى)
            </span>
          </p>
          <h1 className="font-display font-black text-[clamp(2.2rem,4.6vw,3.5rem)] leading-[1.08] tracking-tight text-[var(--text-main)] [text-wrap:balance]">
            مخك بيضحك عليك
          </h1>
        </div>

        <div
          className="inline-grid grid-cols-3 sm:grid-cols-5 gap-1 p-1.5 rounded-2xl bg-[var(--pill-track)] border border-[var(--border-ink)] self-start lg:self-end shrink-0 w-full sm:w-auto"
          role="tablist"
          aria-label="اختيار اللعبة"
        >
          <button
            type="button"
            role="tab"
            aria-selected={hubTab === 'colors'}
            onClick={() => setHubTab('colors')}
            className={`px-2 sm:px-3.5 py-2.5 rounded-xl font-display font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
              hubTab === 'colors'
                ? 'bg-[var(--accent-primary)] text-white'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span>الألوان</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={hubTab === 'brain'}
            onClick={() => setHubTab('brain')}
            className={`px-2 sm:px-3.5 py-2.5 rounded-xl font-display font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
              hubTab === 'brain'
                ? 'bg-[#0EA5E9] text-white'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            <Brain className="w-3.5 h-3.5 shrink-0" />
            <span>الذكاء</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={hubTab === 'memory'}
            onClick={() => setHubTab('memory')}
            className={`px-2 sm:px-3.5 py-2.5 rounded-xl font-display font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
              hubTab === 'memory'
                ? 'bg-[#10B981] text-white'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
            <span>الكروت</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={hubTab === 'reaction'}
            onClick={() => setHubTab('reaction')}
            className={`px-2 sm:px-3.5 py-2.5 rounded-xl font-display font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
              hubTab === 'reaction'
                ? 'bg-[#F59E0B] text-[#111318]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            <Timer className="w-3.5 h-3.5 shrink-0" />
            <span>رد الفعل</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={hubTab === 'code'}
            onClick={() => setHubTab('code')}
            className={`px-2 sm:px-3.5 py-2.5 rounded-xl font-display font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
              hubTab === 'code'
                ? 'bg-[#14B8A6] text-[#042f2e]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            <span>الرمز</span>
          </button>
        </div>
      </div>

      {/* Main Split Stage */}
      {hubTab === 'colors' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <section className="lg:col-span-7 arcade-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--border-ink)]">
                <h2 className="font-display font-black text-xl sm:text-2xl text-[var(--text-main)]">
                  تحدي الألوان والتركيز
                </h2>
                <span className="text-xs font-bold text-[var(--text-gold)] tabular-nums">
                  +10 / -5 · نار ×1.5
                </span>
              </div>

              <p className="mt-4 text-sm sm:text-base text-[var(--text-subtle)] leading-relaxed">
                اختار <strong className="text-[var(--text-main)]">لون الكتابة</strong> مش معنى الكلمة.
                استعد لخدع مفاجئة بتقلب قواعد اللعبة في لحظة — ومفاجأة تانية لو بتلعب ضد صاحبك!
              </p>

              <div className="mt-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[var(--text-muted)]">مستوى الصعوبة</span>
                  <span className="text-xs font-bold text-[var(--text-muted)]">
                    {DIFFICULTIES[difficulty].tagline}
                  </span>
                </div>
                <div
                  className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 p-1.5 rounded-2xl bg-[var(--pill-track)] border border-[var(--border-ink)]"
                  role="tablist"
                  aria-label="مستوى الصعوبة"
                >
                  {(['easy', 'medium', 'hard', 'insane', 'legend'] as Difficulty[]).map((level) => {
                    const cfg = DIFFICULTIES[level];
                    const active = difficulty === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onSelectDifficulty(level)}
                        className={`py-2 px-1.5 rounded-xl font-display font-extrabold text-xs sm:text-sm transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                        }`}
                      >
                        {cfg.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  onClick={onStartClassic}
                  className="arcade-btn-lg w-full py-4 px-6 rounded-2xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white font-display font-black text-lg flex items-center justify-center gap-2.5 whitespace-nowrap"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>ابدأ التحدي (30 ثانية)</span>
                </button>

                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={onStartDaily}
                    className="arcade-btn py-3 px-2 rounded-2xl bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)] font-display font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Calendar className="w-4 h-4 shrink-0" />
                    <span>يومي #{dailyNumber}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onStartSurvival}
                    className="arcade-btn py-3 px-2 rounded-2xl bg-[var(--bg-surface-soft)] text-[var(--text-main)] border-[var(--border-ink)] font-display font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Heart className="w-4 h-4 text-[#FB2C5A] fill-[#FB2C5A] shrink-0" />
                    <span>الموت المفاجئ</span>
                  </button>

                  <button
                    type="button"
                    onClick={onStartDuel}
                    className="arcade-btn py-3 px-2 rounded-2xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-display font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Swords className="w-4 h-4 shrink-0" />
                    <span>ضد صاحبك</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenStageMap('colors', difficulty)}
                  className="arcade-btn w-full py-2.5 px-4 rounded-2xl bg-[var(--bg-surface-soft)] text-[var(--text-main)] border-[var(--border-ink)] hover:border-[var(--accent-secondary)] font-display font-extrabold text-xs sm:text-sm flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-1.5">
                    <GitBranch className="w-4 h-4 text-[var(--text-gold)] shrink-0" />
                    <span>فروع مستوى «{DIFFICULTIES[difficulty].label}» ({BRANCH_LEVELS_PER_TIER} مرحلة)</span>
                  </span>
                  <span className="text-[var(--text-gold)] tabular-nums shrink-0">
                    {colorsTierSt.cleared}/{BRANCH_LEVELS_PER_TIER}
                  </span>
                </button>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[var(--border-ink)] grid grid-cols-3 gap-3">
              <div>
                <div className="text-xs font-bold text-[var(--text-muted)] flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                  <span className="truncate">أفضل ({DIFFICULTIES[difficulty].label})</span>
                </div>
                <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)] mt-0.5">
                  {selectedBest}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold text-[var(--text-muted)] flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-[#FB2C5A] shrink-0" />
                  <span className="truncate">أطول سلسلة</span>
                </div>
                <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)] mt-0.5">
                  {stats.bestStreakEver}
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenAchievements}
                className="text-right hover:opacity-80 transition-opacity"
              >
                <div className="text-xs font-bold text-[var(--text-muted)] truncate">الأوسمة</div>
                <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)] mt-0.5">
                  {stats.unlockedAchievements.length}
                  <span className="text-sm text-[var(--text-muted)]">/{ACHIEVEMENTS.length}</span>
                </div>
              </button>
            </div>
          </section>

          <section className="lg:col-span-5 flex flex-col">
            <div
              className={`stroop-stage rounded-3xl p-5 sm:p-6 flex-1 flex flex-col justify-between transition-transform ${
                demoFlash === 'bad'
                  ? 'animate-stage-shake !border-[#E11D48]'
                  : demoFlash === 'good'
                  ? 'animate-stage-good'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold text-[#525866] pb-3 border-b border-[#E5E7EB]">
                <span>جرّبها هنا سريعًا</span>
                <span className={demoFlash === 'good' ? 'text-[#15803D]' : demoFlash === 'bad' ? 'text-[#E11D48]' : 'text-[#111318]'}>
                  {demoFlash === 'good'
                    ? 'صح عليك!'
                    : demoFlash === 'bad'
                    ? 'مخك اتخدع!'
                    : 'اختار لون الكتابة'}
                </span>
              </div>

              <div className="py-8 sm:py-10 flex flex-col items-center justify-center text-center">
                <span
                  key={demoIdx}
                  className="font-display font-black text-6xl sm:text-7xl leading-none select-none animate-word-pop"
                  style={{ color: inkDef.inkHex }}
                >
                  {wordDef.name}
                </span>
                <span className="mt-4 text-xs font-bold text-[#525866]">
                  الكلمة «{wordDef.name}» · اللون الحقيقي «{inkDef.name}»
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {[currentDemo.word, currentDemo.ink].map((cid) => {
                  const c = COLORS[cid];
                  return (
                    <button
                      key={`${demoIdx}-${cid}`}
                      type="button"
                      onClick={() => handleDemoPick(cid)}
                      className="arcade-btn py-3 px-3 rounded-2xl font-display font-extrabold text-sm sm:text-base flex items-center justify-center gap-2"
                      style={{ backgroundColor: c.btnBg, color: c.btnText }}
                    >
                      <ColorShape shape={c.shape} className="w-4 h-4 shrink-0" />
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}

      {hubTab === 'brain' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <section className="lg:col-span-7 arcade-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--border-ink)]">
                <h2 className="font-display font-black text-xl sm:text-2xl text-[var(--text-main)] flex items-center gap-2">
                  <Brain className="w-6 h-6 text-[#0EA5E9]" />
                  <span>فكّر قبل الوقت</span>
                </h2>
                <span className="text-xs font-bold text-[#0EA5E9]">4 أنواع ذكاء · 3 أرواح</span>
              </div>

              <p className="mt-4 text-sm sm:text-base text-[var(--text-subtle)] leading-relaxed">
                لعبة ذكاء وسرعة بديهة بتجمع <strong>متتاليات الأرقام</strong>،{' '}
                <strong>المقارنات الحسابية</strong>، <strong>اختبار الملاحظة</strong>، و
                <strong>ذاكرة الترتيب</strong> — كل سؤالين تطلع مستوى أصعب!
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
                  <p className="font-display font-extrabold text-[var(--text-main)]">الرقم المفقود</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">أرقام 1-4 على الكمبيوتر</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
                  <p className="font-display font-extrabold text-[var(--text-main)]">أيهما أكبر؟</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">الأسهم أو اللمس المباشر</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
                  <p className="font-display font-extrabold text-[var(--text-main)]">طلّع المختلف</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">قوة ملاحظة وقواعد ذكية</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
                  <p className="font-display font-extrabold text-[var(--text-main)]">ذاكرة الترتيب</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">احفظ أماكن الأرقام بالترتيب</p>
                </div>
              </div>

              <button
                type="button"
                onClick={onStartBrain}
                className="arcade-btn-lg mt-6 w-full py-4 px-6 rounded-2xl bg-[#0EA5E9] hover:bg-[#0284C7] text-white font-display font-black text-lg flex items-center justify-center gap-2.5"
              >
                <Brain className="w-5 h-5" />
                <span>ابدأ لعبة الذكاء</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenStageMap('brain', '1')}
                className="arcade-btn mt-3 w-full py-2.5 px-4 rounded-2xl bg-[var(--bg-surface-soft)] text-[var(--text-main)] border-[var(--border-ink)] hover:border-[#0EA5E9] font-display font-extrabold text-xs sm:text-sm flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-1.5">
                  <GitBranch className="w-4 h-4 text-[#0EA5E9] shrink-0" />
                  <span>خريطة الفروع (5 × 300 = 1,500 مرحلة)</span>
                </span>
                <span className="text-[#0EA5E9] tabular-nums shrink-0">
                  {brainSt.cleared}/{brainSt.total}
                </span>
              </button>
            </div>

            <div className="mt-6 pt-4 border-t border-[var(--border-ink)] grid grid-cols-3 gap-3">
              <div>
                <div className="text-xs font-bold text-[var(--text-muted)]">أفضل نقاط ذكاء</div>
                <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)] mt-0.5">
                  {stats.bestBrainScore}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold text-[var(--text-muted)]">أعلى مستوى</div>
                <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)] mt-0.5">
                  {stats.bestBrainLevel || 0}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold text-[var(--text-muted)]">تحديات ثنائية</div>
                <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)] mt-0.5">
                  {stats.duelMatches}
                </div>
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 flex flex-col">
            <div className="arcade-card rounded-3xl p-6 flex-1 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] pb-3 border-b border-[var(--border-ink)]">
                <span>مثال من التحدي</span>
                <span className="text-[#0EA5E9]">متتالية ذكية</span>
              </div>

              <div className="py-8 text-center">
                <p className="text-sm font-bold text-[var(--text-muted)] mb-5">ما الرقم المفقود؟</p>
                <div className="flex items-center justify-center gap-2 flex-row-reverse" dir="ltr">
                  {[2, 6, 18, 54].map((n) => (
                    <div
                      key={n}
                      className="w-12 h-12 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)] font-display font-black text-lg tabular-nums flex items-center justify-center text-[var(--text-main)]"
                    >
                      {n}
                    </div>
                  ))}
                  <div className="w-12 h-12 rounded-2xl bg-[#0EA5E9] text-white font-display font-black text-2xl flex items-center justify-center">
                    ؟
                  </div>
                </div>
                <p className="mt-5 text-xs font-bold text-[var(--text-muted)]">
                  كل رقم × 3 ← الإجابة الصحيحة <strong className="text-[#0EA5E9] tabular-nums">162</strong>
                </p>
              </div>

              <button
                type="button"
                onClick={onStartDuel}
                className="arcade-btn w-full py-3.5 px-4 rounded-2xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-display font-extrabold text-sm flex items-center justify-center gap-2"
              >
                <Swords className="w-4 h-4" />
                <span>أو العب تحدي صاحبيّن على نفس الشاشة</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {hubTab === 'memory' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <section className="lg:col-span-7 arcade-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--border-ink)]">
                <h2 className="font-display font-black text-xl sm:text-2xl text-[var(--text-main)] flex items-center gap-2">
                  <LayoutGrid className="w-6 h-6 text-[#10B981]" />
                  <span>ذاكرة الكروت</span>
                </h2>
                <span className="text-xs font-bold text-[#10B981]">6 مستويات · نظرة سريعة</span>
              </div>

              <p className="mt-4 text-sm sm:text-base text-[var(--text-subtle)] leading-relaxed">
                بتشوف أماكن الكروت كلها لمدة ثانيتين في الأول، وبعدين بتقلبها وتجمع كل زوج متشابه!
                التركيز المتتالي يضاعف نقاطك حتى <strong className="text-[#10B981]">×3</strong>.
              </p>

              <button
                type="button"
                onClick={onStartMemory}
                className="arcade-btn-lg mt-6 w-full py-4 px-6 rounded-2xl bg-[#10B981] hover:bg-[#059669] text-white font-display font-black text-lg flex items-center justify-center gap-2.5"
              >
                <LayoutGrid className="w-5 h-5" />
                <span>ابدأ ذاكرة الكروت</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenStageMap('memory', '4x4')}
                className="arcade-btn mt-3 w-full py-2.5 px-4 rounded-2xl bg-[var(--bg-surface-soft)] text-[var(--text-main)] border-[var(--border-ink)] hover:border-[#10B981] font-display font-extrabold text-xs sm:text-sm flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-1.5">
                  <GitBranch className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span>خريطة الفروع (6 × 300 = 1,800 مرحلة)</span>
                </span>
                <span className="text-[#10B981] tabular-nums shrink-0">
                  {memorySt.cleared}/{memorySt.total}
                </span>
              </button>
            </div>

            <div className="mt-6 pt-4 border-t border-[var(--border-ink)] grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-bold text-[var(--text-muted)]">أفضل نتيجة كروت</div>
                <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)] mt-0.5">
                  {stats.bestMemoryScore}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold text-[var(--text-muted)]">أقل عدد حركات</div>
                <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)] mt-0.5">
                  {stats.bestMemoryMoves || '—'}
                </div>
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 arcade-card rounded-3xl p-6 flex flex-col justify-center items-center text-center gap-4">
            <div className="grid grid-cols-3 gap-2.5 w-full max-w-[240px]">
              {['#FACC15', '#10B981', '#0EA5E9', '#FB2C5A', '#7C3AED', '#FACC15'].map((bg, i) => (
                <div
                  key={i}
                  className="aspect-square rounded-2xl border-2 border-[#0b0e14] flex items-center justify-center font-display font-black text-xl text-[#0b0e14]"
                  style={{ backgroundColor: i === 2 || i === 4 ? 'var(--bg-surface-soft)' : bg }}
                >
                  {i === 2 || i === 4 ? (
                    <span className="text-[var(--text-muted)]">؟</span>
                  ) : (
                    <span>★</span>
                  )}
                </div>
              ))}
            </div>
            <p className="text-xs font-bold text-[var(--text-muted)]">
              أنهِ لوحة 8 أزواج في 16 حركة أو أقل لفتح وسام <strong>«ذاكرة فولاذية»</strong>!
            </p>
          </section>
        </div>
      )}

      {hubTab === 'reaction' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <section className="lg:col-span-7 arcade-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--border-ink)]">
                <h2 className="font-display font-black text-xl sm:text-2xl text-[var(--text-main)] flex items-center gap-2">
                  <Timer className="w-6 h-6 text-[#F59E0B]" />
                  <span>سرعة رد فعلك</span>
                </h2>
                <span className="text-xs font-bold text-[#F59E0B]">4 مستويات (3 / 5 / 7 / 10 جولات)</span>
              </div>

              <p className="mt-4 text-sm sm:text-base text-[var(--text-subtle)] leading-relaxed">
                اضغط فورًا أول ما الشاشة تقلب <strong>أخضر</strong>! بس خلي بالك من{' '}
                <strong className="text-[#F59E0B]">فخ اللون الأصفر</strong> — اللي يضغط عليه بيخسر تركيزه!
              </p>

              <button
                type="button"
                onClick={onStartReaction}
                className="arcade-btn-lg mt-6 w-full py-4 px-6 rounded-2xl bg-[#F59E0B] hover:bg-[#D97706] text-[#111318] font-display font-black text-lg flex items-center justify-center gap-2.5"
              >
                <Zap className="w-5 h-5 fill-current" />
                <span>اختبر سرعتك الآن</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenStageMap('reaction', '5')}
                className="arcade-btn mt-3 w-full py-2.5 px-4 rounded-2xl bg-[var(--bg-surface-soft)] text-[var(--text-main)] border-[var(--border-ink)] hover:border-[#F59E0B] font-display font-extrabold text-xs sm:text-sm flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-1.5">
                  <GitBranch className="w-4 h-4 text-[#F59E0B] shrink-0" />
                  <span>خريطة الفروع (4 × 300 = 1,200 مرحلة)</span>
                </span>
                <span className="text-[#F59E0B] tabular-nums shrink-0">
                  {reactionSt.cleared}/{reactionSt.total}
                </span>
              </button>
            </div>

            <div className="mt-6 pt-4 border-t border-[var(--border-ink)] grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-bold text-[var(--text-muted)]">أسرع ضغطة لك</div>
                <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)] mt-0.5">
                  {stats.bestReactionMs > 0 ? `${stats.bestReactionMs}ms` : '—'}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold text-[var(--text-muted)]">أفضل متوسط (5 جولات)</div>
                <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)] mt-0.5">
                  {stats.bestReactionAvgMs > 0 ? `${stats.bestReactionAvgMs}ms` : '—'}
                </div>
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 arcade-card rounded-3xl p-6 flex flex-col justify-center items-center text-center gap-3">
            <div className="w-24 h-24 rounded-3xl bg-[#16A34A] border-2 border-[#0b0e14] flex items-center justify-center text-white font-display font-black text-2xl tabular-nums shadow-[0_6px_0_#05070b]">
              214ms
            </div>
            <p className="font-display font-black text-lg text-[var(--text-main)] mt-2">
              تقدر تنزل تحت الـ 230ms؟
            </p>
            <p className="text-xs font-bold text-[var(--text-muted)]">
              افتح وسام <strong>«أسرع من الضوء»</strong> وتحدى صحابك على الكيبورد أو الموبايل!
            </p>
          </section>
        </div>
      )}

      {hubTab === 'code' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <section className="lg:col-span-7 arcade-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--border-ink)]">
                <h2 className="font-display font-black text-xl sm:text-2xl text-[var(--text-main)] flex items-center gap-2">
                  <KeyRound className="w-6 h-6 text-[#14B8A6]" />
                  <span>الرمز السري</span>
                </h2>
                <span className="text-xs font-bold text-[#14B8A6]">4 مستويات (3 إلى 6 أرقام)</span>
              </div>

              <p className="mt-4 text-sm sm:text-base text-[var(--text-subtle)] leading-relaxed">
                اكسر رمز من <strong>3 إلى 6 أرقام مختلفة</strong> قبل ما تخلص المحاولات!{' '}
                <strong className="text-[#10B981]">الأخضر</strong> يعني الرقم في مكانه الصح، و
                <strong className="text-[#F59E0B]">الأصفر</strong> يعني موجود بس في مكان تاني.
              </p>

              <button
                type="button"
                onClick={onStartCode}
                className="arcade-btn-lg mt-6 w-full py-4 px-6 rounded-2xl bg-[#14B8A6] hover:bg-[#0D9488] text-[#042f2e] font-display font-black text-lg flex items-center justify-center gap-2.5"
              >
                <KeyRound className="w-5 h-5" />
                <span>افك الرمز الآن</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenStageMap('code', '4')}
                className="arcade-btn mt-3 w-full py-2.5 px-4 rounded-2xl bg-[var(--bg-surface-soft)] text-[var(--text-main)] border-[var(--border-ink)] hover:border-[#14B8A6] font-display font-extrabold text-xs sm:text-sm flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-1.5">
                  <GitBranch className="w-4 h-4 text-[#14B8A6] shrink-0" />
                  <span>خريطة الفروع (4 × 300 = 1,200 مرحلة)</span>
                </span>
                <span className="text-[#14B8A6] tabular-nums shrink-0">
                  {codeSt.cleared}/{codeSt.total}
                </span>
              </button>
            </div>

            <div className="mt-6 pt-4 border-t border-[var(--border-ink)] grid grid-cols-3 gap-3">
              <div>
                <div className="text-xs font-bold text-[var(--text-muted)]">انتصاراتك</div>
                <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)] mt-0.5">
                  {stats.codeWins}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold text-[var(--text-muted)]">سلسلة الفوز</div>
                <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)] mt-0.5">
                  {stats.codeStreak}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold text-[var(--text-muted)]">أقل محاولات</div>
                <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)] mt-0.5">
                  {stats.codeBestGuesses > 0 ? `${stats.codeBestGuesses} م.` : '—'}
                </div>
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 arcade-card rounded-3xl p-6 flex flex-col justify-center items-center text-center gap-4">
            <div className="flex items-center gap-2" dir="ltr">
              {[
                { d: '4', bg: '#10B981', text: '#052e16' },
                { d: '9', bg: '#F59E0B', text: '#111318' },
                { d: '1', bg: 'var(--bg-surface-soft)', text: 'var(--text-muted)' },
                { d: '7', bg: '#10B981', text: '#052e16' },
              ].map((cell, i) => (
                <div
                  key={i}
                  className="w-13 h-13 rounded-2xl border-2 border-[#0b0e14] flex items-center justify-center font-mono font-black text-2xl shadow-[0_5px_0_#05070b]"
                  style={{ backgroundColor: cell.bg, color: cell.text }}
                >
                  {cell.d}
                </div>
              ))}
            </div>
            <p className="text-xs font-bold text-[var(--text-muted)] leading-relaxed">
              تقدر تحل رمز 4 أرقام في 4 محاولات أو أقل؟ افتح وسام{' '}
              <strong>«كاسر الشيفرة»</strong> وشارك شبكة الإيموجي مع صحابك!
            </p>
          </section>
        </div>
      )}

      {/* Quiet Player XP Rank + Daily Quests Bar */}
      <button
        type="button"
        onClick={onOpenRecords}
        className="mt-5 w-full arcade-card rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-right hover:border-[var(--accent-secondary)] transition-colors"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)] font-display font-black text-sm flex items-center justify-center shrink-0 tabular-nums">
            {rank.level}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 text-xs font-bold mb-1">
              <span className="text-[var(--text-main)] truncate">
                الرتبة {rank.level}: {rank.title}
              </span>
              <span className="text-[var(--text-muted)] tabular-nums shrink-0">
                {rank.currentXp}/{rank.nextLevelXp} XP
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[var(--pill-track)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent-secondary)] transition-all duration-300"
                style={{ width: `${rank.progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-bold text-[var(--text-muted)] sm:border-r sm:border-[var(--border-ink)] sm:pr-3 whitespace-nowrap shrink-0">
          <span>
            فروع:{' '}
            <strong className="text-[var(--text-main)] tabular-nums">
              {totalClearedStages}/{TOTAL_ALL_STAGES.toLocaleString('en-US')}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            ألعاب:{' '}
            <strong className="text-[var(--text-main)] tabular-nums">{gamesMastered}/5</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            مهام اليوم:{' '}
            <strong className="text-[var(--text-gold)] tabular-nums">
              {questsDone}/{DAILY_QUESTS.length}
            </strong>
          </span>
        </div>
      </button>
    </main>
  );
}
