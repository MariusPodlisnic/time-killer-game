import type { MapId } from '../core/types';

interface IconProps {
  size?: number;
  className?: string;
}

/** Custom geometric SVG icon library — zero emojis, zero raw Unicode sparkles */

export function EssenceIcon({ size = 14, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" className={className} aria-hidden="true">
      <path d="M9 1.5L15 9L9 16.5L3 9L9 1.5Z" fill="#d9a441" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M9 4.5L12 9L9 13.5L6 9L9 4.5Z" fill="#fff7e2" />
    </svg>
  );
}

export function SpiritMaskIcon({ size = 18, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M4 5L9.5 9.5L12 8L14.5 9.5L20 5L18.5 14L12 20L5.5 14L4 5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8.5 12.5L10.5 13.5M15.5 12.5L13.5 13.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 10.5V12.5" stroke="#cf3a2b" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function ShrineAltarIcon({ size = 18, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M3 6.5C7 5 17 5 21 6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M5 10H19" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M7.5 6.5V20M16.5 6.5V20M12 6.5V10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M5 20H19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function ScrollArchiveIcon({ size = 18, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="4" width="12" height="16" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4 6.5H20M4 17.5H20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9.5 10H14.5M9.5 13.5H13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function GearIcon({ size = 15, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

export function PauseIcon({ size = 14, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="3.5" width="3.2" height="11" rx="0.8" fill="currentColor" />
      <rect x="10.8" y="3.5" width="3.2" height="11" rx="0.8" fill="currentColor" />
    </svg>
  );
}

export function SoundIcon({ muted, size = 14, className = '' }: IconProps & { muted: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M3.5 7.5H7L11.5 4V16L7 12.5H3.5V7.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      {muted ? (
        <path d="M14 7.5L18 12.5M18 7.5L14 12.5" stroke="#e04f3e" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <path d="M14.5 7C16 8.5 16 11.5 14.5 13M16.8 5C19 7.5 19 12.5 16.8 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function DashIcon({ size = 18, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M3 12H15M15 12L10.5 7.5M15 12L10.5 16.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16.5 7L21 12L16.5 17" stroke="#ebd08c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SilkKnotCrest({ size = 28, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M18 4C23.5 9.5 23.5 14.5 18 18C12.5 21.5 12.5 26.5 18 32"
        stroke="#d9a441"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M18 4C12.5 9.5 12.5 14.5 18 18C23.5 21.5 23.5 26.5 18 32"
        stroke="#f3ece0"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path d="M7 18C11 14 14.5 14 18 18C21.5 22 25 22 29 18" stroke="#cf3a2b" strokeWidth="2" strokeLinecap="round" />
      <circle cx="18" cy="18" r="2.6" fill="#fff7e2" stroke="#cf3a2b" strokeWidth="1.4" />
    </svg>
  );
}

/** Custom SVG Emblem for each of the 5 Realms */
export function BiomeCrestIcon({ mapId, size = 22, className = '' }: IconProps & { mapId: MapId }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {mapId === 'whispering_grove' && (
        <>
          <path d="M12 3C7 8 6 13.5 12 19C18 13.5 17 8 12 3Z" stroke="#34d399" strokeWidth="1.8" fill="#34d399" fillOpacity="0.22" />
          <path d="M12 7V21M12 13L9 10.5M12 15.5L15 13" stroke="#d1fae5" strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}
      {mapId === 'astral_nebula' && (
        <>
          <circle cx="12" cy="12" r="5" stroke="#a78bfa" strokeWidth="1.7" fill="#a78bfa" fillOpacity="0.24" />
          <ellipse cx="12" cy="12" rx="10" ry="3.8" transform="rotate(-22 12 12)" stroke="#67e8f9" strokeWidth="1.5" />
          <circle cx="18.5" cy="6.5" r="1.4" fill="#fde68a" />
        </>
      )}
      {mapId === 'sunken_sanctum' && (
        <>
          <path d="M4 15C7 11 10 11 12 14C14 17 17 17 20 13" stroke="#2dd4bf" strokeWidth="2" strokeLinecap="round" />
          <path d="M5 10C8 7 11 7 13 9.5C15 12 17.5 12 19.5 9" stroke="#67e8f9" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="12" cy="18.5" r="1.5" fill="#ccfbf1" />
        </>
      )}
      {mapId === 'sakura_shrine' && (
        <>
          <path d="M12 4C14.5 7 14.5 10 12 12C9.5 10 9.5 7 12 4Z" fill="#f9a8d4" />
          <path d="M19.5 10.5C16.5 13 13.5 13 12 12C13.5 9.5 16.5 9 19.5 10.5Z" fill="#f472b6" />
          <path d="M16.5 19.5C13.5 17.5 12 15 12 12C14.8 13 16.5 16 16.5 19.5Z" fill="#f9a8d4" />
          <path d="M7.5 19.5C7.5 16 9.2 13 12 12C12 15 10.5 17.5 7.5 19.5Z" fill="#f472b6" />
          <path d="M4.5 10.5C7.5 9 10.5 9.5 12 12C10.5 13 7.5 13 4.5 10.5Z" fill="#f9a8d4" />
          <circle cx="12" cy="12" r="1.6" fill="#fef08a" />
        </>
      )}
      {mapId === 'solar_citadel' && (
        <>
          <circle cx="12" cy="12" r="5" fill="#1c1412" stroke="#f59e0b" strokeWidth="2" />
          <path d="M12 2.5V5M12 19V21.5M2.5 12H5M19 12H21.5M5.3 5.3L7.2 7.2M16.8 16.8L18.7 18.7M18.7 5.3L16.8 7.2M7.2 16.8L5.3 18.7" stroke="#fbbf24" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/** Hand-inked geometric Spell Category Icon mapped from SkillDefinition.tag */
export function SpellTagIcon({
  tag,
  color = 'currentColor',
  size = 18,
  className = '',
}: IconProps & { tag: string; color?: string }) {
  const t = tag.toUpperCase();

  return (
    <svg width={size} height={size} viewBox="0 0 22 22" fill="none" className={className} aria-hidden="true">
      {t.includes('TURRET') || t.includes('SIEGE') || t.includes('ARTILLERY') ? (
        // Crossbow / Siege Turret silhouette
        <>
          <path d="M4 16L17 5" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <path d="M7 5C12 6 16 10 17 15" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M13 4.5H17.5V9" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : t.includes('MELEE') || t.includes('SLASH') || t.includes('BLADE') || t.includes('EXECUTION') || t.includes('CLEAVE') ? (
        // Curved Katana / Cleave Arc
        <>
          <path d="M4 17C6 9 11 5 18 4C16 11 12 15 4 17Z" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M4 18L9 13" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </>
      ) : t.includes('SUMMON') || t.includes('GOLEM') || t.includes('PET') || t.includes('CLONE') || t.includes('BANNER') ? (
        // Summoned Golem / Standard Seal
        <>
          <path d="M11 3L17 7V14L11 19L5 14V7L11 3Z" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="9" cy="10" r="1.2" fill={color} />
          <circle cx="13" cy="10" r="1.2" fill={color} />
        </>
      ) : t.includes('ICE') || t.includes('FROST') || t.includes('WATER') || t.includes('TIDE') ? (
        // Hexagonal Frost Crystal
        <>
          <path d="M11 2.5V19.5M3.5 6.8L18.5 15.2M18.5 6.8L3.5 15.2" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="11" cy="11" r="2.2" fill={color} />
        </>
      ) : t.includes('FIRE') || t.includes('NUKE') || t.includes('METEOR') || t.includes('SOLAR') || t.includes('BLAST') ? (
        // Flame / Meteor Core
        <>
          <path d="M11 2.5C15 6.5 17 9.5 17 13C17 16.5 14.3 19 11 19C7.7 19 5 16.5 5 13C5 10.5 6.5 8 8.5 6C8.5 8 9.5 9 11 9C10.5 7 10.5 4.5 11 2.5Z" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="1.7" strokeLinejoin="round" />
        </>
      ) : t.includes('STORM') || t.includes('SHOCK') || t.includes('BEAM') || t.includes('LASER') || t.includes('TECH') || t.includes('RAIL') ? (
        // Jagged Lightning Bolt
        <>
          <path d="M12.5 2.5L5.5 12H11L9.5 19.5L16.5 10H11L12.5 2.5Z" fill={color} fillOpacity="0.28" stroke={color} strokeWidth="1.7" strokeLinejoin="round" />
        </>
      ) : t.includes('TRAP') || t.includes('MINE') || t.includes('ZONE') || t.includes('GRAVITY') || t.includes('VORTEX') ? (
        // Arcane Floor Rune Ring
        <>
          <circle cx="11" cy="11" r="7.5" stroke={color} strokeWidth="1.7" strokeDasharray="3 2" />
          <path d="M11 5.5L15.8 14H6.2L11 5.5Z" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
        </>
      ) : t.includes('KEYSTONE') || t.includes('PASSIVE') || t.includes('CRIT') || t.includes('HASTE') || t.includes('ECHO') ? (
        // Keystone Diamond Seal
        <>
          <path d="M11 2.5L19 11L11 19.5L3 11L11 2.5Z" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M11 6.5L15 11L11 15.5L7 11L11 6.5Z" fill={color} />
        </>
      ) : (
        // Default Silk Orbit / Projectile Star
        <>
          <circle cx="11" cy="11" r="4" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="1.7" />
          <path d="M11 2.5V5.5M11 16.5V19.5M2.5 11H5.5M16.5 11H19.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
