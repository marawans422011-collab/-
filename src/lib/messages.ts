import { DIFFICULTIES, RoundSummary } from '../types/game';

interface EvaluationTier {
  minScore: number;
  title: string;
  lines: string[];
  badgeColor: string;
  badgeText: string;
}

const TIERS: EvaluationTier[] = [
  {
    minScore: 275,
    title: 'أسطورة التركيز',
    lines: [
      'أنت عبقري! مخك بيضحك على اللعبة نفسها.',
      'ده مستوى خارق.. أكيد شربت ٤ قهوة قبل الجولة.',
      'اللعبة بتعتذر لك وبتطلب هدنة!',
    ],
    badgeColor: '#16A34A',
    badgeText: '#FFFFFF',
  },
  {
    minScore: 205,
    title: 'وحش السرعة',
    lines: [
      'إيه السرعة دي؟ أنت مش طبيعي!',
      'تركيزك نار.. صعب حد من صحابك يكسر الرقم ده.',
      'مخك شغال بوضع التوربو النهاردة!',
    ],
    badgeColor: '#2563EB',
    badgeText: '#FFFFFF',
  },
  {
    minScore: 145,
    title: 'عاش يا بطل',
    lines: [
      'أداء جامد جدًا! بس لسه تقدر تجيب أكتر.',
      'عينك أسرع من خدع اللعبة.. جولة كمان وهتكسر الدنيا!',
      'قربت من مستوى الأساطير، شد حيلك!',
    ],
    badgeColor: '#7C3AED',
    badgeText: '#FFFFFF',
  },
  {
    minScore: 95,
    title: 'شغال ومصحصح',
    lines: [
      'حلوة والله! بس مفاجآت الألوان سرقت منك كام نقطة.',
      'مخك فايق نص فايق.. كمان محاولة وهتطير!',
      'بداية جامدة.. ركز في الخدع وهتعدي الـ ٢٠٠.',
    ],
    badgeColor: '#FACC15',
    badgeText: '#111318',
  },
  {
    minScore: 45,
    title: 'الألوان ضحكت عليك',
    lines: [
      'نص نايم نص صاحي.. اشرب شاي وارجع تاني!',
      'مخك بيحاول بس اللون الأحمر طلع أذكى منك.',
      'مقلق شوية في الجولة المفاجئة.. عيدها ووريهم!',
    ],
    badgeColor: '#FB923C',
    badgeText: '#111318',
  },
  {
    minScore: 0,
    title: 'إعادة تشغيل عاجلة',
    lines: [
      'مخك محتاج إعادة تشغيل فورًا!',
      'البنج عندك ٩٩٩.. حاول تاني بسرعة!',
      'لا تقلق، حتى الكمبيوتر كان هيتلخبط.. تقريبًا.',
    ],
    badgeColor: '#E11D48',
    badgeText: '#FFFFFF',
  },
];

export function evaluateResult(summary: RoundSummary): {
  title: string;
  funnyLine: string;
  badgeColor: string;
  badgeText: string;
} {
  const tier = TIERS.find((t) => summary.score >= t.minScore) ?? TIERS[TIERS.length - 1];
  // Deterministic-feeling variety using score + correctCount + wrongCount
  const idx = (summary.score + summary.correctCount * 3 + summary.wrongCount) % tier.lines.length;
  return {
    title: tier.title,
    funnyLine: tier.lines[idx],
    badgeColor: tier.badgeColor,
    badgeText: tier.badgeText,
  };
}

export function getModeDisplayLabel(summary: Pick<RoundSummary, 'mode' | 'difficulty' | 'dailyNumber'>): string {
  if (summary.mode === 'daily' && summary.dailyNumber) {
    return `التحدي اليومي #${summary.dailyNumber}`;
  }
  if (summary.mode === 'survival') {
    return 'وضع الموت المفاجئ';
  }
  return `مستوى ${DIFFICULTIES[summary.difficulty].label}`;
}

