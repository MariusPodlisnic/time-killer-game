import type { ReactNode } from 'react';

interface SanctuaryPanelProps {
  children: ReactNode;
  className?: string;
}

/**
 * Signature handcrafted Celestial Lacquer panel framed with 4 delicate
 * antique-gold corner filigree brackets.
 */
export function SanctuaryPanel({ children, className = '' }: SanctuaryPanelProps) {
  return (
    <div className={`sanctuary-panel rounded-[22px] ${className}`}>
      {/* 4 Gilded Corner Filigrees */}
      <svg
        className="pointer-events-none absolute top-1.5 left-1.5 h-4 w-4 text-[#e5bf6b]/70"
        viewBox="0 0 18 18"
        fill="none"
      >
        <path d="M1 12V3C1 1.9 1.9 1 3 1H12" stroke="currentColor" strokeWidth="1.4" />
        <path d="M4.5 4.5L6.5 2.5L8.5 4.5L6.5 6.5Z" fill="currentColor" opacity="0.65" />
      </svg>
      <svg
        className="pointer-events-none absolute top-1.5 right-1.5 h-4 w-4 -scale-x-100 text-[#e5bf6b]/70"
        viewBox="0 0 18 18"
        fill="none"
      >
        <path d="M1 12V3C1 1.9 1.9 1 3 1H12" stroke="currentColor" strokeWidth="1.4" />
        <path d="M4.5 4.5L6.5 2.5L8.5 4.5L6.5 6.5Z" fill="currentColor" opacity="0.65" />
      </svg>
      <svg
        className="pointer-events-none absolute bottom-1.5 left-1.5 h-4 w-4 -scale-y-100 text-[#e5bf6b]/70"
        viewBox="0 0 18 18"
        fill="none"
      >
        <path d="M1 12V3C1 1.9 1.9 1 3 1H12" stroke="currentColor" strokeWidth="1.4" />
        <path d="M4.5 4.5L6.5 2.5L8.5 4.5L6.5 6.5Z" fill="currentColor" opacity="0.65" />
      </svg>
      <svg
        className="pointer-events-none absolute right-1.5 bottom-1.5 h-4 w-4 -scale-100 text-[#e5bf6b]/70"
        viewBox="0 0 18 18"
        fill="none"
      >
        <path d="M1 12V3C1 1.9 1.9 1 3 1H12" stroke="currentColor" strokeWidth="1.4" />
        <path d="M4.5 4.5L6.5 2.5L8.5 4.5L6.5 6.5Z" fill="currentColor" opacity="0.65" />
      </svg>
      {children}
    </div>
  );
}

/** Tapering antique-gold hairline divider with a tiny 4-point celestial star */
export function OrnamentalDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#d4a853]/45 to-[#f7df9c]/70" />
      <svg width="10" height="10" viewBox="0 0 12 12" fill="none" className="shrink-0 text-[#f7df9c]">
        <path d="M6 0L7.5 4.5L12 6L7.5 7.5L6 12L4.5 7.5L0 6L4.5 4.5L6 0Z" fill="currentColor" />
      </svg>
      <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#d4a853]/45 to-[#f7df9c]/70" />
    </div>
  );
}

/** Sculpted Essence currency counter with custom geometric diamond glyph */
export function EssenceBadge({
  essence,
  passActive,
  onClick,
}: {
  essence: number;
  passActive?: boolean;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" className="shrink-0">
        <path d="M8 1L13.5 8L8 15L2.5 8L8 1Z" fill="#f7df9c" stroke="#d4a853" strokeWidth="1.2" />
        <path d="M8 3.5L10.8 8L8 12.5L5.2 8L8 3.5Z" fill="#fffbeb" />
      </svg>
      <span className="font-mono text-xs font-extrabold tracking-tight text-[#fbe8b6]">
        {Math.floor(essence).toLocaleString()}
      </span>
      {onClick && (
        <span className="ml-0.5 rounded-md border border-[#d4a853]/50 bg-[#d4a853]/20 px-1.5 py-0.5 text-[8.5px] font-black tracking-wider text-[#fbe8b6]">
          {passActive ? 'PASS' : '+'}
        </span>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="btn-lacquer flex items-center gap-1.5 rounded-full px-3 py-1.5 transition active:scale-95"
      >
        {inner}
      </button>
    );
  }

  return (
    <div className="btn-lacquer flex items-center gap-1.5 rounded-full px-3 py-1">
      {inner}
    </div>
  );
}
