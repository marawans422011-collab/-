import { useEffect, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Circle,
  Crown,
  Download,
  GitBranch,
  Keyboard,
  Lock,
  RotateCcw,
  Share2,
  Smartphone,
  Star,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  DIFFICULTIES,
  Difficulty,
  StageGameId,
  StoredStats,
} from '../types/game';
import { getDailyChallengeNumber } from '../lib/prng';
import { DAILY_QUESTS, getRankFromXp } from '../lib/progression';
import {
  STAGE_GAMES,
  getAllBossClearedCount,
  getAllGamesStageSummary,
  getGameTotalCleared,
} from '../lib/stages';
import { exportStatsCode } from '../lib/storage';

interface InfoModalProps {
  mode: 'rules' | 'records' | 'achievements' | null;
  stats: StoredStats;
  onChangePlayerName: (name: string) => void;
  onToggleHaptics: () => void;
  onImportStats: (code: string) => boolean;
  onOpenStageMap?: (game: StageGameId) => void;
  onClose: () => void;
  onResetRecords: () => void;
}

export function InfoModal({
  mode,
  stats,
  onChangePlayerName,
  onToggleHaptics,
  onImportStats,
  onOpenStageMap,
  onClose,
  onResetRecords,
}: InfoModalProps) {
  const [tab, setTab] = useState<'records' | 'achievements' | 'history'>('records');
  const [confirmReset, setConfirmReset] = useState(false);
  const [copiedProfile, setCopiedProfile] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [backupCopied, setBackupCopied] = useState(false);
  const [restoreText, setRestoreText] = useState('');
  const [restoreMsg, setRestoreMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!mode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, onClose]);

  if (!mode) return null;

  const isRules = mode === 'rules';
  const activeTab = mode === 'achievements' ? 'achievements' : tab;
  const dailyNum = getDailyChallengeNumber();
  const rank = getRankFromXp(stats.xp);
  const allStageTotals = getAllGamesStageSummary(stats.stageProgress);
  const bossTotals = getAllBossClearedCount(stats.stageProgress);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[3px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="arcade-card rounded-3xl w-full max-w-md max-h-[88dvh] overflow-y-auto p-6 sm:p-7 animate-result-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--border-ink)]">
          <h2 className="font-display font-black text-xl text-[var(--text-main)] flex items-center gap-2">
            {isRules ? (
              <span>طريقة اللعب</span>
            ) : (
              <>
                <Trophy className="w-5 h-5 text-[#FACC15]" />
                <span>ملفك وأرقامك</span>
              </>
            )}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-[var(--border-ink)] bg-[var(--bg-surface-soft)] text-[var(--text-main)] hover:border-[var(--accent-secondary)] flex items-center justify-center shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {isRules ? (
          <div className="pt-5 space-y-3.5 text-[var(--text-subtle)] text-sm leading-relaxed">
            <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
              <p className="font-display font-bold text-[var(--text-main)] mb-1">1. لعبة الألوان</p>
              <p>
                اختار <strong>لون الكتابة</strong> مش معنى الكلمة. كل صح +10 والغلط -5، وسلسلة 5 بتشغّل{' '}
                <strong className="text-[#F97316]">وضع النار ×1.5</strong>. وتقدر تلعب ضد صاحبك على نفس الشاشة!
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
              <p className="font-display font-bold text-[var(--text-main)] mb-1">2. فكّر قبل الوقت (ذكاء)</p>
              <p>
                4 أنواع ألغاز: <strong>متتاليات أرقام</strong>، <strong>أيهما أكبر؟</strong>،{' '}
                <strong>طلّع المختلف</strong>، و<strong>ذاكرة الترتيب</strong> بـ 3 أرواح ومستويات متصاعدة.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
              <p className="font-display font-bold text-[var(--text-main)] mb-1">3. ذاكرة الكروت</p>
              <p>
                احفظ أماكن الرموز في النظرة الأولى، وافتح كل زوج متشابه بأقل عدد حركات لمضاعفة النقاط!
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
              <p className="font-display font-bold text-[var(--text-main)] mb-1">4. سرعة رد فعلك</p>
              <p>
                اضغط فورًا أول ما الشاشة تقلب أخضر، واحذر من فخ اللون الأصفر خلال 3 أو 5 أو 7 أو 10 جولات.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
              <p className="font-display font-bold text-[var(--text-main)] mb-1">5. الرمز السري</p>
              <p>
                خمّن رمزًا من 3 إلى 6 أرقام مختلفة باستخدام تلميحات الأخضر والأصفر.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
              <p className="font-display font-bold text-[var(--text-main)] mb-1 flex items-center gap-1.5">
                <GitBranch className="w-4 h-4 text-[var(--text-gold)]" />
                <span>خريطة الـ 7,200 مرحلة فرعية</span>
              </p>
              <p className="text-xs leading-relaxed">
                كل مستوى رئيسي يتفرع منه <strong>300 مرحلة</strong> بتحديها الخاص ونجومها الـ 3! كل مرحلة رقم <strong>30 / 60 / 90... / 300</strong> هي مرحلة تتويج بتعطيك <strong>×2 XP</strong> إضافي.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
              <p className="font-display font-bold text-[var(--text-main)] mb-1 flex items-center gap-1.5">
                <Keyboard className="w-4 h-4 text-[var(--text-gold)]" />
                <span>اختصارات الكيبورد</span>
              </p>
              <p className="text-xs leading-relaxed">
                <strong>1–4:</strong> اختيار الإجابة في الألوان والذكاء · <strong>Space:</strong> البدء السريع ورد الفعل · <strong>0–9 / Enter / Backspace:</strong> الرمز السري.
              </p>
            </div>

            <button
              type="button"
              onClick={onToggleHaptics}
              className="w-full py-3 px-4 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)] flex items-center justify-between text-sm font-bold text-[var(--text-main)]"
            >
              <span className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[var(--text-gold)]" />
                <span>اهتزاز الموبايل عند الإجابة</span>
              </span>
              <span className={stats.hapticsEnabled ? 'text-[#22C55E]' : 'text-[var(--text-muted)]'}>
                {stats.hapticsEnabled ? 'مفعّل' : 'موقوف'}
              </span>
            </button>
          </div>
        ) : (
          <div className="pt-4">
            {/* Player XP Rank Card + Nickname */}
            <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)] mb-4 space-y-2.5">
              <input
                type="text"
                maxLength={20}
                value={stats.playerName}
                onChange={(e) => onChangePlayerName(e.target.value)}
                placeholder="اكتب اسمك ليظهر على بطاقة التحدي..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ink)] text-sm font-bold text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-secondary)]"
              />
              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                  <span className="text-[var(--text-main)] font-display font-black text-sm">
                    الرتبة {rank.level} · {rank.title}
                  </span>
                  <span className="text-[var(--text-muted)] tabular-nums">
                    {stats.xp} XP
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[var(--pill-track)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent-secondary)]"
                    style={{ width: `${rank.progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            {mode !== 'achievements' && (
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--pill-track)] border border-[var(--border-ink)] mb-4">
                <button
                  type="button"
                  onClick={() => setTab('records')}
                  className={`py-2 rounded-xl font-display font-bold text-xs transition-colors ${
                    activeTab === 'records'
                      ? 'bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  الأرقام
                </button>
                <button
                  type="button"
                  onClick={() => setTab('achievements')}
                  className={`py-2 rounded-xl font-display font-bold text-xs transition-colors ${
                    activeTab === 'achievements'
                      ? 'bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  الأوسمة ({stats.unlockedAchievements.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('history')}
                  className={`py-2 rounded-xl font-display font-bold text-xs transition-colors ${
                    activeTab === 'history'
                      ? 'bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  الجولات
                </button>
              </div>
            )}

            {activeTab === 'records' && (
              <div className="space-y-2.5">
                {/* Lifetime Overview Strip */}
                <div className="grid grid-cols-4 gap-1.5 text-center">
                  <div className="py-2 px-1 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
                    <div className="font-display font-black text-base tabular-nums text-[var(--text-main)]">
                      {stats.totalGames}
                    </div>
                    <div className="text-[10px] font-bold text-[var(--text-muted)]">جولات</div>
                  </div>
                  <div className="py-2 px-1 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
                    <div className="font-display font-black text-base tabular-nums text-[#22C55E]">
                      {stats.totalCorrectAllTime}
                    </div>
                    <div className="text-[10px] font-bold text-[var(--text-muted)]">صح</div>
                  </div>
                  <div className="py-2 px-1 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
                    <div className="font-display font-black text-base tabular-nums text-[#FB2C5A]">
                      {stats.bestStreakEver}
                    </div>
                    <div className="text-[10px] font-bold text-[var(--text-muted)]">سلسلة</div>
                  </div>
                  <div className="py-2 px-1 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
                    <div className="font-display font-black text-base tabular-nums text-[#A855F7]">
                      {stats.duelMatches}
                    </div>
                    <div className="text-[10px] font-bold text-[var(--text-muted)]">ثنائي</div>
                  </div>
                </div>

                {/* Branched Stages Summary */}
                <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-ink)] space-y-2">
                  <div className="flex items-center justify-between text-xs font-display font-black gap-2 flex-wrap">
                    <span className="text-[var(--text-gold)] flex items-center gap-1.5">
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>تقدّم الفروع ({allStageTotals.cleared}/{allStageTotals.total.toLocaleString('en-US')})</span>
                    </span>
                    <div className="flex items-center gap-2.5 tabular-nums">
                      <span className="flex items-center gap-1 text-[#A855F7]" title="مراحل التتويج">
                        <Crown className="w-3.5 h-3.5" />
                        {bossTotals.cleared}/{bossTotals.total}
                      </span>
                      <span className="flex items-center gap-1 text-[var(--text-main)]">
                        <Star className="w-3.5 h-3.5 text-[#FACC15] fill-[#FACC15]" />
                        {allStageTotals.stars}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-5 gap-1 text-center">
                    {(['colors', 'brain', 'memory', 'reaction', 'code'] as StageGameId[]).map(
                      (gId) => {
                        const gDef = STAGE_GAMES[gId];
                        const gSt = getGameTotalCleared(stats.stageProgress, gId);
                        const shortName =
                          gId === 'colors'
                            ? 'ألوان'
                            : gId === 'brain'
                            ? 'ذكاء'
                            : gId === 'memory'
                            ? 'كروت'
                            : gId === 'reaction'
                            ? 'رد فعل'
                            : 'رمز';
                        return (
                          <button
                            key={gId}
                            type="button"
                            onClick={() => onOpenStageMap?.(gId)}
                            className="py-1.5 px-1 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)] hover:border-[var(--accent-secondary)] transition-colors cursor-pointer"
                            title={`افتح خريطة ${gDef.title}`}
                          >
                            <div className="font-display font-black text-xs tabular-nums text-[var(--text-main)]">
                              {gSt.cleared}
                            </div>
                            <div className="text-[9px] font-bold text-[var(--text-muted)]">
                              {shortName}
                            </div>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Daily Quests */}
                <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-ink)] space-y-2">
                  <p className="text-xs font-display font-black text-[var(--text-gold)]">
                    مهام اليوم (+50 XP لكل مهمة)
                  </p>
                  {DAILY_QUESTS.map((q) => {
                    const done = stats.quests.completedIds.includes(q.id);
                    return (
                      <div key={q.id} className="flex items-center gap-2 text-xs">
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                        )}
                        <span className={done ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-subtle)]'}>
                          {q.title}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {(['easy', 'medium', 'hard', 'insane', 'legend'] as Difficulty[]).map((diff) => {
                  const cfg = DIFFICULTIES[diff];
                  return (
                    <div
                      key={diff}
                      className="flex items-center justify-between py-2 px-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]"
                    >
                      <span className="font-display font-bold text-sm text-[var(--text-main)]">
                        الألوان ({cfg.label})
                      </span>
                      <span className="font-display font-black text-xl tabular-nums text-[var(--text-main)]">
                        {stats.bestByDifficulty[diff] || 0}
                      </span>
                    </div>
                  );
                })}

                <div className="flex items-center justify-between py-2 px-3.5 rounded-2xl bg-[#0EA5E9]/15 border border-[#0EA5E9]">
                  <span className="font-display font-bold text-sm text-[var(--text-main)]">
                    فكّر قبل الوقت (مستوى {stats.bestBrainLevel})
                  </span>
                  <span className="font-display font-black text-xl tabular-nums text-[#0EA5E9]">
                    {stats.bestBrainScore}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2 px-3.5 rounded-2xl bg-[#10B981]/15 border border-[#10B981]">
                  <span className="font-display font-bold text-sm text-[var(--text-main)]">
                    ذاكرة الكروت (أقل: {stats.bestMemoryMoves || '—'})
                  </span>
                  <span className="font-display font-black text-xl tabular-nums text-[#10B981]">
                    {stats.bestMemoryScore}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2 px-3.5 rounded-2xl bg-[#F59E0B]/15 border border-[#F59E0B]">
                  <span className="font-display font-bold text-sm text-[var(--text-main)]">
                    سرعة رد الفعل (متوسط)
                  </span>
                  <span className="font-display font-black text-xl tabular-nums text-[#F59E0B]">
                    {stats.bestReactionAvgMs > 0 ? `${stats.bestReactionAvgMs}ms` : '—'}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2 px-3.5 rounded-2xl bg-[#14B8A6]/15 border border-[#14B8A6]">
                  <span className="font-display font-bold text-sm text-[var(--text-main)]">
                    الرمز السري (انتصارات: {stats.codeWins})
                  </span>
                  <span className="font-display font-black text-lg tabular-nums text-[#14B8A6]">
                    {stats.codeBestGuesses > 0 ? `${stats.codeBestGuesses} محاولات` : '—'}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2 px-3.5 rounded-2xl bg-[#FB2C5A]/15 border border-[#FB2C5A]">
                  <span className="font-display font-bold text-sm text-[var(--text-main)]">
                    الموت المفاجئ
                  </span>
                  <span className="font-display font-black text-xl tabular-nums text-[#FB2C5A]">
                    {stats.bestSurvival}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2 px-3.5 rounded-2xl bg-[#FACC15]/15 border border-[#FACC15]">
                  <span className="font-display font-bold text-sm text-[var(--text-main)]">
                    اليومي #{dailyNum} ({stats.daily.dayStreak} يوم)
                  </span>
                  <span className="font-display font-black text-xl tabular-nums text-[var(--text-gold)]">
                    {stats.daily.todayBest}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    const url =
                      typeof window !== 'undefined'
                        ? window.location.origin + window.location.pathname
                        : '';
                    const header = stats.playerName.trim()
                      ? `بطاقة اللاعب: ${stats.playerName.trim()}`
                      : 'بطاقة أرقامي في «مخك بيضحك عليك»';
                    const text = [
                      header,
                      `الرتبة ${rank.level} (${rank.title}) · ${stats.xp} XP · الأوسمة ${stats.unlockedAchievements.length}/${ACHIEVEMENTS.length}`,
                      `الألوان: ${Math.max(stats.bestByDifficulty.easy, stats.bestByDifficulty.medium, stats.bestByDifficulty.hard, stats.bestByDifficulty.insane, stats.bestByDifficulty.legend)} | الذكاء: ${stats.bestBrainScore} | الكروت: ${stats.bestMemoryScore} | رد الفعل: ${stats.bestReactionAvgMs > 0 ? `${stats.bestReactionAvgMs}ms` : '—'} | الرمز السري: ${stats.codeWins} فوز`,
                      url,
                    ]
                      .filter(Boolean)
                      .join('\n');
                    if (typeof navigator !== 'undefined' && navigator.share) {
                      try {
                        await navigator.share({ title: 'مخك بيضحك عليك', text });
                        return;
                      } catch {
                        // Fallback copy
                      }
                    }
                    try {
                      await navigator.clipboard.writeText(text);
                      setCopiedProfile(true);
                      window.setTimeout(() => setCopiedProfile(false), 2200);
                    } catch {
                      // Ignore
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)] hover:border-[var(--accent-secondary)] text-xs font-display font-bold text-[var(--text-main)] transition-colors flex items-center justify-center gap-1.5"
                >
                  {copiedProfile ? (
                    <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5 text-[var(--text-gold)]" />
                  )}
                  <span>{copiedProfile ? 'تم نسخ بطاقة أرقامك!' : 'شارك ملفك وأرقامك'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setBackupOpen((v) => !v);
                    setRestoreMsg(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)] hover:border-[#0EA5E9] text-xs font-display font-bold text-[var(--text-main)] transition-colors flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#0EA5E9]" />
                  <span>{backupOpen ? 'إخفاء النسخ الاحتياطي' : 'نسخ احتياطي / استعادة التقدم'}</span>
                </button>

                {backupOpen && (
                  <div className="p-3 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-ink)] space-y-2.5">
                    <button
                      type="button"
                      onClick={async () => {
                        const code = exportStatsCode(stats);
                        if (!code) return;
                        try {
                          await navigator.clipboard.writeText(code);
                          setBackupCopied(true);
                          window.setTimeout(() => setBackupCopied(false), 2200);
                        } catch {
                          setRestoreText(code);
                        }
                      }}
                      className="w-full py-2 rounded-xl bg-[#0EA5E9] text-white text-xs font-display font-black flex items-center justify-center gap-1.5"
                    >
                      {backupCopied ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                      <span>{backupCopied ? 'تم نسخ كود التقدم!' : 'نسخ كود حفظ تقدمك'}</span>
                    </button>

                    <div className="space-y-1.5">
                      <textarea
                        rows={2}
                        value={restoreText}
                        onChange={(e) => setRestoreText(e.target.value)}
                        placeholder="الصق كود النسخة الاحتياطية هنا للاستعادة..."
                        className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ink)] text-[11px] font-mono text-[var(--text-main)] focus:outline-none focus:border-[#10B981]"
                        dir="ltr"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const ok = onImportStats(restoreText);
                          if (ok) {
                            setRestoreText('');
                            setRestoreMsg({ ok: true, text: 'تمت استعادة تقدمك بنجاح!' });
                          } else {
                            setRestoreMsg({ ok: false, text: 'الكود غير صالح — تأكد من نسخه كاملًا.' });
                          }
                        }}
                        className="w-full py-2 rounded-xl bg-[#10B981] text-white text-xs font-display font-black flex items-center justify-center gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>استعادة التقدم</span>
                      </button>
                      {restoreMsg && (
                        <p
                          className={`text-[11px] font-bold text-center ${
                            restoreMsg.ok ? 'text-[#22C55E]' : 'text-[#FB2C5A]'
                          }`}
                        >
                          {restoreMsg.text}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {(stats.totalGames > 0 || stats.duelMatches > 0 || allStageTotals.cleared > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirmReset) {
                        setConfirmReset(true);
                        window.setTimeout(() => setConfirmReset(false), 4000);
                        return;
                      }
                      setConfirmReset(false);
                      onResetRecords();
                    }}
                    className={`w-full py-2.5 rounded-xl border text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                      confirmReset
                        ? 'border-[#FB2C5A] bg-[#FB2C5A]/15 text-[#FB2C5A]'
                        : 'border-[var(--border-ink)] text-[var(--text-muted)] hover:border-[#FB2C5A] hover:text-[#FB2C5A]'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>
                      {confirmReset ? 'متأكد؟ اضغط تاني لتصفير السجل' : 'تصفير السجل المحفوظ'}
                    </span>
                  </button>
                )}
              </div>
            )}

            {activeTab === 'achievements' && (
              <div className="space-y-2">
                {ACHIEVEMENTS.map((badge) => {
                  const unlocked = stats.unlockedAchievements.includes(badge.id);
                  return (
                    <div
                      key={badge.id}
                      className={`flex items-center gap-3 p-3 rounded-2xl border transition-opacity ${
                        unlocked
                          ? 'border-[var(--border-strong)] bg-[var(--bg-surface-soft)]'
                          : 'border-[var(--border-ink)] bg-[var(--bg-surface-muted)] opacity-60'
                      }`}
                    >
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                        style={
                          unlocked
                            ? { backgroundColor: badge.accent, color: badge.textColor }
                            : { backgroundColor: '#2c3549', color: '#94a3b8' }
                        }
                      >
                        {unlocked ? <Award className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <p className="font-display font-bold text-sm text-[var(--text-main)]">
                          {badge.title}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">{badge.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'history' && (
              <div className="space-y-2">
                {stats.history.length === 0 ? (
                  <p className="py-8 text-center text-sm font-bold text-[var(--text-muted)]">
                    لسه مفيش جولات محفوظة — العب أول جولة وهتظهر هنا!
                  </p>
                ) : (
                  stats.history.map((entry) => {
                    const label =
                      entry.mode === 'code'
                        ? 'الرمز السري'
                        : entry.mode === 'reaction'
                        ? 'سرعة رد الفعل'
                        : entry.mode === 'memory'
                        ? 'ذاكرة الكروت'
                        : entry.mode === 'brain'
                        ? 'فكّر قبل الوقت'
                        : entry.mode === 'daily'
                        ? 'التحدي اليومي'
                        : entry.mode === 'survival'
                        ? 'الموت المفاجئ'
                        : DIFFICULTIES[entry.difficulty].label;
                    const valueLabel =
                      entry.mode === 'reaction'
                        ? `${entry.score}ms`
                        : entry.mode === 'code'
                        ? entry.score > 0
                          ? `${entry.score} م.`
                          : 'خسارة'
                        : entry.score;
                    return (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between py-2.5 px-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]"
                      >
                        <div>
                          <p className="font-display font-bold text-sm text-[var(--text-main)]">
                            {label}
                          </p>
                          <p className="text-xs text-[var(--text-muted)] tabular-nums">
                            دقة {entry.accuracy}% · سلسلة {entry.bestStreak}
                          </p>
                        </div>
                        <span className="font-display font-black text-xl tabular-nums text-[var(--text-main)]">
                          {valueLabel}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="arcade-btn mt-5 w-full py-3 rounded-2xl bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)] font-display font-bold text-base"
        >
          تمام
        </button>
      </div>
    </div>
  );
}
