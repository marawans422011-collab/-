import {
  BrainPuzzle,
  BrainPuzzleKind,
  ComparePuzzle,
  MemoryPuzzle,
  OddOnePuzzle,
  SequencePuzzle,
} from '../types/game';
import { shuffleWithRng } from './prng';

function randInt(min: number, max: number, rng: () => number = Math.random): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function uniqueOptions(
  answer: number,
  candidates: number[],
  rng: () => number = Math.random
): number[] {
  const set = new Set<number>([answer]);
  for (const c of candidates) {
    if (set.size >= 4) break;
    if (c !== answer && Number.isFinite(c) && c >= 0) set.add(c);
  }
  let offset = 1;
  while (set.size < 4) {
    if (answer + offset >= 0) set.add(answer + offset);
    if (set.size < 4 && answer - offset >= 0) set.add(answer - offset);
    offset += 1;
  }
  return shuffleWithRng(Array.from(set), rng);
}

function buildSequencePuzzle(id: number, level: number, rng: () => number): SequencePuzzle {
  const patternType =
    level <= 2
      ? randInt(0, 1, rng)
      : level <= 5
      ? randInt(0, 3, rng)
      : level <= 9
      ? randInt(0, 4, rng)
      : randInt(0, 6, rng);

  let seq: number[] = [];
  let hint = 'اكتشف النمط وكمل الرقم الناقص';

  if (patternType === 0) {
    // Arithmetic progression
    const start = randInt(2, 12 + level * 2, rng);
    const step = randInt(2, 5 + Math.min(9, level), rng);
    seq = [0, 1, 2, 3, 4].map((i) => start + i * step);
    hint = 'كل رقم بيزيد بمقدار ثابت';
  } else if (patternType === 1) {
    // Geometric / doubling or tripling
    const mult = level >= 4 && rng() > 0.55 ? 3 : 2;
    const start = randInt(1, 5, rng);
    seq = [start];
    for (let i = 1; i < 5; i += 1) seq.push(seq[i - 1] * mult);
    hint = 'فكّر في الضرب مش الجمع';
  } else if (patternType === 2) {
    // Growing step (+1, +2, +3, +4...)
    const start = randInt(1, 10, rng);
    const baseStep = randInt(1, 3, rng);
    seq = [start];
    for (let i = 1; i < 5; i += 1) seq.push(seq[i - 1] + baseStep + i - 1);
    hint = 'الفرق بين الأرقام بيزيد خطوة بخطوة';
  } else if (patternType === 3) {
    // Fibonacci-like (each = sum of previous two)
    const a = randInt(1, 5, rng);
    const b = randInt(a + 1, a + 6, rng);
    seq = [a, b];
    for (let i = 2; i < 5; i += 1) seq.push(seq[i - 1] + seq[i - 2]);
    hint = 'اجمع آخر رقمين عشان تجيب اللي بعده';
  } else if (patternType === 4) {
    // Perfect squares + offset
    const offset = randInt(0, 4, rng);
    const k = randInt(1, 4, rng);
    seq = [0, 1, 2, 3, 4].map((i) => (k + i) * (k + i) + offset);
    hint = 'الأرقام لها علاقة بالمربعات';
  } else if (patternType === 5) {
    // Double + constant (×2 + k)
    const k = randInt(1, 3, rng);
    const start = randInt(1, 4, rng);
    seq = [start];
    for (let i = 1; i < 5; i += 1) seq.push(seq[i - 1] * 2 + k);
    hint = 'اضرب في 2 وبعدين زوّد رقم ثابت';
  } else {
    // Alternating step (+a, -b, +a, -b)
    const a = randInt(5, 11, rng);
    const b = randInt(2, 4, rng);
    const start = randInt(4, 15, rng);
    seq = [start];
    for (let i = 1; i < 5; i += 1) {
      seq.push(i % 2 === 1 ? seq[i - 1] + a : seq[i - 1] - b);
    }
    hint = 'نمط متبادل: زيادة ثم نقصان!';
  }

  const answer = seq[4];
  const displaySeq: Array<number | null> = [...seq.slice(0, 4), null];
  const options = uniqueOptions(
    answer,
    [
      answer + randInt(1, 4, rng),
      answer - randInt(1, 4, rng),
      answer + randInt(5, 10, rng),
      answer + (seq[3] - seq[2]) * 2,
      Math.max(1, answer - (seq[3] - seq[2])),
    ],
    rng
  );

  return {
    id,
    kind: 'SEQUENCE',
    prompt: 'ما الرقم المفقود؟',
    hint,
    sequence: displaySeq,
    options,
    answer,
    paceMs: Math.max(6500, 11500 - level * 380),
  };
}