export function buildShareText(
  summary: RoundSummary,
  evalTitle: string,
  playerName?: string
): string {
  const url = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
  const modeLabel = getModeDisplayLabel(summary);
  const nameLine = playerName?.trim() ? `تحدي من: ${playerName.trim()}\n` : '';

  const bars = summary.answers
    .slice(0, 14)
    .map((a) => (a.correct ? '🟩' : '🟥'))
    .join('');

  return [
    `${nameLine}لعبة «مخك بيضحك عليك» — ${modeLabel}`,
    `جبت ${summary.score} نقطة (${evalTitle})`,
    `أطول سلسلة: ${summary.bestStreak} · الدقة: ${summary.accuracy}%`,
    summary.avgReactionMs > 0
      ? `متوسط رد الفعل: ${(summary.avgReactionMs / 1000).toFixed(2)}ث`
      : null,
    bars ? bars : null,
    `تقدر تكسر رقمي؟`,
    url,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Generates a crisp 1080×1920 vertical story image (TikTok / YouTube Shorts / Instagram Stories ready)
 * directly in the browser using HTML5 Canvas — zero backend needed.
 */
export async function generateShareStoryImage(
  summary: RoundSummary,
  evalTitle: string,
  funnyLine: string,
  playerName?: string
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Continue with fallback font if font API fails
  }

  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Background paper + dot grid
  ctx.fillStyle = '#F4F3EE';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#D5D3CA';
  for (let x = 28; x < width; x += 44) {
    for (let y = 28; y < height; y += 44) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Top color accent strip
  const stripes = ['#E11D48', '#2563EB', '#16A34A', '#FACC15'];
  stripes.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(i * (width / 4), 0, width / 4, 24);
  });

  // Main neo-brutalist card
  const cx = 86;
  const cy = 220;
  const cw = width - cx * 2;
  const ch = 1360;

  ctx.fillStyle = '#111318';
  roundRect(ctx, cx + 18, cy + 18, cw, ch, 40);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#111318';
  ctx.lineWidth = 8;
  roundRect(ctx, cx, cy, cw, ch, 40);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';

  // Brand title
  ctx.fillStyle = '#111318';
  ctx.font = '900 72px Alexandria, Tajawal, sans-serif';
  ctx.fillText('مخك بيضحك عليك', width / 2, cy + 145);

  // Mode subtitle
  const modeText =
    summary.mode === 'survival'
      ? `الموت المفاجئ · ٣ أرواح · ${DIFFICULTIES[summary.difficulty].label}`
      : summary.mode === 'daily' && summary.dailyNumber
      ? `التحدي اليومي #${summary.dailyNumber}`
      : `مستوى ${DIFFICULTIES[summary.difficulty].label} · ٣٠ ثانية`;
  const finalSub = playerName?.trim() ? `${playerName.trim()} · ${modeText}` : modeText;
  ctx.fillStyle = '#525866';
  ctx.font = '700 38px Tajawal, sans-serif';
  ctx.fillText(finalSub, width / 2, cy + 225);

  // Score hero block
  ctx.fillStyle = summary.isNewRecord ? '#FACC15' : '#111318';
  roundRect(ctx, width / 2 - 280, cy + 310, 560, 320, 32);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#111318';
  ctx.stroke();

  ctx.fillStyle = summary.isNewRecord ? '#111318' : '#FFFFFF';
  ctx.font = '900 180px "IBM Plex Mono", Alexandria, sans-serif';
  ctx.fillText(String(summary.score), width / 2, cy + 505);

  ctx.font = '700 40px Tajawal, sans-serif';
  ctx.fillText(summary.isNewRecord ? 'رقم قياسي جديد!' : 'نقطة', width / 2, cy + 585);

  // Evaluation title
  ctx.fillStyle = '#E11D48';
  ctx.font = '800 58px Alexandria, Tajawal, sans-serif';
  ctx.fillText(evalTitle, width / 2, cy + 745);

  ctx.fillStyle = '#2B303A';
  ctx.font = '600 40px Tajawal, sans-serif';
  wrapText(ctx, funnyLine, width / 2, cy + 825, cw - 120, 58);

  // Divider line
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx + 80, cy + 955);
  ctx.lineTo(cx + cw - 80, cy + 955);
  ctx.stroke();

  // Stats grid (3 columns)
  const statCols = [
    { label: 'أطول سلسلة', value: String(summary.bestStreak) },
    { label: 'إجابات صحيحة', value: String(summary.correctCount) },
    { label: 'الدقة', value: `${summary.accuracy}%` },
  ];
  const colW = (cw - 120) / 3;
  statCols.forEach((col, i) => {
    const centerX = cx + 60 + colW * i + colW / 2;
    ctx.fillStyle = '#111318';
    ctx.font = '900 66px "IBM Plex Mono", Alexandria, sans-serif';
    ctx.fillText(col.value, centerX, cy + 1075);
    ctx.fillStyle = '#525866';
    ctx.font = '700 32px Tajawal, sans-serif';
    ctx.fillText(col.label, centerX, cy + 1135);
  });

  // Mini timeline bar
  const dots = summary.answers.slice(0, 20);
  if (dots.length > 0) {
    const gap = 10;
    const dotW = Math.min(34, (cw - 180 - gap * (dots.length - 1)) / dots.length);
    const totalW = dots.length * dotW + (dots.length - 1) * gap;
    let startX = (width - totalW) / 2;
    dots.forEach((a) => {
      ctx.fillStyle = a.correct ? '#16A34A' : '#E11D48';
      roundRect(ctx, startX, cy + 1210, dotW, 38, 10);
      ctx.fill();
      startX += dotW + gap;
    });
  }

  // Bottom call to action
  ctx.fillStyle = '#111318';
  ctx.font = '800 44px Alexandria, Tajawal, sans-serif';
  ctx.fillText('تقدر تكسر رقمي في ٣٠ ثانية؟', width / 2, height - 180);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function generateBrainStoryImage(
  params: {
    score: number;
    levelReached: number;
    accuracy: number;
    bestStreak: number;
  },
  evalTitle: string,
  funnyLine: string,
  playerName?: string
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Continue with fallback fonts
  }

  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0D1017';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#1E2536';
  for (let x = 28; x < width; x += 48) {
    for (let y = 28; y < height; y += 48) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const cx = 86;
  const cy = 240;
  const cw = width - cx * 2;
  const ch = 1320;
  ctx.fillStyle = '#161B26';
  ctx.strokeStyle = '#0EA5E9';
  ctx.lineWidth = 8;
  roundRect(ctx, cx, cy, cw, ch, 40);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';

  ctx.fillStyle = '#0EA5E9';
  ctx.font = '800 44px Alexandria, Tajawal, sans-serif';
  ctx.fillText('فكّر قبل الوقت · لعبة الذكاء', width / 2, cy + 125);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '900 68px Alexandria, Tajawal, sans-serif';
  ctx.fillText(
    playerName?.trim() ? playerName.trim() : 'مخك بيضحك عليك',
    width / 2,
    cy + 215
  );

  ctx.fillStyle = '#0EA5E9';
  roundRect(ctx, width / 2 - 270, cy + 310, 540, 300, 32);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 170px "IBM Plex Mono", Alexandria, sans-serif';
  ctx.fillText(String(params.score), width / 2, cy + 495);
  ctx.font = '700 40px Tajawal, sans-serif';
  ctx.fillText(`نقطة · المستوى ${params.levelReached}`, width / 2, cy + 575);

  ctx.fillStyle = '#FACC15';
  ctx.font = '800 58px Alexandria, Tajawal, sans-serif';
  ctx.fillText(evalTitle, width / 2, cy + 740);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 40px Tajawal, sans-serif';
  wrapText(ctx, funnyLine, width / 2, cy + 820, cw - 120, 58);

  const cols = [
    { label: 'المستوى', value: String(params.levelReached) },
    { label: 'الدقة', value: `${params.accuracy}%` },
    { label: 'أطول سلسلة', value: String(params.bestStreak) },
  ];
  const colW = (cw - 120) / 3;
  cols.forEach((col, i) => {
    const x = cx + 60 + colW * i + colW / 2;
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '900 68px "IBM Plex Mono", Alexandria, sans-serif';
    ctx.fillText(col.value, x, cy + 1090);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 32px Tajawal, sans-serif';
    ctx.fillText(col.label, x, cy + 1150);
  });

  ctx.fillStyle = '#FACC15';
  ctx.font = '800 44px Alexandria, Tajawal, sans-serif';
  ctx.fillText('تقدر تعدّي المستوى ده؟', width / 2, height - 180);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  startY: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let y = startY;
  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, centerX, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, centerX, y);
  }
}
