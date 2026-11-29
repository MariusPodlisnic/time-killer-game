import type { BiomeDefinition } from '../core/types';

/**
 * Seamless endless biomes — cross-fades smoothly every 90 seconds so long runs stay fresh!
 */
export const BIOMES: BiomeDefinition[] = [
  {
    id: 'midnight',
    name: 'Midnight Indigo',
    startSec: 0,
    bgCenter: 0x131130,
    bgEdge: 0x060613,
    gridColor: 0x6366f1,
    ambientColor: 0x7dd3fc,
  },
  {
    id: 'sakura',
    name: 'Sakura Twilight',
    startSec: 90,
    bgCenter: 0x26122c,
    bgEdge: 0x0c0714,
    gridColor: 0xf472b6,
    ambientColor: 0xf9a8d4,
  },
  {
    id: 'abyss',
    name: 'Bioluminescent Deep',
    startSec: 180,
    bgCenter: 0x0b252e,
    bgEdge: 0x040d14,
    gridColor: 0x2dd4bf,
    ambientColor: 0x5eead4,
  },
  {
    id: 'eclipse',
    name: 'Solar Eclipse',
    startSec: 270,
    bgCenter: 0x281a0e,
    bgEdge: 0x0b0706,
    gridColor: 0xf59e0b,
    ambientColor: 0xfde68a,
  },
];

export function getBiomeIndexForTime(runSec: number): number {
  let idx = 0;
  for (let i = 0; i < BIOMES.length; i++) {
    if (runSec >= BIOMES[i].startSec) idx = i;
  }
  return idx;
}
