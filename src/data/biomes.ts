import type { BiomeDefinition, MapId } from '../core/types';

/**
 * 5 Handcrafted Playable Realms (Maps), each with its own palette,
 * environmental landmarks, biome trait, and signature mini-event affinity.
 */
export const BIOMES: BiomeDefinition[] = [
  {
    id: 'whispering_grove',
    name: 'Whispering Grove',
    themeLabel: 'Nature',
    tagline: 'Moonlit emerald clearings, healing springs & firefly drifts',
    traitLabel: '+20% Spring Heal • Firefly Swarms',
    hexAccent: '#34d399',
    startSec: 0,
    bgCenter: 0x0d2621,
    bgEdge: 0x05100f,
    gridColor: 0x34d399,
    ambientColor: 0xa7f3d0,
    terrainColor: 0x10b981,
    accentColor: 0xfde047,
    preferredEvent: 'firefly_migration',
    signatureEnemy: 'bramble',
    signatureEnemyName: 'Bramble Stalker',
    biomeRoster: ['moth', 'bramble', 'beetle', 'splitter'],
    enemyTint: 0x34d399,
  },
  {
    id: 'astral_nebula',
    name: 'Astral Nebula',
    themeLabel: 'Galactic',
    tagline: 'Deep cosmic starfield, hyper slipstreams & falling meteors',
    traitLabel: '+15% Slipstream • Star Meteors',
    hexAccent: '#a78bfa',
    startSec: 90,
    bgCenter: 0x1b1138,
    bgEdge: 0x060414,
    gridColor: 0x818cf8,
    ambientColor: 0xc4b5fd,
    terrainColor: 0x38bdf8,
    accentColor: 0xe879f9,
    preferredEvent: 'meteor_shower',
    signatureEnemy: 'pulsar',
    signatureEnemyName: 'Nebula Pulsar',
    biomeRoster: ['moth', 'pulsar', 'crow', 'splitter'],
    enemyTint: 0xa78bfa,
  },
  {
    id: 'sunken_sanctum',
    name: 'Sunken Sanctum',
    themeLabel: 'Abyssal',
    tagline: 'Bioluminescent coral spires, pearl crystals & ocean currents',
    traitLabel: '+15% Crystal Essence • Tidal Currents',
    hexAccent: '#2dd4bf',
    startSec: 180,
    bgCenter: 0x0a2533,
    bgEdge: 0x030c14,
    gridColor: 0x2dd4bf,
    ambientColor: 0x5eead4,
    terrainColor: 0x06b6d4,
    accentColor: 0x67e8f9,
    preferredEvent: 'ritual_circle',
    signatureEnemy: 'nautilus',
    signatureEnemyName: 'Abyssal Nautilus',
    biomeRoster: ['moth', 'nautilus', 'splitter', 'beetle'],
    enemyTint: 0x2dd4bf,
  },
  {
    id: 'sakura_shrine',
    name: 'Sakura Twilight',
    themeLabel: 'Twilight',
    tagline: 'Drifting dusk blossoms, torii lanterns & sacred loop resonance',
    traitLabel: '+15% Loop-Snap • Blossom Wisps',
    hexAccent: '#f472b6',
    startSec: 270,
    bgCenter: 0x2a122e,
    bgEdge: 0x0d0614,
    gridColor: 0xf472b6,
    ambientColor: 0xf9a8d4,
    terrainColor: 0xec4899,
    accentColor: 0xfde68a,
    preferredEvent: 'firefly_migration',
    signatureEnemy: 'oni_mask',
    signatureEnemyName: 'Kitsune-Oni Mask',
    biomeRoster: ['moth', 'oni_mask', 'caster', 'crow'],
    enemyTint: 0xf472b6,
  },
  {
    id: 'solar_citadel',
    name: 'Solar Citadel',
    themeLabel: 'Solar',
    tagline: 'Fractured sun obelisks, amber dust & blazing eclipse strikes',
    traitLabel: '+15% Essence Yield • Solar Strikes',
    hexAccent: '#fbbf24',
    startSec: 360,
    bgCenter: 0x2b1a0c,
    bgEdge: 0x0d0704,
    gridColor: 0xf59e0b,
    ambientColor: 0xfde68a,
    terrainColor: 0xf97316,
    accentColor: 0xfbbf24,
    preferredEvent: 'meteor_shower',
    signatureEnemy: 'sun_golem',
    signatureEnemyName: 'Solar Sentinel',
    biomeRoster: ['moth', 'sun_golem', 'beetle', 'caster'],
    enemyTint: 0xfbbf24,
  },
];

export const MAP_REGISTRY: Record<MapId, BiomeDefinition> = BIOMES.reduce(
  (acc, biome) => {
    acc[biome.id] = biome;
    return acc;
  },
  {} as Record<MapId, BiomeDefinition>,
);

export function getMapDefinition(mapId: MapId): BiomeDefinition {
  return MAP_REGISTRY[mapId] ?? BIOMES[0];
}

export function getMapIndex(mapId: MapId): number {
  const idx = BIOMES.findIndex((b) => b.id === mapId);
  return idx >= 0 ? idx : 0;
}

export function getBiomeIndexForTime(runSec: number, startIdx = 0): number {
  // Subtle endless biome progression only after 3 full minutes in the chosen realm
  const shifts = Math.floor(runSec / 180);
  return (startIdx + shifts) % BIOMES.length;
}
