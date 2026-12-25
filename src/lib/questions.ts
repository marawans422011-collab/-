import {
  COLORS,
  ColorId,
  DIFFICULTIES,
  Difficulty,
  POINTS_CORRECT,
  POINTS_DOUBLE,
  Question,
  TrickKind,
} from '../types/game';
import { createSeededRng, hashString, shuffleWithRng } from './prng';

export function getQuestionPaceMs(
  difficulty: Difficulty,
  elapsedMs: number,
  streak: number,
  paceScale = 1
): number {
  const cfg = DIFFICULTIES[difficulty];
  const timeProgress = Math.min(1, elapsedMs / 30000);
  const streakBoost = Math.min(0.32, streak * 0.025);
  const factor = Math.min(1, timeProgress * 0.85 + streakBoost);
  const base = cfg.basePaceMs - (cfg.basePaceMs - cfg.minPaceMs) * factor;
  return Math.max(720, Math.round(base * paceScale));
}

function pickTrick(
  difficulty: Difficulty,
  index: number,
  lastTrick: TrickKind,
  rng: () => number,
  trickBonus = 0
): TrickKind {
  // Always give the player 2 clean warm-up questions first
  if (index < 2) return 'INK';

  const cfg = DIFFICULTIES[difficulty];
  const dynamicChance = Math.min(0.78, cfg.trickChance + trickBonus + Math.min(0.2, index * 0.012));

  if (rng() > dynamicChance) return 'INK';

  let candidates: TrickKind[];
  if (difficulty === 'easy') {
    candidates = ['DOUBLE_POINTS', 'MEANING', 'MIRROR', 'FAKE_HINT'];
  } else if (difficulty === 'medium') {
    candidates = [
      'MEANING',
      'SHUFFLE',
      'MIRROR',
      'DOUBLE_POINTS',
      'COLOR_BG',
      'FAKE_HINT',
      'ECHO_SHADOW',
    ];
  } else {
    candidates = [
      'MEANING',
      'SHUFFLE',
      'MIRROR',
      'COLOR_BG',
      'DOUBLE_POINTS',
      'FAKE_HINT',
      'ECHO_SHADOW',
      'MEANING',
    ];
  }

  const filtered = candidates.filter((t) => t !== lastTrick);
  const pool = filtered.length > 0 ? filtered : candidates;
  return pool[Math.floor(rng() * pool.length)];
}

export class QuestionGenerator {
  private rng: () => number;
  private difficulty: Difficulty;
  private trickBonus: number;
  private index = 0;
  private lastPair = '';
  private lastTrick: TrickKind = 'INK';

  constructor(
    difficulty: Difficulty,
    dailySeedKey: string | null,
    customSeedKey?: string | null,
    trickBonus = 0
  ) {
    this.difficulty = difficulty;
    this.trickBonus = trickBonus;
    const seedKey = customSeedKey || (dailySeedKey ? `mokhak-daily-${dailySeedKey}` : null);
    this.rng = seedKey ? createSeededRng(hashString(seedKey)) : Math.random;
  }

