import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  GitBranch,
  Play,
  Shuffle,
  Star,
  X,
} from 'lucide-react';
import { StageGameId, StageProgressMap } from '../types/game';
import {
  BRANCH_LEVELS_PER_TIER,
  STAGE_GAMES,
  STAGE_PAGE_SIZE,
  clampStageNumber,
  getPageClearedCount,
  getStageBandLabel,
  getStagePreviewLabel,
  getTierBossClearedCount,
  getTierStageStats,
  isBossStage,
  makeStageKey,
} from '../lib/stages';

interface StageMapModalProps {
  game: StageGameId | null;
  initialTier?: string;
  progress: StageProgressMap;
  onSelectStage: (game: StageGameId, tier: string, stage: number) => void;
  onClose: () => void;
}

const TOTAL_PAGES = Math.ceil(BRANCH_LEVELS_PER_TIER / STAGE_PAGE_SIZE);

export function StageMapModal({
  game,
  initialTier,
  progress,
  onSelectStage,
  onClose,
}: StageMapModalProps) {
  const gameDef = game ? STAGE_GAMES[game] : null;
  const [tierId, setTierId] = useState<string>('');
  const [page, setPage] = useState<number>(0);
  const [bossOnly, setBossOnly] = useState<boolean>(false);
  const [unplayedOnly, setUnplayedOnly] = useState<boolean>(false);
  const [jumpVal, setJumpVal] = useState<string>('');
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    if (!game || !gameDef) return;
    const validTier =
      initialTier && gameDef.tiers.some((t) => t.id === initialTier)
        ? initialTier
        : gameDef.tiers[0].id;
    setTierId(validTier);
    const tierStats = getTierStageStats(progressRef.current, game, validTier);
    setPage(Math.floor((tierStats.nextStage - 1) / STAGE_PAGE_SIZE));
    setBossOnly(false);
    setUnplayedOnly(false);
    setJumpVal('');
  }, [game, gameDef, initialTier]);

  useEffect(() => {
    if (!game) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game, onClose]);

  if (!game || !gameDef) return null;

  const activeTier = gameDef.tiers.find((t) => t.id === tierId) || gameDef.tiers[0];
  const tierStats = getTierStageStats(progress, game, activeTier.id);
  const tierBossCleared = getTierBossClearedCount(progress, game, activeTier.id);
  const bucket = progress[makeStageKey(game, activeTier.id)] || {};
  const startNum = page * STAGE_PAGE_SIZE + 1;
  const endNum = Math.min(BRANCH_LEVELS_PER_TIER, startNum + STAGE_PAGE_SIZE - 1);
  let visibleStages: number[];
  if (bossOnly) {
    visibleStages = Array.from({ length: TOTAL_PAGES }, (_, idx) => (idx + 1) * STAGE_PAGE_SIZE);
  } else if (unplayedOnly) {
    visibleStages = [];
    for (let s = 1; s <= BRANCH_LEVELS_PER_TIER && visibleStages.length < STAGE_PAGE_SIZE; s += 1) {
      if (!bucket[s]) visibleStages.push(s);
    }
  } else {
    visibleStages = Array.from({ length: endNum - startNum + 1 }, (_, idx) => startNum + idx);
  }

  const handleSelectTier = (nextTier: string) => {
    setTierId(nextTier);
    const st = getTierStageStats(progress, game, nextTier);
    setPage(Math.floor((st.nextStage - 1) / STAGE_PAGE_SIZE));
    setBossOnly(false);
    setUnplayedOnly(false);
    setJumpVal('');
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(jumpVal.trim());
    if (!Number.isFinite(num) || num < 1) return;
    const target = clampStageNumber(num);
    onSelectStage(game, activeTier.id, target);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`خريطة مستويات ${gameDef.title}`}
    >
      <div
        className="arcade-card rounded-3xl w-full max-w-3xl max-h-[90dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--border-ink)] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display font-black text-xl sm:text-2xl text-[var(--text-main)] flex items-center gap-2 truncate">
              <GitBranch className="w-5 h-5 text-[var(--text-gold)] shrink-0" />
              <span>فروع {gameDef.title}</span>
            </h2>
            <p className="text-xs font-bold text-[var(--text-muted)] mt-0.5 tabular-nums">
              {gameDef.tiers.length} مستويات × {BRANCH_LEVELS_PER_TIER} فرع ={' '}
              {(gameDef.tiers.length * BRANCH_LEVELS_PER_TIER).toLocaleString('en-US')} مرحلة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)] flex items-center justify-center text-[var(--text-main)] shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Tier Switcher */}
          <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[var(--pill-track)] border border-[var(--border-ink)]">
            {gameDef.tiers.map((tier) => {
              const active = tier.id === activeTier.id;
              const st = getTierStageStats(progress, game, tier.id);
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => handleSelectTier(tier.id)}
                  className={`flex-1 min-w-[78px] px-2.5 py-2 rounded-xl font-display font-bold text-xs sm:text-sm transition-colors flex flex-col items-center gap-0.5 ${
                    active
                      ? 'text-white'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                  style={
                    active
                      ? { backgroundColor: tier.accent, color: tier.textColor }
                      : undefined
                  }
                >
                  <span className="whitespace-nowrap">{tier.shortLabel}</span>
                  <span className="text-[10px] opacity-85 tabular-nums font-body">
                    {st.cleared}/{BRANCH_LEVELS_PER_TIER}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Tier Summary + Quick Actions */}
          <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="px-2.5 py-0.5 rounded-lg text-xs font-display font-black"
                  style={{ backgroundColor: activeTier.accent, color: activeTier.textColor }}
                >
                  {activeTier.label}
                </span>
                <span className="text-xs font-bold text-[var(--text-muted)]">
                  {activeTier.hint}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs font-bold tabular-nums text-[var(--text-subtle)]">
                <span>
                  أنجزت: <strong className="text-[var(--text-main)]">{tierStats.cleared}</strong>/
                  {BRANCH_LEVELS_PER_TIER}
                </span>
                <span className="flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-[#FACC15] fill-[#FACC15]" />
                  <strong className="text-[var(--text-main)]">{tierStats.stars}</strong>/
                  {tierStats.maxStars}
                </span>
                <span className="text-[var(--text-muted)]">
                  ({Math.round((tierStats.cleared / BRANCH_LEVELS_PER_TIER) * 100)}%)
                </span>
              </div>
              <div className="w-full sm:w-64 h-2 rounded-full bg-[var(--pill-track)] overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.round((tierStats.cleared / BRANCH_LEVELS_PER_TIER) * 100))}%`,
                    backgroundColor: activeTier.accent,
                  }}
                />
              </div>
              <p className="text-[11px] font-bold text-[var(--text-muted)]">
                المرحلة القادمة #{tierStats.nextStage}:{' '}
                <strong className="text-[var(--text-main)]">
                  {getStagePreviewLabel(game, activeTier.id, tierStats.nextStage)}
                </strong>
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => onSelectStage(game, activeTier.id, tierStats.nextStage)}
                className="arcade-btn px-4 py-2 rounded-xl text-xs font-display font-black flex items-center gap-1.5 whitespace-nowrap"
                style={{ backgroundColor: activeTier.accent, color: activeTier.textColor }}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>التالي #{tierStats.nextStage}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBossOnly((v) => !v);
                  setUnplayedOnly(false);
                }}
                className={`arcade-btn px-3 py-2 rounded-xl border text-xs font-display font-bold flex items-center gap-1 whitespace-nowrap tabular-nums ${
                  bossOnly
                    ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                    : 'bg-[var(--bg-surface)] border-[var(--border-ink)] text-[#A855F7]'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                <span>الزعماء {tierBossCleared}/{TOTAL_PAGES}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setUnplayedOnly((v) => !v);
                  setBossOnly(false);
                }}
                className={`arcade-btn px-3 py-2 rounded-xl border text-xs font-display font-bold whitespace-nowrap ${
                  unplayedOnly
                    ? 'bg-[#0EA5E9] border-[#0EA5E9] text-white'
                    : 'bg-[var(--bg-surface)] border-[var(--border-ink)] text-[var(--text-main)]'
                }`}
              >
                غير محلولة
              </button>

              <button
                type="button"
                onClick={() => {
                  const rnd = Math.floor(Math.random() * BRANCH_LEVELS_PER_TIER) + 1;
                  onSelectStage(game, activeTier.id, rnd);
                }}
                className="arcade-btn px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ink)] text-xs font-display font-bold text-[var(--text-main)] flex items-center gap-1"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>عشوائي</span>
              </button>
            </div>
          </div>

          {/* Range Tabs (1-30, 31-60, ..., 271-300) + Quick Jump */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {Array.from({ length: TOTAL_PAGES }).map((_, p) => {
                const a = p * STAGE_PAGE_SIZE + 1;
                const b = Math.min(BRANCH_LEVELS_PER_TIER, a + STAGE_PAGE_SIZE - 1);
                const active = p === page;
                const pageDone = getPageClearedCount(progress, game, activeTier.id, p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-display font-bold tabular-nums whitespace-nowrap transition-colors flex items-center gap-1 ${
                      active
                        ? 'bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)]'
                        : pageDone === STAGE_PAGE_SIZE
                        ? 'bg-[#22C55E]/20 text-[#22C55E]'
                        : 'bg-[var(--pill-track)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                    }`}
                  >
                    <span>{a}-{b}</span>
                    {pageDone > 0 && (
                      <span className="text-[9px] opacity-80">({pageDone})</span>
                    )}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5 shrink-0">
              <input
                type="number"
                min={1}
                max={BRANCH_LEVELS_PER_TIER}
                value={jumpVal}
                onChange={(e) => setJumpVal(e.target.value)}
                placeholder="رقم 1-300"
                className="w-24 px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)] text-xs font-bold text-[var(--text-main)] tabular-nums focus:outline-none focus:border-[var(--accent-secondary)]"
              />
              <button
                type="submit"
                className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)] text-xs font-display font-bold text-[var(--text-main)] hover:border-[var(--accent-secondary)]"
              >
                انتقل
              </button>
            </form>
          </div>

          {/* 30-Stage Grid for Current Branch Page */}
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] mb-2 px-0.5">
              <span>
                {bossOnly
                  ? `مراحل التتويج الـ 10 (أنجزت ${tierBossCleared}/10 · ×2 XP إضافي)`
                  : unplayedOnly
                  ? `أقرب ${visibleStages.length} مرحلة غير محلولة`
                  : `الفروع ${startNum} إلى ${endNum} · ${getStageBandLabel(startNum)}`}
              </span>
              {!bossOnly && !unplayedOnly && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="w-7 h-7 rounded-lg bg-[var(--bg-surface-soft)] border border-[var(--border-ink)] flex items-center justify-center disabled:opacity-40"
                    aria-label="الصفحة السابقة"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={page >= TOTAL_PAGES - 1}
                    onClick={() => setPage((p) => Math.min(TOTAL_PAGES - 1, p + 1))}
                    className="w-7 h-7 rounded-lg bg-[var(--bg-surface-soft)] border border-[var(--border-ink)] flex items-center justify-center disabled:opacity-40"
                    aria-label="الصفحة التالية"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {visibleStages.length === 0 ? (
              <div className="py-8 text-center rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-ink)]">
                <p className="font-display font-black text-base text-[#22C55E]">
                  أنجزت جميع الفروع الـ {BRANCH_LEVELS_PER_TIER} في هذا المستوى!
                </p>
              </div>
            ) : (
            <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
              {visibleStages.map((stageNum) => {
                const stars = bucket[stageNum] || 0;
                const isNext = stageNum === tierStats.nextStage;
                const boss = isBossStage(stageNum);
                const preview = getStagePreviewLabel(game, activeTier.id, stageNum);
                return (
                  <button
                    key={stageNum}
                    type="button"
                    onClick={() => onSelectStage(game, activeTier.id, stageNum)}
                    title={boss ? `مرحلة تتويج (×2 XP) — ${preview}` : preview}
                    className={`arcade-btn relative py-2.5 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors ${
                      stars > 0
                        ? 'bg-[var(--bg-surface-soft)] border-[#22C55E] text-[var(--text-main)]'
                        : isNext
                        ? 'bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)]'
                        : boss
                        ? 'bg-[#7C3AED]/15 border-[#A855F7] text-[var(--text-main)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-ink)] text-[var(--text-main)] hover:border-[var(--accent-secondary)]'
                    }`}
                  >
                    {boss && (
                      <Crown
                        className={`w-3 h-3 absolute top-1 left-1 ${
                          stars > 0 || isNext ? 'text-[#FACC15] fill-[#FACC15]' : 'text-[#A855F7]'
                        }`}
                      />
                    )}
                    <span className="font-display font-black text-base tabular-nums leading-none">
                      {stageNum}
                    </span>
                    <span className="flex items-center gap-0.5" aria-label={`${stars} نجوم`}>
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-2.5 h-2.5 ${
                            s <= stars
                              ? 'text-[#FACC15] fill-[#FACC15]'
                              : isNext
                              ? 'text-current opacity-25'
                              : 'text-[var(--text-muted)] opacity-25'
                          }`}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
