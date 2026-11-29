import type { SpiritId } from '../core/types';
import { SPIRIT_REGISTRY } from '../data/spirits';

interface SpiritEmblemProps {
  spiritId: SpiritId;
  size?: number;
}

/**
 * Handcrafted geometric Spirit Animal SVG crest for hero selection cards,
 * main menu badges, and HUD emblems.
 */
export function SpiritEmblem({ spiritId, size = 38 }: SpiritEmblemProps) {
  const sp = SPIRIT_REGISTRY[spiritId];
  const p = sp.hexPrimary;
  const s = sp.hexSecondary;

  return (
    <div
      style={{
        width: size,
        height: size,
        borderColor: `${p}88`,
        background: `radial-gradient(circle at 35% 30%, ${p}28, #16131c 78%)`,
        boxShadow: `inset 0 1px 0 rgba(243, 236, 224, 0.14)`,
      }}
      className="grid shrink-0 place-items-center rounded-lg border"
    >
      <svg
        width={Math.round(size * 0.72)}
        height={Math.round(size * 0.72)}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {spiritId === 'kori' && (
          <>
            {/* Aurora Fox: twin sharp kitsune ears + sculpted face + crescent forehead */}
            <path d="M6 5L13 11L9 16L6 5Z" fill={p} stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M26 5L19 11L23 16L26 5Z" fill={p} stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M8.5 8.5L12 11.5L10 14L8.5 8.5Z" fill={s} />
            <path d="M23.5 8.5L20 11.5L22 14L23.5 8.5Z" fill={s} />
            <path d="M8 14L16 10L24 14L21 22L16 27L11 22L8 14Z" fill="#f8fafc" stroke={p} strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M16 12.5L17.4 14.5L16 16L14.6 14.5L16 12.5Z" fill={p} />
            <circle cx="12.5" cy="18.2" r="1.4" fill="#0f172a" />
            <circle cx="19.5" cy="18.2" r="1.4" fill="#0f172a" />
            <circle cx="16" cy="24.5" r="1.4" fill="#0f172a" />
          </>
        )}

        {spiritId === 'mizu' && (
          <>
            {/* Celestial Koi: graceful curved yin-yang swim silhouette + fan tail */}
            <path d="M22 23C25 26 27 28 24 29C20 29 19 26 19 23Z" fill={s} />
            <path d="M19 23C16 26 14 28 17 29C21 29 22 26 22 23Z" fill={p} />
            <path d="M10 12C6 13 5 17 9 19" stroke={p} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M22 12C26 13 27 17 23 19" stroke={p} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M16 5C21 8 22 15 19 23C14 21 11 16 12 10C12.6 7.5 14 6 16 5Z" fill="#f8fafc" stroke={p} strokeWidth="1.4" />
            <circle cx="16.5" cy="12" r="2.6" fill={s} />
            <path d="M13 6.5C10 5 8 7 7 9" stroke="#fde68a" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M19 6.5C22 5 24 7 25 9" stroke="#fde68a" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="14.5" cy="8.5" r="1.1" fill="#0f172a" />
            <circle cx="17.8" cy="8.5" r="1.1" fill="#0f172a" />
          </>
        )}

        {spiritId === 'volt' && (
          <>
            {/* Abyssal Manta: sweeping electric diamond wings + horn fins + plasma core */}
            <path d="M16 23V30" stroke={p} strokeWidth="1.8" strokeLinecap="round" />
            <path d="M16 7L29 16L21 21L16 25L11 21L3 16L16 7Z" fill="#0f172a" stroke={p} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M16 9L22 15L16 22L10 15L16 9Z" fill="#f8fafc" />
            <path d="M12 8L10 4L14 7" stroke={p} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M20 8L22 4L18 7" stroke={p} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="16" cy="5.5" r="1.7" fill="#ffffff" />
            <path d="M16 12.5L18.5 15.5L16 18.5L13.5 15.5L16 12.5Z" fill={s} />
          </>
        )}

        {spiritId === 'noctis' && (
          <>
            {/* Astral Owl: horned ear tufts + crescent wings + glowing golden eyes */}
            <path d="M4 17C6 11 10 10 12 13L10 23C6 22 4 20 4 17Z" fill={p} opacity="0.85" />
            <path d="M28 17C26 11 22 10 20 13L22 23C26 22 28 20 28 17Z" fill={p} opacity="0.85" />
            <path d="M9 6L13 11H19L23 6L21 15C21 22 18.8 26 16 27C13.2 26 11 22 11 15L9 6Z" fill="#f8fafc" stroke={p} strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="13.2" cy="14.5" r="2.2" fill="#0f172a" />
            <circle cx="18.8" cy="14.5" r="2.2" fill="#0f172a" />
            <circle cx="13.2" cy="14.5" r="1.3" fill={s} />
            <circle cx="18.8" cy="14.5" r="1.3" fill={s} />
            <path d="M16 16.5L17.6 19H14.4L16 16.5Z" fill="#fbbf24" />
          </>
        )}

        {spiritId === 'sylva' && (
          <>
            {/* Blossom Stag: branching golden antlers + sakura blossoms + noble head */}
            <path d="M12 14L8 9L5 5M8 9L11 6M8 9L4 10" stroke="#fde68a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M20 14L24 9L27 5M24 9L21 6M24 9L28 10" stroke="#fde68a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="5.5" cy="5.5" r="2" fill={s} />
            <circle cx="26.5" cy="5.5" r="2" fill={s} />
            <path d="M11 14L16 12L21 14L19 23L16 27L13 23L11 14Z" fill="#f8fafc" stroke={p} strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="16" cy="14.5" r="2" fill={s} />
            <circle cx="13.5" cy="18.5" r="1.2" fill="#065f46" />
            <circle cx="18.5" cy="18.5" r="1.2" fill="#065f46" />
          </>
        )}

        {spiritId === 'aurelia' && (
          <>
            {/* Eclipse Phoenix: solar halo + sweeping flame wings + crown crest */}
            <circle cx="16" cy="16" r="11" stroke={p} strokeWidth="1.2" opacity="0.55" />
            <path d="M16 4L14 10H18L16 4Z" fill="#fef08a" />
            <path d="M3 13C7 10 11 12 13 15L11 22C7 20 4 17 3 13Z" fill={s} stroke={p} strokeWidth="1.1" />
            <path d="M29 13C25 10 21 12 19 15L21 22C25 20 28 17 29 13Z" fill={s} stroke={p} strokeWidth="1.1" />
            <path d="M16 9L20 16L16 27L12 16L16 9Z" fill="#f8fafc" stroke={p} strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="16" cy="16.5" r="2.4" fill="#3b0764" stroke="#fde047" strokeWidth="1.2" />
          </>
        )}
      </svg>
    </div>
  );
}
