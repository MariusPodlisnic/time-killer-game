import type { SanctuaryUpgradeDefinition, SanctuaryUpgradeId } from '../core/types';

export const SANCTUARY_UPGRADES: SanctuaryUpgradeDefinition[] = [
  {
    id: 'vitality',
    name: 'Spirit Vitality',
    description: '+25 Max HP & gentle passive shield regeneration during runs.',
    baseCost: 30,
    costScale: 1.72,
    maxLevel: 8,
  },
  {
    id: 'silkReach',
    name: 'Aurora Silk Length',
    description: '+22% silk ribbon length & +28% Loop-Snap implosion damage.',
    baseCost: 35,
    costScale: 1.78,
    maxLevel: 8,
  },
  {
    id: 'astralMight',
    name: 'Astral Resonance',
    description: '+20% damage across all Spirit Animal attacks, skills & evolutions.',
    baseCost: 40,
    costScale: 1.82,
    maxLevel: 8,
  },
  {
    id: 'magnetPull',
    name: 'Starlight Pull',
    description: '+28% XP & Essence pickup magnet range.',
    baseCost: 25,
    costScale: 1.65,
    maxLevel: 6,
  },
  {
    id: 'essenceGreed',
    name: 'Essence Bloom',
    description: '+25% Essence earned from cleansed spirits & bosses.',
    baseCost: 45,
    costScale: 1.88,
    maxLevel: 6,
  },
  {
    id: 'shrineRate',
    name: 'Offline Shrine',
    description: 'Boosts passive Essence gathered while you are away (up to 8h).',
    baseCost: 40,
    costScale: 1.8,
    maxLevel: 6,
  },
];

export function getSanctuaryUpgradeCost(id: SanctuaryUpgradeId, currentLevel: number): number {
  const def = SANCTUARY_UPGRADES.find((u) => u.id === id)!;
  return Math.round(def.baseCost * Math.pow(def.costScale, currentLevel));
}
