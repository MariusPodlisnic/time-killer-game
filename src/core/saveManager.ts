import type { SanctuaryUpgradeId, SaveData } from './types';

const SAVE_KEY = 'lumen_weave_save_v2';
const MAX_OFFLINE_HOURS = 8;

const DEFAULT_UPGRADES: Record<SanctuaryUpgradeId, number> = {
  vitality: 0,
  silkReach: 0,
  astralMight: 0,
  magnetPull: 0,
  essenceGreed: 0,
  shrineRate: 0,
};

export function createDefaultSave(nowMs = Date.now()): SaveData {
  return {
    version: 2,
    essence: 60, // Welcoming starter Essence so players can feel the Sanctuary early
    bestSec: 0,
    bestSnap: 0,
    selectedSpirit: 'kori',
    unlockedSpirits: ['kori'],
    upgrades: { ...DEFAULT_UPGRADES },
    lastShrineClaimMs: nowMs - 45 * 60 * 1000, // Start with a tiny welcoming Shrine harvest!
    removeAds: false,
  };
}

export function loadSave(nowMs = Date.now()): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave(nowMs);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...createDefaultSave(nowMs),
      ...parsed,
      upgrades: {
        ...DEFAULT_UPGRADES,
        ...(parsed.upgrades ?? {}),
      },
      unlockedSpirits:
        Array.isArray(parsed.unlockedSpirits) && parsed.unlockedSpirits.length > 0
          ? parsed.unlockedSpirits
          : ['kori'],
    };
  } catch {
    return createDefaultSave(nowMs);
  }
}

export function persistSave(save: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function computeOfflineShrineEssence(save: SaveData, nowMs = Date.now()): number {
  const elapsedMs = Math.max(0, nowMs - save.lastShrineClaimMs);
  const cappedHours = Math.min(MAX_OFFLINE_HOURS, elapsedMs / (1000 * 60 * 60));
  const ratePerHour = 36 + save.upgrades.shrineRate * 28 + Math.floor(save.bestSec * 0.25);
  return Math.floor(cappedHours * ratePerHour);
}
