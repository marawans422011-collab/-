import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Anchor,
  ArrowLeft,
  Check,
  Coffee,
  Compass,
  Crown,
  Diamond,
  Flame,
  GitBranch,
  Heart,
  Home,
  KeyRound,
  Moon,
  Music,
  Rocket,
  RotateCcw,
  Share2,
  Star,
  Sun,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../lib/audio';
import { createSeededRng, hashString, shuffleWithRng } from '../lib/prng';
import {
  BRANCH_LEVELS_PER_TIER,
  evaluateMemoryStageStars,
  getMemoryStagePeekMs,
  isBossStage,
} from '../lib/stages';
import { AchievementId, ACHIEVEMENTS, StageStars } from '../types/game';
import { ConfettiCanvas } from './ConfettiCanvas';

type BoardSize = '4x2' | '4x3' | '4x4' | '5x4' | '6x4' | '7x4';

interface SymbolDef {
  id: string;
  label: string;
  color: string;
  bg: string;
  Icon: typeof Sun;
}

const SYMBOLS: SymbolDef[] = [
  { id: 'sun', label: 'شمس', color: '#111318', bg: '#FACC15', Icon: Sun },
  { id: 'moon', label: 'قمر', color: '#FFFFFF', bg: '#4F46E5', Icon: Moon },
  { id: 'star', label: 'نجمة', color: '#FFFFFF', bg: '#EA580C', Icon: Star },
  { id: 'flame', label: 'نار', color: '#FFFFFF', bg: '#E11D48', Icon: Flame },
  { id: 'zap', label: 'برق', color: '#111318', bg: '#38BDF8', Icon: Zap },
  { id: 'diamond', label: 'جوهرة', color: '#FFFFFF', bg: '#0D9488', Icon: Diamond },
  { id: 'crown', label: 'تاج', color: '#111318', bg: '#FDE047', Icon: Crown },
  { id: 'heart', label: 'قلب', color: '#FFFFFF', bg: '#DB2777', Icon: Heart },
  { id: 'rocket', label: 'صاروخ', color: '#FFFFFF', bg: '#2563EB', Icon: Rocket },
  { id: 'key', label: 'مفتاح', color: '#FFFFFF', bg: '#7C3AED', Icon: KeyRound },
  { id: 'anchor', label: 'مرساة', color: '#FFFFFF', bg: '#16A34A', Icon: Anchor },
  { id: 'coffee', label: 'قهوة', color: '#FFFFFF', bg: '#92400E', Icon: Coffee },
  { id: 'compass', label: 'بوصلة', color: '#FFFFFF', bg: '#0284C7', Icon: Compass },
  { id: 'music', label: 'موسيقى', color: '#FFFFFF', bg: '#BE185D', Icon: Music },
];

interface DeckCard {
  uid: number;
  symbol: SymbolDef;
}

const BOARD_ORDER: BoardSize[] = ['4x2', '4x3', '4x4', '5x4', '6x4', '7x4'];

const BOARD_CONFIG: Record<
  BoardSize,
  { pairs: number; colsClass: string; label: string; peekMs: number }
> = {
  '4x2': { pairs: 4, colsClass: 'grid-cols-4', label: 'م1 · 4 أزواج', peekMs: 1400 },
  '4x3': { pairs: 6, colsClass: 'grid-cols-3 sm:grid-cols-4', label: 'م2 · 6 أزواج', peekMs: 1700 },
  '4x4': { pairs: 8, colsClass: 'grid-cols-4', label: 'م3 · 8 أزواج', peekMs: 2000 },
  '5x4': { pairs: 10, colsClass: 'grid-cols-4 sm:grid-cols-5', label: 'م4 · 10 أزواج', peekMs: 2400 },
  '6x4': { pairs: 12, colsClass: 'grid-cols-4 sm:grid-cols-6', label: 'م5 · 12 زوج', peekMs: 2900 },
  '7x4': { pairs: 14, colsClass: 'grid-cols-4 sm:grid-cols-7', label: 'م6 · 14 زوج', peekMs: 3400 },
};

