import type { DailyChallenge, DailyMutatorId, RibbonSkinId } from '../core/types';

export interface LoginRewardDay {
  day: number;
  label: string;
  essence: number;
  unlockRibbon?: RibbonSkinId;
}

export const LOGIN_STREAK_REWARDS: LoginRewardDay[] = [
  { day: 1, label: '+50 ✦ Essence', essence: 50 },
  { day: 2, label: '+85 ✦ Essence', essence: 85 },
  { day: 3, label: 'Sakura Silk Skin', essence: 120, unlockRibbon: 'sakura' },
  { day: 4, label: '+150 ✦ Essence', essence: 150 },
  { day: 5, label: '+200 ✦ Essence', essence: 200 },
  { day: 6, label: '+260 ✦ Essence', essence: 260 },
  { day: 7, label: '+450 ✦ Grand Gift', essence: 450 },
];

const DAILY_MUTATORS: Array<{
  id: DailyMutatorId;
  title: string;
  description: string;
}> = [
  {
    id: 'hyper_ribbon',
    title: 'Hyper Silk',
    description: '+65% Ribbon Length & +40% Loop-Snap implosion damage. Survive 60s for bonus!',
  },
  {
    id: 'swarm_fest',
    title: 'Swarm Festival',
    description: '1.6× larger Ink Spirit flocks & +50% Essence drops. Survive 60s for bonus!',
  },
  {
    id: 'boss_rush',
    title: 'Eclipse Rush',
    description: 'Bosses arrive every 26s dropping +60% extra Relic Essence! Survive 60s for bonus.',
  },
  {
    id: 'overclock',
    title: 'Astral Overclock',
    description: '2× Ultimate charge speed & +18% Glide Speed! Survive 60s for bonus.',
  },
];

export function getDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyChallenge(dateKey = getDateKey()): DailyChallenge {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const mut = DAILY_MUTATORS[hash % DAILY_MUTATORS.length];
  return {
    dateKey,
    mutatorId: mut.id,
    title: mut.title,
    description: mut.description,
    bonusEssence: 140,
  };
}
