import { ColorDef } from '../types/game';

interface ColorShapeProps {
  shape: ColorDef['shape'];
  className?: string;
}

/** Crisp geometric marker paired with each color for color-blind accessibility */
export function ColorShape({ shape, className = 'w-4 h-4' }: ColorShapeProps) {
  switch (shape) {
    case 'circle':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
        </svg>
      );
    case 'square':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="2.5" />
        </svg>
      );
    case 'triangle':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 3.5L21 19.5H3L12 3.5Z" />
        </svg>
      );
    case 'diamond':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2.5L21.5 12L12 21.5L2.5 12L12 2.5Z" />
        </svg>
      );
    case 'pentagon':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2.5L21 9.2L17.6 19.8H6.4L3 9.2L12 2.5Z" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2.5L14.9 8.4L21.4 9.3L16.7 13.9L17.8 20.4L12 17.3L6.2 20.4L7.3 13.9L2.6 9.3L9.1 8.4L12 2.5Z" />
        </svg>
      );
  }
}