function buildDeck(board: BoardSize, stageNumber?: number | null): DeckCard[] {
  const { pairs } = BOARD_CONFIG[board];
  const rng = stageNumber
    ? createSeededRng(hashString(`mokhak-stage-memory-${board}-${stageNumber}`))
    : Math.random;
  const chosen = shuffleWithRng(SYMBOLS, rng).slice(0, pairs);
  const doubled: DeckCard[] = [];
  chosen.forEach((symbol, idx) => {
    doubled.push({ uid: idx * 2, symbol });
    doubled.push({ uid: idx * 2 + 1, symbol });
  });
  return shuffleWithRng(doubled, rng);
}

interface MemoryCardsScreenProps {
  bestScore: number;
  bestMoves: number;
  playerName?: string;
  initialBoard?: BoardSize;
  initialStage?: number | null;
  onWin: (data: {
    score: number;
    moves: number;
    bestStreak: number;
    pairsCount: number;
    board: BoardSize;
    stageNumber?: number;
    stars: StageStars;
  }) => {
    isNewRecord: boolean;
    xpEarned: number;
    newlyUnlocked: AchievementId[];
  };
  onOpenMap?: (board: BoardSize) => void;
  onExit: () => void;
}

export function MemoryCardsScreen({
  bestScore,
  bestMoves,
  playerName,
  initialBoard = '4x4',
  initialStage = null,
  onWin,
  onOpenMap,
  onExit,
}: MemoryCardsScreenProps) {
  const [board, setBoard] = useState<BoardSize>(initialBoard);
  const [stageNum, setStageNum] = useState<number | null>(initialStage);
  const [deck, setDeck] = useState<DeckCard[]>(() => buildDeck(initialBoard, initialStage));
  const [peeking, setPeeking] = useState(true);
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [matchedIds, setMatchedIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [peekProgress, setPeekProgress] = useState(100);
  const [copied, setCopied] = useState(false);
  const [winInfo, setWinInfo] = useState<{
    isNewRecord: boolean;
    xpEarned: number;
    newlyUnlocked: AchievementId[];
    stars?: StageStars;
  } | null>(null);

  const lockedRef = useRef(false);
  const startTimeRef = useRef<number>(performance.now());
  const pairsCount = BOARD_CONFIG[board].pairs;
  const isWon = matchedIds.length === deck.length && deck.length > 0;

  // Initial peek preview with adaptive countdown bar per level & sub-stage
  useEffect(() => {
    const basePeek = BOARD_CONFIG[board].peekMs;
    const PEEK_MS = stageNum ? getMemoryStagePeekMs(basePeek, stageNum) : basePeek;
    const begin = performance.now();
    setPeeking(true);
    setPeekProgress(100);
    const tickId = window.setInterval(() => {
      const elapsed = performance.now() - begin;
      setPeekProgress(Math.max(0, Math.round((1 - elapsed / PEEK_MS) * 100)));
    }, 50);
    const id = window.setTimeout(() => {
      window.clearInterval(tickId);
      setPeekProgress(0);
      setPeeking(false);
      startTimeRef.current = performance.now();
    }, PEEK_MS);
    return () => {
      window.clearInterval(tickId);
      window.clearTimeout(id);
    };
  }, [board, deck, stageNum]);

  // Live timer once peeking ends
  useEffect(() => {
    if (peeking || isWon) return;
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((performance.now() - startTimeRef.current) / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [isWon, peeking]);

  const startNewGame = useCallback((nextBoard: BoardSize, nextStage: number | null = null) => {
    soundEngine.unlock();
    soundEngine.playStart();
    setBoard(nextBoard);
    setStageNum(nextStage);
    setDeck(buildDeck(nextBoard, nextStage));
    setFlippedIds([]);
    setMatchedIds([]);
    setMoves(0);
    setStreak(0);
    setBestStreak(0);
    setScore(0);
    setElapsedSec(0);
    setCopied(false);
    setWinInfo(null);
    lockedRef.current = false;
  }, []);

  const handleCardTap = (card: DeckCard) => {
    if (peeking || lockedRef.current || isWon) return;
    if (flippedIds.includes(card.uid) || matchedIds.includes(card.uid)) return;

    soundEngine.unlock();
    soundEngine.playClick();

    const nextFlipped = [...flippedIds, card.uid];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length < 2) return;

    lockedRef.current = true;
    const nextMoves = moves + 1;
    setMoves(nextMoves);

    const firstCard = deck.find((c) => c.uid === nextFlipped[0]);
    if (firstCard && firstCard.symbol.id === card.symbol.id) {
      const nextStreak = streak + 1;
      const nextBestStreak = Math.max(bestStreak, nextStreak);
      const pts = 20 * Math.min(3, nextStreak);
      const nextScore = score + pts;
      const nextMatched = [...matchedIds, firstCard.uid, card.uid];

      setStreak(nextStreak);
      setBestStreak(nextBestStreak);
      setScore(nextScore);
      setMatchedIds(nextMatched);
      setFlippedIds([]);
      soundEngine.playCorrect(nextStreak, nextStreak >= 2, false);
      lockedRef.current = false;

      if (nextMatched.length === deck.length) {
        const speedBonus = Math.max(0, 60 - Math.floor((performance.now() - startTimeRef.current) / 1000));
        const finalScore = nextScore + speedBonus;
        const stars = evaluateMemoryStageStars(nextMoves, pairsCount);
        setScore(finalScore);
        const res = onWin({
          score: finalScore,
          moves: nextMoves,
          bestStreak: nextBestStreak,
          pairsCount,
          board,
          stageNumber: stageNum ?? undefined,
          stars,
        });
        setWinInfo({ ...res, stars });
        soundEngine.playGameOver(res.isNewRecord || res.newlyUnlocked.length > 0);
      }
    } else {
      setStreak(0);
      soundEngine.playWrong();
      window.setTimeout(() => {
        setFlippedIds([]);
        lockedRef.current = false;
      }, 620);
    }
  };

  const newBadges = winInfo
    ? ACHIEVEMENTS.filter((a) => winInfo.newlyUnlocked.includes(a.id))
    : [];

  return (
    <main className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-2 pb-10">
      <ConfettiCanvas active={Boolean(winInfo)} />

      {/* Top 6-Level Board Size & Exit */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 rounded-2xl bg-[var(--pill-track)] border border-[var(--border-ink)]">
          {BOARD_ORDER.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => startNewGame(b)}
              className={`px-2 py-1.5 rounded-xl text-[11px] font-display font-bold transition-colors whitespace-nowrap ${
                board === b
                  ? 'bg-[#10B981] text-white'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              {BOARD_CONFIG[b].label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {onOpenMap && (
            <button
              type="button"
              onClick={() => onOpenMap(board)}
              className={`px-2.5 h-9 rounded-xl border text-xs font-display font-bold flex items-center gap-1 whitespace-nowrap ${
                stageNum && isBossStage(stageNum)
                  ? 'bg-[#FACC15] border-[#FACC15] text-[#111318]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-ink)] text-[#10B981] hover:border-[#10B981]'
              }`}
              title={stageNum && isBossStage(stageNum) ? 'مرحلة تتويج (خبرة ×2)' : 'خريطة الـ 300 فرع'}
            >
              {stageNum && isBossStage(stageNum) ? (
                <Crown className="w-3.5 h-3.5" />
              ) : (
                <GitBranch className="w-3.5 h-3.5" />
              )}
              <span>
                {stageNum
                  ? isBossStage(stageNum)
                    ? `${stageNum} · ×2`
                    : `${stageNum}/${BRANCH_LEVELS_PER_TIER}`
                  : '300 فرع'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => startNewGame(board, stageNum)}
            className="w-9 h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ink)] flex items-center justify-center text-[var(--text-main)] hover:border-[#10B981]"
            aria-label="إعادة اللوحة"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onExit}
            className="px-3 h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ink)] text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center gap-1"
          >
            <Home className="w-3.5 h-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {/* HUD Strip */}
      <div className="arcade-card rounded-2xl px-4 py-3 mb-4 flex items-center justify-between text-xs sm:text-sm font-bold">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[var(--text-muted)]">النقاط</span>
          <span className="font-display font-black text-xl tabular-nums text-[var(--text-main)]">
            {score}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-[var(--text-main)]">
          <Timer className="w-4 h-4 text-[#10B981]" />
          <span className="font-display font-black text-lg tabular-nums">{elapsedSec}ث</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[var(--text-muted)]">
            حركات: <strong className="text-[var(--text-main)] tabular-nums">{moves}</strong>
          </span>
          <span className="flex items-center gap-1 text-[var(--text-main)]">
            <Flame className={`w-4 h-4 ${streak >= 2 ? 'text-[#FB2C5A] fill-[#FB2C5A]' : 'text-[var(--text-muted)]'}`} />
            <span className="tabular-nums">{streak}</span>
            {streak >= 2 && (
              <span className="px-1.5 py-0.5 rounded-md bg-[#10B981] text-white text-[10px] font-black tabular-nums">
                ×{Math.min(3, streak)}
              </span>
            )}
          </span>
        </div>
      </div>

      {peeking && !isWon && (
        <div className="mb-3 space-y-1.5">
          <p className="text-center text-xs font-display font-bold text-[#10B981]">
            احفظ أماكن الرموز.. الكروت هتتقلب بعد لحظة!
          </p>
          <div className="w-full h-2 rounded-full bg-[var(--pill-track)] overflow-hidden">
            <div
              className="h-full bg-[#10B981] transition-all duration-75"
              style={{ width: `${peekProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Win Banner OR Flip Grid */}
      {isWon && winInfo ? (
        <div className="arcade-card rounded-3xl p-6 sm:p-8 text-center animate-result-enter">
          <Trophy className="w-12 h-12 text-[#FACC15] mx-auto mb-2" />
          <h2 className="font-display font-black text-2xl sm:text-3xl text-[var(--text-main)]">
            {winInfo.isNewRecord ? 'رقم قياسي جديد!' : 'أنهيت اللوحة بنجاح!'}
          </h2>
          <p className="mt-2 font-display font-black text-5xl tabular-nums text-[#10B981]">
            {score}
          </p>
          <p className="text-xs font-bold text-[var(--text-muted)] mt-1">
            +{winInfo.xpEarned} XP خبرة
          </p>

          <div className="mt-5 grid grid-cols-3 gap-3 py-4 border-y border-[var(--border-ink)]">
            <div>
              <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)]">
                {moves}
              </div>
              <div className="text-xs text-[var(--text-muted)] font-bold">حركة</div>
            </div>
            <div>
              <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)]">
                {elapsedSec}ث
              </div>
              <div className="text-xs text-[var(--text-muted)] font-bold">الوقت</div>
            </div>
            <div>
              <div className="font-display font-black text-2xl tabular-nums text-[var(--text-main)]">
                {bestStreak}
              </div>
              <div className="text-xs text-[var(--text-muted)] font-bold">سلسلة</div>
            </div>
          </div>

          {newBadges.length > 0 && (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {newBadges.map((b) => (
                <span
                  key={b.id}
                  className="px-3 py-1 rounded-xl font-display font-bold text-xs"
                  style={{ backgroundColor: b.accent, color: b.textColor }}
                >
                  وسام جديد: {b.title}
                </span>
              ))}
            </div>
          )}

          {stageNum && winInfo.stars && (
            <div className="mt-3 flex items-center justify-center gap-1.5">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-6 h-6 ${
                    s <= (winInfo.stars || 0)
                      ? 'text-[#FACC15] fill-[#FACC15]'
                      : 'text-[var(--text-muted)] opacity-30'
                  }`}
                />
              ))}
              <span className="text-xs font-bold text-[var(--text-muted)] mr-1 tabular-nums">
                فرع {stageNum}/{BRANCH_LEVELS_PER_TIER}
              </span>
            </div>
          )}

          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center flex-wrap">
            {stageNum && stageNum < BRANCH_LEVELS_PER_TIER ? (
              <button
                type="button"
                onClick={() => startNewGame(board, stageNum + 1)}
                className="arcade-btn-lg flex-1 py-3.5 px-6 rounded-2xl bg-[#10B981] text-white font-display font-black text-base flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <span>الفرع التالي #{stageNum + 1}</span>
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : BOARD_ORDER.indexOf(board) < BOARD_ORDER.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  startNewGame(
                    BOARD_ORDER[BOARD_ORDER.indexOf(board) + 1],
                    stageNum ? 1 : null
                  )
                }
                className="arcade-btn-lg flex-1 py-3.5 px-6 rounded-2xl bg-[#10B981] text-white font-display font-black text-base flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <span>المستوى التالي</span>
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => startNewGame(board, stageNum)}
              className="arcade-btn flex-1 py-3.5 px-5 rounded-2xl bg-[var(--bg-surface-soft)] text-[var(--text-main)] border-[var(--border-ink)] font-display font-black text-base flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <RotateCcw className="w-4.5 h-4.5" />
              <span>{stageNum ? 'إعادة الفرع' : 'لوحة جديدة'}</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const url =
                  typeof window !== 'undefined'
                    ? window.location.origin + window.location.pathname
                    : '';
                const text = [
                  playerName?.trim() ? `تحدي من: ${playerName.trim()}` : null,
                  `«ذاكرة الكروت» (${BOARD_CONFIG[board].label}) — ${score} نقطة في ${moves} حركة و${elapsedSec}ث!`,
                  url,
                ]
                  .filter(Boolean)
                  .join('\n');
                if (typeof navigator !== 'undefined' && navigator.share) {
                  try {
                    await navigator.share({ title: 'ذاكرة الكروت', text });
                    return;
                  } catch {
                    // Fallback copy
                  }
                }
                try {
                  await navigator.clipboard.writeText(text);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2200);
                } catch {
                  // Ignore
                }
              }}
              className="arcade-btn py-3.5 px-6 rounded-2xl bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)] font-display font-black text-base flex items-center justify-center gap-2"
            >
              {copied ? <Check className="w-5 h-5" /> : <Share2 className="w-5 h-5" />}
              <span>{copied ? 'تم النسخ!' : 'شارك نتيجتك'}</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="arcade-btn py-3.5 px-5 rounded-2xl bg-[var(--bg-surface-soft)] text-[var(--text-main)] border-[var(--border-ink)] font-display font-bold text-base"
            >
              الصالة
            </button>
          </div>
        </div>
      ) : (
        <div className={`grid ${BOARD_CONFIG[board].colsClass} gap-2.5 sm:gap-3`}>
          {deck.map((card) => {
            const isMatched = matchedIds.includes(card.uid);
            const isFlipped = peeking || isMatched || flippedIds.includes(card.uid);
            const Icon = card.symbol.Icon;

            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleCardTap(card)}
                disabled={peeking || isMatched}
                className="flip-scene aspect-square w-full focus-visible:outline-2"
                aria-label={isFlipped ? card.symbol.label : 'بطاقة مقلوبة'}
              >
                <div className={`flip-inner ${isFlipped ? 'is-flipped' : ''}`}>
                  {/* Card Back */}
                  <div className="flip-face rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--border-ink)] flex items-center justify-center shadow-[0_4px_0_var(--shadow-color)]">
                    <span className="font-display font-black text-2xl text-[var(--text-muted)] opacity-60">
                      ؟
                    </span>
                  </div>

                  {/* Card Front */}
                  <div
                    className={`flip-face flip-front rounded-2xl border-2 border-[#0b0e14] flex flex-col items-center justify-center gap-1 shadow-[0_4px_0_#05070b] ${
                      isMatched ? 'opacity-75 ring-2 ring-[#22C55E]' : ''
                    }`}
                    style={{
                      backgroundColor: card.symbol.bg,
                      color: card.symbol.color,
                    }}
                  >
                    <Icon className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
                    <span className="text-[11px] font-display font-bold leading-none">
                      {card.symbol.label}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between text-xs font-bold text-[var(--text-muted)] px-1">
        <span>
          أفضل نتيجة: <strong className="text-[var(--text-main)] tabular-nums">{bestScore}</strong>
        </span>
        {bestMoves > 0 && (
          <span>
            أقل حركات: <strong className="text-[var(--text-main)] tabular-nums">{bestMoves}</strong>
          </span>
        )}
      </div>
    </main>
  );
}
