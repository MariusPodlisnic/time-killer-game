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
    id: 'critResonance',
    name: 'Starlight Crits',
    description: '+7% Critical Hit Chance (2× damage) across every skill, beam & snap.',
    baseCost: 55,
    costScale: 1.85,
    maxLevel: 6,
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
    id: 'bossBounty',
    name: 'Eclipse Bounty',
    description: '+35% bonus Essence from defeated Bosses & Spirit Relic Chests.',
    baseCost: 65,
    costScale: 1.9,
    maxLevel: 5,
  },
  {
    id: 'startingBoon',
    name: 'Starting Boon',
    description: 'Begin every run with +1 immediate bonus Skill Draft right at 00:00!',
    baseCost: 120,
    costScale: 2.3,
    maxLevel: 3,
  },
  {
    id: 'freeRerolls',
    name: 'Astral Rerolls',
    description: 'Grants +1 free Draft Card Reroll per run before needing a Rewarded Ad.',
    baseCost: 75,
    costScale: 2.1,
    maxLevel: 3,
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