function makeSimpleExpr(
  targetDifficulty: number,
  rng: () => number
): { text: string; value: number } {
  const mode = targetDifficulty <= 2 ? randInt(0, 2, rng) : randInt(0, 3, rng);
  if (mode === 0) {
    const a = randInt(4, 15 + targetDifficulty * 2, rng);
    const b = randInt(3, 12 + targetDifficulty * 2, rng);
    return { text: `${a} + ${b}`, value: a + b };
  }
  if (mode === 1) {
    const a = randInt(12, 26 + targetDifficulty * 3, rng);
    const b = randInt(3, Math.min(a - 2, 15 + targetDifficulty), rng);
    return { text: `${a} - ${b}`, value: a - b };
  }
  if (mode === 2) {
    const a = randInt(2, 6 + Math.min(5, Math.floor(targetDifficulty / 2)), rng);
    const b = randInt(2, 8, rng);
    return { text: `${a} × ${b}`, value: a * b };
  }
  // Compound expression
  const a = randInt(2, 6, rng);
  const b = randInt(2, 6, rng);
  const c = randInt(1, 9, rng);
  if (rng() > 0.5) {
    return { text: `${a} × ${b} + ${c}`, value: a * b + c };
  }
  return { text: `${a * b + c} - ${c}`, value: a * b };
}

function buildComparePuzzle(id: number, level: number, rng: () => number): ComparePuzzle {
  const wantEqual = rng() < 0.2;
  const left = makeSimpleExpr(level, rng);
  let right = makeSimpleExpr(level, rng);

  if (wantEqual) {
    // Construct a genuinely different expression with the exact same value
    const split = randInt(2, Math.max(2, left.value - 2), rng);
    if (left.value > 4) {
      right = { text: `${split} + ${left.value - split}`, value: left.value };
    }
  } else if (right.value === left.value) {
    const bump = rng() > 0.5 ? 2 : -1;
    const alt = Math.max(1, right.value + bump);
    const split = Math.max(1, Math.floor(alt / 2));
    right = { text: `${split} + ${alt - split}`, value: alt };
  } else {
    // Keep values reasonably close so it's a real brain test!
    for (let i = 0; i < 6 && Math.abs(left.value - right.value) > 12; i += 1) {
      right = makeSimpleExpr(level, rng);
    }
  }

  const answer: ComparePuzzle['answer'] =
    left.value > right.value ? 'left' : right.value > left.value ? 'right' : 'equal';

  return {
    id,
    kind: 'COMPARE',
    prompt: 'أيهما أكبر؟',
    leftExpr: left.text,
    rightExpr: right.text,
    answer,
    paceMs: Math.max(5200, 9500 - level * 320),
  };
}

function buildOddOnePuzzle(id: number, level: number, rng: () => number): OddOnePuzzle {
  const gridCols: 3 | 4 | 5 = level >= 10 ? 5 : level >= 4 ? 4 : 3;
  const total = gridCols * gridCols;
  const oddIdx = randInt(0, total - 1, rng);

  const subType = randInt(0, 3, rng);
  let cells: OddOnePuzzle['cells'] = [];
  let ruleLabel = 'اختار العنصر المختلف';

  if (subType === 0) {
    // Only odd OR only even number
    const oddIsOddNumber = rng() > 0.5;
    ruleLabel = 'اكتشف الرقم المخالف للقاعدة (زوجي / فردي)';
    cells = Array.from({ length: total }, (_, idx) => {
      const base = randInt(2, 20 + level * 2, rng) * 2;
      const isOdd = idx === oddIdx;
      const val = isOdd
        ? oddIsOddNumber
          ? base + 1
          : base
        : oddIsOddNumber
        ? base
        : base + 1;
      return { value: String(val), isOdd };
    });
  } else if (subType === 1) {
    // Visual lookalike Arabic letters / digits (e.g., ص vs ض, 6 vs 9, ح vs خ, د vs ذ)
    const pairs: Array<[string, string]> = [
      ['ص', 'ض'],
      ['ح', 'خ'],
      ['د', 'ذ'],
      ['ع', 'غ'],
      ['س', 'ش'],
      ['ط', 'ظ'],
      ['ر', 'ز'],
    ];
    const [common, odd] = pairs[randInt(0, pairs.length - 1, rng)];
    ruleLabel = 'قوة الملاحظة: اكتشف الحرف المختلف!';
    cells = Array.from({ length: total }, (_, idx) => ({
      value: idx === oddIdx ? odd : common,
      isOdd: idx === oddIdx,
    }));
  } else if (subType === 2) {
    // Multiple of 5 vs non-multiple
    ruleLabel = 'كل الأرقام تقبل القسمة على 5 ما عدا واحد!';
    cells = Array.from({ length: total }, (_, idx) => {
      const isOdd = idx === oddIdx;
      const val = isOdd ? randInt(2, 12, rng) * 5 + randInt(1, 3, rng) : randInt(2, 15, rng) * 5;
      return { value: String(val), isOdd };
    });
  } else {
    // Lookalike math symbols / digits
    const pairs: Array<[string, string]> = [
      ['8', 'B'],
      ['O', '0'],
      ['6', '9'],
      ['3', '8'],
      ['5', 'S'],
      ['+', '×'],
    ];
    const [common, odd] = pairs[randInt(0, pairs.length - 1, rng)];
    ruleLabel = 'اكتشف الرمز الشاذ بسرعة!';
    cells = Array.from({ length: total }, (_, idx) => ({
      value: idx === oddIdx ? odd : common,
      isOdd: idx === oddIdx,
    }));
  }

  return {
    id,
    kind: 'ODD_ONE',
    prompt: 'طلّع المختلف!',
    ruleLabel,
    cells,
    gridCols,
    paceMs: Math.max(5200, 9200 - level * 300),
  };
}

