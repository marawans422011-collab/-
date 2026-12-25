import { HelpCircle, Palette, Trophy, Volume2, VolumeX } from 'lucide-react';
import { THEME_LABELS, ThemeId } from '../types/game';

interface HeaderProps {
  soundEnabled: boolean;
  theme: ThemeId;
  onCycleTheme: () => void;
  onToggleSound: () => void;
  onOpenRules: () => void;
  onOpenRecords: () => void;
  onGoHome: () => void;
  showHomeLink: boolean;
  rankLevel?: number;
}

export function Header({
  soundEnabled,
  theme,
  onCycleTheme,
  onToggleSound,
  onOpenRules,
  onOpenRecords,
  onGoHome,
  showHomeLink,
  rankLevel,
}: HeaderProps) {
  return (
    <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-2 flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={onGoHome}
        className="font-display font-black text-base sm:text-xl tracking-tight text-[var(--text-main)] whitespace-nowrap shrink-0 flex items-center gap-2 hover:opacity-85 transition-opacity"
        aria-label="العودة للشاشة الرئيسية"
      >
        <span className="inline-flex items-center gap-0.5 shrink-0" aria-hidden="true">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#FB2C5A]" />
          <span className="w-2.5 h-2.5 rounded-sm bg-[#0EA5E9]" />
          <span className="w-2.5 h-2.5 rounded-sm bg-[#FACC15]" />
        </span>
        <span>مخك بيضحك عليك</span>
      </button>

      <nav className="flex items-center gap-1.5 sm:gap-2 shrink-0" aria-label="أدوات اللعبة">
        {showHomeLink && (
          <button
            type="button"
            onClick={onGoHome}
            className="hidden sm:inline-flex items-center text-sm font-bold text-[var(--text-muted)] hover:text-[var(--text-main)] px-2 py-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            الرئيسية
          </button>
        )}

        <button
          type="button"
          onClick={onCycleTheme}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ink)] text-xs font-bold text-[var(--text-main)] hover:border-[var(--accent-secondary)] transition-colors whitespace-nowrap shrink-0 h-9"
          aria-label={`تغيير الشكل (${THEME_LABELS[theme]})`}
          title={`الشكل الحالي: ${THEME_LABELS[theme]}`}
        >
          <Palette className="w-4 h-4 text-[var(--accent-secondary)] shrink-0" />
          <span className="hidden md:inline">{THEME_LABELS[theme]}</span>
        </button>

        <button
          type="button"
          onClick={onOpenRecords}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ink)] text-xs sm:text-sm font-bold text-[var(--text-main)] hover:border-[var(--accent-secondary)] transition-colors whitespace-nowrap shrink-0 h-9"
          aria-label="الأرقام والأوسمة"
        >
          <Trophy className="w-4 h-4 text-[#FACC15] shrink-0" />
          <span className="hidden sm:inline">سجلك</span>
          {rankLevel && rankLevel > 0 ? (
            <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded-md bg-[var(--accent-secondary)] text-[var(--accent-secondary-text)] text-[10px] font-display font-black tabular-nums leading-none">
              ر{rankLevel}
            </span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={onOpenRules}
          className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-ink)] text-[var(--text-main)] hover:border-[var(--accent-secondary)] transition-colors shrink-0"
          aria-label="طريقة اللعب"
          title="طريقة اللعب"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors shrink-0 ${
            soundEnabled
              ? 'bg-[var(--accent-secondary)] border-[var(--accent-secondary)] text-[var(--accent-secondary-text)]'
              : 'bg-[var(--bg-surface)] border-[var(--border-ink)] text-[var(--text-muted)]'
          }`}
          aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
          title={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      </nav>
    </header>
  );
}
