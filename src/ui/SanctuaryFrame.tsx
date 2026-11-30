import type { ReactNode } from 'react';
import { EssenceIcon } from './CraftIcons';

interface SanctuaryPanelProps {
  children: ReactNode;
  className?: string;
}

/**
 * Handcrafted Warm Washi Parchment Folio framed by dark cedar ink rules
 * and subtle vermilion corner registration marks.
 */
export function SanctuaryPanel({ children, className = '' }: SanctuaryPanelProps) {
  return (
    <div className={`washi-scroll rounded-lg ${className}`}>
      {/* 4 Woodblock Registration Corner Marks */}
      <svg
        className="pointer-events-none absolute top-2 left-2 h-3.5 w-3.5 text-[#261e29]/65"
        viewBox="0 0 14 14"
        fill="none"
      >
        <path d="M1 10V1H10" stroke="currentColor" strokeWidth="1.6" />
        <rect x="3.5" y="3.5" width="2.5" height="2.5" fill="#cf3a2b" />
      </svg>
      <svg
        className="pointer-events-none absolute top-2 right-2 h-3.5 w-3.5 -scale-x-100 text-[#261e29]/65"
        viewBox="0 0 14 14"
        fill="none"
      >
        <path d="M1 10V1H10" stroke="currentColor" strokeWidth="1.6" />
        <rect x="3.5" y="3.5" width="2.5" height="2.5" fill="#cf3a2b" />
      </svg>
      <svg
        className="pointer-events-none absolute bottom-2 left-2 h-3.5 w-3.5 -scale-y-100 text-[#261e29]/65"
        viewBox="0 0 14 14"
        fill="none"
      >
        <path d="M1 10V1H10" stroke="currentColor" strokeWidth="1.6" />
        <rect x="3.5" y="3.5" width="2.5" height="2.5" fill="#cf3a2b" />
      </svg>
      <svg
        className="pointer-events-none absolute right-2 bottom-2 h-3.5 w-3.5 -scale-100 text-[#261e29]/65"
        viewBox="0 0 14 14"
        fill="none"
      >
        <path d="M1 10V1H10" stroke="currentColor" strokeWidth="1.6" />
        <rect x="3.5" y="3.5" width="2.5" height="2.5" fill="#cf3a2b" />
      </svg>
      {children}
    </div>
  );
}

/** Authentic Vermilion Hanko Seal Stamp with woven silk-knot emblem */
export function HankoSeal({ size = 26, className = '' }: { size?: number; className?: string }) {
  return (
    <div
      style={{ width: size, height: size }}
      className={`hanko-seal grid shrink-0 place-items-center rounded-[4px] ${className}`}
      aria-hidden="true"
    >
      <svg width={Math.round(size * 0.64)} height={Math.round(size * 0.64)} viewBox="0 0 20 20" fill="none">
        <path
          d="M5 10C5 6.5 10 3.5 10 3.5C10 3.5 15 6.5 15 10C15 13.5 10 16.5 10 16.5C10 16.5 5 13.5 5 10Z"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path d="M3.5 10H16.5M10 3.5V16.5" stroke="currentColor" strokeWidth="1.4" opacity="0.85" />
        <circle cx="10" cy="10" r="2" fill="currentColor" />
      </svg>
    </div>
  );
}

/** Hand-drawn braided silk & ink hairline divider */
export function OrnamentalDivider({
  className = '',
  tone = 'ink',
}: {
  className?: string;
  tone?: 'ink' | 'light';
}) {
  const lineCol =
    tone === 'light'
      ? 'via-[#ebd08c]/55 to-[#ebd08c]/85'
      : 'via-[#261e29]/25 to-[#261e29]/55';
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className={`h-[1px] flex-1 bg-gradient-to-r from-transparent ${lineCol}`} />
      <div className="h-2 w-2 rotate-45 border border-[#261e29]/45 bg-[#cf3a2b]" />
      <div className={`h-[1px] flex-1 bg-gradient-to-l from-transparent ${lineCol}`} />
    </div>
  );
}

/** Essence ledger plaque — adapts cleanly to dark cedar HUD or warm washi scrolls */
export function EssenceBadge({
  essence,
  passActive,
  onClick,
  surface = 'washi',
}: {
  essence: number;
  passActive?: boolean;
  onClick?: () => void;
  surface?: 'cedar' | 'washi';
}) {
  const isCedar = surface === 'cedar';
  const baseClass = isCedar
    ? 'cedar-plaque flex items-center gap-1.5 rounded-lg px-2.5 py-1.5'
    : 'washi-card flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[#1c161f]';

  const inner = (
    <>
      <EssenceIcon size={14} className={isCedar ? 'text-[#261e29]' : 'text-[#261e29]'} />
      <span
        className={`font-mono text-xs font-extrabold tracking-tight ${
          isCedar ? 'text-[#f4ead6]' : 'text-[#1c161f]'
        }`}
      >
        {Math.floor(essence).toLocaleString()}
      </span>
      {onClick && (
        <span className="hanko-seal ml-0.5 rounded-[3px] px-1.5 py-0.5 text-[8px] font-black tracking-wider uppercase">
          {passActive ? 'PASS' : '+'}
        </span>
      )}
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={baseClass}>
        {inner}
      </button>
    );
  }

  return <div className={baseClass}>{inner}</div>;
}
