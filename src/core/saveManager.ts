import type { MapId, SanctuaryUpgradeId, SaveData, UserSettings } from './types';

const VALID_MAPS: MapId[] = [
  'whispering_grove',
  'astral_nebula',
  'sunken_sanctum',
  'sakura_shrine',
  'solar_citadel',
];

const SAVE_KEY = 'lumen_weave_save_v2';
const MAX_OFFLINE_HOURS = 8;

const DEFAULT_SETTINGS: UserSettings = {
  musicVolume: 0.55,
  sfxVolume: 0.85,
  hapticsEnabled: true,
  reducedMotion: false,
};

const DEFAULT_UPGRADES: Record<SanctuaryUpgradeId, number> = {
  vitality: 0,
  silkReach: 0,
  astralMight: 0,
  magnetPull: 0,
  essenceGreed: 0,
  shrineRate: 0,
  startingBoon: 0,
  freeRerolls: 0,
  critResonance: 0,
  bossBounty: 0,
};

export function createDefaultSave(nowMs = Date.now()): SaveData {
  return {
    version: 3,
    essence: 60,
    bestSec: 0,
    bestSnap: 0,
    totalKills: 0,
    totalSnaps: 0,
    totalBosses: 0,
    selectedSpirit: 'kori',
    unlockedSpirits: ['kori'],
    selectedMap: 'whispering_grove',
    selectedRibbon: 'default',
    unlockedRibbons: ['default'],
    upgrades: { ...DEFAULT_UPGRADES },
    lastShrineClaimMs: nowMs - 45 * 60 * 1000,
    loginStreak: 0,
    lastLoginClaimDate: null,
    completedDailyDate: null,
    claimedMilestones: [],
    discoveredEvolutions: [],
    cleansedBosses: [],
    maxAscensionUnlocked: 0,
    selectedAscension: 0,
    settings: { ...DEFAULT_SETTINGS },
    removeAds: false,
  };
}

export function loadSave(nowMs = Date.now()): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave(nowMs);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSave(nowMs);
    return {
      ...defaults,
      ...parsed,
      version: 5,
      upgrades: {
        ...DEFAULT_UPGRADES,
        ...(parsed.upgrades ?? {}),
      },
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
      unlockedSpirits:
        Array.isArray(parsed.unlockedSpirits) && parsed.unlockedSpirits.length > 0
          ? parsed.unlockedSpirits
          : ['kori'],
      selectedMap:
        parsed.selectedMap && VALID_MAPS.includes(parsed.selectedMap)
          ? parsed.selectedMap
          : 'whispering_grove',
      unlockedRibbons:
        Array.isArray(parsed.unlockedRibbons) && parsed.unlockedRibbons.length > 0
          ? parsed.unlockedRibbons
          : ['default'],
      claimedMilestones: Array.isArray(parsed.claimedMilestones) ? parsed.claimedMilestones : [],
      discoveredEvolutions: Array.isArray(parsed.discoveredEvolutions)
        ? parsed.discoveredEvolutions
        : [],
      cleansedBosses: Array.isArray(parsed.cleansedBosses) ? parsed.cleansedBosses : [],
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
