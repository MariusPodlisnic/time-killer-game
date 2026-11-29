import type { ReactNode } from 'react';

interface SanctuaryPanelProps {
  children: ReactNode;
  className?: string;
}

/**
 * Tactile Sumi-Ink & Washi woodblock printmaker panel with clean brass corner registration marks.
 */
export function SanctuaryPanel({ children, className = '' }: SanctuaryPanelProps) {
  return (
    <div className={`sanctuary-panel rounded-xl ${className}`}>
      {/* 4 Crisp Printmaker Brass Registration Brackets */}
      <svg
        className="pointer-events-none absolute top-2 left-2 h-3.5 w-3.5 text-[#d9a441]/80"
        viewBox="0 0 14 14"
        fill="none"
      >
        <path d="M1 10V1H10" stroke="currentColor" strokeWidth="1.6" />
        <rect x="4" y="4" width="2.2" height="2.2" fill="#e04f3e" />
      </svg>
      <svg
        className="pointer-events-none absolute top-2 right-2 h-3.5 w-3.5 -scale-x-100 text-[#d9a441]/80"
        viewBox="0 0 14 14"
        fill="none"
      >
        <path d="M1 10V1H10" stroke="currentColor" strokeWidth="1.6" />
        <rect x="4" y="4" width="2.2" height="2.2" fill="#e04f3e" />
      </svg>
      <svg
        className="pointer-events-none absolute bottom-2 left-2 h-3.5 w-3.5 -scale-y-100 text-[#d9a441]/80"
        viewBox="0 0 14 14"
        fill="none"
      >
        <path d="M1 10V1H10" stroke="currentColor" strokeWidth="1.6" />
        <rect x="4" y="4" width="2.2" height="2.2" fill="#e04f3e" />
      </svg>
      <svg
        className="pointer-events-none absolute right-2 bottom-2 h-3.5 w-3.5 -scale-100 text-[#d9a441]/80"
        viewBox="0 0 14 14"
        fill="none"
      >
        <path d="M1 10V1H10" stroke="currentColor" strokeWidth="1.6" />
        <rect x="4" y="4" width="2.2" height="2.2" fill="#e04f3e" />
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
      className={`hanko-seal grid shrink-0 place-items-center rounded-[5px] ${className}`}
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

/** Architectural double-brass editorial rule with vermilion knot centerpiece */
export function OrnamentalDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#d9a441]/45 to-[#d9a441]/80" />
      <div className="h-2 w-2 rotate-45 border border-[#f2d594]/80 bg-[#e04f3e]" />
      <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#d9a441]/45 to-[#d9a441]/80" />
    </div>
  );
}

/** Tactile brass-and-ink Essence ledger tile */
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
        <path d="M8 1.5L13.5 8L8 14.5L2.5 8L8 1.5Z" fill="#d9a441" stroke="#fff6e0" strokeWidth="1.1" />
        <path d="M8 4.2L10.6 8L8 11.8L5.4 8L8 4.2Z" fill="#fffaf0" />
      </svg>
      <span className="font-mono text-xs font-extrabold tracking-tight text-[#f3ece0]">
        {Math.floor(essence).toLocaleString()}
      </span>
      {onClick && (
        <span className="ml-0.5 rounded-[4px] border border-[#e04f3e]/60 bg-[#e04f3e]/25 px-1.5 py-0.5 text-[8.5px] font-black tracking-wider text-[#ffdad4]">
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
        className="btn-lacquer flex items-center gap-1.5 rounded-lg px-2.5 py-1.5"
      >
        {inner}
      </button>
    );
  }

  return (
    <div className="btn-lacquer flex items-center gap-1.5 rounded-lg px-2.5 py-1">
      {inner}
    </div>
  );
}