  public next(): Question {
    const pool = DIFFICULTIES[this.difficulty].colorPool;
    const trick = pickTrick(
      this.difficulty,
      this.index,
      this.lastTrick,
      this.rng,
      this.trickBonus
    );

    let wordColorId: ColorId = pool[0];
    let inkColorId: ColorId = pool[1];

    for (let attempt = 0; attempt < 10; attempt += 1) {
      wordColorId = pool[Math.floor(this.rng() * pool.length)];
      const otherColors = pool.filter((c) => c !== wordColorId);
      inkColorId = otherColors[Math.floor(this.rng() * otherColors.length)];
      const pairKey = `${wordColorId}:${inkColorId}:${trick}`;
      if (pairKey !== this.lastPair) {
        this.lastPair = pairKey;
        break;
      }
    }

    const correctColorId: ColorId = trick === 'MEANING' ? wordColorId : inkColorId;

    let bgTrapColorId: ColorId | null = null;
    if (trick === 'COLOR_BG') {
      const thirdChoices = pool.filter((c) => c !== inkColorId && c !== wordColorId);
      bgTrapColorId =
        thirdChoices.length > 0
          ? thirdChoices[Math.floor(this.rng() * thirdChoices.length)]
          : wordColorId;
    }

    let fakeHintColorId: ColorId | null = null;
    if (trick === 'FAKE_HINT') {
      const decoyChoices = pool.filter((c) => c !== correctColorId);
      fakeHintColorId =
        decoyChoices.length > 0
          ? decoyChoices[Math.floor(this.rng() * decoyChoices.length)]
          : wordColorId;
    }

    let echoColorId: ColorId | null = null;
    if (trick === 'ECHO_SHADOW') {
      const echoChoices = pool.filter((c) => c !== inkColorId);
      echoColorId =
        echoChoices.length > 0
          ? echoChoices[Math.floor(this.rng() * echoChoices.length)]
          : wordColorId;
    }

    const optionSet = new Set<ColorId>([wordColorId, inkColorId]);
    if (bgTrapColorId && optionSet.size < 4) optionSet.add(bgTrapColorId);
    if (fakeHintColorId && optionSet.size < 4) optionSet.add(fakeHintColorId);
    if (echoColorId && optionSet.size < 4) optionSet.add(echoColorId);

    const remaining = shuffleWithRng(
      pool.filter((c) => !optionSet.has(c)),
      this.rng
    );
    for (const c of remaining) {
      if (optionSet.size >= 4) break;
      optionSet.add(c);
    }

    const options = shuffleWithRng(Array.from(optionSet), this.rng);

    let tiltDeg = 0;
    let upsideDown = false;
    let instructionLabel = 'اختار لون الكتابة';
    let ribbonLabel: string | null = null;
    let pointsOnCorrect = POINTS_CORRECT;

    switch (trick) {
      case 'MEANING':
        instructionLabel = 'اقلب! اختار معنى الكلمة';
        ribbonLabel = 'جولة مفاجئة · المعنى!';
        break;
      case 'MIRROR':
        upsideDown = this.rng() > 0.35;
        tiltDeg = upsideDown ? (this.rng() > 0.5 ? 6 : -6) : this.rng() > 0.5 ? 14 : -14;
        instructionLabel = 'اختار لون الكتابة برضو';
        ribbonLabel = 'شقلبة!';
        break;
      case 'COLOR_BG':
        instructionLabel = 'لون الكتابة مش الخلفية';
        ribbonLabel = 'فخ الخلفية!';
        break;
      case 'FAKE_HINT':
        instructionLabel = 'اختار لون الكتابة';
        ribbonLabel = `تجاهل «${COLORS[fakeHintColorId ?? wordColorId].name}»!`;
        break;
      case 'ECHO_SHADOW':
        instructionLabel = 'ركز في اللون الأصلي للكلمة';
        ribbonLabel = 'خيال خادع!';
        break;
      case 'SHUFFLE':
        instructionLabel = 'اختار لون الكتابة';
        ribbonLabel = 'الأزرار اتلخبطت!';
        break;
      case 'DOUBLE_POINTS':
        pointsOnCorrect = POINTS_DOUBLE;
        instructionLabel = 'فرصة ذهبية · لون الكتابة';
        ribbonLabel = 'نقاط مضاعفة ×٢';
        break;
      case 'INK':
      default:
        break;
    }

    const question: Question = {
      id: this.index,
      wordColorId,
      inkColorId,
      bgTrapColorId,
      fakeHintColorId,
      echoColorId,
      trick,
      correctColorId,
      options,
      pointsOnCorrect,
      tiltDeg,
      upsideDown,
      instructionLabel,
      ribbonLabel,
    };

    this.lastTrick = trick;
    this.index += 1;
    return question;
  }
}
