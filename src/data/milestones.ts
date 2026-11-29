import type { MilestoneDefinition, SaveData } from '../core/types';

export const MILESTONES: MilestoneDefinition[] = [
  {
    id: 'first_snap',
    title: 'First Weave',
    description: 'Close your first Loop-Snap around Ink Spirits.',
    rewardEssence: 40,
    target: 1,
    progress: (s) => s.totalSnaps,
  },
  {
    id: 'snap_10',
    title: 'Flock Slicer',
    description: 'Cleanse 10+ spirits inside a single Loop-Snap.',
    rewardEssence: 90,
    target: 10,
    progress: (s) => s.bestSnap,
  },
  {
    id: 'snap_18',
    title: 'Grand Weaver',
    description: 'Cleanse 18+ spirits inside a single Loop-Snap.',
    rewardEssence: 180,
    target: 18,
    progress: (s) => s.bestSnap,
  },
  {
    id: 'kills_100',
    title: 'Lantern Keeper',
    description: 'Cleanse 100 Corrupted Ink Spirits across all runs.',
    rewardEssence: 75,
    target: 100,
    progress: (s) => s.totalKills,
  },
  {
    id: 'kills_500',
    title: 'Astral Guardian',
    description: 'Cleanse 500 Corrupted Ink Spirits across all runs.',
    rewardEssence: 180,
    target: 500,
    progress: (s) => s.totalKills,
  },
  {
    id: 'boss_first',
    title: 'Eclipse Breaker',
    description: 'Cleanse your first Eclipse Boss.',
    rewardEssence: 100,
    target: 1,
    progress: (s) => s.totalBosses,
  },
  {
    id: 'boss_all_3',
    title: 'Sanctuary Legend',
    description: 'Discover & cleanse all 3 Eclipse Bosses (Serpent, Boar, Mantis).',
    rewardEssence: 260,
    target: 3,
    progress: (s) => s.cleansedBosses.length,
  },
  {
    id: 'survive_90',
    title: 'Sakura Twilight',
    description: 'Survive 1:30 in a single run to reach Sakura Twilight.',
    rewardEssence: 85,
    target: 90,
    progress: (s) => s.bestSec,
  },
  {
    id: 'survive_180',
    title: 'Abyssal Voyager',
    description: 'Survive 3:00 in a single run to reach Bioluminescent Deep.',
    rewardEssence: 160,
    target: 180,
    progress: (s) => s.bestSec,
  },
  {
    id: 'evolve_1',
    title: 'Awakened Power',
    description: 'Discover your first Level-5 Awakened Evolution.',
    rewardEssence: 140,
    target: 1,
    progress: (s) => s.discoveredEvolutions.length,
  },
];

export function countClaimableMilestones(save: SaveData): number {
  return MILESTONES.filter(
    (m) => !save.claimedMilestones.includes(m.id) && m.progress(save) >= m.target,
  ).length;
}