function buildMemoryPuzzle(id: number, level: number, rng: () => number): MemoryPuzzle {
  const gridSize: 3 | 4 = level >= 7 ? 4 : 3;
  const total = gridSize * gridSize;
  const maxLen = level >= 12 ? 7 : gridSize === 4 ? 6 : 5;
  const seqLength = Math.min(maxLen, 3 + Math.floor(level / 2));

  const indices = shuffleWithRng(
    Array.from({ length: total }, (_, i) => i),
    rng
  ).slice(0, seqLength);

  return {
    id,
    kind: 'MEMORY',
    prompt: `احفظ ترتيب الـ ${seqLength} مربعات!`,
    gridSize,
    sequenceIndices: indices,
    flashMs: Math.max(1500, 2350 - level * 85),
    paceMs: Math.max(7000, 12000 - level * 250),
  };
}

export function generateBrainPuzzle(
  id: number,
  level: number,
  previousKind: BrainPuzzleKind | null,
  rng: () => number = Math.random
): BrainPuzzle {
  const allKinds: BrainPuzzleKind[] = ['SEQUENCE', 'COMPARE', 'ODD_ONE', 'MEMORY'];
  const candidates = previousKind ? allKinds.filter((k) => k !== previousKind) : allKinds;
  const kind = candidates[Math.floor(rng() * candidates.length)];

  switch (kind) {
    case 'SEQUENCE':
      return buildSequencePuzzle(id, level, rng);
    case 'COMPARE':
      return buildComparePuzzle(id, level, rng);
    case 'ODD_ONE':
      return buildOddOnePuzzle(id, level, rng);
    case 'MEMORY':
      return buildMemoryPuzzle(id, level, rng);
  }
}

export function evaluateBrainResult(score: number, levelReached: number): {
  title: string;
  funnyLine: string;
  badgeColor: string;
  badgeText: string;
} {
  if (levelReached >= 20 || score >= 450) {
    return {
      title: 'أسطورة المجرة',
      funnyLine: 'أنت عديت حدود العقل البشري.. محتاجين نفحصك في مختبر!',
      badgeColor: '#7C3AED',
      badgeText: '#FFFFFF',
    };
  }
  if (levelReached >= 12 || score >= 280) {
    return {
      title: 'مخ كمبيوتر كمّي',
      funnyLine: 'أنت مش محتاج آلة حاسبة ولا ذاكرة.. إيه الجمال ده!',
      badgeColor: '#0EA5E9',
      badgeText: '#FFFFFF',
    };
  }
  if (levelReached >= 8 || score >= 170) {
    return {
      title: 'دكتور منطق',
      funnyLine: 'الأنماط والأرقام ماشية تحت أمرك.. جولة كمان وتكسر الرقم!',
      badgeColor: '#16A34A',
      badgeText: '#FFFFFF',
    };
  }
  if (levelReached >= 5 || score >= 90) {
    return {
      title: 'تركيزك شغال',
      funnyLine: 'أداء جامد جدًا! شوية تركيز في الذاكرة وهتوصل للـ 10.',
      badgeColor: '#FACC15',
      badgeText: '#111318',
    };
  }
  return {
    title: 'المخ لسه بيسخن',
    funnyLine: 'خد نفس عميق وكوباية قهوة، وارجع فك الشيفرة!',
    badgeColor: '#FB2C5A',
    badgeText: '#FFFFFF',
  };
}
