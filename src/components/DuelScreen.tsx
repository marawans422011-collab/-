import { useCallback, useEffect, useRef, useState } from 'react';
import { Home, RotateCcw, Swords, Trophy } from 'lucide-react';
import {
  COLORS,
  ColorId,
  DUEL_TARGET_SCORE,
  Difficulty,
  Question,
} from '../types/game';
import { QuestionGenerator } from '../lib/questions';
import { soundEngine } from '../lib/audio';
import { ColorShape } from './ColorShape';
import { ConfettiCanvas } from './ConfettiCanvas';

const TARGET_OPTIONS = [5, 10, 15] as const;

interface DuelScreenProps {
  difficulty: Difficulty;
  onMatchFinished: () => void;
  onExit: () => void;
}

export function DuelScreen({ difficulty, onMatchFinished, onExit }: DuelScreenProps) {
  const genRef = useRef<QuestionGenerator | null>(null);
  if (!genRef.current) {
    genRef.current = new QuestionGenerator(difficulty, null);
  }

  const [targetScore, setTargetScore] = useState<number>(DUEL_TARGET_SCORE);
  const [question, setQuestion] = useState<Question>(() => genRef.current!.next());
  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [p1WinsSession, setP1WinsSession] = useState(0);
  const [p2WinsSession, setP2WinsSession] = useState(0);
  const [winner, setWinner] = useState<1 | 2 | null>(null);
  const [lastFlash, setLastFlash] = useState<1 | 2 | null>(null);
  const [roundMsg, setRoundMsg] = useState<string | null>(null);
  const lockRef = useRef(false);
  const recordedRef = useRef(false);

  const nextQ = useCallback(() => {
    setQuestion(genRef.current!.next());
    lockRef.current = false;
  }, []);

  useEffect(() => {
    if (winner && !recordedRef.current) {
      recordedRef.current = true;
      if (winner === 1) setP1WinsSession((w) => w + 1);
      else setP2WinsSession((w) => w + 1);
      soundEngine.playGameOver(true);
      onMatchFinished();
    }
  }, [onMatchFinished, winner]);

  const handleTap = useCallback(
    (player: 1 | 2, color: ColorId) => {
      if (winner || lockRef.current) return;
      lockRef.current = true;

      const correct = color === question.correctColorId;
      const scorer: 1 | 2 = correct ? player : player === 1 ? 2 : 1;

      setLastFlash(scorer);
      if (correct) {
        soundEngine.playCorrect(scorer === 1 ? p1Score + 1 : p2Score + 1, false, false);
        setRoundMsg(`نقطة للاعب ${scorer}!`);
      } else {
        soundEngine.playWrong();
        setRoundMsg(`غلط من ${player} ← نقطة للاعب ${scorer}!`);
      }

      if (scorer === 1) {
        const next = p1Score + 1;
        setP1Score(next);
        if (next >= targetScore) {
          setWinner(1);
          return;
        }
      } else {
        const next = p2Score + 1;
        setP2Score(next);
        if (next >= targetScore) {
          setWinner(2);
          return;
        }
      }

      window.setTimeout(() => {
        setLastFlash(null);
        setRoundMsg(null);
        nextQ();
      }, 340);
    },
    [nextQ, p1Score, p2Score, question.correctColorId, targetScore, winner]
  );

  // Desktop 2-player keyboard duel: Q/W/A/S for Player 1, 1/2/3/4 for Player 2
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (winner || lockRef.current) return;
      const k = e.key.toLowerCase();
      const p1Keys: Record<string, number> = { q: 0, w: 1, a: 2, s: 3 };
      const p2Keys: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3 };
      if (k in p1Keys) {
        const opt = question.options[p1Keys[k]];
        if (opt) handleTap(1, opt);
      } else if (k in p2Keys) {
        const opt = question.options[p2Keys[k]];
        if (opt) handleTap(2, opt);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTap, question.options, winner]);

  const handleRematch = (nextTarget: number = targetScore) => {
    soundEngine.playStart();
    setTargetScore(nextTarget);
    genRef.current = new QuestionGenerator(difficulty, null);
    setQuestion(genRef.current.next());
    setP1Score(0);
    setP2Score(0);
    setWinner(null);
    setLastFlash(null);
    setRoundMsg(null);
    lockRef.current = false;
    recordedRef.current = false;
  };

  const wordDef = COLORS[question.wordColorId];
  const inkDef = COLORS[question.inkColorId];
  const isMeaning = question.trick === 'MEANING';
  const totalPts = Math.max(1, p1Score + p2Score);
  const p1LeadPct = p1Score === 0 && p2Score === 0 ? 50 : Math.round((p1Score / totalPts) * 100);
  const p1KeyHints = ['Q', 'W', 'A', 'S'];
  const p2KeyHints = ['1', '2', '3', '4'];

  const renderPad = (player: 1 | 2, rotatedMobile: boolean) => {
    const score = player === 1 ? p1Score : p2Score;
    const sessionWins = player === 1 ? p1WinsSession : p2WinsSession;
    const badgeBg = player === 1 ? '#FB2C5A' : '#0EA5E9';
    const keyHints = player === 1 ? p1KeyHints : p2KeyHints;
    return (
      <div
        className={`flex flex-col gap-2.5 p-3 sm:p-4 rounded-3xl border-2 transition-colors ${
          lastFlash === player
            ? 'border-[#FACC15] bg-[var(--bg-surface-soft)]'
            : 'border-[var(--border-ink)] bg-[var(--bg-surface)]'
        } ${rotatedMobile ? 'rotate-180 md:rotate-0' : ''}`}
      >
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: badgeBg }}
              aria-hidden="true"
            />
            <span className="font-display font-extrabold text-sm text-[var(--text-main)]">
              اللاعب {player}
            </span>
            {sessionWins > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-[#FACC15]/20 text-[var(--text-gold)] text-[10px] font-black tabular-nums">
                فاز {sessionWins}
              </span>
            )}
          </div>
          <span className="font-display font-black text-2xl tabular-nums text-[var(--text-main)]">
            {score}
            <span className="text-xs text-[var(--text-muted)]">/{targetScore}</span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {question.options.map((cid, idx) => {
            const c = COLORS[cid];
            return (
              <button
                key={`p${player}-${question.id}-${cid}-${idx}`}
                type="button"
                disabled={Boolean(winner)}
                onClick={() => handleTap(player, cid)}
                className="arcade-btn relative min-h-[68px] sm:min-h-[82px] rounded-2xl px-3 py-3 font-display font-black text-lg sm:text-xl flex items-center justify-center gap-2"
                style={{ backgroundColor: c.btnBg, color: c.btnText }}
              >
                <ColorShape shape={c.shape} className="w-5 h-5 shrink-0" />
                <span>{c.name}</span>
                <span
                  className="hidden md:inline-flex items-center justify-center w-5 h-5 rounded text-[10px] font-mono font-bold opacity-65 absolute top-1.5 left-1.5 border border-current/40"
                  aria-hidden="true"
                >
                  {keyHints[idx]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <main className="w-full max-w-5xl mx-auto px-3 sm:px-6 pt-2 pb-6 flex flex-col min-h-[calc(100dvh-68px)] justify-center">
      <ConfettiCanvas active={Boolean(winner)} />

      {/* Compact Duel Header + Target Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
        <span className="text-xs sm:text-sm font-display font-extrabold text-[var(--text-muted)] flex items-center gap-1.5">
          <Swords className="w-4 h-4 text-[#A855F7]" />
          <span>أول واحد يوصل {targetScore} يكسب!</span>
        </span>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--pill-track)] border border-[var(--border-ink)]">
            {TARGET_OPTIONS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleRematch(t)}
                className={`px-2 py-0.5 rounded-lg text-xs font-display font-bold tabular-nums transition-colors ${
                  targetScore === t
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onExit}
            className="text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center gap-1"
          >
            <Home className="w-3.5 h-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {/* Live Tug-of-War Lead Bar */}
      <div className="w-full h-2.5 rounded-full bg-[#0EA5E9] border border-[var(--border-ink)] overflow-hidden mb-3 flex">
        <div
          className="h-full bg-[#FB2C5A] transition-all duration-300"
          style={{ width: `${p1LeadPct}%` }}
        />
      </div>

      {/* Responsive Split-Screen Arena */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-center">
        {/* Player 1 */}
        <div className="md:col-span-4">{renderPad(1, true)}</div>

        {/* Center Shared Word Stage */}
        <div className="md:col-span-4">
          <div className="stroop-stage rounded-3xl overflow-hidden text-center">
            <div
              className={`px-3 py-2 text-xs sm:text-sm font-display font-extrabold border-b-2 border-[#111318] ${
                isMeaning ? 'bg-[#7C3AED] text-white' : 'bg-[#F4F3EE] text-[#111318]'
              }`}
            >
              {isMeaning ? 'فخ! اختار المعنى' : 'اختار لون الكتابة'}
            </div>

            <div className="py-6 sm:py-10 px-4 flex flex-col items-center justify-center min-h-[135px] sm:min-h-[185px]">
              {winner ? (
                <div className="animate-result-enter">
                  <Trophy className="w-10 h-10 text-[#CA8A04] mx-auto mb-2" />
                  <p className="font-display font-black text-2xl sm:text-3xl text-[#111318]">
                    مبروك للاعب {winner}!
                  </p>
                  <p className="text-xs font-bold text-[#525866] mt-1 tabular-nums">
                    النتيجة: {p1Score} - {p2Score}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleRematch(targetScore)}
                    className="arcade-btn mt-4 px-5 py-2.5 rounded-2xl bg-[#111318] text-white font-display font-extrabold text-sm inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>جولة ثأر</span>
                  </button>
                </div>
              ) : (
                <>
                  <span
                    key={question.id}
                    className="font-display font-black text-5xl sm:text-6xl leading-none select-none animate-word-pop"
                    style={{
                      color: inkDef.inkHex,
                      transform: question.upsideDown ? 'rotate(180deg)' : undefined,
                    }}
                  >
                    {wordDef.name}
                  </span>
                  {roundMsg && (
                    <span className="mt-3 text-xs font-bold text-[#E11D48]">{roundMsg}</span>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Player 2 */}
        <div className="md:col-span-4">{renderPad(2, false)}</div>
      </div>

      <p className="hidden md:block text-center text-[11px] font-bold text-[var(--text-muted)] mt-3">
        على الكيبورد: اللاعب 1 يستخدم <strong>Q / W / A / S</strong> · اللاعب 2 يستخدم{' '}
        <strong>1 / 2 / 3 / 4</strong>
      </p>
    </main>
  );
}
