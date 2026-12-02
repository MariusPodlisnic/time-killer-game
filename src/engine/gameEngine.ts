import { createEventBus } from '../core/eventBus';
import { computeOfflineShrineEssence, createDefaultSave, loadSave, persistSave } from '../core/saveManager';
import type {
  ActiveMapEvent,
  BossVariant,
  ChestReward,
  DailyChallenge,
  DraftChoice,
  EnemyEntity,
  EnemyKind,
  GameEventBus,
  GemEntity,
  MapEventKind,
  MapId,
  MapObjectEntity,
  MapObjectKind,
  RibbonSkinId,
  RunState,
  SanctuaryUpgradeId,
  SaveData,
  ShrineBuffKind,
  SkillId,
  SpellFxKind,
  SpiritId,
  SummonEntity,
  SummonKind,
  UserSettings,
  Vec2,
} from '../core/types';
import { BIOMES, getBiomeIndexForTime, getMapDefinition, getMapIndex } from '../data/biomes';
import { getDailyChallenge, getDateKey, LOGIN_STREAK_REWARDS } from '../data/daily';
import { MILESTONES } from '../data/milestones';
import { RIBBON_SKINS } from '../data/ribbons';
import { getSanctuaryUpgradeCost, SANCTUARY_UPGRADES } from '../data/sanctuaryUpgrades';
import { getSkillsForSpirit, SKILL_REGISTRY } from '../data/skills';
import { SPIRIT_REGISTRY } from '../data/spirits';
import { detectRibbonLoop, findLoopPreviewPolygon, pointInPolygon, polygonCentroid } from './ribbonSystem';
import { SpatialHash } from './spatialHash';

export interface JoystickInput {
  active: boolean;
  dx: number;
  dy: number;
}

function createZeroSkills(): Record<SkillId, number> {
  return {
    kori_twinfang: 0,
    kori_flicker: 0,
    kori_vortex: 0,
    kori_guillotine: 0,
    kori_kunai: 0,
    kori_ricochet: 0,
    kori_yoyo: 0,
    kori_caltrops: 0,
    kori_unseen: 0,
    kori_detonation: 0,
    kori_mimic: 0,
    kori_chains: 0,
    kori_smoke: 0,
    kori_ward: 0,
    kori_siphon: 0,
    mizu_lance: 0,
    mizu_volley: 0,
    mizu_orb: 0,
    mizu_impale: 0,
    mizu_hail: 0,
    mizu_nova: 0,
    mizu_blizzard: 0,
    mizu_wall: 0,
    mizu_crevasse: 0,
    mizu_embrace: 0,
    mizu_orbitals: 0,
    mizu_stasis: 0,
    mizu_avalanche: 0,
    volt_chain: 0,
    volt_plasma: 0,
    volt_storm: 0,
    volt_spark: 0,
    volt_prism: 0,
    volt_lenses: 0,
    volt_tribeam: 0,
    volt_mirror: 0,
    volt_railgun: 0,
    volt_gauss: 0,
    volt_magnetar: 0,
    volt_faraday: 0,
    volt_blink: 0,
    volt_overclock: 0,
    noctis_ballista: 0,
    noctis_gatling: 0,
    noctis_tesla: 0,
    noctis_brazier: 0,
    noctis_gravity: 0,
    noctis_golem: 0,
    noctis_mites: 0,
    noctis_crystal: 0,
    noctis_mortar: 0,
    noctis_mines: 0,
    noctis_starfall: 0,
    noctis_recall: 0,
    noctis_conduit: 0,
    noctis_salvage: 0,
    sylva_cleave: 0,
    sylva_helix: 0,
    sylva_guillotine: 0,
    sylva_maelstrom: 0,
    sylva_rend: 0,
    sylva_tectonic: 0,
    sylva_fissure: 0,
    sylva_leap: 0,
    sylva_stride: 0,
    sylva_upheaval: 0,
    sylva_haymaker: 0,
    sylva_bulwark: 0,
    sylva_juggernaut: 0,
    sylva_bellow: 0,
    aurelia_pyroblast: 0,
    aurelia_magma: 0,
    aurelia_living_bomb: 0,
    aurelia_breath: 0,
    aurelia_wisps: 0,
    aurelia_meteor: 0,
    aurelia_shower: 0,
    aurelia_beam: 0,
    aurelia_comet: 0,
    aurelia_nova: 0,
    aurelia_wall: 0,
    aurelia_hydra: 0,
    aurelia_phoenix: 0,
    swiftHarmony: 0,
    silkOverdrive: 0,
    arcaneHaste: 0,
    titanReach: 0,
    echoCast: 0,
    reaperCrit: 0,
  };
}

function pointToSegmentDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 0.0001) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export class LumenWeaveEngine {
  public readonly events: GameEventBus = createEventBus();
  private save: SaveData;
  private run: RunState;
  private readonly enemyHash = new SpatialHash<EnemyEntity>(96);

  private nextId = 1;
  private spawnCd = 0;
  private bossCd = 28;
  private surgeCd = 34;
  private setpieceCd = 19;
  private setpieceIndex = 0;
  private bossCount = 0;
  private mapEventCd = 24;
  private eventCounter = 0;
  private startBiomeIndex = 0;

  private cdUltTick = 0;
  private perfectDodgeUsedThisDash = false;
  private previewTickAccum = 0;

  // Dedicated Kori Assassin 15-skill timers & Shadow Mark engine state
  private cdKoriTwinFang = 0.25;
  private cdKoriFlicker = 1.6;
  private cdKoriVortex = 0.2;
  private cdKoriGuillotine = 2.0;
  private cdKoriSmoke = 0;
  private cdKoriWardRegen = 0;
  private cdKoriKunai = 0.45;
  private cdKoriRicochet = 1.2;
  private cdKoriYoyo = 1.5;
  private cdKoriUnseen = 0.9;
  private cdKoriMimic = 3.2;
  private cdKoriChains = 0.35;
  private caltropDistAccum = 0;
  private lastCaltropX = 0;
  private lastCaltropY = 0;
  private koriComboQueue: Array<{ delay: number; back: boolean; applyMark: boolean; rad: number; arc: number; dmg: number; color: number }> = [];
  private linkedMarkedIds = new Set<number>();
  private markChainDepth = 0;

  // Dedicated Sylva Juggernaut 14-skill timers, queues & seismic state
  private cdSylvaCleave = 0.3;
  private cdSylvaHelix = 1.6;
  private cdSylvaGuillotine = 1.8;
  private cdSylvaMaelstrom = 2.0;
  private cdSylvaRend = 0.75;
  private cdSylvaTectonic = 1.5;
  private cdSylvaFissure = 1.4;
  private cdSylvaLeap = 2.6;
  private cdSylvaUpheaval = 1.1;
  private cdSylvaHaymaker = 4.2;
  private cdSylvaRampage = 3.2;
  private cdSylvaBellow = 2.4;
  private strideDistAccum = 0;
  private lastStrideX = 0;
  private lastStrideY = 0;
  private sylvaHpBonusApplied = 0;
  private sylvaCleaveQueue: Array<{
    delay: number;
    heading: number;
    rad: number;
    arcHalf: number;
    dmg: number;
    bleedDps: number;
    color: number;
    kb: number;
    bowling: boolean;
  }> = [];
  private sylvaAftershocks: Array<{
    delay: number;
    x: number;
    y: number;
    rad: number;
    dmg: number;
    slowSec: number;
    color: number;
  }> = [];
  private sylvaLeapState: {
    startX: number;
    startY: number;
    targetX: number;
    targetY: number;
    elapsed: number;
    duration: number;
    dmg: number;
    rad: number;
    craterLife: number;
    craterDmg: number;
  } | null = null;
  private sylvaTrampledIds = new Map<number, number>();

  // Dedicated Noctis Shadow-Engineer 14-skill timers
  private cdNoctisBallista = 0.6;
  private cdNoctisGatling = 1.0;
  private cdNoctisTesla = 1.4;
  private cdNoctisBrazier = 1.8;
  private cdNoctisGravity = 2.0;
  private cdNoctisGolemRespawn = 0.5;
  private cdNoctisMites = 0.9;
  private cdNoctisMortar = 1.6;
  private cdNoctisStarfall = 2.1;
  private cdNoctisRecall = 4.2;
  private cdNoctisConduitTick = 0.2;
  private cdNoctisTeslaFenceTick = 0.22;
  private cdNoctisCrystalHeal = 1.0;

  // Dedicated Aurelia Pyromancer 13-skill timers & Thermal Overload queues
  private cdAureliaPyroblast = 0.35;
  private cdAureliaMagma = 1.1;
  private cdAureliaLivingBomb = 1.0;
  private cdAureliaBreath = 1.5;
  private cdAureliaWisps = 0.5;
  private cdAureliaMeteor = 1.7;
  private cdAureliaShower = 1.9;
  private cdAureliaBeam = 2.2;
  private cdAureliaComet = 1.4;
  private cdAureliaNova = 1.6;
  private cdAureliaHydra = 2.0;
  private cdAureliaCorona = 0.45;
  private aureliaWallDistAccum = 0;
  private lastWallX = 0;
  private lastWallY = 0;
  private aureliaPyroQueue: Array<{
    delay: number;
    dmg: number;
    blastR: number;
    leaveMolten: boolean;
    critDouble: boolean;
  }> = [];
  private aureliaNovaQueue: Array<{ delay: number; dmg: number; lv: number; evolved: boolean }> = [];
  private combustionDepth = 0;
  private livingBombDepth = 0;

  // Dedicated Mizu Cryomancer 13-skill timers & Shatter Cascade state
  private cdMizuLance = 0.3;
  private cdMizuVolley = 0.95;
  private cdMizuOrb = 1.6;
  private cdMizuImpale = 1.25;
  private cdMizuHail = 0.2;
  private cdMizuNova = 1.5;
  private cdMizuBlizzard = 1.8;
  private cdMizuWall = 1.9;
  private cdMizuCrevasse = 1.35;
  private cdMizuEmbrace = 0.35;
  private cdMizuOrbitalBeam = 1.6;
  private rimeFocusIdleSec = 0;
  private shatterDepth = 0;
  private mizuNovaShatterQueue: Array<{ delay: number; x: number; y: number; rad: number; dmg: number }> = [];

  // Dedicated Volt Electromancer 14-skill timers & Kinetic/Overdrive state
  private cdVoltChain = 0.25;
  private cdVoltPlasma = 1.1;
  private cdVoltStorm = 1.7;
  private cdVoltSpark = 0.85;
  private cdVoltPrism = 1.25;
  private cdVoltLenses = 1.15;
  private cdVoltLensTick = 0.2;
  private cdVoltTribeam = 1.45;
  private cdVoltMirror = 1.95;
  private cdVoltRailgun = 1.05;
  private cdVoltGauss = 0.45;
  private cdVoltMagnetar = 1.65;
  private cdVoltOverdriveBolt = 0.3;
  private cdVoltPrismTripwireTick = 0.24;
  private lastKineticX = 0;
  private lastKineticY = 0;
  private arcDischargeDepth = 0;
  private voltGaussQueue: Array<{ delay: number; dmg: number; explosive: boolean; grantsSpeed: boolean }> = [];
  private voltRailBurstQueue: Array<{
    delay: number;
    ang: number;
    dmg: number;
    sonicBoom: boolean;
    width: number;
  }> = [];

  constructor(initialSave?: SaveData) {
    this.save = initialSave ? { ...initialSave } : loadSave();
    this.run = this.createFreshRunState(this.save.selectedSpirit, 'menu');
  }

  public getSave(): SaveData {
    return this.save;
  }

  public getRun(): RunState {
    return this.run;
  }

  public getOfflineShrineEssence(nowMs = Date.now()): number {
    return computeOfflineShrineEssence(this.save, nowMs);
  }

  public claimOfflineShrine(doubled = false, nowMs = Date.now()): number {
    const base = this.getOfflineShrineEssence(nowMs);
    if (base <= 0) return 0;
    const total = doubled ? base * 2 : base;
    this.save.essence += total;
    this.save.lastShrineClaimMs = nowMs;
    persistSave(this.save);
    return total;
  }

  public selectOrUnlockSpirit(spiritId: SpiritId): boolean {
    const def = SPIRIT_REGISTRY[spiritId];
    if (this.save.unlockedSpirits.includes(spiritId)) {
      this.save.selectedSpirit = spiritId;
      this.run.spiritId = spiritId;
      persistSave(this.save);
      return true;
    }
    if (this.save.essence < def.unlockCost) return false;
    this.save.essence -= def.unlockCost;
    this.save.unlockedSpirits = [...this.save.unlockedSpirits, spiritId];
    this.save.selectedSpirit = spiritId;
    this.run.spiritId = spiritId;
    persistSave(this.save);
    return true;
  }

  public buySanctuaryUpgrade(id: SanctuaryUpgradeId): boolean {
    const def = SANCTUARY_UPGRADES.find((u) => u.id === id);
    if (!def) return false;
    const lv = this.save.upgrades[id];
    if (lv >= def.maxLevel) return false;
    const cost = getSanctuaryUpgradeCost(id, lv);
    if (this.save.essence < cost) return false;
    this.save.essence -= cost;
    this.save.upgrades[id] = lv + 1;
    persistSave(this.save);
    return true;
  }

  public selectOrUnlockRibbon(id: RibbonSkinId): boolean {
    const def = RIBBON_SKINS[id];
    if (this.save.unlockedRibbons.includes(id)) {
      this.save.selectedRibbon = id;
      this.run.ribbonSkinId = id;
      persistSave(this.save);
      return true;
    }
    if (this.save.essence < def.cost) return false;
    this.save.essence -= def.cost;
    this.save.unlockedRibbons = [...this.save.unlockedRibbons, id];
    this.save.selectedRibbon = id;
    this.run.ribbonSkinId = id;
    persistSave(this.save);
    return true;
  }

  public canClaimDailyLogin(dateKey = getDateKey()): boolean {
    return this.save.lastLoginClaimDate !== dateKey;
  }

  public getNextLoginDay(): number {
    return (this.save.loginStreak % 7) + 1;
  }

  public claimDailyLogin(dateKey = getDateKey()): { day: number; essence: number; ribbonUnlocked?: RibbonSkinId } | null {
    if (!this.canClaimDailyLogin(dateKey)) return null;
    const day = this.getNextLoginDay();
    const reward = LOGIN_STREAK_REWARDS[day - 1];
    this.save.loginStreak = day;
    this.save.lastLoginClaimDate = dateKey;

    let ribbonUnlocked: RibbonSkinId | undefined;
    if (reward.unlockRibbon && !this.save.unlockedRibbons.includes(reward.unlockRibbon)) {
      this.save.unlockedRibbons = [...this.save.unlockedRibbons, reward.unlockRibbon];
      this.save.selectedRibbon = reward.unlockRibbon;
      this.run.ribbonSkinId = reward.unlockRibbon;
      ribbonUnlocked = reward.unlockRibbon;
    } else {
      this.save.essence += reward.essence;
    }

    persistSave(this.save);
    return { day, essence: ribbonUnlocked ? 0 : reward.essence, ribbonUnlocked };
  }

  public claimMilestone(milestoneId: string): number {
    if (this.save.claimedMilestones.includes(milestoneId)) return 0;
    const def = MILESTONES.find((m) => m.id === milestoneId);
    if (!def || def.progress(this.save) < def.target) return 0;
    this.save.claimedMilestones = [...this.save.claimedMilestones, milestoneId];
    this.save.essence += def.rewardEssence;
    persistSave(this.save);
    return def.rewardEssence;
  }

  public getTodayChallenge(dateKey = getDateKey()): DailyChallenge {
    return getDailyChallenge(dateKey);
  }

  public selectMap(mapId: MapId): void {
    this.save.selectedMap = mapId;
    this.run.mapId = mapId;
    this.run.biomeIndex = getMapIndex(mapId);
    persistSave(this.save);
  }

  public setSelectedAscension(level: number): number {
    const clamped = Math.max(0, Math.min(this.save.maxAscensionUnlocked, Math.floor(level)));
    this.save.selectedAscension = clamped;
    persistSave(this.save);
    return clamped;
  }

  /**
   * Starts a normal or Daily Challenge run with the selected (or previewed) Spirit.
   */
  public startRun(overrideSpiritId?: SpiritId, isDaily = false, overrideMapId?: MapId): RunState {
    const spiritId = overrideSpiritId ?? this.save.selectedSpirit;
    const mapId = overrideMapId ?? this.save.selectedMap;
    const daily = isDaily ? getDailyChallenge() : null;
    this.startBiomeIndex = getMapIndex(mapId);
    this.run = this.createFreshRunState(spiritId, 'playing', daily, mapId);
    this.spawnCd = 1.6;
    this.bossCd = daily?.mutatorId === 'boss_rush' ? 28 : 68;
    this.surgeCd = 55;
    this.setpieceCd = 58;
    this.setpieceIndex = 0;
    this.bossCount = 0;
    this.mapEventCd = 78;
    this.eventCounter = 0;
    this.cdUltTick = 0;
    this.perfectDodgeUsedThisDash = false;
    this.previewTickAccum = 0;
    this.cdKoriTwinFang = 0.22;
    this.cdKoriFlicker = 1.5;
    this.cdKoriVortex = 0.2;
    this.cdKoriGuillotine = 1.9;
    this.cdKoriSmoke = 0;
    this.cdKoriWardRegen = 0;
    this.cdKoriKunai = 0.42;
    this.cdKoriRicochet = 1.1;
    this.cdKoriYoyo = 1.4;
    this.cdKoriUnseen = 0.8;
    this.cdKoriMimic = 2.8;
    this.cdKoriChains = 0.3;
    this.caltropDistAccum = 0;
    this.lastCaltropX = 0;
    this.lastCaltropY = 0;
    this.koriComboQueue = [];
    this.linkedMarkedIds.clear();
    this.markChainDepth = 0;

    this.cdSylvaCleave = 0.3;
    this.cdSylvaHelix = 1.5;
    this.cdSylvaGuillotine = 1.7;
    this.cdSylvaMaelstrom = 1.9;
    this.cdSylvaRend = 0.75;
    this.cdSylvaTectonic = 1.4;
    this.cdSylvaFissure = 1.3;
    this.cdSylvaLeap = 2.5;
    this.cdSylvaUpheaval = 1.1;
    this.cdSylvaHaymaker = 4.0;
    this.cdSylvaRampage = 3.0;
    this.cdSylvaBellow = 2.2;
    this.strideDistAccum = 0;
    this.lastStrideX = 0;
    this.lastStrideY = 0;
    this.sylvaHpBonusApplied = 0;
    this.sylvaCleaveQueue = [];
    this.sylvaAftershocks = [];
    this.sylvaLeapState = null;
    this.sylvaTrampledIds.clear();

    this.cdNoctisBallista = 0.6;
    this.cdNoctisGatling = 1.0;
    this.cdNoctisTesla = 1.4;
    this.cdNoctisBrazier = 1.8;
    this.cdNoctisGravity = 2.0;
    this.cdNoctisGolemRespawn = 0.5;
    this.cdNoctisMites = 0.9;
    this.cdNoctisMortar = 1.6;
    this.cdNoctisStarfall = 2.1;
    this.cdNoctisRecall = 4.2;
    this.cdNoctisConduitTick = 0.2;
    this.cdNoctisTeslaFenceTick = 0.22;
    this.cdNoctisCrystalHeal = 1.0;

    this.cdAureliaPyroblast = 0.35;
    this.cdAureliaMagma = 1.1;
    this.cdAureliaLivingBomb = 1.0;
    this.cdAureliaBreath = 1.5;
    this.cdAureliaWisps = 0.5;
    this.cdAureliaMeteor = 1.7;
    this.cdAureliaShower = 1.9;
    this.cdAureliaBeam = 2.2;
    this.cdAureliaComet = 1.4;
    this.cdAureliaNova = 1.6;
    this.cdAureliaHydra = 2.0;
    this.cdAureliaCorona = 0.45;
    this.aureliaWallDistAccum = 0;
    this.lastWallX = 0;
    this.lastWallY = 0;
    this.aureliaPyroQueue = [];
    this.aureliaNovaQueue = [];
    this.combustionDepth = 0;
    this.livingBombDepth = 0;

    this.cdMizuLance = 0.3;
    this.cdMizuVolley = 0.95;
    this.cdMizuOrb = 1.6;
    this.cdMizuImpale = 1.25;
    this.cdMizuHail = 0.2;
    this.cdMizuNova = 1.5;
    this.cdMizuBlizzard = 1.8;
    this.cdMizuWall = 1.9;
    this.cdMizuCrevasse = 1.35;
    this.cdMizuEmbrace = 0.35;
    this.cdMizuOrbitalBeam = 1.6;
    this.rimeFocusIdleSec = 0;
    this.shatterDepth = 0;
    this.mizuNovaShatterQueue = [];

    this.cdVoltChain = 0.25;
    this.cdVoltPlasma = 1.1;
    this.cdVoltStorm = 1.7;
    this.cdVoltSpark = 0.85;
    this.cdVoltPrism = 1.25;
    this.cdVoltLenses = 1.15;
    this.cdVoltLensTick = 0.2;
    this.cdVoltTribeam = 1.45;
    this.cdVoltMirror = 1.95;
    this.cdVoltRailgun = 1.05;
    this.cdVoltGauss = 0.45;
    this.cdVoltMagnetar = 1.65;
    this.cdVoltOverdriveBolt = 0.3;
    this.cdVoltPrismTripwireTick = 0.24;
    this.lastKineticX = 0;
    this.lastKineticY = 0;
    this.arcDischargeDepth = 0;
    this.voltGaussQueue = [];
    this.voltRailBurstQueue = [];

    // Seed interactive biome terrain & landmarks around the starting clearing
    this.seedInitialMapObjects();

    // Noctis (Shadow-Engineer) opens immediately with a deployed Obsidian Ballista at his side!
    if (spiritId === 'noctis') {
      this.spawnSummon('ballista', 44, -24, 18, 0xfde047, 10);
    }

    // Calm, readable opening skirmish so the player settles into weaving before waves escalate!
    const biome = getMapDefinition(mapId);
    this.spawnFlock('moth', 5);
    this.spawnFlock(biome.signatureEnemy, 1);

    // Starting Boon Sanctuary upgrade: immediate bonus Draft right at 00:00!
    if (this.run.pendingStartingDrafts > 0) {
      this.run.pendingStartingDrafts -= 1;
      this.run.draftChoices = this.rollDraftChoices();
      this.run.phase = 'draft';
    }
    return this.run;
  }

  public returnToMenu(bankEssence = true): void {
    if (bankEssence && (this.run.phase === 'playing' || this.run.phase === 'paused')) {
      this.bankRunStats(1);
    }
    this.run.phase = 'menu';
    this.run.spiritId = this.save.selectedSpirit;
    this.run.mapId = this.save.selectedMap;
    this.run.biomeIndex = getMapIndex(this.save.selectedMap);
  }

  public pauseRun(): void {
    if (this.run.phase === 'playing') {
      this.run.phase = 'paused';
    }
  }

  public resumeRun(): void {
    if (this.run.phase === 'paused') {
      this.run.phase = 'playing';
    }
  }

  public updateSettings(partial: Partial<UserSettings>): UserSettings {
    this.save.settings = {
      ...this.save.settings,
      ...partial,
    };
    persistSave(this.save);
    return this.save.settings;
  }

  public grantStoreReward(essence: number, unlockRemoveAds: boolean): void {
    if (essence > 0) this.save.essence += essence;
    if (unlockRemoveAds) this.save.removeAds = true;
    persistSave(this.save);
  }

  public resetProgress(): void {
    const keepSettings = { ...this.save.settings };
    const keepRemoveAds = this.save.removeAds;
    this.save = createDefaultSave();
    this.save.settings = keepSettings;
    this.save.removeAds = keepRemoveAds;
    persistSave(this.save);
    this.run = this.createFreshRunState(this.save.selectedSpirit, 'menu');
  }

  public claimDoubleRunEssence(): number {
    const bonus = Math.floor(this.run.runEssence);
    if (bonus <= 0) return 0;
    this.save.essence += bonus;
    persistSave(this.save);
    return bonus;
  }

  public reviveRun(): boolean {
    if (this.run.phase !== 'gameover' || this.run.reviveUsed) return false;
    this.run.reviveUsed = true;
    this.run.player.hp = this.run.player.maxHp;
    this.run.player.invulnSec = 2.0;
    this.run.phase = 'playing';

    for (const en of this.run.enemies) {
      const dx = en.x - this.run.player.x;
      const dy = en.y - this.run.player.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 210) {
        en.x += (dx / d) * 145;
        en.y += (dy / d) * 145;
      }
    }
    this.events.emit({
      type: 'shockwave',
      x: this.run.player.x,
      y: this.run.player.y,
      maxR: 210,
      color: 0x5eead4,
    });
    return true;
  }

  /**
   * Active Silk Dash: bursts forward with brief i-frames. Dashing narrowly past a hostile orb,
   * diving Crow, or charging Boar triggers PERFECT DODGE (instant cooldown reset + Ult + Fever!).
   */
  public triggerDash(input?: JoystickInput): boolean {
    if (this.run.phase !== 'playing') return false;
    if (this.run.dashCd > 0 || this.run.dashActiveSec > 0) return false;

    const spirit = SPIRIT_REGISTRY[this.run.spiritId];
    let dirX = Math.cos(this.run.player.heading);
    let dirY = Math.sin(this.run.player.heading);
    if (input?.active && Math.hypot(input.dx, input.dy) > 0.12) {
      const len = Math.hypot(input.dx, input.dy) || 1;
      dirX = input.dx / len;
      dirY = input.dy / len;
      this.run.player.heading = Math.atan2(dirY, dirX);
    }

    this.run.dashDirX = dirX;
    this.run.dashDirY = dirY;
    this.run.dashActiveSec = 0.21;
    this.run.dashCd = this.run.dashMaxCd * this.cdrMult();
    this.run.player.invulnSec = Math.max(this.run.player.invulnSec, 0.28);
    this.perfectDodgeUsedThisDash = false;

    this.events.emit({
      type: 'dash',
      x: this.run.player.x,
      y: this.run.player.y,
      dirX,
      dirY,
      color: spirit.primaryColor,
    });
    return true;
  }

  /**
   * Unleash the active Spirit Animal's signature screen-filling Ultimate!
   */
  public triggerUltimate(): boolean {
    if (this.run.phase !== 'playing' || this.run.ultimateCharge < 1) return false;
    this.run.ultimateCharge = 0;

    const spirit = SPIRIT_REGISTRY[this.run.spiritId];
    const mult = this.damageMultiplier();
    this.events.emit({
      type: 'ultimate_cast',
      x: this.run.player.x,
      y: this.run.player.y,
      name: spirit.ultimateName,
      color: spirit.primaryColor,
    });
    // Unleashing an Ultimate purifies hostile enemy bullets around your Spirit!
    this.clearEnemyBulletsInRadius(this.run.player.x, this.run.player.y, 280, spirit.primaryColor);

    if (this.run.spiritId === 'kori') {
      // NINE-TAIL ECLIPSE: 9 spinning aurora laser blades + detonates EVERY Shadow Mark!
      this.run.ultimateActiveSec = 2.8;
      this.detonateShadowMarks(34 * mult);
      this.run.beams = Array.from({ length: 9 }, (_, i) => ({
        angle: (Math.PI * 2 * i) / 9,
        length: 255,
        color: i % 2 === 0 ? 0x38bdf8 : 0xfde047,
      }));
    } else if (this.run.spiritId === 'mizu') {
      // GLACIAL LEVIATHAN: Arena-wide Frost Shatter nova + supercharged Sky Dragons!
      this.run.ultimateActiveSec = 3.2;
      this.addSpellFx('ice_shatter', this.run.player.x, this.run.player.y, 260, 0x67e8f9, 0.55, 0);
      this.events.emit({
        type: 'shockwave',
        x: this.run.player.x,
        y: this.run.player.y,
        maxR: 270,
        color: 0x2dd4bf,
      });
      for (const en of this.run.enemies) {
        const d = Math.hypot(en.x - this.run.player.x, en.y - this.run.player.y);
        if (d < 270) {
          en.soakedSec = 5;
          const a = Math.atan2(en.y - this.run.player.y, en.x - this.run.player.x);
          en.x += Math.cos(a) * 65;
          en.y += Math.sin(a) * 65;
          this.damageEnemy(en, 34 * mult);
        }
      }
      this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 25);
      while (this.run.dragons.length < 2) {
        this.spawnSpiritDragon();
      }
    } else if (this.run.spiritId === 'volt') {
      // OVERLOAD TEMPEST: 2.2s electric storm + overclocks all Laser Prisms & Tesla Pylons!
      this.run.ultimateActiveSec = 2.2;
      this.cdUltTick = 0;
      for (const sm of this.run.summons) sm.overchargedSec = Math.max(sm.overchargedSec, 6);
    } else if (this.run.spiritId === 'noctis') {
      // CITADEL OVERCLOCK: 3.5s 70% Time-Slow + Overcharges ALL Summons + deploys 2 elite Astral Ballistas!
      this.run.ultimateActiveSec = 3.5;
      this.run.timeSlowSec = 3.5;
      this.cdUltTick = 0;
      for (const sm of this.run.summons) sm.overchargedSec = Math.max(sm.overchargedSec, 7);
      for (const side of [-1, 1]) {
        this.spawnSummon(
          'ballista',
          this.run.player.x + side * 62,
          this.run.player.y,
          28 * mult,
          0xfde047,
          16,
          true,
        );
      }
      this.events.emit({ type: 'shockwave', x: this.run.player.x, y: this.run.player.y, maxR: 260, color: 0xc4b5fd });
    } else if (this.run.spiritId === 'sylva') {
      // COLOSSUS AWAKENING: +50% HP, Max Warden Fury, 3 War Banners & Twin Seismic Quakes!
      this.run.ultimateActiveSec = 2.4;
      this.run.furyGauge = 1;
      this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + this.run.player.maxHp * 0.5);
      this.addSpellFx('earth_crater', this.run.player.x, this.run.player.y, 240, 0x34d399, 0.6, 0);
      for (let k = 0; k < 3; k++) {
        const a = (Math.PI * 2 * k) / 3;
        this.spawnSummon(
          'banner',
          this.run.player.x + Math.cos(a) * 85,
          this.run.player.y + Math.sin(a) * 85,
          18 * mult,
          0x34d399,
          10,
          true,
        );
      }
      for (const en of this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 245)) {
        this.damageEnemy(en, 30 * mult);
      }
    } else if (this.run.spiritId === 'aurelia') {
      // SOLAR CATACLYSM: 3s Invulnerability, +30% HP & blazing Meteors!
      this.run.ultimateActiveSec = 2.6;
      this.run.player.invulnSec = 3.0;
      this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + this.run.player.maxHp * 0.3);
      this.cdUltTick = 0;
      this.addSpellFx('fire_blast', this.run.player.x, this.run.player.y, 260, 0xfbbf24, 0.55, 0);
      for (const en of this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 240)) {
        en.burnSec = 4;
        en.burnDps = 10 * mult;
        this.damageEnemy(en, 30 * mult);
      }
    }
    return true;
  }

  public pickDraftChoice(skillId: SkillId): void {
    if (this.run.phase !== 'draft') return;
    const choice = this.run.draftChoices.find((c) => c.skillId === skillId);
    if (!choice) return;

    if (choice.isEvolution) {
      if (!this.run.evolvedSkills.includes(skillId)) {
        this.run.evolvedSkills.push(skillId);
      }
      if (!this.save.discoveredEvolutions.includes(skillId)) {
        this.save.discoveredEvolutions = [...this.save.discoveredEvolutions, skillId];
        persistSave(this.save);
      }
    } else {
      this.run.skills[skillId] = choice.nextLevel;
    }

    if (skillId === 'swiftHarmony') {
      this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 35);
    }

    if (this.run.spiritId === 'sylva') {
      this.syncSylvaStats();
    }

    // Chain next Starting Boon draft if player bought Lv.2/Lv.3 Starting Boon!
    if (this.run.pendingStartingDrafts > 0) {
      this.run.pendingStartingDrafts -= 1;
      this.run.draftChoices = this.rollDraftChoices();
      this.run.phase = 'draft';
      return;
    }

    this.run.draftChoices = [];
    this.run.phase = 'playing';
  }

  public rerollDraftChoices(consumeFree = false): boolean {
    if (this.run.phase !== 'draft') return false;
    if (consumeFree) {
      if (this.run.freeRerollsLeft <= 0) return false;
      this.run.freeRerollsLeft -= 1;
    }
    this.run.draftChoices = this.rollDraftChoices();
    return true;
  }

  public dismissChest(): void {
    if (this.run.phase !== 'chest') return;
    this.run.pendingChestReward = null;
    this.run.phase = 'playing';
  }

  /** Victory Choice 1: Extract after conquering the 5:00 Realm Guardian with 2× Essence! */
  public extractVictory(): void {
    if (this.run.phase !== 'victory') return;
    this.run.runEssence = Math.round(this.run.runEssence * 2);
    this.bankRunStats(1);
    this.run.phase = 'gameover';
    this.events.emit({ type: 'run_over', essenceEarned: Math.floor(this.run.runEssence) });
  }

  /** Victory Choice 2: Descend into Endless Abyss with +50% HP restored and full build! */
  public continueEndless(): void {
    if (this.run.phase !== 'victory') return;
    this.run.endlessMode = true;
    this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + this.run.player.maxHp * 0.5);
    this.run.player.invulnSec = 1.6;
    this.run.phase = 'playing';
    this.events.emit({ type: 'setpiece', title: 'ENDLESS ABYSS', color: 0xe4503f });
  }

  /**
   * Triggers one of 3 choreographed Wave Setpieces:
   * - encirclement: 16 foes form a shrinking ring around the player (Dash breakout!)
   * - stampede: 9 diving Rift Crows sweep across a flank in synchronized warning lanes
   * - thief: a fast panicked Golden Silk Thief flees while dropping Essence -> drops a Relic Chest if caught!
   */
  public triggerSetpiece(forced?: 'encirclement' | 'stampede' | 'thief'): void {
    const order: Array<'encirclement' | 'stampede' | 'thief'> = ['encirclement', 'stampede', 'thief'];
    const kind = forced ?? order[this.setpieceIndex % order.length];
    this.setpieceIndex += 1;

    const px = this.run.player.x;
    const py = this.run.player.y;
    const diff = this.getTimeDifficulty();
    const biome = getMapDefinition(this.run.mapId);

    if (kind === 'encirclement') {
      const count = 16;
      const ringR = 245;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count;
        const enemyKind: EnemyKind = i % 4 === 0 ? biome.signatureEnemy : 'moth';
        this.pushEnemy(enemyKind, px + Math.cos(a) * ringR, py + Math.sin(a) * ringR, diff.hpMult, diff.spdMult);
      }
      this.events.emit({ type: 'setpiece', title: 'ENCIRCLEMENT!', color: 0xe4503f });
    } else if (kind === 'stampede') {
      const side = Math.random() < 0.5 ? -1 : 1;
      const count = 9;
      for (let i = 0; i < count; i++) {
        const sx = px + side * 260;
        const sy = py + (i - (count - 1) / 2) * 34;
        this.pushEnemy('crow', sx, sy, diff.hpMult, diff.spdMult);
        const crow = this.run.enemies[this.run.enemies.length - 1];
        if (crow) {
          crow.aiState = 'telegraph';
          crow.aiTimer = 0.68;
          crow.aimDirX = -side;
          crow.aimDirY = 0;
        }
      }
      this.events.emit({ type: 'setpiece', title: 'CAVALRY STAMPEDE!', color: 0xfb7185 });
    } else {
      const ang = Math.random() * Math.PI * 2;
      this.pushEnemy('thief', px + Math.cos(ang) * 230, py + Math.sin(ang) * 230, diff.hpMult, diff.spdMult);
      this.events.emit({ type: 'setpiece', title: 'GOLDEN SILK THIEF!', color: 0xfde047 });
    }
  }

  public tick(rawDt: number, input: JoystickInput): RunState {
    if (this.run.phase !== 'playing') return this.run;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    this.run.runSec += dt;
    this.run.player.invulnSec = Math.max(0, this.run.player.invulnSec - dt);
    if (this.run.timeSlowSec > 0) this.run.timeSlowSec = Math.max(0, this.run.timeSlowSec - dt);

    // Ascension Rank Unlock: surviving 3:30 (210s) at current max Ascension unlocks next tier (up to A10)!
    if (
      !this.run.dailyChallenge &&
      !this.run.ascensionUnlockedThisRun &&
      this.run.runSec >= 210 &&
      this.run.ascensionLevel === this.save.maxAscensionUnlocked &&
      this.save.maxAscensionUnlocked < 10
    ) {
      this.run.ascensionUnlockedThisRun = true;
      this.save.maxAscensionUnlocked += 1;
      persistSave(this.save);
      this.events.emit({
        type: 'biome_shift',
        biomeName: `ASCENSION ${this.save.maxAscensionUnlocked} UNLOCKED!`,
      });
    }

    // Daily Challenge 60s completion bonus!
    if (
      this.run.dailyChallenge &&
      !this.run.dailyCompletedThisRun &&
      this.run.runSec >= 60
    ) {
      this.run.dailyCompletedThisRun = true;
      if (this.save.completedDailyDate !== this.run.dailyChallenge.dateKey) {
        this.save.completedDailyDate = this.run.dailyChallenge.dateKey;
        this.run.runEssence += this.run.dailyChallenge.bonusEssence;
        persistSave(this.save);
        this.events.emit({
          type: 'biome_shift',
          biomeName: `DAILY COMPLETE +${this.run.dailyChallenge.bonusEssence} ✦`,
        });
      }
    }

    const nextBiome = getBiomeIndexForTime(this.run.runSec, this.startBiomeIndex);
    if (nextBiome !== this.run.biomeIndex) {
      this.run.biomeIndex = nextBiome;
      this.run.mapId = BIOMES[nextBiome].id;
      this.events.emit({ type: 'biome_shift', biomeName: BIOMES[nextBiome].name });
    }

    if (this.run.shrineBuff) {
      this.run.shrineBuff.remainingSec -= dt;
      if (this.run.shrineBuff.remainingSec <= 0) {
        this.run.shrineBuff = null;
      }
    }
    if (this.run.slipstreamSec > 0) {
      this.run.slipstreamSec = Math.max(0, this.run.slipstreamSec - dt);
    }

    if (this.run.flowTimerSec > 0) {
      this.run.flowTimerSec -= dt;
      if (this.run.flowTimerSec <= 0) this.run.flowCombo = 1;
    }

    // Tick Silk Dash cooldown, Silk Fever Overdrive, Chest Alert banner, Shadow Shard haste, Smoke Cloak, Sylva Juggernaut states & Bell of Greed
    if (this.run.chestAlertSec > 0) this.run.chestAlertSec = Math.max(0, this.run.chestAlertSec - dt);
    if (this.run.smokeCloakSec > 0) this.run.smokeCloakSec = Math.max(0, this.run.smokeCloakSec - dt);
    if (this.run.bellowArmorSec > 0) this.run.bellowArmorSec = Math.max(0, this.run.bellowArmorSec - dt);
    if (this.run.helixSpinSec > 0) this.run.helixSpinSec = Math.max(0, this.run.helixSpinSec - dt);
    if (this.run.stoneShield > 0) {
      this.run.stoneShield = Math.max(0, this.run.stoneShield - this.run.player.maxHp * 0.045 * dt);
    }
    if (this.run.arcaneShield > 0) {
      this.run.arcaneShield = Math.max(0, this.run.arcaneShield - this.run.player.maxHp * 0.025 * dt);
    }
    if (this.run.crystalHasteSec > 0) {
      this.run.crystalHasteSec = Math.max(0, this.run.crystalHasteSec - dt);
    }
    if (this.run.phoenixFormSec > 0) {
      this.run.phoenixFormSec = Math.max(0, this.run.phoenixFormSec - dt);
    }
    if (this.run.phoenixRebirthCd > 0) {
      this.run.phoenixRebirthCd = Math.max(0, this.run.phoenixRebirthCd - dt);
    }
    if (this.run.novaSpeedSec > 0) {
      this.run.novaSpeedSec = Math.max(0, this.run.novaSpeedSec - dt);
    }
    if (this.run.heatGauge > 0) {
      this.run.heatGauge = Math.max(0, this.run.heatGauge - dt * 2.2);
    }
    if (this.run.stasisCd > 0) {
      this.run.stasisCd = Math.max(0, this.run.stasisCd - dt);
    }
    if (this.run.stasisHasteSec > 0) {
      this.run.stasisHasteSec = Math.max(0, this.run.stasisHasteSec - dt);
    }
    if (this.run.stasisSec > 0) {
      const prevStasis = this.run.stasisSec;
      this.run.stasisSec = Math.max(0, this.run.stasisSec - dt);
      const regenPct = this.run.evolvedSkills.includes('mizu_stasis') ? 0.35 : 0.25;
      this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + (this.run.player.maxHp * regenPct / 1.5) * dt);
      if (prevStasis > 0 && this.run.stasisSec <= 0 && (this.run.skills.mizu_stasis >= 2 || this.run.evolvedSkills.includes('mizu_stasis'))) {
        this.run.stasisHasteSec = 3.0;
      }
    }
    if (this.run.rimeFocus > 0) {
      this.rimeFocusIdleSec += dt;
      if (this.rimeFocusIdleSec > 4.0) {
        this.run.rimeFocus = Math.max(0, this.run.rimeFocus - dt * 6);
      }
    }
    if (this.run.spiritId === 'volt') {
      if (this.run.faradayCd > 0) {
        this.run.faradayCd = Math.max(0, this.run.faradayCd - dt);
        if (this.run.faradayCd <= 0 && this.run.skills.volt_faraday > 0) {
          this.run.faradayReady = true;
        }
      } else if (this.run.skills.volt_faraday > 0 && !this.run.faradayReady) {
        this.run.faradayReady = true;
      }
      if (this.run.overdriveSec > 0) {
        this.run.overdriveSec = Math.max(0, this.run.overdriveSec - dt);
      }
      if (this.run.overdriveCd > 0) {
        this.run.overdriveCd = Math.max(0, this.run.overdriveCd - dt);
      }
      if (this.run.blinkCd > 0) {
        this.run.blinkCd = Math.max(0, this.run.blinkCd - dt);
      }
      if (this.run.blinkSpeedSec > 0) {
        this.run.blinkSpeedSec = Math.max(0, this.run.blinkSpeedSec - dt);
      }
      if (this.run.gaussSpeedSec > 0) {
        this.run.gaussSpeedSec = Math.max(0, this.run.gaussSpeedSec - dt);
        if (this.run.gaussSpeedSec <= 0) this.run.gaussSpeedStacks = 0;
      }
      if (this.run.voltLensSweepSec > 0) {
        this.run.voltLensSweepSec = Math.max(0, this.run.voltLensSweepSec - dt);
      }
    }
    for (let i = this.run.novaRings.length - 1; i >= 0; i--) {
      const nr = this.run.novaRings[i];
      nr.r += (nr.maxR / 0.55) * dt;
      nr.alpha = Math.max(0, 1 - nr.r / Math.max(1, nr.maxR));
      if (nr.r >= nr.maxR) this.run.novaRings.splice(i, 1);
    }
    if (this.run.rampageSec > 0) {
      const prevRampage = this.run.rampageSec;
      this.run.rampageSec = Math.max(0, this.run.rampageSec - dt);
      if (prevRampage > 0 && this.run.rampageSec <= 0) {
        const jugLv = this.run.skills.sylva_juggernaut;
        if (jugLv >= 3 || this.run.evolvedSkills.includes('sylva_juggernaut')) {
          this.triggerTectonicSlam(this.run.player.x, this.run.player.y, Math.max(1, this.run.skills.sylva_tectonic));
        }
      }
    }
    for (const [eid, cd] of this.sylvaTrampledIds.entries()) {
      const next = cd - dt;
      if (next <= 0) this.sylvaTrampledIds.delete(eid);
      else this.sylvaTrampledIds.set(eid, next);
    }
    if (this.run.spiritId === 'sylva') {
      this.syncSylvaStats();
    }
    if (this.run.shadowShardSec > 0) {
      this.run.shadowShardSec = Math.max(0, this.run.shadowShardSec - dt);
      if (this.run.shadowShardSec <= 0) this.run.shadowShardStacks = 0;
    }
    for (let i = this.run.shadowLinks.length - 1; i >= 0; i--) {
      this.run.shadowLinks[i].life -= dt;
      if (this.run.shadowLinks[i].life <= 0) this.run.shadowLinks.splice(i, 1);
    }
    if (this.run.dashCd > 0) this.run.dashCd = Math.max(0, this.run.dashCd - dt);
    if (this.run.feverSec > 0) {
      this.run.feverSec = Math.max(0, this.run.feverSec - dt);
      this.run.feverGauge = (this.run.feverSec / 10) * 100;
    } else if (this.run.feverGauge > 0) {
      this.run.feverGauge = Math.max(0, this.run.feverGauge - dt * 4.2);
    }
    if (this.run.greedFrenzySec > 0) {
      this.run.greedFrenzySec = Math.max(0, this.run.greedFrenzySec - dt);
      if (this.run.greedFrenzySec <= 0) {
        // Survived the Bell of Greed -> drop a physical Spirit Relic Chest beside the player!
        this.dropRelicChest(this.run.player.x + 56, this.run.player.y - 26, 'Bell of Greed');
        this.events.emit({ type: 'greed_bell', x: this.run.player.x, y: this.run.player.y, active: false });
        this.events.emit({ type: 'shockwave', x: this.run.player.x, y: this.run.player.y, maxR: 210, color: 0xfde047 });
      }
    }

    // 5:00 Realm Guardian Finale Boss (non-Daily runs)
    if (!this.run.dailyChallenge && !this.run.finalBossSpawned && this.run.runSec >= 300) {
      this.run.finalBossSpawned = true;
      const diff = this.getTimeDifficulty();
      const ang = Math.random() * Math.PI * 2;
      this.pushEnemy(
        'boss',
        this.run.player.x + Math.cos(ang) * 320,
        this.run.player.y + Math.sin(ang) * 320,
        diff.hpMult * 1.7,
        diff.spdMult * 1.1,
        true,
      );
      this.events.emit({ type: 'setpiece', title: 'REALM GUARDIAN ARRIVES!', color: 0xfde047 });
    }

    if (this.save.upgrades.vitality > 0 && this.run.player.hp < this.run.player.maxHp) {
      this.run.player.hp = Math.min(
        this.run.player.maxHp,
        this.run.player.hp + this.save.upgrades.vitality * 0.55 * dt,
      );
    }

    const spirit = SPIRIT_REGISTRY[this.run.spiritId];
    const dailyOverclock = this.run.dailyChallenge?.mutatorId === 'overclock' ? 1.18 : 1;
    const hasteMult = this.run.shrineBuff?.kind === 'haste' ? 1.3 : 1;
    const feverSpdMult = this.run.feverSec > 0 ? 1.28 : 1;
    const slipBoost =
      this.run.slipstreamSec > 0
        ? this.run.mapId === 'astral_nebula' || this.run.mapId === 'sunken_sanctum'
          ? 1.7
          : 1.55
        : 1;
    const shardSpdMult = 1 + this.run.shadowShardStacks * 0.06;
    const smokeSpdMult = this.run.smokeCloakSec > 0 ? 1.3 : 1;
    const rampageLv = this.run.skills.sylva_juggernaut;
    const rampageSpdMult =
      this.run.rampageSec > 0
        ? this.run.evolvedSkills.includes('sylva_juggernaut')
          ? 1.65
          : 1.2 + Math.min(0.3, Math.max(0, rampageLv - 1) * 0.075)
        : 1;
    const novaSpdMult = this.run.novaSpeedSec > 0 ? 1.2 : 1;
    const phoenixSpdMult = this.run.phoenixFormSec > 0 ? 1.4 : 1;
    const blinkSpdMult =
      this.run.blinkSpeedSec > 0 ? (this.run.evolvedSkills.includes('volt_blink') ? 1.55 : 1.4) : 1;
    const gaussSpdMult = this.run.spiritId === 'volt' ? 1 + this.run.gaussSpeedStacks * 0.02 : 1;
    let embraceSpdMult = 1;
    if (this.run.spiritId === 'mizu' && (this.run.skills.mizu_embrace >= 3 || this.run.evolvedSkills.includes('mizu_embrace'))) {
      const frozenNear = this.run.enemies.filter(
        (e) => e.hp > 0 && ((e.frozenSec ?? 0) > 0 || (e.brittleSec ?? 0) > 0) && Math.hypot(e.x - this.run.player.x, e.y - this.run.player.y) <= 340,
      ).length;
      if (frozenNear >= 5) embraceSpdMult = this.run.evolvedSkills.includes('mizu_embrace') ? 1.25 : 1.15;
    }
    const maxSpeed =
      this.run.stasisSec > 0
        ? 0
        : spirit.baseSpeed *
          dailyOverclock *
          hasteMult *
          feverSpdMult *
          shardSpdMult *
          smokeSpdMult *
          rampageSpdMult *
          novaSpdMult *
          phoenixSpdMult *
          blinkSpdMult *
          gaussSpdMult *
          embraceSpdMult *
          slipBoost *
          (1 + this.run.skills.swiftHarmony * 0.1);

    if (this.sylvaLeapState) {
      // Cataclysmic Leap: invulnerable airborne arc crashing directly onto the enemy clump!
      const ls = this.sylvaLeapState;
      ls.elapsed += dt;
      const t = Math.min(1, ls.elapsed / ls.duration);
      this.run.leapAirSec = Math.max(0, ls.duration - ls.elapsed);
      const nextX = ls.startX + (ls.targetX - ls.startX) * t;
      const nextY = ls.startY + (ls.targetY - ls.startY) * t;
      this.run.player.vx = (nextX - this.run.player.x) / Math.max(0.001, dt);
      this.run.player.vy = (nextY - this.run.player.y) / Math.max(0.001, dt);
      this.run.player.x = nextX;
      this.run.player.y = nextY;
      if (t >= 1) {
        this.sylvaLeapState = null;
        this.run.leapAirSec = 0;
        this.landCataclysmicLeap(ls);
      }
    } else if (this.run.dashActiveSec > 0) {
      this.run.dashActiveSec = Math.max(0, this.run.dashActiveSec - dt);
      const dashSpd = maxSpeed * 3.25;
      this.run.player.vx = this.run.dashDirX * dashSpd;
      this.run.player.vy = this.run.dashDirY * dashSpd;
      this.checkPerfectDodge();
      this.run.player.x += this.run.player.vx * dt;
      this.run.player.y += this.run.player.vy * dt;
    } else if (input.active) {
      this.run.player.vx += (input.dx * maxSpeed - this.run.player.vx) * Math.min(1, dt * 11);
      this.run.player.vy += (input.dy * maxSpeed - this.run.player.vy) * Math.min(1, dt * 11);
      if (Math.hypot(input.dx, input.dy) > 0.08) {
        const targetHeading = Math.atan2(input.dy, input.dx);
        let diff = targetHeading - this.run.player.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.run.player.heading += diff * Math.min(1, dt * 12);
      }
      this.run.player.x += this.run.player.vx * dt;
      this.run.player.y += this.run.player.vy * dt;
    } else if (this.run.slipstreamSec > 0) {
      this.run.player.vx += (this.run.slipstreamDirX * maxSpeed * 0.8 - this.run.player.vx) * Math.min(1, dt * 6);
      this.run.player.vy += (this.run.slipstreamDirY * maxSpeed * 0.8 - this.run.player.vy) * Math.min(1, dt * 6);
      this.run.player.x += this.run.player.vx * dt;
      this.run.player.y += this.run.player.vy * dt;
    } else {
      this.run.player.vx *= Math.pow(0.06, dt);
      this.run.player.vy *= Math.pow(0.06, dt);
      this.run.player.x += this.run.player.vx * dt;
      this.run.player.y += this.run.player.vy * dt;
    }

    // Smooth sliding collision against solid biome pillars (never traps player)
    for (const obj of this.run.mapObjects) {
      if (obj.kind !== 'pillar') continue;
      const dx = this.run.player.x - obj.x;
      const dy = this.run.player.y - obj.y;
      const d = Math.hypot(dx, dy);
      const minDist = this.run.player.r + obj.r;
      if (d < minDist && d > 0.001) {
        const nx = dx / d;
        const ny = dy / d;
        this.run.player.x = obj.x + nx * minDist;
        this.run.player.y = obj.y + ny * minDist;
      }
    }

    // Volt Core Passive — Kinetic Suit Capacitor: Moving generates electrical charge (0% -> 100%)!
    if (this.run.spiritId === 'volt') {
      const moved = Math.hypot(this.run.player.x - this.lastKineticX, this.run.player.y - this.lastKineticY);
      if (moved > 0.2 && moved < 260) {
        this.run.kineticCharge = Math.min(100, this.run.kineticCharge + moved * 0.34);
      }
      this.lastKineticX = this.run.player.x;
      this.lastKineticY = this.run.player.y;
    }

    // Sample Aurora Silk Ribbon & check Loop-Snap!
    const loopBonusSkill =
      this.run.skills.kori_detonation +
      this.run.skills.mizu_nova +
      this.run.skills.volt_magnetar +
      this.run.skills.noctis_recall +
      this.run.skills.sylva_tectonic +
      this.run.skills.aurelia_meteor;
    const dailyRibbonMult = this.run.dailyChallenge?.mutatorId === 'hyper_ribbon' ? 1.65 : 1;
    const maxRibbonPts = Math.round(
      44 *
        spirit.ribbonBonus *
        dailyRibbonMult *
        (1 +
          this.save.upgrades.silkReach * 0.22 +
          this.run.skills.silkOverdrive * 0.18 +
          loopBonusSkill * 0.12),
    );
    const lastPt = this.run.ribbon[this.run.ribbon.length - 1];
    if (!lastPt || Math.hypot(this.run.player.x - lastPt.x, this.run.player.y - lastPt.y) >= 11) {
      this.run.ribbon.push({ x: this.run.player.x, y: this.run.player.y });
      if (this.run.ribbon.length > maxRibbonPts) this.run.ribbon.shift();
      this.checkLoopSnap();
    }

    // Rebuild Spatial Hash & refresh Live Loop-Snap Preview
    this.enemyHash.clear();
    for (const en of this.run.enemies) this.enemyHash.insert(en);
    this.previewTickAccum += dt;
    if (this.previewTickAccum >= 0.05) {
      this.previewTickAccum = 0;
      this.updateLoopPreview();
    }

    this.updateWaveSpawning(dt);
    this.updateActiveUltimate(dt);

    if (this.run.spiritId === 'kori') this.updateKoriKit(dt);
    else if (this.run.spiritId === 'mizu') this.updateMizuKit(dt);
    else if (this.run.spiritId === 'volt') this.updateVoltKit(dt);
    else if (this.run.spiritId === 'noctis') this.updateNoctisKit(dt);
    else if (this.run.spiritId === 'sylva') this.updateSylvaKit(dt);
    else this.updateAureliaKit(dt);

    this.updateSummons(dt);
    this.updateZones(dt);
    this.updateMapObjects(dt);
    this.updateMapEvents(dt);
    this.updateProjectiles(dt);
    this.updateEnemies(dt);
    this.updateGems(dt);
    this.updateChests(dt);

    // Gentle Fury decay when out of combat for Sylva Warden Warrior
    if (this.run.furyGauge > 0) {
      this.run.furyGauge = Math.max(0, this.run.furyGauge - dt * 0.08);
    }

    // Decay transient VFX arrays
    this.run.arcs = this.run.arcs.filter((a) => (a.life -= dt * 5.2) > 0);
    this.run.skyBolts = this.run.skyBolts.filter((b) => (b.life -= dt * 3.8) > 0);
    this.run.spellFx = this.run.spellFx.filter((fx) => (fx.life -= dt) > 0);

    return this.run;
  }

  private createFreshRunState(
    spiritId: SpiritId,
    phase: RunState['phase'],
    dailyChallenge: DailyChallenge | null = null,
    mapId: MapId = this.save.selectedMap,
  ): RunState {
    const spirit = SPIRIT_REGISTRY[spiritId];
    const maxHp = spirit.baseHp + this.save.upgrades.vitality * 25;
    const skills = createZeroSkills();
    skills[spirit.starterSkill] = 1;

    return {
      phase,
      spiritId,
      ribbonSkinId: this.save.selectedRibbon,
      ascensionLevel: dailyChallenge ? 0 : this.save.selectedAscension,
      ascensionUnlockedThisRun: false,
      dailyChallenge,
      dailyCompletedThisRun: false,
      runSec: 0,
      mapId,
      biomeIndex: getMapIndex(mapId),
      mapObjects: [],
      activeEvent: null,
      shrineBuff: null,
      slipstreamSec: 0,
      slipstreamDirX: 0,
      slipstreamDirY: 0,
      dashCd: 0,
      dashMaxCd: 2.2,
      dashActiveSec: 0,
      dashDirX: 1,
      dashDirY: 0,
      feverGauge: 0,
      feverSec: 0,
      bloodPactStacks: 0,
      greedFrenzySec: 0,
      chestAlertSec: 0,
      chestAlertLabel: '',
      finalBossSpawned: false,
      endlessMode: false,
      loopPreview: null,
      kills: 0,
      bestSnap: 0,
      flowCombo: 1,
      flowTimerSec: 0,
      runEssence: 0,
      level: 1,
      xp: 0,
      xpNeed: 64,
      reviveUsed: false,
      freeRerollsLeft: this.save.upgrades.freeRerolls,
      pendingStartingDrafts: phase === 'playing' ? this.save.upgrades.startingBoon : 0,
      ultimateCharge: 0.35, // Starts partially charged so players reach their first epic Ult quickly!
      ultimateActiveSec: 0,
      timeSlowSec: 0,
      player: {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        heading: -Math.PI / 2,
        r: 14,
        hp: maxHp,
        maxHp,
        invulnSec: 0,
      },
      ribbon: [{ x: 0, y: 0 }],
      enemies: [],
      projectiles: [],
      gems: [],
      chests: [],
      pendingChestReward: null,
      clones: [],
      lotuses: [],
      dragons: [],
      pylons: [],
      totems: [],
      zones: [],
      summons: [],
      spellFx: [],
      arcs: [],
      shadowLinks: [],
      skyBolts: [],
      beams: [],
      furyGauge: 0,
      arcaneCastCount: 0,
      commandTargetId: null,
      shadowShardStacks: 0,
      shadowShardSec: 0,
      wardCharges: 0,
      wardMaxCharges: 0,
      smokeCloakSec: 0,
      gritGauge: 0,
      gritMax: 0,
      stoneShield: 0,
      rampageSec: 0,
      leapAirSec: 0,
      bellowArmorSec: 0,
      helixSpinSec: 0,
      sylvaArmor: spiritId === 'sylva' ? 10 : 0,
      arcaneShield: 0,
      scrapGears: 0,
      crystalHasteSec: 0,
      crystalGemCount: 0,
      conduitLinks: [],
      heatGauge: 0,
      phoenixFormSec: 0,
      phoenixRebirthCd: 0,
      novaSpeedSec: 0,
      novaRings: [],
      rimeFocus: 0,
      shatterCount: 0,
      stasisSec: 0,
      stasisCd: 0,
      stasisHasteSec: 0,
      kineticCharge: 0,
      faradayReady: false,
      faradayCd: 0,
      overdriveSec: 0,
      overdriveCd: 0,
      blinkCd: 0,
      blinkSpeedSec: 0,
      gaussSpeedStacks: 0,
      gaussSpeedSec: 0,
      voltLensSweepSec: 0,
      voltLensAngle: 0,
      skills,
      evolvedSkills: [],
      orbitAngle: 0,
      draftChoices: [],
    };
  }

  private addUltimateCharge(amount: number): void {
    if (this.run.ultimateActiveSec > 0) return;
    const dailyMult = this.run.dailyChallenge?.mutatorId === 'overclock' ? 2 : 1;
    const rate = (1 + this.run.skills.silkOverdrive * 0.25) * dailyMult;
    this.run.ultimateCharge = Math.min(1, this.run.ultimateCharge + amount * rate);
  }

  private addFever(amount: number): void {
    if (this.run.feverSec > 0) return;
    this.run.feverGauge = Math.min(100, this.run.feverGauge + amount);
    if (this.run.feverGauge >= 100) {
      this.run.feverSec = 10.0;
      this.run.feverGauge = 100;
      this.events.emit({ type: 'fever_start', x: this.run.player.x, y: this.run.player.y });
      this.events.emit({ type: 'shockwave', x: this.run.player.x, y: this.run.player.y, maxR: 220, color: 0xfde047 });
    }
  }

  private checkPerfectDodge(): void {
    if (this.perfectDodgeUsedThisDash) return;
    const px = this.run.player.x;
    const py = this.run.player.y;
    const pr = this.run.player.r;

    let grazed = false;
    for (const p of this.run.projectiles) {
      if (!p.friendly && Math.hypot(p.x - px, p.y - py) < p.r + pr + 36) {
        grazed = true;
        break;
      }
    }
    if (!grazed) {
      for (const en of this.run.enemies) {
        const d = Math.hypot(en.x - px, en.y - py);
        const threatening =
          en.aiState === 'action' || en.chargePhase === 'charging' || d < en.r + pr + 22;
        if (threatening && d < en.r + pr + 34) {
          grazed = true;
          break;
        }
      }
    }
    if (!grazed) return;

    this.perfectDodgeUsedThisDash = true;
    this.run.dashCd = 0; // Instant Dash reset for skilled chained dodges!
    this.addUltimateCharge(0.18);
    this.addFever(24);
    const counterDmg = 20 * this.damageMultiplier();
    for (const en of this.enemyHash.queryRadius(px, py, 120)) {
      if (en.kind !== 'boss') {
        const a = Math.atan2(en.y - py, en.x - px);
        en.kbVx = Math.cos(a) * 210;
        en.kbVy = Math.sin(a) * 210;
      }
      this.damageEnemy(en, counterDmg);
    }
    this.events.emit({ type: 'perfect_dodge', x: px, y: py });
  }

  private updateLoopPreview(): void {
    const candidate = findLoopPreviewPolygon(this.run.ribbon, 175, 8);
    if (!candidate) {
      this.run.loopPreview = null;
      return;
    }
    const enemyIds: number[] = [];
    for (const en of this.run.enemies) {
      if (en.hp > 0 && pointInPolygon(en.x, en.y, candidate.poly)) {
        enemyIds.push(en.id);
      }
    }
    if (enemyIds.length < 2) {
      this.run.loopPreview = null;
      return;
    }
    const c = polygonCentroid(candidate.poly);
    this.run.loopPreview = {
      anchor: candidate.anchor,
      centroid: { x: c.x, y: c.y },
      count: enemyIds.length,
      enemyIds,
    };
  }

  private damageMultiplier(): number {
    const shrineFury = this.run.shrineBuff?.kind === 'fury' ? 1.45 : 1;
    const warriorFury = this.run.spiritId === 'sylva' ? 1 + this.run.furyGauge * 0.35 : 1;
    const feverMult = this.run.feverSec > 0 ? 1.35 : 1;
    return (1 + this.save.upgrades.astralMight * 0.2) * shrineFury * warriorFury * feverMult;
  }

  private cdrMult(): number {
    const feverCdr = this.run.feverSec > 0 ? 0.68 : 1;
    const shardCdr = Math.max(0.62, 1 - this.run.shadowShardStacks * 0.06);
    const crystalCdr = this.run.crystalHasteSec > 0 ? 0.9 : 1;
    const heatCdr = this.run.spiritId === 'aurelia' ? 1 - (this.run.heatGauge / 100) * 0.25 : 1;
    const stasisCdr = this.run.stasisHasteSec > 0 ? (this.run.evolvedSkills.includes('mizu_stasis') ? 0.6 : 0.66) : 1;
    const faradayCdr =
      this.run.spiritId === 'volt' &&
      this.run.faradayReady &&
      (this.run.skills.volt_faraday >= 3 || this.run.evolvedSkills.includes('volt_faraday'))
        ? this.run.evolvedSkills.includes('volt_faraday')
          ? 0.75
          : 0.85
        : 1;
    return Math.max(
      0.26,
      (1 - this.run.skills.arcaneHaste * 0.11) * feverCdr * shardCdr * crystalCdr * heatCdr * stasisCdr * faradayCdr,
    );
  }

  private aoeMult(): number {
    const warriorFury = this.run.spiritId === 'sylva' ? 1 + this.run.furyGauge * 0.45 : 1;
    const heatAoe = this.run.spiritId === 'aurelia' ? 1 + (this.run.heatGauge / 100) * 0.4 : 1;
    return (1 + this.run.skills.titanReach * 0.16) * warriorFury * heatAoe;
  }

  private consumeSpellEcho(): boolean {
    if (this.run.spiritId === 'aurelia') {
      this.run.arcaneCastCount += 1;
      if (this.run.arcaneCastCount >= 4) {
        this.run.arcaneCastCount = 0;
        this.events.emit({
          type: 'shockwave',
          x: this.run.player.x,
          y: this.run.player.y,
          maxR: 62,
          color: 0xfde047,
        });
        return true;
      }
    }
    return this.run.skills.echoCast > 0 && Math.random() < this.run.skills.echoCast * 0.18;
  }

  private addSpellFx(
    kind: SpellFxKind,
    x: number,
    y: number,
    r: number,
    color: number,
    duration: number,
    angle = 0,
    x2?: number,
    y2?: number,
  ): void {
    if (this.run.spellFx.length > 64) this.run.spellFx.shift();
    this.run.spellFx.push({
      id: this.nextId++,
      kind,
      x,
      y,
      x2,
      y2,
      angle,
      r,
      color,
      life: duration,
      maxLife: duration,
    });
    if (kind === 'melee_arc' || kind === 'x_slash' || kind === 'falling_sword') {
      this.events.emit({ type: 'sfx', kind: 'slash' });
      this.clearEnemyBulletsInRadius(x, y, r + 14, color);
    } else if (kind === 'earth_crater') {
      this.events.emit({ type: 'sfx', kind: 'slam' });
      this.clearEnemyBulletsInRadius(x, y, r + 12, color);
    } else if (kind === 'ice_shatter') {
      this.events.emit({ type: 'sfx', kind: 'ice' });
      this.clearEnemyBulletsInRadius(x, y, r + 12, color);
    } else if (kind === 'meteor_drop' || kind === 'fire_blast') {
      this.events.emit({ type: 'sfx', kind: 'explosion' });
      this.clearEnemyBulletsInRadius(x, y, r + 14, color);
    } else if (kind === 'rail_beam' || kind === 'emp_grid') {
      this.events.emit({ type: 'sfx', kind: 'electric' });
      if (kind === 'rail_beam' && x2 !== undefined && y2 !== undefined) {
        this.clearEnemyBulletsAlongSegment(x, y, x2, y2, Math.max(24, r + 10), color);
      } else {
        this.clearEnemyBulletsInRadius(x, y, r + 12, color);
      }
    }
  }

  /** Vampire-Survivors-style defensive skill clarity: active skills slice & vaporize hostile bullets! */
  private clearEnemyBulletsInRadius(x: number, y: number, r: number, sparkColor = 0xfef08a): number {
    let cleared = 0;
    for (let i = this.run.projectiles.length - 1; i >= 0; i--) {
      const p = this.run.projectiles[i];
      if (p.friendly) continue;
      if (Math.hypot(p.x - x, p.y - y) <= r + p.r) {
        this.run.projectiles.splice(i, 1);
        cleared += 1;
        if (cleared <= 6) {
          this.events.emit({ type: 'burst', x: p.x, y: p.y, color: sparkColor, count: 3 });
        }
      }
    }
    return cleared;
  }

  /** Vaporize hostile bullets enclosed inside a snapped Silk Ribbon loop polygon! */
  private clearEnemyBulletsInPolygon(poly: Vec2[], sparkColor = 0xfef08a): number {
    let cleared = 0;
    for (let i = this.run.projectiles.length - 1; i >= 0; i--) {
      const p = this.run.projectiles[i];
      if (p.friendly) continue;
      if (pointInPolygon(p.x, p.y, poly)) {
        this.run.projectiles.splice(i, 1);
        cleared += 1;
        if (cleared <= 6) {
          this.events.emit({ type: 'burst', x: p.x, y: p.y, color: sparkColor, count: 3 });
        }
      }
    }
    return cleared;
  }

  /** Vaporize hostile bullets along a Railbeam / Piercing Beam segment */
  private clearEnemyBulletsAlongSegment(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    halfWidth: number,
    sparkColor = 0x67e8f9,
  ): number {
    let cleared = 0;
    const vx = x2 - x1;
    const vy = y2 - y1;
    const lenSq = Math.max(1, vx * vx + vy * vy);
    for (let i = this.run.projectiles.length - 1; i >= 0; i--) {
      const p = this.run.projectiles[i];
      if (p.friendly) continue;
      const t = Math.max(0, Math.min(1, ((p.x - x1) * vx + (p.y - y1) * vy) / lenSq));
      const cx = x1 + vx * t;
      const cy = y1 + vy * t;
      if (Math.hypot(p.x - cx, p.y - cy) <= halfWidth + p.r) {
        this.run.projectiles.splice(i, 1);
        cleared += 1;
        if (cleared <= 6) {
          this.events.emit({ type: 'burst', x: p.x, y: p.y, color: sparkColor, count: 3 });
        }
      }
    }
    return cleared;
  }

  /** Drop a physical Boss/Event Relic Chest onto the battlefield with a brief drop-bounce & alert banner */
  private dropRelicChest(x: number, y: number, bossName: string): void {
    this.run.chests.push({
      id: this.nextId++,
      x,
      y,
      pulse: 0,
      bossName,
      pickupDelaySec: 0.55,
    });
    this.run.chestAlertSec = 5.5;
    this.run.chestAlertLabel = bossName;
    this.events.emit({ type: 'chest_dropped', x, y, bossName });
  }

  private isNoctisStationaryTurret(kind: SummonKind): boolean {
    return (
      kind === 'ballista' ||
      kind === 'gatling' ||
      kind === 'tesla' ||
      kind === 'brazier' ||
      kind === 'gravityTurret' ||
      kind === 'mortar'
    );
  }

  private getNoctisConstructDmgMult(): number {
    return (1 + this.run.scrapGears * 0.005) * this.damageMultiplier();
  }

  private getNoctisConstructCritBonus(): number {
    const cLv = this.run.skills.noctis_conduit;
    if (this.run.spiritId !== 'noctis' || cLv <= 0) return 0;
    return this.run.evolvedSkills.includes('noctis_conduit') ? 0.35 : 0.2;
  }

  private siphonArcaneShield(dealtDmg: number): void {
    if (this.run.spiritId !== 'noctis' || this.run.skills.noctis_conduit <= 0 || dealtDmg <= 0) return;
    const ratio = this.run.evolvedSkills.includes('noctis_conduit') ? 0.22 : 0.15;
    const cap = this.run.player.maxHp * 0.75;
    this.run.arcaneShield = Math.min(cap, this.run.arcaneShield + dealtDmg * ratio);
  }

  private dropShadowGears(x: number, y: number): void {
    const sLv = this.run.skills.noctis_salvage;
    if (this.run.spiritId !== 'noctis' || sLv <= 0 || this.run.gems.length >= 210) return;
    const count = this.run.evolvedSkills.includes('noctis_salvage') ? 3 : sLv >= 2 ? 2 : 1;
    for (let k = 0; k < count; k++) {
      this.run.gems.push({
        id: this.nextId++,
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 26,
        kind: 'gear',
        value: 1,
        magnetized: false,
      });
    }
  }

  private shaveNoctisSummonCds(sec = 0.5): void {
    this.cdNoctisBallista = Math.max(0, this.cdNoctisBallista - sec);
    this.cdNoctisGatling = Math.max(0, this.cdNoctisGatling - sec);
    this.cdNoctisTesla = Math.max(0, this.cdNoctisTesla - sec);
    this.cdNoctisBrazier = Math.max(0, this.cdNoctisBrazier - sec);
    this.cdNoctisGravity = Math.max(0, this.cdNoctisGravity - sec);
    this.cdNoctisGolemRespawn = Math.max(0, this.cdNoctisGolemRespawn - sec);
    this.cdNoctisMites = Math.max(0, this.cdNoctisMites - sec);
    this.cdNoctisMortar = Math.max(0, this.cdNoctisMortar - sec);
    this.cdNoctisStarfall = Math.max(0, this.cdNoctisStarfall - sec);
    this.cdNoctisRecall = Math.max(0, this.cdNoctisRecall - sec);
  }

  /**
   * Core Passive 3 — Construct Cap & Scrap Detonation (+ Gravity Freezing Nova + Scrap Salvage Gear Drops!)
   */
  private detonateConstruct(s: SummonEntity, reason: 'cap' | 'expire' | 'death'): void {
    const aoe = this.aoeMult();
    if (reason === 'cap') {
      // Replacing past deployment cap violently detonates the oldest construct in heavy AoE shrapnel!
      const blastR = 105 * aoe;
      const blastDmg = Math.max(26, s.dmg * 2.2) * (1 + this.run.scrapGears * 0.005);
      this.addSpellFx('fire_blast', s.x, s.y, blastR, 0xfbbf24, 0.44, 0);
      this.events.emit({ type: 'shockwave', x: s.x, y: s.y, maxR: blastR, color: 0xf97316 });
      this.events.emit({ type: 'burst', x: s.x, y: s.y, color: 0xfde047, count: 14 });
      for (const en of this.enemyHash.queryRadius(s.x, s.y, blastR)) {
        if (en.hp <= 0) continue;
        this.damageEnemy(en, blastDmg, { fromConstruct: true });
      }
      if (this.run.projectiles.length < 105) {
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI * 2 * k) / 6 + Math.random() * 0.3;
          this.run.projectiles.push({
            id: this.nextId++,
            x: s.x,
            y: s.y,
            vx: Math.cos(a) * 340,
            vy: Math.sin(a) * 340,
            r: 5.5,
            dmg: blastDmg * 0.45,
            color: 0xfde68a,
            life: 0.55,
            homing: false,
            friendly: true,
            pierce: 1,
            fromConstruct: true,
            style: 'needle',
            heading: a,
          });
        }
      }
    } else if (s.kind === 'gravityTurret' && reason === 'expire') {
      // Gravity-Well Sentinel expiry: detonates in a freezing nova!
      const novaR = (s.evolved ? 175 : 132) * aoe;
      const novaDmg = Math.max(24, s.dmg * 2.1);
      this.addSpellFx('ice_shatter', s.x, s.y, novaR, 0x67e8f9, 0.48, 0);
      this.events.emit({ type: 'shockwave', x: s.x, y: s.y, maxR: novaR, color: 0x818cf8 });
      for (const en of this.enemyHash.queryRadius(s.x, s.y, novaR)) {
        if (en.hp <= 0) continue;
        en.soakedSec = 4.2;
        en.gravitySlowSec = Math.max(en.gravitySlowSec ?? 0, 2.5);
        this.damageEnemy(en, novaDmg, { fromConstruct: true });
      }
    }

    if (this.isNoctisStationaryTurret(s.kind) || s.kind === 'golem') {
      this.dropShadowGears(s.x, s.y);
    }
  }

  /** Proximity Mine-Layer detonation with shrapnel, armor shred & adjacent mine chain-detonation! */
  private detonateShadowMine(mine: SummonEntity, chainDepth = 0): void {
    const aoe = this.aoeMult();
    const lv = Math.max(1, this.run.skills.noctis_mines);
    const evolved = this.run.evolvedSkills.includes('noctis_mines');
    const chainBonus = chainDepth > 0 ? 1.35 : 1.0;
    const blastR = (evolved ? 115 : 82 + lv * 6) * aoe;
    const dmg = mine.dmg * chainBonus;

    this.addSpellFx('fire_blast', mine.x, mine.y, blastR, 0xfb7185, 0.4, 0);
    this.events.emit({ type: 'burst', x: mine.x, y: mine.y, color: 0xfda4af, count: 10 });
    for (const en of this.enemyHash.queryRadius(mine.x, mine.y, blastR)) {
      if (en.hp <= 0) continue;
      if (lv >= 2 || evolved) en.armorShredSec = Math.max(en.armorShredSec ?? 0, 4.0);
      this.damageEnemy(en, dmg, { fromConstruct: true });
    }
    if (this.run.projectiles.length < 105) {
      const shards = evolved ? 6 : 4;
      for (let k = 0; k < shards; k++) {
        const a = (Math.PI * 2 * k) / shards + Math.random() * 0.4;
        this.run.projectiles.push({
          id: this.nextId++,
          x: mine.x,
          y: mine.y,
          vx: Math.cos(a) * 320,
          vy: Math.sin(a) * 320,
          r: 4.5,
          dmg: dmg * 0.42,
          color: 0xfb7185,
          life: 0.45,
          homing: false,
          friendly: true,
          pierce: 0,
          fromConstruct: true,
          style: 'needle',
          heading: a,
        });
      }
    }

    // Chain-detonate adjacent shadow-mines within 108px (collect first so recursive splices never invalidate indices)!
    if ((lv >= 2 || evolved) && chainDepth < 3) {
      const chained: SummonEntity[] = [];
      for (let j = this.run.summons.length - 1; j >= 0; j--) {
        const other = this.run.summons[j];
        if (!other || other.kind !== 'shadowMine' || other.id === mine.id) continue;
        if (Math.hypot(other.x - mine.x, other.y - mine.y) <= 108) {
          this.run.summons.splice(j, 1);
          chained.push(other);
        }
      }
      for (const nextMine of chained) {
        this.detonateShadowMine(nextMine, chainDepth + 1);
      }
    }
  }

  /** Starfall Target-Painter: drops a 0.9s tracking orbital artillery beacon! */
  private triggerStarfallStrike(
    x: number,
    y: number,
    dmg: number,
    rad: number,
    targetEnemyId?: number,
    remainingWaves = 1,
  ): void {
    this.run.zones.push({
      id: this.nextId++,
      kind: 'starfallBeacon',
      x,
      y,
      r: rad,
      poly: [],
      life: 0.9,
      maxLife: 0.9,
      tickCd: 99,
      dmg,
      color: 0xe879f9,
      targetEnemyId,
      remainingWaves,
      fromConstruct: true,
    });
  }

  private getMaxSummonsForKind(kind: SummonKind, evolved: boolean): number {
    const s = this.run.skills;
    if (kind === 'ballista') return evolved ? 6 : Math.min(5, 3 + Math.floor(Math.max(0, s.noctis_ballista - 1) / 2));
    if (kind === 'gatling') return evolved ? 5 : 4;
    if (kind === 'tesla') return evolved ? 7 : Math.min(6, 4 + Math.floor(Math.max(0, s.noctis_tesla - 1) / 2));
    if (kind === 'brazier') return evolved ? 4 : 3;
    if (kind === 'gravityTurret') return evolved ? 3 : 2;
    if (kind === 'mortar') return evolved ? 4 : 3;
    if (kind === 'golem') return evolved ? 4 : Math.min(3, 1 + Math.floor(Math.max(0, s.noctis_golem - 1) / 2));
    if (kind === 'crystalGolem') return evolved ? 3 : s.noctis_crystal >= 3 ? 2 : 1;
    if (kind === 'mineLayer') return 1;
    if (kind === 'shadowMine') return 14;
    if (kind === 'emberMite') return 18;
    if (kind === 'fireWisp') {
      const wLv = this.run.skills.aurelia_wisps;
      return evolved ? 12 : Math.min(10, Math.round(4 + Math.max(0, wLv - 1) * 1.5));
    }
    if (kind === 'hydra') return evolved ? 3 : 2;
    if (kind === 'prism') return evolved ? 3 : 2;
    if (kind === 'banner') return 3;
    return 6;
  }

  private spawnSummon(
    kind: SummonKind,
    x: number,
    y: number,
    dmg: number,
    color: number,
    life: number,
    evolved = false,
    extra?: Partial<SummonEntity>,
  ): SummonEntity {
    const maxOfKind = this.getMaxSummonsForKind(kind, evolved);
    const same = this.run.summons.filter((s) => s.kind === kind);
    if (same.length >= maxOfKind) {
      const oldestIdx = this.run.summons.findIndex((s) => s.kind === kind);
      if (oldestIdx >= 0) {
        const oldest = this.run.summons[oldestIdx];
        this.run.summons.splice(oldestIdx, 1);
        if (this.run.spiritId === 'noctis' && this.isNoctisStationaryTurret(kind)) {
          this.detonateConstruct(oldest, 'cap');
        }
      }
    }
    const entity: SummonEntity = {
      id: this.nextId++,
      kind,
      x,
      y,
      aimAngle: this.run.player.heading,
      life,
      maxLife: life,
      cd: kind === 'gatling' ? 0.12 : 0.25,
      dmg,
      r:
        kind === 'golem'
          ? 20
          : kind === 'emberMite'
            ? 10
            : kind === 'shadowMine'
              ? 12
              : kind === 'banner'
                ? 92
                : kind === 'sigil'
                  ? 62
                  : 16,
      color,
      overchargedSec: 0,
      recoil: 0,
      evolved,
      shotCount: 0,
      ...extra,
    };
    this.run.summons.push(entity);
    return entity;
  }

  private triggerMeleeCleave(
    x: number,
    y: number,
    heading: number,
    radius: number,
    arcHalfRad: number,
    dmg: number,
    color: number,
    knockback: number,
    applyMark = false,
  ): number {
    const scaledR = radius * this.aoeMult();
    this.addSpellFx('melee_arc', x, y, scaledR, color, 0.28, heading);
    let hits = 0;
    for (const en of this.enemyHash.queryRadius(x, y, scaledR + 16)) {
      const dx = en.x - x;
      const dy = en.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > scaledR + en.r) continue;
      if (arcHalfRad < Math.PI - 0.05) {
        let diff = Math.atan2(dy, dx) - heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) > arcHalfRad) continue;
      }
      hits += 1;
      if (applyMark) {
        this.applyShadowMark(en, 5.0, 1);
        this.addSpellFx('x_slash', en.x, en.y, en.r + 12, color, 0.24, Math.atan2(dy, dx));
      } else {
        this.events.emit({ type: 'burst', x: en.x, y: en.y, color, count: 4 });
      }
      if (knockback > 0 && en.kind !== 'boss') {
        en.kbVx = (dx / d) * knockback;
        en.kbVy = (dy / d) * knockback;
      }
      this.damageEnemy(en, dmg);
    }
    if (hits > 0 && this.run.spiritId === 'sylva') {
      this.run.furyGauge = Math.min(1, this.run.furyGauge + Math.min(0.25, hits * 0.06));
    }
    return hits;
  }

  /** Brand an enemy with a Kori Shadow Mark (stacks up to 5, applies Mark of the Unseen slow if owned) */
  private applyShadowMark(en: EnemyEntity, duration = 5.0, stacksToAdd = 1): void {
    if (en.hp <= 0) return;
    en.markSec = Math.max(en.markSec ?? 0, duration);
    en.markStacks = Math.min(5, Math.max(1, (en.markStacks ?? 0) + stacksToAdd));
    if (this.run.skills.kori_unseen > 0) {
      en.markSlowSec = Math.max(en.markSlowSec ?? 0, duration);
    }
  }

  /** Automatic Shadow Mark Chain-Reaction Engine: pops on enemy death OR after 5 hits! */
  private triggerShadowMarkPayoff(en: EnemyEntity, onKill: boolean): void {
    if (this.markChainDepth >= 2) return;
    this.markChainDepth += 1;
    try {
      const mult = this.damageMultiplier();
      const aoe = this.aoeMult();
      const detLv = this.run.skills.kori_detonation;
      const detEvolved = this.run.evolvedSkills.includes('kori_detonation');
      const stacks = Math.max(1, en.markStacks ?? 1);

      this.addSpellFx('x_slash', en.x, en.y, en.r + 18, 0xf472b6, 0.32, Math.random() * Math.PI);

      // Base Assassin chain payoff: launch a homing shadow needle from the popped target onto the toughest/nearest foe!
      if (this.run.projectiles.length < 95) {
        const candidates = this.enemyHash
          .queryRadius(en.x, en.y, 320)
          .filter((cand) => cand.hp > 0 && cand.id !== en.id);
        if (candidates.length > 0) {
          // Prioritize elites / bosses / highest HP so weak mobs chain onto tanky elites!
          candidates.sort((a, b) => b.maxHp - a.maxHp);
          const next = candidates[0];
          const ang = Math.atan2(next.y - en.y, next.x - en.x);
          this.run.projectiles.push({
            id: this.nextId++,
            x: en.x,
            y: en.y,
            vx: Math.cos(ang) * 390,
            vy: Math.sin(ang) * 390,
            r: 5,
            dmg: (11 + stacks * 4) * mult,
            color: 0xf472b6,
            life: 1.4,
            homing: true,
            friendly: true,
            pierce: 0,
            appliesMark: true,
            style: 'kunai',
            heading: ang,
          });
        }
      }

      // Umbral Detonation: dark-crimson AoE burst that spreads fresh Shadow Marks to survivors!
      if (detLv > 0 || !onKill) {
        const blastR = (detEvolved ? 165 : detLv > 0 ? 82 + detLv * 14 : 62) * aoe;
        const blastDmg = (detEvolved ? 46 : detLv > 0 ? 18 + detLv * 6.5 : 10) * (1 + (stacks - 1) * 0.25) * mult;
        this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: blastR, color: 0xe4503f });
        this.events.emit({ type: 'burst', x: en.x, y: en.y, color: 0xf472b6, count: 10 });
        if (detLv > 0) {
          this.addSpellFx('fire_blast', en.x, en.y, blastR * 0.85, 0xe4503f, 0.34, 0);
        }
        const spreadLimit = detEvolved ? 4 : detLv >= 4 ? 3 : detLv > 0 ? 2 : 0;
        let spreadCount = 0;
        for (const other of this.enemyHash.queryRadius(en.x, en.y, blastR)) {
          if (other.id === en.id || other.hp <= 0) continue;
          this.damageEnemy(other, blastDmg, { skipMarkHitCount: true });
          if (other.hp > 0 && spreadCount < spreadLimit && (other.markSec ?? 0) <= 0) {
            this.applyShadowMark(other, 5.0, 1);
            spreadCount += 1;
          }
        }
      }
    } finally {
      this.markChainDepth -= 1;
    }
  }

  /** Smoke Bomb Veil: drops a blinding smoke cloud wiping enemy bullets, slowing foes 55% & granting phase-cloak! */
  private triggerSmokeBomb(): boolean {
    const smokeLv = this.run.skills.kori_smoke;
    if (this.run.spiritId !== 'kori' || smokeLv <= 0 || this.cdKoriSmoke > 0) return false;
    const evolved = this.run.evolvedSkills.includes('kori_smoke');
    const cds = [7.5, 6.4, 5.4, 4.5, 3.6];
    this.cdKoriSmoke = (evolved ? 2.8 : cds[Math.min(4, smokeLv - 1)]) * this.cdrMult();

    const px = this.run.player.x;
    const py = this.run.player.y;
    const rad = (evolved ? 155 : 95 + smokeLv * 11) * this.aoeMult();
    const cloakSec = evolved ? 2.2 : 1.0 + (smokeLv - 1) * 0.2;
    this.run.smokeCloakSec = Math.max(this.run.smokeCloakSec, cloakSec);
    this.run.player.invulnSec = Math.max(this.run.player.invulnSec, cloakSec);
    if (evolved) {
      this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 12);
    }

    // Wipe hostile bullets inside the smoke burst & blind/mark nearby foes!
    this.clearEnemyBulletsInRadius(px, py, rad + 20, 0x94a3b8);
    for (const en of this.enemyHash.queryRadius(px, py, rad)) {
      en.markSlowSec = Math.max(en.markSlowSec ?? 0, 2.5);
      en.shootCd = Math.max(en.shootCd, 2.0);
      this.applyShadowMark(en, 5.0, 1);
    }

    const dur = evolved ? 6.8 : 3.8 + smokeLv * 0.55;
    this.run.zones.push({
      id: this.nextId++,
      kind: 'smoke',
      x: px,
      y: py,
      r: rad,
      poly: [],
      life: dur,
      maxLife: dur,
      tickCd: 0.3,
      dmg: 0,
      color: 0x94a3b8,
    });
    this.events.emit({ type: 'ward_block', x: px, y: py, kind: 'smoke' });
    this.events.emit({ type: 'shockwave', x: px, y: py, maxR: rad, color: 0x94a3b8 });
    return true;
  }

  private detonateShadowMarks(dmg: number): number {
    let popped = 0;
    for (const en of this.run.enemies) {
      if (en.hp > 0 && (en.markSec ?? 0) > 0) {
        const stacks = Math.max(1, en.markStacks ?? 1);
        en.markSec = 0;
        en.markStacks = 0;
        en.markHits = 0;
        popped += 1;
        this.addSpellFx('x_slash', en.x, en.y, en.r + 18, 0xf472b6, 0.34, Math.random() * Math.PI);
        this.events.emit({ type: 'burst', x: en.x, y: en.y, color: 0xf472b6, count: 7 });
        this.damageEnemy(en, dmg * (1 + (stacks - 1) * 0.35), { ignoreDetonate: true });
        this.triggerShadowMarkPayoff(en, en.hp <= 0);
      }
    }
    return popped;
  }

  /**
   * Volt Core Passive 1 — Conductive Overload:
   * Stacks Static Charge (up to 5). At 5 stacks triggers an Arc Discharge bouncing to 3 nearby enemies
   * and stripping 15% armor/resistance for 3.0s!
   */
  private applyStaticStack(en: EnemyEntity, dmg: number, stacks = 1): void {
    if (this.run.spiritId !== 'volt' || en.hp <= 0) return;
    en.staticSec = 4.5;
    en.staticStacks = Math.min(5, (en.staticStacks ?? 0) + stacks);
    if (en.staticStacks >= 5 && this.arcDischargeDepth < 2) {
      this.arcDischargeDepth += 1;
      try {
        en.staticStacks = 0;
        en.armorShredSec = Math.max(en.armorShredSec ?? 0, 3.0);
        const empR = 145 * this.aoeMult();
        this.addSpellFx('emp_grid', en.x, en.y, empR * 0.72, 0x22d3ee, 0.36, 0);
        const nearby = this.enemyHash
          .queryRadius(en.x, en.y, empR)
          .filter((other) => other.id !== en.id && other.hp > 0)
          .sort((a, b) => Math.hypot(a.x - en.x, a.y - en.y) - Math.hypot(b.x - en.x, b.y - en.y))
          .slice(0, 3);
        for (const other of nearby) {
          other.armorShredSec = Math.max(other.armorShredSec ?? 0, 3.0);
          this.run.arcs.push({ x1: en.x, y1: en.y, x2: other.x, y2: other.y, color: 0x67e8f9, life: 0.8, width: 2.6 });
          this.damageEnemy(other, Math.max(14, dmg * 0.9));
        }
      } finally {
        this.arcDischargeDepth -= 1;
      }
    }
  }

  private updateSummons(dt: number): void {
    const aoe = this.aoeMult();
    const cdr = this.cdrMult();
    const px = this.run.player.x;
    const py = this.run.player.y;
    const isNoctis = this.run.spiritId === 'noctis';

    for (let i = this.run.summons.length - 1; i >= 0; i--) {
      if (i >= this.run.summons.length) continue;
      const s = this.run.summons[i];
      if (!s) continue;
      let distToPlayer = Math.hypot(s.x - px, s.y - py);

      // Core Passive 1 — Shadow-Phase Relocation: stationary turrets >650px away dissolve into black smoke & blink ahead!
      if (isNoctis && this.isNoctisStationaryTurret(s.kind) && distToPlayer > 650) {
        this.events.emit({ type: 'burst', x: s.x, y: s.y, color: 0x3b0764, count: 10 });
        const offsetAng = this.run.player.heading + ((s.id % 5) - 2) * 0.42;
        const offsetDist = 78 + (s.id % 3) * 18;
        s.x = px + Math.cos(offsetAng) * offsetDist;
        s.y = py + Math.sin(offsetAng) * offsetDist;
        s.cd = 0; // Instantly resets attack timer!
        distToPlayer = Math.hypot(s.x - px, s.y - py);
        this.events.emit({ type: 'burst', x: s.x, y: s.y, color: 0xc4b5fd, count: 10 });
        this.events.emit({ type: 'shockwave', x: s.x, y: s.y, maxR: 52, color: 0x818cf8 });
      }

      // Core Passive 2 — Architect's Overclock Aura: standing within 220px grants +35% Attack Speed & extends duration!
      const inOverclockAura = isNoctis && distToPlayer <= 220;
      s.overclockedAura = inOverclockAura;
      if (!s.permanent) {
        s.life -= dt * (inOverclockAura ? 0.55 : 1.0);
      }
      s.recoil = Math.max(0, s.recoil - dt * 5);
      if (s.overchargedSec > 0) s.overchargedSec = Math.max(0, s.overchargedSec - dt);

      const recallBoost = s.overchargedSec > 0 ? (this.run.evolvedSkills.includes('noctis_recall') ? 1.9 : 1.65) : 1.0;
      const auraBoost = inOverclockAura ? 1.35 : 1.0;
      const speedMult = recallBoost * auraBoost;
      s.cd -= dt * speedMult;

      if (s.kind === 'ballista') {
        // Obsidian Ballista: High-Piercing Line Sniper locking onto the highest-HP enemy!
        const balLv = Math.max(1, this.run.skills.noctis_ballista);
        const near = this.enemyHash.queryRadius(s.x, s.y, 390).filter((e) => e.hp > 0);
        near.sort((a, b) => b.hp - a.hp);
        const target = near[0];
        if (target) {
          const desired = Math.atan2(target.y - s.y, target.x - s.x);
          let diff = desired - s.aimAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          s.aimAngle += diff * Math.min(1, dt * 11);

          if (s.cd <= 0) {
            s.cd = (s.evolved ? 0.95 : Math.max(1.05, 1.4 - (balLv - 1) * 0.08)) * cdr;
            s.recoil = 1;
            this.events.emit({ type: 'sfx', kind: 'ballista' });
            const fan = s.evolved || balLv >= 3 ? [-0.14, 0, 0.14] : [0];
            const pierceCount = s.evolved || balLv >= 4 ? 99 : 4 + balLv;
            const explodeElite = s.evolved || balLv >= 5;
            for (const off of fan) {
              const a = s.aimAngle + off;
              this.run.projectiles.push({
                id: this.nextId++,
                x: s.x + Math.cos(a) * 16,
                y: s.y + Math.sin(a) * 16,
                vx: Math.cos(a) * 480,
                vy: Math.sin(a) * 480,
                r: 7,
                dmg: s.dmg * (s.overchargedSec > 0 ? 1.25 : 1),
                color: s.overchargedSec > 0 ? 0xfde047 : s.color,
                life: 1.35,
                homing: false,
                friendly: true,
                pierce: pierceCount,
                knockbackForce: 145,
                explodeElite,
                fromConstruct: true,
                style: 'bolt',
                heading: a,
              });
            }
          }
        }
      } else if (s.kind === 'gatling') {
        // Clockwork Gatling Turret: 5->9 shots/sec closest-target repeater; every 4th ricochets, every 12th rail-round!
        const gatLv = Math.max(1, this.run.skills.noctis_gatling);
        const near = this.enemyHash.queryRadius(s.x, s.y, 330).filter((e) => e.hp > 0);
        if (near.length > 0) {
          near.sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y));
          const target = near[0];
          const a = Math.atan2(target.y - s.y, target.x - s.x);
          s.aimAngle = a;
          if (s.cd <= 0) {
            const shotsPerSec = s.evolved ? 11 : Math.min(9, 5 + (gatLv - 1));
            s.cd = (1 / shotsPerSec) * cdr;
            s.recoil = 0.65;
            s.shotCount = (s.shotCount ?? 0) + 1;

            if (s.shotCount % 12 === 0) {
              // Every 12th shot: heavy armor-piercing rail-round!
              const rx = s.x + Math.cos(a) * 340;
              const ry = s.y + Math.sin(a) * 340;
              this.addSpellFx('rail_beam', s.x, s.y, 12, 0xfde047, 0.22, a, rx, ry);
              for (const en of this.enemyHash.queryRadius(s.x, s.y, 345)) {
                if (en.hp <= 0) continue;
                if (pointToSegmentDist(en.x, en.y, s.x, s.y, rx, ry) <= en.r + 12) {
                  en.armorShredSec = Math.max(en.armorShredSec ?? 0, 4.0);
                  this.damageEnemy(en, s.dmg * 3.4, { fromConstruct: true });
                }
              }
            } else {
              const isRicochet = (gatLv >= 2 || s.evolved) && s.shotCount % 4 === 0;
              this.run.projectiles.push({
                id: this.nextId++,
                x: s.x + Math.cos(a) * 14,
                y: s.y + Math.sin(a) * 14,
                vx: Math.cos(a) * 440,
                vy: Math.sin(a) * 440,
                r: 4.5,
                dmg: s.dmg,
                color: isRicochet ? 0xfef08a : 0xfbbf24,
                life: 0.9,
                homing: false,
                friendly: true,
                pierce: 0,
                bounces: isRicochet ? 2 : 0,
                knockbackForce: 72,
                fromConstruct: true,
                style: 'needle',
                heading: a,
              });
            }
          }
        }
      } else if (s.kind === 'tesla') {
        // Arcane Tesla Pylon: zaps 3->6 enemies with shadow-lightning every 1.1s + 0.3s micro-stun!
        const tesLv = Math.max(1, this.run.skills.noctis_tesla);
        if (s.cd <= 0) {
          const targets = this.enemyHash.queryRadius(s.x, s.y, 280 * aoe).filter((e) => e.hp > 0);
          if (targets.length > 0) {
            s.cd = (s.evolved ? 0.72 : 1.1) * cdr;
            s.recoil = 0.85;
            this.events.emit({ type: 'sfx', kind: 'electric' });
            const maxZaps = s.evolved ? 7 : Math.min(6, 2 + tesLv);
            const stunDur = tesLv >= 2 || s.evolved ? 0.3 : 0;
            for (let k = 0; k < Math.min(maxZaps, targets.length); k++) {
              const en = targets[k];
              this.run.arcs.push({ x1: s.x, y1: s.y, x2: en.x, y2: en.y, color: 0xa78bfa, life: 0.9, width: 2.6 });
              if (stunDur > 0) en.stunSec = Math.max(en.stunSec ?? 0, en.kind === 'boss' ? 0.1 : stunDur);
              this.damageEnemy(en, s.dmg, { fromConstruct: true });
            }
          }
        }
      } else if (s.kind === 'brazier') {
        // Hellfire Brazier Turret: rotating 360° furnace spewing 90° (180° opposite Lv.3+) dark-emerald flame cones!
        const brLv = Math.max(1, this.run.skills.noctis_brazier);
        s.aimAngle += dt * (s.evolved ? 1.75 : 1.25) * speedMult;
        if (s.cd <= 0) {
          s.cd = 0.22 * cdr;
          const dualCone = s.evolved || brLv >= 3;
          const reach = (s.evolved ? 160 : 95 + (brLv - 1) * 12) * aoe;
          const cones = dualCone ? [s.aimAngle, s.aimAngle + Math.PI] : [s.aimAngle];
          const halfArc = Math.PI * 0.25; // 90° cone!
          for (const coneAng of cones) {
            for (const en of this.enemyHash.queryRadius(s.x, s.y, reach + 16)) {
              if (en.hp <= 0) continue;
              const dx = en.x - s.x;
              const dy = en.y - s.y;
              if (Math.hypot(dx, dy) > reach + en.r) continue;
              let diff = Math.atan2(dy, dx) - coneAng;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              if (Math.abs(diff) <= halfArc) {
                en.burnSec = Math.max(en.burnSec, 3.5);
                en.burnDps = Math.min(s.dmg * 4, Math.max(en.burnDps, 0) + s.dmg * 0.45);
                en.hellfireBurn = true;
                this.damageEnemy(en, s.dmg, { fromConstruct: true });
              }
            }
          }
        }
      } else if (s.kind === 'gravityTurret') {
        // Gravity-Well Sentinel: pulses dark gravity every 1.2s slowing 45%, pulling tightly & stripping 25% armor!
        const grLv = Math.max(1, this.run.skills.noctis_gravity);
        const pullR = (s.evolved ? 185 : 138 + grLv * 8) * aoe;
        const pullForce = (s.evolved ? 135 : 78 + grLv * 12) * speedMult;
        for (const en of this.enemyHash.queryRadius(s.x, s.y, pullR)) {
          if (en.hp <= 0) continue;
          en.gravitySlowSec = Math.max(en.gravitySlowSec ?? 0, 0.5);
          if (en.kind !== 'boss') {
            const dx = s.x - en.x;
            const dy = s.y - en.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d > 22) {
              en.x += (dx / d) * pullForce * dt;
              en.y += (dy / d) * pullForce * dt;
            }
          }
        }
        if (s.cd <= 0) {
          s.cd = (s.evolved ? 0.9 : 1.2) * cdr;
          this.events.emit({ type: 'shockwave', x: s.x, y: s.y, maxR: pullR, color: 0x818cf8 });
          for (const en of this.enemyHash.queryRadius(s.x, s.y, pullR)) {
            if (en.hp <= 0) continue;
            en.gravitySlowSec = Math.max(en.gravitySlowSec ?? 0, 1.8);
            if (grLv >= 2 || s.evolved) en.armorShredSec = Math.max(en.armorShredSec ?? 0, 3.0);
            this.damageEnemy(en, s.dmg, { fromConstruct: true });
          }
        }
      } else if (s.kind === 'mortar') {
        // Abyssal Siege Mortar: shells largest cluster anywhere on screen with 0.6s warning ring -> Crater + Scorched Earth!
        const morLv = Math.max(1, this.run.skills.noctis_mortar);
        const near = this.enemyHash.queryRadius(s.x, s.y, 460).filter((e) => e.hp > 0);
        if (near.length > 0 && s.cd <= 0) {
          s.cd = (s.evolved ? 1.55 : 2.2) * cdr;
          s.recoil = 1;
          this.events.emit({ type: 'sfx', kind: 'ballista' });
          let bestEn = near[0];
          let bestClump = -1;
          for (let idx = 0; idx < Math.min(12, near.length); idx++) {
            const count = this.enemyHash.queryRadius(near[idx].x, near[idx].y, 95).length;
            if (count > bestClump) {
              bestClump = count;
              bestEn = near[idx];
            }
          }
          s.aimAngle = Math.atan2(bestEn.y - s.y, bestEn.x - s.x);
          const shells = s.evolved || morLv >= 3 ? 3 : 1;
          const blastR = (s.evolved ? 132 : 84 * (1 + (morLv - 1) * 0.11)) * aoe;
          for (let sh = 0; sh < shells; sh++) {
            const ox = sh === 0 ? 0 : Math.cos(sh * 2.2) * 52;
            const oy = sh === 0 ? 0 : Math.sin(sh * 2.2) * 52;
            const delay = 0.6 + sh * 0.22;
            this.run.zones.push({
              id: this.nextId++,
              kind: 'mortarTelegraph',
              x: bestEn.x + ox,
              y: bestEn.y + oy,
              r: blastR,
              poly: [],
              life: delay,
              maxLife: delay,
              tickCd: 99,
              dmg: s.dmg * (s.overchargedSec > 0 ? 1.25 : 1),
              color: 0xf59e0b,
              fromConstruct: true,
            });
          }
        }
      } else if (s.kind === 'golem') {
        // Obsidian Juggernaut Golem: Frontline tank charging densest pack, AoE fist cleave, taunt pulse & 3rd-hit seismic stomp!
        const golLv = Math.max(1, this.run.skills.noctis_golem);
        const near = this.enemyHash.queryRadius(px, py, 360).filter((e) => e.hp > 0);
        let target: EnemyEntity | undefined = near[0];
        if (near.length > 1) {
          let bestC = -1;
          for (let idx = 0; idx < Math.min(10, near.length); idx++) {
            const c = this.enemyHash.queryRadius(near[idx].x, near[idx].y, 85).length;
            if (c > bestC) {
              bestC = c;
              target = near[idx];
            }
          }
        }
        const gx = target ? target.x : px + Math.cos(this.run.runSec * 1.3 + s.id) * 95;
        const gy = target ? target.y : py + Math.sin(this.run.runSec * 1.3 + s.id) * 95;
        const dx = gx - s.x;
        const dy = gy - s.y;
        const d = Math.hypot(dx, dy) || 1;
        s.aimAngle = Math.atan2(dy, dx);
        if (d > 24) {
          const spd = (s.evolved ? 165 : 132) * (s.overchargedSec > 0 ? 1.25 : 1);
          s.x += (dx / d) * spd * dt;
          s.y += (dy / d) * spd * dt;
        }
        // Taunt pulse forces nearby non-boss enemies to engage the Golem instead of Noctis!
        s.tauntCd = (s.tauntCd ?? 0) - dt;
        if (s.tauntCd <= 0) {
          s.tauntCd = 1.6;
          for (const en of this.enemyHash.queryRadius(s.x, s.y, 165)) {
            if (en.hp > 0 && en.kind !== 'boss') {
              en.tauntedBySummonId = s.id;
              en.tauntSec = 2.6;
            }
          }
        }
        if (target && d < 74 && s.cd <= 0) {
          s.cd = (s.evolved ? 1.05 : 1.5) * cdr;
          s.recoil = 1;
          s.shotCount = (s.shotCount ?? 0) + 1;
          const isStomp = (golLv >= 2 || s.evolved) && s.shotCount % 3 === 0;
          const slamR = (isStomp ? 118 : 78) * aoe;
          this.addSpellFx(isStomp ? 'earth_crater' : 'melee_arc', s.x, s.y, slamR, isStomp ? 0xf59e0b : 0x818cf8, 0.38, s.aimAngle);
          for (const en of this.enemyHash.queryRadius(s.x, s.y, slamR)) {
            if (en.hp <= 0) continue;
            if (isStomp) en.stunSec = Math.max(en.stunSec ?? 0, en.kind === 'boss' ? 0.25 : 0.65);
            this.damageEnemy(en, s.dmg * (isStomp ? 1.65 : 1.0), { fromConstruct: true });
          }
        }
      } else if (s.kind === 'emberMite') {
        // Volatile Ember-Mite: sprints at nearest (or burning/debuffed Lv.3+) enemy & self-detonates in AoE fire blast!
        const miteLv = Math.max(1, this.run.skills.noctis_mites);
        const near = this.enemyHash.queryRadius(s.x, s.y, 380).filter((e) => e.hp > 0);
        if (near.length > 0) {
          if (miteLv >= 3 || s.evolved) {
            near.sort((a, b) => {
              const aPrio = a.burnSec > 0 || (a.gravitySlowSec ?? 0) > 0 || (a.markSec ?? 0) > 0 ? 1 : 0;
              const bPrio = b.burnSec > 0 || (b.gravitySlowSec ?? 0) > 0 || (b.markSec ?? 0) > 0 ? 1 : 0;
              if (bPrio !== aPrio) return bPrio - aPrio;
              return Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y);
            });
          } else {
            near.sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y));
          }
          const tgt = near[0];
          const dx = tgt.x - s.x;
          const dy = tgt.y - s.y;
          const d = Math.hypot(dx, dy) || 1;
          const spd = (s.evolved ? 360 : 215 * (1 + (miteLv - 1) * 0.15)) * (s.overchargedSec > 0 ? 1.25 : 1);
          s.aimAngle = Math.atan2(dy, dx);
          s.x += (dx / d) * spd * dt;
          s.y += (dy / d) * spd * dt;
          if (d <= tgt.r + s.r + 8) {
            const blastR = (s.evolved ? 95 : 64 + miteLv * 5) * aoe;
            this.addSpellFx('fire_blast', s.x, s.y, blastR, 0xf97316, 0.34, 0);
            for (const en of this.enemyHash.queryRadius(s.x, s.y, blastR)) {
              if (en.hp <= 0) continue;
              en.burnSec = Math.max(en.burnSec, 2.5);
              en.burnDps = Math.max(en.burnDps, s.dmg * 0.35);
              this.damageEnemy(en, s.dmg, { fromConstruct: true });
            }
            if ((miteLv >= 3 || s.evolved) && this.run.zones.filter((z) => z.kind === 'tarPuddle').length < 10) {
              this.run.zones.push({
                id: this.nextId++,
                kind: 'tarPuddle',
                x: s.x,
                y: s.y,
                r: 46 * aoe,
                poly: [],
                life: 3.0,
                maxLife: 3.0,
                tickCd: 0.35,
                dmg: s.dmg * 0.38,
                color: 0xf97316,
                fromConstruct: true,
              });
            }
            this.run.summons.splice(i, 1);
            continue;
          }
        }
      } else if (s.kind === 'crystalGolem') {
        // Soul-Crystal Golem: orbits Noctis, flies out to vacuum XP gems & fires 3 homing shards every 1.0s!
        const orbitAng = this.run.runSec * 1.9 + (s.orbitIdx ?? 0) * ((Math.PI * 2) / Math.max(1, this.run.skills.noctis_crystal >= 3 ? 2 : 1));
        let destX = px + Math.cos(orbitAng) * 92;
        let destY = py + Math.sin(orbitAng) * 92;
        // Automatically fly out to harvest nearby un-magnetized XP/Gear gems!
        let closestGem: GemEntity | null = null;
        let bestGemD = 260;
        for (const g of this.run.gems) {
          if (g.magnetized) continue;
          const gd = Math.hypot(g.x - px, g.y - py);
          if (gd < bestGemD) {
            bestGemD = gd;
            closestGem = g;
          }
        }
        if (closestGem) {
          destX = closestGem.x;
          destY = closestGem.y;
        }
        const dx = destX - s.x;
        const dy = destY - s.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > 6) {
          const spd = 290;
          s.x += (dx / d) * Math.min(d, spd * dt);
          s.y += (dy / d) * Math.min(d, spd * dt);
        }
        // Vacuum all gems within 72px of Crystal Golem straight to Noctis & count toward +10% Attack Speed buff!
        for (const g of this.run.gems) {
          if (!g.magnetized && Math.hypot(g.x - s.x, g.y - s.y) < 76) {
            g.magnetized = true;
            if (g.kind === 'xp') {
              this.run.crystalGemCount += 1;
              if (this.run.crystalGemCount >= 10) {
                this.run.crystalGemCount = 0;
                this.run.crystalHasteSec = 6.0;
              }
            }
          }
        }
        if (s.cd <= 0) {
          const near = this.enemyHash.queryRadius(s.x, s.y, 330).filter((e) => e.hp > 0);
          if (near.length > 0) {
            s.cd = (s.evolved ? 0.65 : 1.0) * cdr;
            for (let k = 0; k < 3; k++) {
              const tgt = near[k % near.length];
              const a = Math.atan2(tgt.y - s.y, tgt.x - s.x) + (k - 1) * 0.16;
              this.run.projectiles.push({
                id: this.nextId++,
                x: s.x,
                y: s.y,
                vx: Math.cos(a) * 340,
                vy: Math.sin(a) * 340,
                r: 5,
                dmg: s.dmg,
                color: 0x38bdf8,
                life: 1.5,
                homing: true,
                friendly: true,
                pierce: 0,
                fromConstruct: true,
                style: 'needle',
                heading: a,
              });
            }
          }
        }
      } else if (s.kind === 'mineLayer') {
        // Proximity Mine-Layer: trails smoothly behind Noctis lobbing 4 armed shadow-mines every 2.5s!
        const behindX = px - Math.cos(this.run.player.heading) * 46;
        const behindY = py - Math.sin(this.run.player.heading) * 46;
        s.x += (behindX - s.x) * Math.min(1, dt * 6);
        s.y += (behindY - s.y) * Math.min(1, dt * 6);
        s.aimAngle = this.run.player.heading;
        if (s.cd <= 0) {
          const mLv = Math.max(1, this.run.skills.noctis_mines);
          const evolved = this.run.evolvedSkills.includes('noctis_mines');
          s.cd = (evolved ? 1.8 : 2.5) * cdr;
          const count = evolved ? 6 : 4;
          for (let k = 0; k < count; k++) {
            const a = (Math.PI * 2 * k) / count + Math.random() * 0.6;
            const dist = 52 + Math.random() * 58;
            this.spawnSummon(
              'shadowMine',
              s.x + Math.cos(a) * dist,
              s.y + Math.sin(a) * dist,
              s.dmg,
              0xfb7185,
              12,
              evolved,
              { shotCount: mLv },
            );
          }
        }
      } else if (s.kind === 'shadowMine') {
        // Armed Shadow-Mine: Lv.2+ hops toward enemies within 120px & chain-detonates on proximity!
        const armed = s.life < s.maxLife - 0.35;
        if (armed) {
          const mLv = Math.max(1, this.run.skills.noctis_mines);
          const near = this.enemyHash.queryRadius(s.x, s.y, 125).filter((e) => e.hp > 0);
          if (near.length > 0) {
            near.sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y));
            const tgt = near[0];
            const d = Math.hypot(tgt.x - s.x, tgt.y - s.y);
            if ((mLv >= 2 || s.evolved) && d <= 122 && d > 20) {
              // Homing mine hops briskly toward the enemy!
              s.x += ((tgt.x - s.x) / d) * 185 * dt;
              s.y += ((tgt.y - s.y) / d) * 185 * dt;
            }
            if (d <= tgt.r + 28) {
              this.run.summons.splice(i, 1);
              this.detonateShadowMine(s, 0);
              continue;
            }
          }
        }
      } else if (s.kind === 'fireWisp') {
        // Aurelia Volatile Fire-Wisp: orbits Aurelia -> breaks orbit to home aggressively & explode on contact!
        const wLv = Math.max(1, this.run.skills.aurelia_wisps);
        const near = this.enemyHash.queryRadius(s.x, s.y, 260).filter((e) => e.hp > 0);
        if (s.wispState !== 'chase' && near.length > 0) {
          s.wispState = 'chase';
        }
        if (s.wispState === 'chase' && near.length > 0) {
          // Lv.2+: prioritize bosses, elites, or Living Bomb hosts!
          if (wLv >= 2 || s.evolved) {
            near.sort((a, b) => {
              const aPrio =
                a.kind === 'boss' || a.kind === 'beetle' || a.kind === 'sun_golem' || (a.livingBombSec ?? 0) > 0 ? 1 : 0;
              const bPrio =
                b.kind === 'boss' || b.kind === 'beetle' || b.kind === 'sun_golem' || (b.livingBombSec ?? 0) > 0 ? 1 : 0;
              if (bPrio !== aPrio) return bPrio - aPrio;
              return Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y);
            });
          } else {
            near.sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y));
          }
          const tgt = near[0];
          const dx = tgt.x - s.x;
          const dy = tgt.y - s.y;
          const d = Math.hypot(dx, dy) || 1;
          s.aimAngle = Math.atan2(dy, dx);
          s.x += (dx / d) * 365 * dt;
          s.y += (dy / d) * 365 * dt;

          // Flame Wall Blue-Fire Synergy for chasing wisps!
          if (!s.blueFire) {
            for (const z of this.run.zones) {
              if (z.kind === 'flameWall' && Math.hypot(z.x - s.x, z.y - s.y) <= z.r + 16) {
                s.blueFire = true;
                s.dmg *= 1.35;
                s.color = 0x38bdf8;
                break;
              }
            }
          }

          if (d <= tgt.r + 16) {
            const blastR = (s.evolved ? 96 : 68) * aoe * this.getAureliaFireballBlastMult();
            this.addSpellFx('fire_blast', s.x, s.y, blastR, s.blueFire ? 0x38bdf8 : 0xfde047, 0.34, 0);
            for (const en of this.enemyHash.queryRadius(s.x, s.y, blastR)) {
              if (en.hp <= 0) continue;
              this.applyAureliaBurn(en, 2, s.dmg * 0.32);
              this.damageEnemy(en, s.dmg);
            }
            this.run.summons.splice(i, 1);
            continue;
          }
        } else {
          const orbitAng = this.run.runSec * 3.4 + (s.orbitIdx ?? s.id) * 0.85;
          const ox = px + Math.cos(orbitAng) * 58;
          const oy = py + Math.sin(orbitAng) * 58;
          s.x += (ox - s.x) * Math.min(1, dt * 10);
          s.y += (oy - s.y) * Math.min(1, dt * 10);
          s.aimAngle = orbitAng + Math.PI / 2;
        }
      } else if (s.kind === 'hydra') {
        // Aurelia Cinder Hydra: 3->5 heads spitting rapid explosive firebolts or close-range flamethrower beams!
        const hLv = Math.max(1, this.run.skills.aurelia_hydra);
        const heads = s.heads ?? (s.evolved ? 6 : Math.min(5, 3 + Math.floor((hLv - 1) / 2)));
        if (s.cd <= 0) {
          const near = this.enemyHash.queryRadius(s.x, s.y, 330).filter((e) => e.hp > 0);
          if (near.length > 0) {
            s.cd = (s.evolved ? 0.45 : 0.65) * cdr;
            s.recoil = 0.85;
            for (let h = 0; h < heads; h++) {
              const tgt = near[h % near.length];
              const d = Math.hypot(tgt.x - s.x, tgt.y - s.y);
              const ang = Math.atan2(tgt.y - s.y, tgt.x - s.x);
              s.aimAngle = ang;
              if ((hLv >= 3 || s.evolved) && d < 120) {
                // Close-range continuous flamethrower beam!
                this.addSpellFx('rail_beam', s.x, s.y, 12, 0xf97316, 0.24, ang, tgt.x, tgt.y);
                this.applyAureliaBurn(tgt, 2, s.dmg * 0.38);
                this.damageEnemy(tgt, s.dmg * 1.15);
              } else if (this.run.projectiles.length < 115) {
                this.run.projectiles.push({
                  id: this.nextId++,
                  x: s.x + Math.cos(ang) * 12,
                  y: s.y + Math.sin(ang) * 12,
                  vx: Math.cos(ang) * 340,
                  vy: Math.sin(ang) * 340,
                  r: 7,
                  dmg: s.dmg,
                  color: 0xfb923c,
                  life: 1.25,
                  homing: false,
                  friendly: true,
                  pierce: 0,
                  explodeR: 48 * aoe * this.getAureliaFireballBlastMult(),
                  burnStacksToApply: 1,
                  isFireball: true,
                  style: 'fireball',
                  heading: ang,
                });
              }
            }
          }
        }
      } else if (s.kind === 'prism') {
        // Volt's Refraction Prism Node: fires thin continuous laser at nearest enemy (2x width in Overdrive!)
        const near = this.enemyHash.queryRadius(s.x, s.y, 240 * aoe).filter((e) => e.hp > 0);
        near.sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y));
        const tgt = near[0];
        if (tgt) {
          s.aimAngle = Math.atan2(tgt.y - s.y, tgt.x - s.x);
        } else {
          s.aimAngle += dt * 1.4;
        }
        if (s.cd <= 0 && tgt) {
          s.cd = 0.24 * cdr;
          const overdriveWidth = this.run.overdriveSec > 0 ? 2.0 : 1.0;
          const beamLen = Math.hypot(tgt.x - s.x, tgt.y - s.y) + 28;
          const ex = s.x + Math.cos(s.aimAngle) * beamLen;
          const ey = s.y + Math.sin(s.aimAngle) * beamLen;
          this.run.arcs.push({
            x1: s.x,
            y1: s.y,
            x2: ex,
            y2: ey,
            color: 0x67e8f9,
            life: 0.28,
            width: 2.4 * overdriveWidth,
          });
          for (const en of this.enemyHash.queryRadius((s.x + ex) * 0.5, (s.y + ey) * 0.5, beamLen * 0.55 + 16)) {
            if (en.hp > 0 && pointToSegmentDist(en.x, en.y, s.x, s.y, ex, ey) <= en.r + 10 * overdriveWidth) {
              this.damageEnemy(en, s.dmg);
              this.applyStaticStack(en, s.dmg, 1);
            }
          }
        }
      } else if (s.kind === 'arcMine') {
        // Blinking Voltaic Proximity Mine exploding in 6-way EMP lightning spokes!
        const triggered = this.enemyHash.queryRadius(s.x, s.y, 52);
        if (triggered.length > 0 && s.life < s.maxLife - 0.3) {
          const blastR = (s.evolved ? 130 : 96) * aoe;
          this.addSpellFx('emp_grid', s.x, s.y, blastR, 0xe879f9, 0.42, 0);
          for (let spoke = 0; spoke < 6; spoke++) {
            const a = (Math.PI * 2 * spoke) / 6;
            this.run.arcs.push({
              x1: s.x,
              y1: s.y,
              x2: s.x + Math.cos(a) * blastR,
              y2: s.y + Math.sin(a) * blastR,
              color: 0x22d3ee,
              life: 0.9,
              width: 2.5,
            });
          }
          for (const en of this.enemyHash.queryRadius(s.x, s.y, blastR)) {
            this.damageEnemy(en, s.dmg);
            this.applyStaticStack(en, s.dmg);
          }
          this.run.summons.splice(i, 1);
          continue;
        }
      } else if (s.kind === 'sigil') {
        // Aurelia's Armed Arcane Floor Trap Rune detonating in a scorching fire blast!
        const armed = s.life < s.maxLife - 0.55;
        const triggered = armed ? this.enemyHash.queryRadius(s.x, s.y, s.r * 0.85) : [];
        if (triggered.length > 0 || s.life <= 0.05) {
          const blastR = s.r * 1.45 * aoe;
          this.addSpellFx('fire_blast', s.x, s.y, blastR, 0xf97316, 0.45, 0);
          this.events.emit({ type: 'burst', x: s.x, y: s.y, color: 0xfde047, count: 14 });
          for (const en of this.enemyHash.queryRadius(s.x, s.y, blastR)) {
            en.burnSec = 3.2;
            en.burnDps = Math.max(en.burnDps, s.dmg * 0.32);
            this.damageEnemy(en, s.dmg);
          }
          this.run.summons.splice(i, 1);
          continue;
        }
      } else if (s.kind === 'banner') {
        // Paladin War-Banner pulsing seismic healing rings!
        if (s.cd <= 0) {
          s.cd = 0.72 * cdr;
          const rad = s.r * aoe;
          this.events.emit({ type: 'shockwave', x: s.x, y: s.y, maxR: rad, color: 0x34d399 });
          for (const en of this.enemyHash.queryRadius(s.x, s.y, rad)) {
            this.damageEnemy(en, s.dmg);
          }
          if (Math.hypot(px - s.x, py - s.y) < rad) {
            this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 3.5);
          }
        }
      }

      if (!s.permanent && s.life <= 0) {
        this.run.summons.splice(i, 1);
        if (s.kind === 'hydra') {
          // Cinder Hydra expiry detonates into a blazing Molten Ground magma pool!
          const blastR = 92 * aoe;
          this.addSpellFx('fire_blast', s.x, s.y, blastR, 0xf97316, 0.42, 0);
          for (const en of this.enemyHash.queryRadius(s.x, s.y, blastR)) {
            if (en.hp <= 0) continue;
            this.applyAureliaBurn(en, 2, s.dmg * 0.35);
            this.damageEnemy(en, s.dmg * 1.8);
          }
          this.spawnMoltenGround(s.x, s.y, 74 * aoe, 3.5, s.dmg * 0.45);
        } else if (s.kind === 'prism') {
          // Refraction Prism Node Lv.3+: blinding flash applying 3 Static Charge stacks on expiry!
          if (this.run.skills.volt_prism >= 3 || s.evolved) {
            const flashR = 135 * aoe;
            this.addSpellFx('emp_grid', s.x, s.y, flashR, 0x67e8f9, 0.4, 0);
            this.events.emit({ type: 'shockwave', x: s.x, y: s.y, maxR: flashR, color: 0xe0f2fe });
            for (const en of this.enemyHash.queryRadius(s.x, s.y, flashR)) {
              if (en.hp <= 0) continue;
              this.damageEnemy(en, s.dmg * 2.2);
              this.applyStaticStack(en, s.dmg * 1.4, 3);
            }
          }
        } else if (isNoctis) {
          this.detonateConstruct(s, 'expire');
        }
      }
    }
  }

  // ===================== ACTIVE ULTIMATES =====================
  private updateActiveUltimate(dt: number): void {
    if (this.run.ultimateActiveSec <= 0) {
      if (this.run.beams.length > 0) this.run.beams = [];
      return;
    }

    this.run.ultimateActiveSec -= dt;
    const mult = this.damageMultiplier();

    if (this.run.spiritId === 'kori') {
      // Spin 9 aurora laser beams around Kori!
      for (const beam of this.run.beams) {
        beam.angle += 2.6 * dt;
        const x2 = this.run.player.x + Math.cos(beam.angle) * beam.length;
        const y2 = this.run.player.y + Math.sin(beam.angle) * beam.length;
        const hits = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, beam.length);
        for (const en of hits) {
          if (pointToSegmentDist(en.x, en.y, this.run.player.x, this.run.player.y, x2, y2) < en.r + 12) {
            this.damageEnemy(en, 34 * mult * dt);
            en.burnSec = 2;
            en.burnDps = 6 * mult;
          }
        }
      }
      if (this.run.ultimateActiveSec <= 0) this.run.beams = [];
    } else if (this.run.spiritId === 'volt') {
      // Overload Tempest: strike shadows rapidly with dramatic vertical Sky-Bolts!
      this.cdUltTick -= dt;
      if (this.cdUltTick <= 0 && this.run.enemies.length > 0) {
        this.cdUltTick = 0.13;
        const target = this.run.enemies[Math.floor(Math.random() * this.run.enemies.length)];
        this.strikeSkyBolt(target.x, target.y, 26 * mult, 0x22d3ee);
      }
    } else if (this.run.spiritId === 'noctis') {
      // Lunar Eclipse: rain piercing homing silver Moon Feathers!
      this.cdUltTick -= dt;
      if (this.cdUltTick <= 0) {
        this.cdUltTick = 0.14;
        const ang = Math.random() * Math.PI * 2;
        this.run.projectiles.push({
          id: this.nextId++,
          x: this.run.player.x,
          y: this.run.player.y,
          vx: Math.cos(ang) * 340,
          vy: Math.sin(ang) * 340,
          r: 7,
          dmg: 18 * mult,
          color: 0xc4b5fd,
          life: 2.2,
          homing: true,
          friendly: true,
          pierce: 2,
          style: 'feather',
          heading: ang,
        });
      }
    } else if (this.run.spiritId === 'aurelia') {
      // Solar Rebirth: call down 14 blazing Sunflare Light Pillars!
      this.cdUltTick -= dt;
      if (this.cdUltTick <= 0 && this.run.enemies.length > 0) {
        this.cdUltTick = 0.18;
        const target = this.run.enemies[Math.floor(Math.random() * this.run.enemies.length)];
        this.strikeSkyBolt(target.x, target.y, 32 * mult, 0xfbbf24);
      }
    }
  }

  private strikeSkyBolt(x: number, y: number, dmg: number, color: number): void {
    this.run.skyBolts.push({ x, y, color, life: 1 });
    this.events.emit({ type: 'burst', x, y, color, count: 10 });
    const hits = this.enemyHash.queryRadius(x, y, 52);
    for (const en of hits) {
      this.damageEnemy(en, dmg);
    }
  }

  // ===================== 1. KORI — ASSASSIN KIT (15 SKILLS · 3 PILLARS) =====================
  private updateKoriKit(dt: number): void {
    const mult = this.damageMultiplier();
    const cdr = this.cdrMult();
    const aoe = this.aoeMult();
    const px = this.run.player.x;
    const py = this.run.player.y;
    const heading = this.run.player.heading;
    const mimicEvolved = this.run.evolvedSkills.includes('kori_mimic');
    const mimicDmgMult = mimicEvolved ? 0.75 : 0.5;

    // Advance staggered Twin-Fang combo slashes!
    for (let i = this.koriComboQueue.length - 1; i >= 0; i--) {
      const step = this.koriComboQueue[i];
      step.delay -= dt;
      if (step.delay <= 0) {
        const ang = step.back ? heading + Math.PI : heading;
        this.triggerMeleeCleave(px, py, ang, step.rad, step.arc, step.dmg, step.color, 65, step.applyMark);
        // Active Shadow Mimic clones automatically mirror Kori's melee slashes!
        for (const cl of this.run.clones) {
          this.triggerMeleeCleave(
            cl.x,
            cl.y,
            step.back ? cl.heading + Math.PI : cl.heading,
            step.rad * 0.86,
            step.arc,
            step.dmg * mimicDmgMult,
            0xd946ef,
            40,
            step.applyMark,
          );
        }
        this.koriComboQueue.splice(i, 1);
      }
    }

    // ==================== PILLAR 1: MELEE SLASH WEAPONS ====================

    // 1. Twin-Fang Slash (Starter — facing crescent combo flurry up to 5-6 hits, back-slash at Lv2+, Mark on final hit!)
    const twinLv = this.run.skills.kori_twinfang;
    if (twinLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_twinfang');
      this.cdKoriTwinFang -= dt;
      if (this.cdKoriTwinFang <= 0) {
        this.cdKoriTwinFang = (evolved ? 0.66 : Math.max(0.72, 0.96 - twinLv * 0.04)) * cdr;
        const totalHits = evolved ? 6 : Math.min(5, twinLv === 1 ? 2 : twinLv === 2 ? 2 : twinLv);
        const rad = evolved ? 122 : 84 + twinLv * 7.5;
        const arc = evolved ? Math.PI * 0.62 : Math.PI * (0.42 + twinLv * 0.035);
        const dmg = (evolved ? 26 : 11 + twinLv * 3.5) * mult;
        for (let h = 0; h < totalHits; h++) {
          const isBack = twinLv >= 2 && h % 2 === 1;
          const isFinal = h === totalHits - 1;
          this.koriComboQueue.push({
            delay: h * 0.085,
            back: isBack,
            applyMark: evolved || isFinal,
            rad: isFinal ? rad * 1.12 : rad,
            arc,
            dmg: isFinal ? dmg * 1.25 : dmg,
            color: isBack ? 0xf472b6 : 0x38bdf8,
          });
        }
      }
    }

    // 2. Shadow Flicker (Auto-teleport shadow-blink slash prioritizing Marked foes & refreshing bounces on Marked kill!)
    const flickerLv = this.run.skills.kori_flicker;
    if (flickerLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_flicker');
      this.cdKoriFlicker -= dt;
      if (this.cdKoriFlicker <= 0) {
        const start = this.enemyHash.queryRadius(px, py, 290);
        if (start.length > 0) {
          this.cdKoriFlicker = (evolved ? 1.35 : Math.max(1.5, 2.5 - (flickerLv - 1) * 0.24)) * cdr;
          let remaining = evolved ? 12 : Math.min(10, 3 + (flickerLv - 1) * 2);
          const maxCap = evolved ? 20 : 14;
          let stepsDone = 0;
          const dmg = (evolved ? 34 : 15 + flickerLv * 4.5) * mult;
          let cx = px;
          let cy = py;
          const seen = new Set<number>();

          while (remaining > 0 && stepsDone < maxCap) {
            const cands = this.enemyHash
              .queryRadius(cx, cy, 230)
              .filter((e) => e.hp > 0 && !seen.has(e.id));
            if (cands.length === 0) break;
            // Prioritize Marked targets first, then nearest!
            cands.sort((a, b) => {
              const am = (a.markSec ?? 0) > 0 ? 1 : 0;
              const bm = (b.markSec ?? 0) > 0 ? 1 : 0;
              if (am !== bm) return bm - am;
              return Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy);
            });
            const target = cands[0];
            seen.add(target.id);
            const wasMarked = (target.markSec ?? 0) > 0;
            const cutAng = Math.atan2(target.y - cy, target.x - cx);
            this.addSpellFx('x_slash', target.x, target.y, target.r + 18, stepsDone % 2 === 0 ? 0xe879f9 : 0x38bdf8, 0.34, cutAng);
            this.run.arcs.push({ x1: cx, y1: cy, x2: target.x, y2: target.y, color: 0xe879f9, life: 0.65, width: 2.3 });
            this.damageEnemy(target, dmg * (wasMarked ? 1.35 : 1));
            if (wasMarked && target.hp <= 0) {
              // Killing a Marked foe refreshes bonus flicker bounces!
              remaining += 2;
            }
            remaining -= 1;
            stepsDone += 1;
            cx = target.x;
            cy = target.y;
          }
        }
      }
    }

    // 3. Blade Vortex / Crimson Waltz (Continuous spinning melee slash aura shredding foes, pushing back & stripping armor!)
    const vortexLv = this.run.skills.kori_vortex;
    if (vortexLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_vortex');
      this.run.orbitAngle += (evolved ? 7.8 : 5.2 + vortexLv * 0.45) * dt;
      this.cdKoriVortex -= dt;
      if (this.cdKoriVortex <= 0) {
        this.cdKoriVortex = (evolved ? 0.14 : Math.max(0.16, 0.3 - (vortexLv - 1) * 0.03)) * cdr;
        const rad = (evolved ? 132 : 68 + vortexLv * 10) * aoe;
        const dmg = (evolved ? 14 : 5.5 + vortexLv * 2.2) * mult;
        this.clearEnemyBulletsInRadius(px, py, rad, 0xf43f5e);
        for (const en of this.enemyHash.queryRadius(px, py, rad + 10)) {
          const dx = en.x - px;
          const dy = en.y - py;
          const d = Math.hypot(dx, dy) || 1;
          if (d <= rad + en.r) {
            en.armorShredSec = 4.0;
            if (en.kind !== 'boss') {
              en.kbVx += (dx / d) * (evolved ? 65 : 38);
              en.kbVy += (dy / d) * (evolved ? 65 : 38);
            }
            this.damageEnemy(en, dmg);
          }
        }
      }
    }

    // 4. Guillotine Crescent (Massive piercing vertical shadow-wave toward highest-HP foe; +50%/Mark & detonates!)
    const guilLv = this.run.skills.kori_guillotine;
    if (guilLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_guillotine');
      this.cdKoriGuillotine -= dt;
      if (this.cdKoriGuillotine <= 0 && this.run.enemies.length > 0) {
        const near = this.enemyHash.queryRadius(px, py, 380);
        if (near.length > 0) {
          near.sort((a, b) => b.hp - a.hp);
          const bossOrTank = near[0];
          this.cdKoriGuillotine = (evolved ? 1.8 : Math.max(2.0, 3.0 - (guilLv - 1) * 0.22)) * cdr;
          const ang = Math.atan2(bossOrTank.y - py, bossOrTank.x - px);
          const waves = evolved ? [-0.14, 0.14] : [0];
          for (const off of waves) {
            const a = ang + off;
            this.run.projectiles.push({
              id: this.nextId++,
              x: px + Math.cos(a) * 18,
              y: py + Math.sin(a) * 18,
              vx: Math.cos(a) * 355,
              vy: Math.sin(a) * 355,
              r: (evolved ? 38 : 24 + guilLv * 3) * aoe,
              dmg: (evolved ? 52 : 24 + guilLv * 7.5) * mult,
              color: 0xc084fc,
              life: 1.5,
              homing: false,
              friendly: true,
              pierce: 99,
              guillotineBonus: true,
              style: 'slash',
              heading: a,
            });
          }
          this.events.emit({ type: 'sfx', kind: 'slash' });
        }
      }
    }

    // ==================== PILLAR 4: DEFENSIVE TECHNIQUES ====================

    // Smoke Bomb Veil (Drops blinding bullet-clearing smoke cloud & grants phase-cloak when crowded!)
    if (this.cdKoriSmoke > 0) this.cdKoriSmoke = Math.max(0, this.cdKoriSmoke - dt);
    if (this.run.skills.kori_smoke > 0 && this.cdKoriSmoke <= 0) {
      const crowded = this.enemyHash.queryRadius(px, py, this.run.player.r + 36).some(
        (en) => en.hp > 0 && Math.hypot(en.x - px, en.y - py) < this.run.player.r + en.r + 22,
      );
      if (crowded) this.triggerSmokeBomb();
    }

    // Phantom Substitution (Orbiting shadow shields blocking incoming hits completely + passive dodge!)
    const wardLv = this.run.skills.kori_ward;
    if (wardLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_ward');
      const maxCharges = evolved ? 4 : wardLv >= 4 ? 3 : wardLv >= 2 ? 2 : 1;
      const prevMax = this.run.wardMaxCharges;
      this.run.wardMaxCharges = maxCharges;
      if (maxCharges > prevMax) {
        // Grant the newly unlocked shield charge immediately on level-up!
        this.run.wardCharges = Math.min(maxCharges, this.run.wardCharges + (maxCharges - prevMax));
      }
      if (this.run.wardCharges < maxCharges) {
        const regenSec = (evolved ? 3.5 : Math.max(4.5, 10.0 - (wardLv - 1) * 1.35)) * cdr;
        this.cdKoriWardRegen -= dt;
        if (this.cdKoriWardRegen <= 0) {
          this.cdKoriWardRegen = regenSec;
          this.run.wardCharges += 1;
          this.events.emit({ type: 'burst', x: px, y: py, color: 0x34d399, count: 6 });
        }
      }
    }

    // ==================== PILLAR 2: KUNAI WEAPONS ====================

    // 6. Razor Kunai (Continuous high-velocity stream in facing direction: 1 -> 8 fanning kunai, +2 pierce, +25% crit!)
    const kunaiLv = this.run.skills.kori_kunai;
    if (kunaiLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_kunai');
      this.cdKoriKunai -= dt;
      if (this.cdKoriKunai <= 0) {
        this.cdKoriKunai = (evolved ? 0.36 : Math.max(0.42, 0.68 - (kunaiLv - 1) * 0.06)) * cdr;
        const counts = [1, 2, 4, 6, 8];
        const count = evolved ? 10 : counts[Math.min(4, kunaiLv - 1)];
        const dmg = (evolved ? 17 : 8 + kunaiLv * 2.5) * mult;
        const fireStream = (ox: number, oy: number, dir: number, dmgScale: number) => {
          const spread = count <= 2 ? 0.14 : Math.min(0.92, 0.16 + count * 0.08);
          for (let k = 0; k < count; k++) {
            const frac = count > 1 ? k / (count - 1) - 0.5 : 0;
            const ang = dir + frac * spread;
            this.run.projectiles.push({
              id: this.nextId++,
              x: ox + Math.cos(ang) * 12,
              y: oy + Math.sin(ang) * 12,
              vx: Math.cos(ang) * 440,
              vy: Math.sin(ang) * 440,
              r: 5.5,
              dmg: dmg * dmgScale,
              color: 0x67e8f9,
              life: 0.95,
              homing: false,
              friendly: true,
              pierce: evolved ? 4 : kunaiLv >= 2 ? 2 : 1,
              critBonus: evolved ? 0.35 : 0.25,
              style: 'kunai',
              heading: ang,
            });
          }
        };
        fireStream(px, py, heading, 1);
        for (const cl of this.run.clones) {
          fireStream(cl.x, cl.y, cl.heading, mimicDmgMult);
        }
      }
    }

    // 7. Ricochet Kunai (Bounces between Marked foes & off screen edges, +10% dmg per bounce, up to 12-16 bounces!)
    const ricoLv = this.run.skills.kori_ricochet;
    if (ricoLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_ricochet');
      this.cdKoriRicochet -= dt;
      if (this.cdKoriRicochet <= 0) {
        this.cdKoriRicochet = (evolved ? 1.15 : Math.max(1.3, 2.0 - (ricoLv - 1) * 0.16)) * cdr;
        const near = this.enemyHash.queryRadius(px, py, 320);
        const shots = evolved ? 3 : ricoLv >= 4 ? 2 : 1;
        const maxBounces = evolved ? 16 : Math.min(12, 4 + (ricoLv - 1) * 2);
        for (let s = 0; s < shots; s++) {
          const marked = near.filter((e) => (e.markSec ?? 0) > 0);
          const pool = marked.length > 0 ? marked : near;
          const t = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : null;
          const ang = t ? Math.atan2(t.y - py, t.x - px) : heading + (s - 0.5) * 0.6;
          this.run.projectiles.push({
            id: this.nextId++,
            x: px,
            y: py,
            vx: Math.cos(ang) * 380,
            vy: Math.sin(ang) * 380,
            r: 7,
            dmg: (evolved ? 22 : 11 + ricoLv * 3.2) * mult,
            color: 0x38bdf8,
            life: 3.4,
            homing: false,
            friendly: true,
            pierce: 0,
            bounces: maxBounces,
            screenBounce: true,
            bounceDmgStep: evolved ? 0.15 : 0.1,
            style: 'kunai',
            heading: ang,
          });
        }
      }
    }

    // 8. Spiral Return / Yo-Yo Kunai (Radial ring 6->16 outward, pauses briefly, snaps back to player, Marks on double pierce!)
    const yoyoLv = this.run.skills.kori_yoyo;
    if (yoyoLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_yoyo');
      this.cdKoriYoyo -= dt;
      if (this.cdKoriYoyo <= 0) {
        this.cdKoriYoyo = (evolved ? 1.65 : Math.max(1.75, 2.2 - (yoyoLv - 1) * 0.1)) * cdr;
        const ringCounts = [6, 8, 10, 13, 16];
        const count = evolved ? 20 : ringCounts[Math.min(4, yoyoLv - 1)];
        const dmg = (evolved ? 20 : 10 + yoyoLv * 2.8) * mult;
        for (let k = 0; k < count; k++) {
          const ang = (Math.PI * 2 * k) / count + this.run.runSec;
          this.run.projectiles.push({
            id: this.nextId++,
            x: px,
            y: py,
            vx: Math.cos(ang) * 340,
            vy: Math.sin(ang) * 340,
            r: (evolved ? 10 : 7.5) * aoe,
            dmg,
            color: 0xa5f3fc,
            life: 2.2,
            maxLife: 2.2,
            homing: false,
            friendly: true,
            pierce: 99,
            yoyoPhase: 'out',
            yoyoTimer: 0.42,
            yoyoPull: yoyoLv >= 2 || evolved,
            yoyoHitIds: [],
            style: 'chakram',
            heading: ang,
          });
        }
      }
    }

    // 9. Caltrop Scatter (Drops spiked shadow-kunai hazards behind Kori as she moves: slows 40% & Marks every sec!)
    const calLv = this.run.skills.kori_caltrops;
    if (calLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_caltrops');
      const moved = Math.hypot(px - this.lastCaltropX, py - this.lastCaltropY);
      this.caltropDistAccum += moved;
      this.lastCaltropX = px;
      this.lastCaltropY = py;
      const dropSpacing = evolved ? 54 : Math.max(60, 88 - calLv * 6);
      if (this.caltropDistAccum >= dropSpacing) {
        this.caltropDistAccum = 0;
        if (this.run.zones.filter((z) => z.kind === 'caltrops').length < (evolved ? 14 : 9)) {
          const dur = evolved ? 10 : 5 + calLv * 0.9;
          this.run.zones.push({
            id: this.nextId++,
            kind: 'caltrops',
            x: px,
            y: py,
            r: (evolved ? 56 : 34 + calLv * 4.5) * aoe,
            poly: [],
            life: dur,
            maxLife: dur,
            tickCd: 0.2,
            dmg: (evolved ? 14 : 6 + calLv * 2.2) * mult,
            color: 0xf472b6,
          });
        }
      }
    }

    // ==================== PILLAR 3: SHADOW MARK ENGINE & CLONES ====================

    // 11. Mark of the Unseen (Auto-curse aura branding 3->12 closest unmarked foes, elites/bosses first!)
    const unseenLv = this.run.skills.kori_unseen;
    if (unseenLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_unseen');
      this.cdKoriUnseen -= dt;
      if (this.cdKoriUnseen <= 0) {
        this.cdKoriUnseen = (evolved ? 1.1 : 1.5) * cdr;
        const maxBrand = evolved ? 16 : [3, 5, 7, 10, 12][Math.min(4, unseenLv - 1)];
        const cands = this.enemyHash
          .queryRadius(px, py, 340)
          .filter((e) => e.hp > 0 && (e.markSec ?? 0) <= 0.5);
        // Prioritize bosses & elites first, then closest!
        cands.sort((a, b) => {
          const ap = a.kind === 'boss' ? 2 : a.maxHp >= 35 ? 1 : 0;
          const bp = b.kind === 'boss' ? 2 : b.maxHp >= 35 ? 1 : 0;
          if (ap !== bp) return bp - ap;
          return Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py);
        });
        for (const t of cands.slice(0, maxBrand)) {
          this.applyShadowMark(t, 5.0, 1);
          this.run.arcs.push({ x1: px, y1: py, x2: t.x, y2: t.y, color: 0xa855f7, life: 0.45, width: 1.6 });
        }
      }
    }

    // 13. Shadow Mimic (Spawns untargetable Shadow Clones mirroring slashes & kunai and exploding on expiry!)
    const mimicLv = this.run.skills.kori_mimic;
    if (mimicLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_mimic');
      this.cdKoriMimic -= dt;
      const maxClones = evolved ? 4 : mimicLv >= 4 ? 3 : mimicLv >= 2 ? 2 : 1;
      if (this.cdKoriMimic <= 0) {
        this.cdKoriMimic = (evolved ? 4.2 : Math.max(4.6, 6.0 - (mimicLv - 1) * 0.35)) * cdr;
        if (this.run.clones.length >= maxClones) this.run.clones.shift();
        const dur = evolved ? 8.0 : 4.0 + (mimicLv - 1) * 0.75;
        this.run.clones.push({
          id: this.nextId++,
          x: px,
          y: py,
          heading,
          life: dur,
          maxLife: dur,
          blastR: (evolved ? 145 : 88 + mimicLv * 12) * aoe,
          dmg: (evolved ? 42 : 18 + mimicLv * 6) * mult,
          color: 0xd946ef,
        });
      }
    }

    for (let i = this.run.clones.length - 1; i >= 0; i--) {
      const c = this.run.clones[i];
      c.life -= dt;
      c.heading = heading;
      if (c.life <= 0) {
        if (mimicLv >= 2 || mimicEvolved) {
          this.addSpellFx('melee_arc', c.x, c.y, c.blastR, c.color, 0.32, c.heading);
          this.events.emit({ type: 'shockwave', x: c.x, y: c.y, maxR: c.blastR, color: 0xd946ef });
          this.events.emit({ type: 'burst', x: c.x, y: c.y, color: 0xf472b6, count: 12 });
          for (const en of this.enemyHash.queryRadius(c.x, c.y, c.blastR)) {
            this.applyShadowMark(en, 5.0, 1);
            this.damageEnemy(en, c.dmg);
          }
        }
        this.run.clones.splice(i, 1);
      }
    }

    // 14. Chain of Shadows (Tether links up to 4->10 Marked enemies sharing 40% dmg + continuous shadow DoT + slow!)
    const chainLv = this.run.skills.kori_chains;
    this.linkedMarkedIds.clear();
    if (chainLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_chains');
      const maxLinks = evolved ? 14 : [4, 5, 7, 8, 10][Math.min(4, chainLv - 1)];
      const marked = this.enemyHash
        .queryRadius(px, py, 380)
        .filter((e) => e.hp > 0 && (e.markSec ?? 0) > 0)
        .slice(0, maxLinks);
      for (const m of marked) this.linkedMarkedIds.add(m.id);

      this.cdKoriChains -= dt;
      if (this.cdKoriChains <= 0 && marked.length >= 2) {
        this.cdKoriChains = 0.45;
        const dotDmg = (evolved ? 14 : 4 + chainLv * 2) * mult;
        for (let k = 0; k < marked.length - 1; k++) {
          const a = marked[k];
          const b = marked[k + 1];
          if (Math.hypot(a.x - b.x, a.y - b.y) <= 280) {
            this.run.shadowLinks.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, life: 0.48 });
            a.markSlowSec = Math.max(a.markSlowSec ?? 0, 0.7);
            b.markSlowSec = Math.max(b.markSlowSec ?? 0, 0.7);
            if (chainLv >= 2 || evolved) {
              this.damageEnemy(a, dotDmg, { skipChainShare: true, skipMarkHitCount: true });
              this.damageEnemy(b, dotDmg, { skipChainShare: true, skipMarkHitCount: true });
            }
          }
        }
      }
    }
  }

  // ===================== 2. MIZU (CELESTIAL KOI) KIT =====================
  private spawnSpiritDragon(): void {
    this.run.dragons.push({
      id: this.nextId++,
      x: this.run.player.x + (Math.random() - 0.5) * 40,
      y: this.run.player.y + (Math.random() - 0.5) * 40,
      heading: Math.random() * Math.PI * 2,
      speed: 235,
      dmg: 14,
      color: 0xfbbf24,
      secondaryColor: 0x2dd4bf,
      tail: [],
      hitCd: 0,
    });
  }

  // ===================== 2. MIZU — CRYOMANCER / GLACIAL WEAVER (13 SKILLS · 3 PILLARS) =====================

  /** Glacial Refraction: +1% Projectile Speed per Rime Focus stack (up to +50%) */
  private getMizuProjSpeedMult(): number {
    return this.run.spiritId === 'mizu' ? 1 + this.run.rimeFocus * 0.01 : 1;
  }

  private isEnemyFrozenOrBrittle(en: EnemyEntity): boolean {
    return (en.frozenSec ?? 0) > 0 || (en.brittleSec ?? 0) > 0;
  }

  /** Core Passive 1 — Chill & Deep Freeze: 3 Chill stacks encase in Solid Ice (2.0s) or Brittle on elites/bosses! */
  private applyMizuChill(en: EnemyEntity, stacks = 1): void {
    if (en.hp <= 0) return;
    en.soakedSec = Math.max(en.soakedSec, 4.0);
    const next = Math.min(3, (en.chillStacks ?? 0) + stacks);
    en.chillStacks = next;
    if (next >= 3 && this.run.spiritId === 'mizu') {
      en.chillStacks = 0;
      this.freezeEnemy(en, 2.0);
    }
  }

  private freezeEnemy(en: EnemyEntity, dur = 2.0): void {
    if (en.hp <= 0) return;
    en.soakedSec = Math.max(en.soakedSec, dur + 2.0);
    const isEliteOrBoss =
      en.kind === 'boss' || en.kind === 'beetle' || en.kind === 'sun_golem' || en.kind === 'bramble';
    if (isEliteOrBoss) {
      en.brittleSec = Math.max(en.brittleSec ?? 0, dur + 0.5);
    } else {
      en.frozenSec = Math.max(en.frozenSec ?? 0, dur);
    }
  }

  /**
   * Core Passive 2 — Cascade Shatter:
   * Launches `splinterCount` (default 6) high-velocity piercing Ice Splinters outward in a radial burst,
   * increments Shatter counter for Avalanche Resonance & heals +1 HP inside Winter's Embrace!
   */
  private triggerIceShatter(
    en: EnemyEntity,
    splinterCount = 6,
    opts?: { homing?: boolean; baseDmg?: number },
  ): void {
    if (this.shatterDepth >= 2) return;
    this.shatterDepth += 1;
    try {
      const aoe = this.aoeMult();
      const mult = this.damageMultiplier();
      const spdMult = this.getMizuProjSpeedMult();
      const shR = 68 * aoe;

      this.addSpellFx('ice_shatter', en.x, en.y, shR, 0x67e8f9, 0.36, Math.random());
      this.run.shatterCount += 1;

      // Winter's Embrace heal: +1 HP whenever a frozen enemy shatters inside the freezing aura!
      const embLv = this.run.skills.mizu_embrace;
      if (embLv > 0) {
        const embR = (this.run.evolvedSkills.includes('mizu_embrace') ? 360 : Math.min(320, 180 + (embLv - 1) * 35)) * aoe;
        if (Math.hypot(en.x - this.run.player.x, en.y - this.run.player.y) <= embR) {
          this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 1);
        }
      }

      const dmg = opts?.baseDmg ?? (14 + this.run.level * 1.6) * mult;
      const maxToSpawn = Math.min(splinterCount, Math.max(0, 130 - this.run.projectiles.length));
      for (let s = 0; s < maxToSpawn; s++) {
        const a = (Math.PI * 2 * s) / Math.max(1, maxToSpawn) + 0.25;
        const spd = 345 * spdMult;
        this.run.projectiles.push({
          id: this.nextId++,
          x: en.x,
          y: en.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          r: 5.2,
          dmg,
          color: 0xbae6fd,
          life: 0.56,
          homing: Boolean(opts?.homing),
          friendly: true,
          pierce: 1,
          lastHitId: en.id,
          isIceSplinter: true,
          canRefract: true,
          chillStacksToApply: 1,
          style: 'icicle',
          heading: a,
        });
      }

      // Avalanche Resonance payoff: every 8th -> 4th Shatter drops colossal Glacial Comets!
      const avLv = this.run.skills.mizu_avalanche;
      if (avLv > 0) {
        const evolved = this.run.evolvedSkills.includes('mizu_avalanche');
        const threshold = evolved ? 3 : Math.max(4, 8 - (avLv - 1));
        if (this.run.shatterCount % threshold === 0) {
          this.triggerAvalancheComets(avLv, evolved);
        }
      }
    } finally {
      this.shatterDepth -= 1;
    }
  }

  /** Avalanche Resonance: summons 1->3 (4 evo) Glacial Comets onto highest-HP foes unleashing 16 splinters! */
  private triggerAvalancheComets(avLv: number, evolved: boolean): void {
    const px = this.run.player.x;
    const py = this.run.player.y;
    const near = this.enemyHash.queryRadius(px, py, 420).filter((e) => e.hp > 0);
    if (near.length === 0) return;
    near.sort((a, b) => b.hp - a.hp);
    const comets = evolved ? 4 : avLv >= 3 ? 3 : 1;
    const mult = this.damageMultiplier();
    const aoe = this.aoeMult();
    const spdMult = this.getMizuProjSpeedMult();
    const cometDmg = (evolved ? 95 : 46 + avLv * 12) * mult;
    const rad = (evolved ? 140 : 102 + avLv * 8) * aoe;
    const homingSplinters = avLv >= 2 || evolved;

    for (let c = 0; c < comets; c++) {
      const tgt = near[c % near.length];
      this.addSpellFx('meteor_drop', tgt.x, tgt.y, rad, 0x38bdf8, 0.52, 0);
      this.addSpellFx('ice_shatter', tgt.x, tgt.y, rad, 0x67e8f9, 0.44, 0);
      this.events.emit({ type: 'shockwave', x: tgt.x, y: tgt.y, maxR: rad * 1.15, color: 0x38bdf8 });
      for (const en of this.enemyHash.queryRadius(tgt.x, tgt.y, rad)) {
        if (en.hp <= 0) continue;
        this.freezeEnemy(en, 2.2);
        this.damageEnemy(en, cometDmg);
      }
      // 16 piercing (homing at Lv.2+) Glacial Comet splinters!
      const toSpawn = Math.min(16, Math.max(0, 130 - this.run.projectiles.length));
      for (let k = 0; k < toSpawn; k++) {
        const a = (Math.PI * 2 * k) / Math.max(1, toSpawn);
        const spd = 365 * spdMult;
        this.run.projectiles.push({
          id: this.nextId++,
          x: tgt.x,
          y: tgt.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          r: 5.8,
          dmg: cometDmg * 0.42,
          color: 0x38bdf8,
          life: 0.9,
          homing: homingSplinters,
          friendly: true,
          pierce: 2,
          isIceSplinter: true,
          canRefract: true,
          chillStacksToApply: 1,
          style: 'icicle',
          heading: a,
        });
      }
    }
  }

  /** Absolute Zero Stasis: 1.5s unbreakable crystal tomb (+25% HP regen), screen-wide freeze & shatter wave! */
  private triggerAbsoluteZeroStasis(): void {
    const lv = this.run.skills.mizu_stasis;
    if (lv <= 0 || this.run.stasisCd > 0) return;
    const evolved = this.run.evolvedSkills.includes('mizu_stasis');
    const px = this.run.player.x;
    const py = this.run.player.y;
    const rad = 460 * this.aoeMult();

    this.run.stasisSec = 1.5;
    this.run.stasisCd = evolved ? 12 : Math.max(15, 25 - (lv - 1) * 2.5);
    this.run.player.invulnSec = 1.65;
    this.clearEnemyBulletsInRadius(px, py, rad, 0x67e8f9);
    this.run.novaRings.push({ x: px, y: py, r: 24, maxR: rad, color: 0x67e8f9, alpha: 1 });
    this.addSpellFx('ice_shatter', px, py, 240, 0xbae6fd, 0.52, 0);
    this.events.emit({ type: 'setpiece', title: 'ABSOLUTE ZERO!', color: 0x67e8f9 });

    const tripleSplinters = lv >= 3 || evolved ? 18 : 6;
    const waveDmg = (evolved ? 65 : 28 + lv * 8) * this.damageMultiplier();
    for (const en of this.enemyHash.queryRadius(px, py, rad)) {
      if (en.hp <= 0) continue;
      const wasFrozen = this.isEnemyFrozenOrBrittle(en);
      this.freezeEnemy(en, 2.4);
      this.damageEnemy(en, waveDmg);
      if (wasFrozen) {
        this.triggerIceShatter(en, tripleSplinters);
      }
    }
  }

  private updateMizuKit(dt: number): void {
    const mult = this.damageMultiplier();
    const cdr = this.cdrMult();
    const aoe = this.aoeMult();
    const spdMult = this.getMizuProjSpeedMult();
    const px = this.run.player.x;
    const py = this.run.player.y;

    // 0. Process delayed Frost Nova 0.4s Shatter pulses
    for (let i = this.mizuNovaShatterQueue.length - 1; i >= 0; i--) {
      const q = this.mizuNovaShatterQueue[i];
      q.delay -= dt;
      if (q.delay <= 0) {
        this.mizuNovaShatterQueue.splice(i, 1);
        this.run.novaRings.push({ x: q.x, y: q.y, r: 20, maxR: q.rad, color: 0xbae6fd, alpha: 1 });
        this.addSpellFx('ice_shatter', q.x, q.y, q.rad * 0.72, 0xbae6fd, 0.38, 0);
        for (const en of this.enemyHash.queryRadius(q.x, q.y, q.rad)) {
          if (en.hp <= 0) continue;
          const wasFrozen = this.isEnemyFrozenOrBrittle(en);
          this.damageEnemy(en, q.dmg);
          if (wasFrozen) this.triggerIceShatter(en, 6);
        }
      }
    }

    // ================= PILLAR 1: ICE LANCES, BOLTS & SHATTER TRIGGERS (5) =================

    // 1. Glacial Lance (Starter — Facing Direction, 1->5 parallel spears, 300% Frozen crit + immediate Shatter!)
    const lanceLv = this.run.skills.mizu_lance;
    if (lanceLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_lance');
      this.cdMizuLance -= dt;
      if (this.cdMizuLance <= 0) {
        this.cdMizuLance = (evolved ? 0.72 : 1.1) * cdr;
        const echoBonus = this.consumeSpellEcho() ? 2 : 0;
        const count = (evolved ? 6 : Math.min(5, lanceLv)) + echoBonus;
        const baseAng = this.run.player.heading;
        const nx = -Math.sin(baseAng);
        const ny = Math.cos(baseAng);
        const spd = 420 * spdMult;
        const dmg = (evolved ? 38 : 16 + lanceLv * 5) * mult;
        for (let k = 0; k < count; k++) {
          const offset = (k - (count - 1) / 2) * 14;
          const ang = baseAng + (k - (count - 1) / 2) * 0.045;
          this.run.projectiles.push({
            id: this.nextId++,
            x: px + Math.cos(baseAng) * 14 + nx * offset,
            y: py + Math.sin(baseAng) * 14 + ny * offset,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: evolved ? 9 : 7.2,
            dmg,
            color: 0x67e8f9,
            life: 1.35,
            homing: false,
            friendly: true,
            pierce: 2,
            infinitePierceFrozen: lanceLv >= 2 || evolved,
            shatterFrozen: true,
            splitMiniSplinters: lanceLv >= 3 || evolved,
            canRefract: true,
            chillStacksToApply: 2,
            frostShatter: true,
            style: 'icicle',
            heading: ang,
          });
        }
      }
    }

    // 2. Rime-Shard Volley (Every 1.6s: 75° fan of 5->11 jagged icicles, screen-bounce & instant Freeze at 2+ Chill!)
    const volLv = this.run.skills.mizu_volley;
    if (volLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_volley');
      this.cdMizuVolley -= dt;
      if (this.cdMizuVolley <= 0) {
        const near = this.enemyHash.queryRadius(px, py, 340).filter((e) => e.hp > 0);
        near.sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py));
        const baseAng = near.length > 0 ? Math.atan2(near[0].y - py, near[0].x - px) : this.run.player.heading;
        this.cdMizuVolley = (evolved ? 1.15 : 1.6) * cdr;
        const count = evolved ? 13 : Math.min(11, 3 + volLv * 2);
        const spread = (75 * Math.PI) / 180;
        const spd = 365 * spdMult;
        const dmg = (evolved ? 26 : 11 + volLv * 3.5) * mult;
        for (let k = 0; k < count; k++) {
          const frac = count > 1 ? k / (count - 1) - 0.5 : 0;
          const ang = baseAng + frac * spread;
          this.run.projectiles.push({
            id: this.nextId++,
            x: px + Math.cos(ang) * 12,
            y: py + Math.sin(ang) * 12,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: 6,
            dmg,
            color: 0xbae6fd,
            life: 1.45,
            homing: false,
            friendly: true,
            pierce: 0,
            bounces: volLv >= 2 || evolved ? 2 : 0,
            screenBounce: volLv >= 2 || evolved,
            knockbackForce: 115,
            chillStacksToApply: 2,
            freezeAtTwoChill: volLv >= 3 || evolved,
            canRefract: true,
            style: 'icicle',
            heading: ang,
          });
        }
      }
    }

    // 3. Frozen Orb (Every 3.4s: 1->2 slow primordial ice spheres spraying 360° spirals before shattering frost nova!)
    const orbLv = this.run.skills.mizu_orb;
    if (orbLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_orb');
      this.cdMizuOrb -= dt;
      if (this.cdMizuOrb <= 0) {
        this.cdMizuOrb = (evolved ? 2.4 : 3.4) * cdr;
        const count = evolved ? 3 : orbLv >= 3 ? 2 : 1;
        const driftSpd = (orbLv >= 2 || evolved ? 72 : 102) * spdMult;
        const dmg = (evolved ? 32 : 14 + orbLv * 4.2) * mult;
        for (let k = 0; k < count; k++) {
          const ang = this.run.player.heading + (Math.PI * 2 * k) / count;
          this.run.projectiles.push({
            id: this.nextId++,
            x: px + Math.cos(ang) * 18,
            y: py + Math.sin(ang) * 18,
            vx: Math.cos(ang) * driftSpd,
            vy: Math.sin(ang) * driftSpd,
            r: 18,
            dmg,
            color: 0x38bdf8,
            life: 3.0,
            maxLife: 3.0,
            homing: false,
            friendly: true,
            pierce: 99,
            frozenOrb: true,
            orbSprayCd: 0.12,
            orbSprayAng: ang,
            orbShatterEnd: orbLv >= 2 || evolved,
            style: 'orb',
            heading: ang,
          });
        }
      }
    }

    // 4. Permafrost Impale (Every 2.2s: 1->5 black-ice spikes forcibly shattering Frozen targets for 12 splinters + floor shards!)
    const impLv = this.run.skills.mizu_impale;
    if (impLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_impale');
      this.cdMizuImpale -= dt;
      if (this.cdMizuImpale <= 0) {
        const near = this.enemyHash.queryRadius(px, py, 350).filter((e) => e.hp > 0);
        if (near.length > 0) {
          this.cdMizuImpale = (evolved ? 1.55 : 2.2) * cdr;
          near.sort((a, b) => {
            const af = this.isEnemyFrozenOrBrittle(a) ? 1 : 0;
            const bf = this.isEnemyFrozenOrBrittle(b) ? 1 : 0;
            if (bf !== af) return bf - af;
            return b.hp - a.hp;
          });
          const tgt = near[0];
          const spikes = evolved ? 7 : impLv >= 3 ? 5 : 1;
          const dmg = (evolved ? 64 : 28 + impLv * 8) * mult;
          const rad = 58 * aoe;
          const shatterCount = evolved ? 16 : 12;

          for (let s = 0; s < spikes; s++) {
            const a = (Math.PI * 2 * s) / Math.max(1, spikes - 1);
            const sx = s === 0 ? tgt.x : tgt.x + Math.cos(a) * 54;
            const sy = s === 0 ? tgt.y : tgt.y + Math.sin(a) * 54;
            this.addSpellFx('ice_shatter', sx, sy, rad, 0x2dd4bf, 0.42, a);
            this.events.emit({ type: 'shockwave', x: sx, y: sy, maxR: rad, color: 0x38bdf8 });
            for (const en of this.enemyHash.queryRadius(sx, sy, rad)) {
              if (en.hp <= 0) continue;
              const wasFrozen = this.isEnemyFrozenOrBrittle(en);
              if (en.kind !== 'boss') {
                en.stunSec = Math.max(en.stunSec ?? 0, 0.45);
                en.kbVx = (Math.random() - 0.5) * 140;
                en.kbVy = -140;
              }
              this.applyMizuChill(en, 2);
              this.damageEnemy(en, dmg);
              if (wasFrozen) {
                this.triggerIceShatter(en, shatterCount);
              }
            }
            if ((impLv >= 2 || evolved) && this.run.zones.filter((z) => z.kind === 'iceShards').length < 10) {
              this.run.zones.push({
                id: this.nextId++,
                kind: 'iceShards',
                x: sx,
                y: sy,
                r: 44 * aoe,
                poly: [],
                life: 4.0,
                maxLife: 4.0,
                tickCd: 0.35,
                dmg: dmg * 0.32,
                color: 0x2dd4bf,
              });
            }
          }
        }
      }
    }

    // 5. Hailstone Needle-Stream (Continuous 6->14 shots/sec micro-splinter gatling, ricochets & 20% armor shred!)
    const hailLv = this.run.skills.mizu_hail;
    if (hailLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_hail');
      this.cdMizuHail -= dt;
      if (this.cdMizuHail <= 0) {
        const near = this.enemyHash.queryRadius(px, py, 330).filter((e) => e.hp > 0);
        if (near.length > 0) {
          const rate = evolved ? 16 : Math.min(14, 6 + (hailLv - 1) * 2);
          this.cdMizuHail = (1 / rate) * cdr;
          near.sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py));
          const tgt = near[0];
          const ang = Math.atan2(tgt.y - py, tgt.x - px) + (Math.random() - 0.5) * 0.08;
          const spd = 450 * spdMult;
          if (this.run.projectiles.length < 125) {
            this.run.projectiles.push({
              id: this.nextId++,
              x: px + Math.cos(ang) * 12,
              y: py + Math.sin(ang) * 12,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              r: 4.5,
              dmg: (evolved ? 14 : 6 + hailLv * 2) * mult,
              color: 0xa5f3fc,
              life: 0.85,
              homing: false,
              friendly: true,
              pierce: 0,
              bounces: hailLv >= 2 || evolved ? 2 : 0,
              shredArmor: hailLv >= 2 || evolved,
              isIceSplinter: true,
              canRefract: true,
              chillStacksToApply: 1,
              style: 'needle',
              heading: ang,
            });
          }
        }
      }
    }

    // ================= PILLAR 2: FREEZE FIELDS, BLIZZARDS & ICE MIRRORS (4) =================

    // 6. Frost Nova (Every 3.0s: 220px->420px Freeze ring + 0.4s delayed Shatter ring + 50%-slow Frost Patch!)
    const novLv = this.run.skills.mizu_nova;
    if (novLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_nova');
      this.cdMizuNova -= dt;
      if (this.cdMizuNova <= 0) {
        this.cdMizuNova = (evolved ? 2.1 : 3.0) * cdr;
        const rad = (evolved ? 460 : Math.min(420, 220 + (novLv - 1) * 50)) * aoe;
        const dmg = (evolved ? 28 : 12 + novLv * 3.5) * mult;
        this.run.novaRings.push({ x: px, y: py, r: 18, maxR: rad, color: 0x67e8f9, alpha: 1 });
        this.events.emit({ type: 'sfx', kind: 'ice' });
        this.clearEnemyBulletsInRadius(px, py, rad * 0.65, 0x67e8f9);
        for (const en of this.enemyHash.queryRadius(px, py, rad)) {
          if (en.hp <= 0) continue;
          this.freezeEnemy(en, 2.0);
          this.damageEnemy(en, dmg);
        }
        if (novLv >= 2 || evolved) {
          this.mizuNovaShatterQueue.push({ delay: 0.4, x: px, y: py, rad, dmg: dmg * 1.4 });
          if (this.run.zones.filter((z) => z.kind === 'frostPatch').length < 4) {
            this.run.zones.push({
              id: this.nextId++,
              kind: 'frostPatch',
              x: px,
              y: py,
              r: Math.min(200, rad * 0.6),
              poly: [],
              life: 4.0,
              maxLife: 4.0,
              tickCd: 0.5,
              dmg: 0,
              color: 0x67e8f9,
            });
          }
        }
      }
    }

    // 7. Blizzard Tempest (Every 3.5s: 1->3 active pulling hailstorms over densest clump + shattering boulders!)
    const blizLv = this.run.skills.mizu_blizzard;
    if (blizLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_blizzard');
      this.cdMizuBlizzard -= dt;
      const cap = evolved ? 4 : Math.min(3, 1 + Math.floor(blizLv / 2));
      const activeBlizz = this.run.zones.filter((z) => z.kind === 'blizzard').length;
      if (this.cdMizuBlizzard <= 0 && activeBlizz < cap) {
        this.cdMizuBlizzard = (evolved ? 2.2 : 3.5) * cdr;
        const near = this.enemyHash.queryRadius(px, py, 340).filter((e) => e.hp > 0);
        let tx = px + Math.cos(this.run.player.heading) * 120;
        let ty = py + Math.sin(this.run.player.heading) * 120;
        if (near.length > 0) {
          let bestEn = near[0];
          let bestC = -1;
          for (let idx = 0; idx < Math.min(10, near.length); idx++) {
            const c = this.enemyHash.queryRadius(near[idx].x, near[idx].y, 95).length;
            if (c > bestC) {
              bestC = c;
              bestEn = near[idx];
            }
          }
          tx = bestEn.x;
          ty = bestEn.y;
        }
        const dur = evolved ? 5.0 : 3.5;
        this.run.zones.push({
          id: this.nextId++,
          kind: 'blizzard',
          x: tx,
          y: ty,
          vx: 0,
          vy: 0,
          r: (evolved ? 130 : 88 + blizLv * 9) * aoe,
          poly: [],
          life: dur,
          maxLife: dur,
          tickCd: 0.35,
          boulderCd: 0.8,
          dmg: (evolved ? 24 : 10 + blizLv * 3.5) * mult,
          color: 0x93c5fd,
        });
      }
    }

    // 8. Glacial Prism Wall (Every 4.0s: 160px ahead curved mirror wall blocking foes/bullets & multiplying Lances/Splinters 3x!)
    const wallLv = this.run.skills.mizu_wall;
    if (wallLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_wall');
      this.cdMizuWall -= dt;
      if (this.cdMizuWall <= 0) {
        this.cdMizuWall = (evolved ? 2.8 : 4.0) * cdr;
        const heading = this.run.player.heading;
        const wings = evolved || wallLv >= 3 ? [-0.42, 0.42] : [0];
        for (const off of wings) {
          const a = heading + off;
          const cx = px + Math.cos(a) * 160;
          const cy = py + Math.sin(a) * 160;
          const perp = a + Math.PI / 2;
          const halfLen = (evolved ? 72 : 54) * aoe;
          this.run.zones.push({
            id: this.nextId++,
            kind: 'prismWall',
            x: cx - Math.cos(perp) * halfLen,
            y: cy - Math.sin(perp) * halfLen,
            x2: cx + Math.cos(perp) * halfLen,
            y2: cy + Math.sin(perp) * halfLen,
            r: 22,
            poly: [],
            life: 4.0,
            maxLife: 4.0,
            tickCd: 99,
            dmg: (evolved ? 26 : 12 + wallLv * 3) * mult,
            color: 0xe0f2fe,
            wallFreeze: wallLv >= 2 || evolved,
            wallExplode: wallLv >= 2 || evolved,
          });
        }
      }
    }

    // 9. Hoarfrost Crevasse (Every 2.6s: 1->3 diverging ice fissures freezing after 0.4s & amplifying dmg +40%!)
    const crevLv = this.run.skills.mizu_crevasse;
    if (crevLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_crevasse');
      this.cdMizuCrevasse -= dt;
      if (this.cdMizuCrevasse <= 0) {
        this.cdMizuCrevasse = (evolved ? 1.85 : 2.6) * cdr;
        const near = this.enemyHash.queryRadius(px, py, 360).filter((e) => e.hp > 0);
        near.sort((a, b) => b.maxHp - a.maxHp);
        const baseAng = near.length > 0 ? Math.atan2(near[0].y - py, near[0].x - px) : this.run.player.heading;
        const rays = evolved || crevLv >= 3 ? [-0.32, 0, 0.32] : [0];
        const len = (evolved ? 360 : 280) * aoe;
        const dmg = (evolved ? 48 : 22 + crevLv * 6) * mult;
        for (const off of rays) {
          const a = baseAng + off;
          this.run.zones.push({
            id: this.nextId++,
            kind: 'crevasseTelegraph',
            x: px + Math.cos(a) * 24,
            y: py + Math.sin(a) * 24,
            x2: px + Math.cos(a) * len,
            y2: py + Math.sin(a) * len,
            r: 32 * aoe,
            poly: [],
            life: 0.4,
            maxLife: 0.4,
            tickCd: 99,
            dmg,
            color: 0x5eead4,
          });
        }
      }
    }

    // ================= PILLAR 3: CRYO-AURAS, ORBITALS & STASIS ARTS (4) =================

    // 10. Winter's Embrace (Permanent 180px->320px freezing aura auto-freezing after 1.2s + slowing enemy bullets!)
    const embLv = this.run.skills.mizu_embrace;
    if (embLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_embrace');
      const embR = (evolved ? 360 : Math.min(320, 180 + (embLv - 1) * 35)) * aoe;
      this.cdMizuEmbrace -= dt;
      if (this.cdMizuEmbrace <= 0) {
        this.cdMizuEmbrace = 0.35;
        const tickDmg = (evolved ? 14 : 5 + embLv * 2) * mult;
        for (const en of this.enemyHash.queryRadius(px, py, embR)) {
          if (en.hp <= 0) continue;
          en.embraceTime = (en.embraceTime ?? 0) + 0.35;
          this.applyMizuChill(en, 1);
          if (en.embraceTime >= 1.2) {
            en.embraceTime = 0;
            this.freezeEnemy(en, 2.0);
          }
          this.damageEnemy(en, tickDmg);
        }
      }
    }

    // 11. Cryo-Crystal Orbitals (3->6 rotating ice prisms blocking bullets, freezing on contact & firing shattering cryo-beams!)
    const orbPLv = this.run.skills.mizu_orbitals;
    if (orbPLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_orbitals');
      const count = evolved ? 7 : Math.min(6, 2 + orbPLv);
      const orbitR = (evolved ? 94 : 74 + orbPLv * 4) * aoe;
      this.run.orbitAngle += (evolved ? 4.4 : 2.6 + orbPLv * 0.35) * dt;
      const contactDmg = (evolved ? 20 : 8 + orbPLv * 3) * mult * dt * 10;

      for (let k = 0; k < count; k++) {
        const a = this.run.orbitAngle + (Math.PI * 2 * k) / count;
        const ox = px + Math.cos(a) * orbitR;
        const oy = py + Math.sin(a) * orbitR;
        // Contact freeze & damage
        for (const en of this.enemyHash.queryRadius(ox, oy, 28)) {
          if (en.hp > 0 && Math.hypot(ox - en.x, oy - en.y) <= en.r + 14) {
            this.freezeEnemy(en, 1.5);
            this.damageEnemy(en, contactDmg);
          }
        }
        // Block hostile enemy projectiles (& Lv.2+ fire a mini-splinter on block!)
        for (let pi = this.run.projectiles.length - 1; pi >= 0; pi--) {
          const pr = this.run.projectiles[pi];
          if (!pr.friendly && Math.hypot(ox - pr.x, oy - pr.y) <= pr.r + 16) {
            this.run.projectiles.splice(pi, 1);
            this.events.emit({ type: 'burst', x: ox, y: oy, color: 0xc4b5fd, count: 4 });
            if ((orbPLv >= 2 || evolved) && this.run.projectiles.length < 120) {
              const sa = Math.atan2(oy - py, ox - px);
              this.run.projectiles.push({
                id: this.nextId++,
                x: ox,
                y: oy,
                vx: Math.cos(sa) * 380 * spdMult,
                vy: Math.sin(sa) * 380 * spdMult,
                r: 5,
                dmg: (14 + orbPLv * 4) * mult,
                color: 0xbae6fd,
                life: 0.7,
                homing: true,
                friendly: true,
                pierce: 1,
                isIceSplinter: true,
                canRefract: true,
                chillStacksToApply: 1,
                style: 'icicle',
                heading: sa,
              });
            }
          }
        }
      }

      // Every 2.5s: synchronized refracted cryo-beams at nearest Frozen/Brittle targets forcing Shatter!
      this.cdMizuOrbitalBeam -= dt;
      if (this.cdMizuOrbitalBeam <= 0) {
        const frozenTargets = this.enemyHash
          .queryRadius(px, py, 340)
          .filter((e) => e.hp > 0 && this.isEnemyFrozenOrBrittle(e));
        if (frozenTargets.length > 0) {
          this.cdMizuOrbitalBeam = (evolved ? 1.7 : 2.5) * cdr;
          const beamDmg = (evolved ? 38 : 16 + orbPLv * 5) * mult;
          for (let k = 0; k < Math.min(count, frozenTargets.length); k++) {
            const a = this.run.orbitAngle + (Math.PI * 2 * k) / count;
            const ox = px + Math.cos(a) * orbitR;
            const oy = py + Math.sin(a) * orbitR;
            const tgt = frozenTargets[k % frozenTargets.length];
            this.addSpellFx('rail_beam', ox, oy, 10, 0x67e8f9, 0.28, Math.atan2(tgt.y - oy, tgt.x - ox), tgt.x, tgt.y);
            this.damageEnemy(tgt, beamDmg);
            this.triggerIceShatter(tgt, 6);
          }
        }
      }
    }

    // 12. Absolute Zero Stasis (Emergency <35% HP auto-trigger check!)
    if (this.run.skills.mizu_stasis > 0 && this.run.stasisCd <= 0 && this.run.player.hp <= this.run.player.maxHp * 0.35) {
      this.triggerAbsoluteZeroStasis();
    }

    // 13. Avalanche Resonance (triggered automatically inside triggerIceShatter every 8th->4th Shatter!)
  }

  // ===================== 3. VOLT — ELECTROMANCER / ARC-TECH ARTILLERIST (14 SKILLS · 4 PILLARS) =====================

  /**
   * Core Passive 3 — Kinetic Suit Capacitor:
   * At 100% Charge, fires Volt's next Railgun or Lightning skill twice instantaneously
   * and emits a defensive 150px static EMP pulse clearing enemy bullets!
   */
  private consumeKineticOverload(): boolean {
    if (this.run.spiritId !== 'volt' || this.run.kineticCharge < 100) return false;
    this.run.kineticCharge = 0;
    const px = this.run.player.x;
    const py = this.run.player.y;
    const pulseR = 150 * this.aoeMult();
    this.clearEnemyBulletsInRadius(px, py, pulseR, 0x22d3ee);
    this.addSpellFx('emp_grid', px, py, pulseR, 0x22d3ee, 0.36, 0);
    const pulseDmg = 18 * this.damageMultiplier();
    for (const en of this.enemyHash.queryRadius(px, py, pulseR)) {
      if (en.hp <= 0) continue;
      this.damageEnemy(en, pulseDmg);
      this.applyStaticStack(en, pulseDmg, 1);
    }
    return true;
  }

  /** Deploys a Refraction Prism Node (cap 4->6, 7 evo) at (x, y) */
  private deployVoltPrism(x: number, y: number, lv: number, evolved: boolean): void {
    const cap = evolved ? 7 : Math.min(6, 4 + Math.floor(lv / 2));
    const dmg = (evolved ? 26 : 11 + lv * 3.5) * this.damageMultiplier();
    this.spawnSummon('prism', x, y, dmg, 0x67e8f9, evolved ? 10.5 : 8.0, evolved);
    const prisms = this.run.summons.filter((s) => s.kind === 'prism');
    if (prisms.length > cap) {
      const oldest = prisms[0];
      const idx = this.run.summons.findIndex((s) => s.id === oldest.id);
      if (idx >= 0) this.run.summons.splice(idx, 1);
    }
  }

  /** Faraday Cage Shield 360° EMP Shockwave: stuns 0.8s, pushes back & clears bullets! */
  private triggerFaradayEmp(x: number, y: number): void {
    const lv = Math.max(1, this.run.skills.volt_faraday);
    const evolved = this.run.evolvedSkills.includes('volt_faraday');
    const rad = (evolved ? 220 : 170) * this.aoeMult();
    const dmg = (evolved ? 52 : 20 + lv * 6) * this.damageMultiplier();
    this.clearEnemyBulletsInRadius(x, y, rad, 0x22d3ee);
    this.addSpellFx('emp_grid', x, y, rad, 0x22d3ee, 0.44, 0);
    this.events.emit({ type: 'shockwave', x, y, maxR: rad, color: 0x67e8f9 });
    this.events.emit({ type: 'sfx', kind: 'electric' });
    for (const en of this.enemyHash.queryRadius(x, y, rad)) {
      if (en.hp <= 0) continue;
      if (en.kind !== 'boss') {
        en.stunSec = Math.max(en.stunSec ?? 0, 0.8);
        const dx = en.x - x;
        const dy = en.y - y;
        const d = Math.hypot(dx, dy) || 1;
        en.kbVx = (dx / d) * 210;
        en.kbVy = (dy / d) * 210;
      }
      this.damageEnemy(en, dmg);
      this.applyStaticStack(en, dmg, 2);
    }
  }

  /** Arc-Chain Bolt: prioritizes Static-charged foes, +15% dmg/unused bounce, forks every 3rd jump & stuns on crits! */
  private fireVoltChainBolt(
    maxJumps: number,
    forkOnThird: boolean,
    stunOnCrit: boolean,
    baseDmg: number,
    startX: number,
    startY: number,
    evolved = false,
  ): boolean {
    const jumpR = 185 * this.aoeMult();
    const firstCands = this.enemyHash.queryRadius(startX, startY, 270).filter((e) => e.hp > 0);
    if (firstCands.length === 0) return false;
    firstCands.sort((a, b) => {
      const as = (a.staticStacks ?? 0) > 0 ? 1 : 0;
      const bs = (b.staticStacks ?? 0) > 0 ? 1 : 0;
      if (bs !== as) return bs - as;
      return Math.hypot(a.x - startX, a.y - startY) - Math.hypot(b.x - startX, b.y - startY);
    });

    const totalJumps = maxJumps + (this.run.overdriveSec > 0 ? 4 : 0);
    const hitSet = new Set<number>();
    const path: Array<{ fromX: number; fromY: number; en: EnemyEntity }> = [];
    const forks: Array<{ fromX: number; fromY: number; en: EnemyEntity }> = [];
    let cx = startX;
    let cy = startY;

    for (let step = 0; step < totalJumps; step++) {
      const cands =
        step === 0
          ? firstCands
          : this.enemyHash
              .queryRadius(cx, cy, jumpR)
              .filter((e) => e.hp > 0 && !hitSet.has(e.id))
              .sort((a, b) => {
                const as = (a.staticStacks ?? 0) > 0 ? 1 : 0;
                const bs = (b.staticStacks ?? 0) > 0 ? 1 : 0;
                if (bs !== as) return bs - as;
                return Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy);
              });
      if (cands.length === 0) break;
      const next = cands[0];
      hitSet.add(next.id);
      path.push({ fromX: cx, fromY: cy, en: next });

      // Fork into a 2nd simultaneous chain branch on every 3rd jump!
      if (forkOnThird && step > 0 && (step + 1) % 3 === 0 && cands.length > 1) {
        const forkTarget = cands[1];
        hitSet.add(forkTarget.id);
        forks.push({ fromX: cx, fromY: cy, en: forkTarget });
      }
      cx = next.x;
      cy = next.y;
    }

    const unused = Math.max(0, totalJumps - path.length);
    const singleTargetBonus = 1 + unused * (evolved ? 0.2 : 0.15);
    const arcW = evolved ? 3.6 : 2.6;
    this.events.emit({ type: 'sfx', kind: 'electric' });

    for (const seg of [...path, ...forks]) {
      this.run.arcs.push({
        x1: seg.fromX,
        y1: seg.fromY,
        x2: seg.en.x,
        y2: seg.en.y,
        color: 0x22d3ee,
        life: 0.9,
        width: arcW,
      });
      this.damageEnemy(seg.en, baseDmg * singleTargetBonus, {
        stunOnCritSec: stunOnCrit ? 0.2 : undefined,
      });
      this.applyStaticStack(seg.en, baseDmg, 1);
    }
    return true;
  }

  /**
   * Core Passive 2 — Prismatic Refraction Engine + Hyper-Velocity Railgun / Laser Line:
   * Pierces infinitely across screen, vaporizes enemy bullets, leaves ionized trail,
   * AND splits into 3 diverging beams (+25% dmg, ±30° & 0°) through every Laser Prism intersected!
   */
  private fireVoltRailLine(
    sx: number,
    sy: number,
    ang: number,
    len: number,
    dmg: number,
    opts?: {
      width?: number;
      color?: number;
      leaveIonTrail?: boolean;
      sonicBoom?: boolean;
      guaranteedCrit?: boolean;
      depth?: number;
      skipPrismIds?: Set<number>;
    },
  ): void {
    const depth = opts?.depth ?? 0;
    const overdriveW = this.run.overdriveSec > 0 ? 1.65 : 1.0;
    const width = (opts?.width ?? 16) * overdriveW;
    const color = opts?.color ?? 0x38bdf8;
    const ex = sx + Math.cos(ang) * len;
    const ey = sy + Math.sin(ang) * len;

    this.addSpellFx('rail_beam', sx, sy, width, color, 0.36, ang, ex, ey);
    this.run.arcs.push({ x1: sx, y1: sy, x2: ex, y2: ey, color, life: 0.95, width: Math.max(3.5, width * 0.32) });
    if (depth === 0) this.events.emit({ type: 'sfx', kind: 'electric' });

    // Vaporize every hostile enemy bullet in the railgun's path!
    for (let bi = this.run.projectiles.length - 1; bi >= 0; bi--) {
      const pr = this.run.projectiles[bi];
      if (!pr.friendly && pointToSegmentDist(pr.x, pr.y, sx, sy, ex, ey) <= pr.r + width + 6) {
        this.events.emit({ type: 'burst', x: pr.x, y: pr.y, color: 0x67e8f9, count: 3 });
        this.run.projectiles.splice(bi, 1);
      }
    }

    // Leave lingering ionized trail zapping nearby foes!
    if (opts?.leaveIonTrail && this.run.zones.filter((z) => z.kind === 'ionTrail').length < 8) {
      this.run.zones.push({
        id: this.nextId++,
        kind: 'ionTrail',
        x: sx,
        y: sy,
        x2: ex,
        y2: ey,
        r: Math.max(18, width * 1.15),
        poly: [],
        life: 2.2,
        maxLife: 2.2,
        tickCd: 0.28,
        dmg: dmg * 0.25,
        color,
      });
    }

    // Infinite-pierce enemy damage (+ sonic-boom shockwave on every target pierced at Lv.3+!)
    const hitEnemies: EnemyEntity[] = [];
    for (const en of this.run.enemies) {
      if (en.hp > 0 && pointToSegmentDist(en.x, en.y, sx, sy, ex, ey) <= en.r + width + 4) {
        hitEnemies.push(en);
      }
    }
    for (const en of hitEnemies) {
      if (en.hp <= 0) continue;
      const gCrit = Boolean(opts?.guaranteedCrit || (en.magnetarPulledSec ?? 0) > 0);
      this.damageEnemy(en, dmg, { critBonus: gCrit ? 1 : 0 });
      this.applyStaticStack(en, dmg, 1);
      if (opts?.sonicBoom) {
        const boomR = 62 * this.aoeMult();
        this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: boomR, color: 0x67e8f9 });
        for (const nearEn of this.enemyHash.queryRadius(en.x, en.y, boomR)) {
          if (nearEn.id !== en.id && nearEn.hp > 0) {
            this.damageEnemy(nearEn, dmg * 0.45);
          }
        }
      }
    }

    // Prismatic Refraction: any Railgun/Laser passing through a Laser Prism splits into 3 beams (±30° & 0°, +25% dmg)!
    if (depth < 1) {
      const skip = opts?.skipPrismIds ?? new Set<number>();
      const prismNodes = this.run.summons.filter((s) => s.kind === 'prism' && !skip.has(s.id));
      for (const pr of prismNodes) {
        if (pointToSegmentDist(pr.x, pr.y, sx, sy, ex, ey) <= pr.r + width + 18) {
          const nextSkip = new Set(skip);
          nextSkip.add(pr.id);
          this.events.emit({ type: 'burst', x: pr.x, y: pr.y, color: 0xe0f2fe, count: 8 });
          this.events.emit({ type: 'shockwave', x: pr.x, y: pr.y, maxR: 52, color: 0x67e8f9 });
          for (const off of [-0.5236, 0, 0.5236]) {
            this.fireVoltRailLine(pr.x, pr.y, ang + off, len * 0.85, dmg * 1.25, {
              ...opts,
              width: Math.max(12, (opts?.width ?? 16) * 0.85),
              color: 0xe0f2fe,
              leaveIonTrail: false,
              depth: depth + 1,
              skipPrismIds: nextSkip,
            });
          }
        }
      }
    }
  }

  private updateVoltKit(dt: number): void {
    const mult = this.damageMultiplier();
    const cdr = this.cdrMult();
    const aoe = this.aoeMult();
    const px = this.run.player.x;
    const py = this.run.player.y;
    const overdriveActive = this.run.overdriveSec > 0;
    const railCdr = overdriveActive ? cdr * 0.5 : cdr;

    // 0. Drain queued Gauss Coil-Barrage rapid burst shots & Railgun multi-round bursts
    for (let i = this.voltGaussQueue.length - 1; i >= 0; i--) {
      const q = this.voltGaussQueue[i];
      q.delay -= dt;
      if (q.delay <= 0) {
        this.voltGaussQueue.splice(i, 1);
        const ang = this.run.player.heading + (Math.random() - 0.5) * 0.08;
        if (this.run.projectiles.length < 130) {
          this.run.projectiles.push({
            id: this.nextId++,
            x: px + Math.cos(ang) * 14,
            y: py + Math.sin(ang) * 14,
            vx: Math.cos(ang) * 490,
            vy: Math.sin(ang) * 490,
            r: q.explosive ? 6.5 : 4.8,
            dmg: q.dmg,
            color: q.explosive ? 0xfde047 : 0x60a5fa,
            life: 1.05,
            homing: false,
            friendly: true,
            pierce: 0,
            isGaussNeedle: true,
            gaussExplosive: q.explosive,
            canRefract: true,
            explodeR: q.explosive ? 52 * aoe : undefined,
            style: 'needle',
            heading: ang,
          });
        }
      }
    }
    for (let i = this.voltRailBurstQueue.length - 1; i >= 0; i--) {
      const q = this.voltRailBurstQueue[i];
      q.delay -= dt;
      if (q.delay <= 0) {
        this.voltRailBurstQueue.splice(i, 1);
        this.fireVoltRailLine(px, py, q.ang, 560 * aoe, q.dmg, {
          width: q.width,
          color: 0x38bdf8,
          leaveIonTrail: true,
          sonicBoom: q.sonicBoom,
        });
      }
    }

    // ================= PILLAR 1: AUTOMATED CHAINING LIGHTNING (4) =================

    // 1. Arc-Chain Bolt (Starter — 1.2s CD, 4->12 jumps, +15%/unused bounce, forks every 3rd jump & stuns on crits!)
    const chainLv = this.run.skills.volt_chain;
    if (chainLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_chain');
      this.cdVoltChain -= dt;
      if (this.cdVoltChain <= 0) {
        const jumps = evolved ? 14 : Math.min(12, 4 + (chainLv - 1) * 2);
        const dmg = (evolved ? 34 : 14 + chainLv * 4.5) * mult;
        const fired = this.fireVoltChainBolt(jumps, chainLv >= 2 || evolved, chainLv >= 3 || evolved, dmg, px, py, evolved);
        if (fired) {
          this.cdVoltChain = (evolved ? 0.78 : 1.2) * cdr;
          if (this.consumeKineticOverload()) {
            this.fireVoltChainBolt(jumps, chainLv >= 2 || evolved, chainLv >= 3 || evolved, dmg, px, py, evolved);
          }
        }
      }
    }

    // 2. Ball Lightning Singularity (Every 2.6s: 1->3 plasma spheres zapping 150px/0.25s, pulling light foes & exploding into 8 sparks!)
    const plLv = this.run.skills.volt_plasma;
    if (plLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_plasma');
      this.cdVoltPlasma -= dt;
      if (this.cdVoltPlasma <= 0) {
        this.cdVoltPlasma = (evolved ? 1.85 : 2.6) * cdr;
        const casts = this.consumeKineticOverload() ? 2 : 1;
        const count = evolved ? 4 : plLv >= 3 ? 3 : plLv >= 2 ? 2 : 1;
        const dmg = (evolved ? 26 : 10 + plLv * 3.5) * mult;
        for (let c = 0; c < casts; c++) {
          for (let k = 0; k < count; k++) {
            const spread = count > 1 ? ((k / (count - 1)) - 0.5) * 0.65 : 0;
            const ang = this.run.player.heading + spread + c * 0.14;
            this.run.projectiles.push({
              id: this.nextId++,
              x: px + Math.cos(ang) * 16,
              y: py + Math.sin(ang) * 16,
              vx: Math.cos(ang) * 92,
              vy: Math.sin(ang) * 92,
              r: evolved ? 22 : 15 + plLv * 1.4,
              dmg,
              color: 0x7dd3fc,
              life: evolved ? 4.4 : 3.5,
              maxLife: evolved ? 4.4 : 3.5,
              homing: false,
              friendly: true,
              pierce: 99,
              plasmaPull: plLv >= 2 || evolved,
              plasmaExplodeSparks: plLv >= 3 || evolved,
              style: 'plasma',
              heading: ang,
              zapCd: 0.1,
            });
          }
        }
      }
    }

    // 3. Thunderhead Storm-Cloud (Every 4.0s: 1->3 tracking clouds striking 0.4s->0.15s + electrified ground + prism arcs!)
    const stormLv = this.run.skills.volt_storm;
    if (stormLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_storm');
      this.cdVoltStorm -= dt;
      const cap = evolved ? 4 : Math.min(3, 1 + Math.floor(stormLv / 2));
      const activeClouds = this.run.zones.filter((z) => z.kind === 'stormCloud').length;
      if (this.cdVoltStorm <= 0 && activeClouds < cap) {
        this.cdVoltStorm = (evolved ? 2.5 : 4.0) * cdr;
        const near = this.enemyHash.queryRadius(px, py, 360).filter((e) => e.hp > 0);
        let tx = px + Math.cos(this.run.player.heading) * 120;
        let ty = py + Math.sin(this.run.player.heading) * 120;
        if (near.length > 0) {
          let bestEn = near[0];
          let bestC = -1;
          for (let idx = 0; idx < Math.min(10, near.length); idx++) {
            const c = this.enemyHash.queryRadius(near[idx].x, near[idx].y, 100).length;
            if (c > bestC) {
              bestC = c;
              bestEn = near[idx];
            }
          }
          tx = bestEn.x;
          ty = bestEn.y;
        }
        const strikeRate = evolved ? 0.12 : Math.max(0.15, 0.4 - (stormLv - 1) * 0.065);
        this.run.zones.push({
          id: this.nextId++,
          kind: 'stormCloud',
          x: tx,
          y: ty,
          vx: 0,
          vy: 0,
          r: (evolved ? 132 : 95 + stormLv * 8) * aoe,
          poly: [],
          life: evolved ? 5.2 : 4.0,
          maxLife: evolved ? 5.2 : 4.0,
          tickCd: strikeRate,
          scarCd: strikeRate,
          dmg: (evolved ? 38 : 16 + stormLv * 5) * mult,
          color: 0xa78bfa,
          stormArcPrisms: stormLv >= 3 || evolved,
        });
      }
    }

    // 4. Spark Surge (Every 1.8s: 5->16 erratic screen-bouncing sparks duplicating 2x through Laser Prisms!)
    const sparkLv = this.run.skills.volt_spark;
    if (sparkLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_spark');
      this.cdVoltSpark -= dt;
      if (this.cdVoltSpark <= 0) {
        this.cdVoltSpark = (evolved ? 1.25 : 1.8) * cdr;
        const count = evolved ? 20 : Math.min(16, 5 + (sparkLv - 1) * 3);
        const dur = evolved ? 5.0 : Math.min(4.5, 2.5 + (sparkLv - 1) * 0.5);
        const dmg = (evolved ? 22 : 9 + sparkLv * 3) * mult;
        const toSpawn = Math.min(count, Math.max(0, 128 - this.run.projectiles.length));
        for (let k = 0; k < toSpawn; k++) {
          const a = (Math.PI * 2 * k) / Math.max(1, toSpawn) + Math.random() * 0.3;
          const spd = 285 + Math.random() * 60;
          this.run.projectiles.push({
            id: this.nextId++,
            x: px + Math.cos(a) * 14,
            y: py + Math.sin(a) * 14,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            r: 5.5,
            dmg,
            color: 0x38bdf8,
            life: dur,
            homing: false,
            friendly: true,
            pierce: 1,
            bounces: 4,
            screenBounce: true,
            isVoltSpark: true,
            canRefract: true,
            voltErraticTimer: 0.2 + Math.random() * 0.25,
            style: 'bolt',
            heading: a,
          });
        }
      }
    }

    // ================= PILLAR 2: LASER PRISMS & GEOMETRIC BEAMS (4) =================

    // 5. Refraction Prism Node (Every 3.0s: forward splitter node max 4->6 + 340px laser tripwires + 3-Static expiry flash!)
    const prismLv = this.run.skills.volt_prism;
    if (prismLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_prism');
      this.cdVoltPrism -= dt;
      if (this.cdVoltPrism <= 0) {
        this.cdVoltPrism = (evolved ? 2.1 : 3.0) * cdr;
        const dropX = px + Math.cos(this.run.player.heading) * 68;
        const dropY = py + Math.sin(this.run.player.heading) * 68;
        this.deployVoltPrism(dropX, dropY, prismLv, evolved);
      }

      // Link adjacent prisms within 340px with lethal laser tripwires (Lv.2+)!
      this.run.conduitLinks = [];
      if (prismLv >= 2 || evolved) {
        const prisms = this.run.summons.filter((s) => s.kind === 'prism');
        const linkDist = 340 * aoe;
        const tripDmg = (evolved ? 24 : 10 + prismLv * 3.5) * mult;
        this.cdVoltPrismTripwireTick -= dt;
        const doTick = this.cdVoltPrismTripwireTick <= 0;
        if (doTick) this.cdVoltPrismTripwireTick = 0.24;
        for (let i = 0; i < prisms.length; i++) {
          for (let j = i + 1; j < prisms.length; j++) {
            const a = prisms[i];
            const b = prisms[j];
            if (Math.hypot(a.x - b.x, a.y - b.y) <= linkDist) {
              this.run.conduitLinks.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, kind: 'prismTripwire' });
              if (doTick) {
                const mx = (a.x + b.x) * 0.5;
                const my = (a.y + b.y) * 0.5;
                for (const en of this.enemyHash.queryRadius(mx, my, linkDist * 0.55)) {
                  if (en.hp > 0 && pointToSegmentDist(en.x, en.y, a.x, a.y, b.x, b.y) <= en.r + (overdriveActive ? 16 : 10)) {
                    this.damageEnemy(en, tripDmg);
                    this.applyStaticStack(en, tripDmg, 1);
                  }
                }
              }
            }
          }
        }
      }
    } else {
      this.run.conduitLinks = [];
    }

    // 6. Orbital Laser-Lens Array (2->5 orbiting lenses at 180px sweeping 60° beams every 1.5s + cross-beam laser star!)
    const lensLv = this.run.skills.volt_lenses;
    if (lensLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_lenses');
      const count = evolved ? 6 : Math.min(5, 1 + lensLv);
      const spinSpd = (lensLv >= 2 || evolved ? 2.55 : 1.8) * (evolved ? 1.15 : 1);
      this.run.voltLensAngle += spinSpd * dt;
      this.cdVoltLenses -= dt;
      if (this.cdVoltLenses <= 0) {
        this.cdVoltLenses = (evolved ? 1.15 : 1.5) * cdr;
        this.run.voltLensSweepSec = 0.8;
      }
      if (this.run.voltLensSweepSec > 0) {
        this.cdVoltLensTick -= dt;
        if (this.cdVoltLensTick <= 0) {
          this.cdVoltLensTick = 0.2;
          const orbitR = 148 * aoe;
          const beamLen = 185 * aoe;
          const beamW = overdriveActive ? 20 : 12;
          const lensDmg = (evolved ? 26 : 11 + lensLv * 3.5) * mult;
          const pts: Array<{ x: number; y: number; a: number }> = [];
          for (let k = 0; k < count; k++) {
            const a = this.run.voltLensAngle + (Math.PI * 2 * k) / count;
            pts.push({ x: px + Math.cos(a) * orbitR, y: py + Math.sin(a) * orbitR, a });
          }
          // Outward sweeping 60° laser beams
          const sweepOff = (0.4 - this.run.voltLensSweepSec) * 1.3;
          for (const pt of pts) {
            const ba = pt.a + sweepOff;
            const ex = pt.x + Math.cos(ba) * beamLen;
            const ey = pt.y + Math.sin(ba) * beamLen;
            for (const en of this.enemyHash.queryRadius((pt.x + ex) * 0.5, (pt.y + ey) * 0.5, beamLen * 0.55 + 16)) {
              if (en.hp > 0 && pointToSegmentDist(en.x, en.y, pt.x, pt.y, ex, ey) <= en.r + beamW) {
                this.damageEnemy(en, lensDmg);
                this.applyStaticStack(en, lensDmg, 1);
              }
            }
          }
          // Lv.3+: Cross-beams between lenses forming a spinning geometric laser star!
          if ((lensLv >= 3 || evolved) && pts.length >= 3) {
            const step = pts.length >= 5 ? 2 : 1;
            for (let k = 0; k < pts.length; k++) {
              const p1 = pts[k];
              const p2 = pts[(k + step) % pts.length];
              for (const en of this.enemyHash.queryRadius(px, py, orbitR + 24)) {
                if (en.hp > 0 && pointToSegmentDist(en.x, en.y, p1.x, p1.y, p2.x, p2.y) <= en.r + beamW * 0.85) {
                  this.damageEnemy(en, lensDmg * 0.85);
                  this.applyStaticStack(en, lensDmg, 1);
                }
              }
            }
          }
        }
      }
    }

    // 7. Tri-Beam Convergence (Every 2.4s: 2->4 flank lasers intersecting 250px ahead for 300% focal crit + plasma scars!)
    const triLv = this.run.skills.volt_tribeam;
    if (triLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_tribeam');
      this.cdVoltTribeam -= dt;
      if (this.cdVoltTribeam <= 0) {
        this.cdVoltTribeam = (evolved ? 1.65 : 2.4) * cdr;
        const heading = this.run.player.heading;
        const nx = -Math.sin(heading);
        const ny = Math.cos(heading);
        const focalDist = 230 * aoe;
        const pairs = evolved ? 3 : triLv >= 3 ? 2 : 1;
        const baseDmg = (evolved ? 48 : 20 + triLv * 6) * mult;

        for (let pIdx = 0; pIdx < pairs; pIdx++) {
          const fDist = focalDist * (pIdx === 0 ? 1 : pIdx === 1 ? 0.68 : 1.28);
          const fx = px + Math.cos(heading) * fDist;
          const fy = py + Math.sin(heading) * fDist;
          for (const side of [-1, 1]) {
            const flankOff = (62 + pIdx * 18) * side;
            const sx = px + nx * flankOff;
            const sy = py + ny * flankOff;
            const ang = Math.atan2(fy - sy, fx - sx);
            this.fireVoltRailLine(sx, sy, ang, fDist * 1.45, baseDmg, {
              width: 14,
              color: 0xe879f9,
            });
          }
          // Focal convergence intersection: 300% critical strike + plasma burn + Lv.2+ shock explosion & plasma scar!
          const focalR = 62 * aoe;
          this.addSpellFx('emp_grid', fx, fy, focalR, 0xe879f9, 0.42, heading);
          this.events.emit({ type: 'shockwave', x: fx, y: fy, maxR: focalR * 1.25, color: 0xf0abfc });
          for (const en of this.enemyHash.queryRadius(fx, fy, focalR)) {
            if (en.hp <= 0) continue;
            en.burnSec = Math.max(en.burnSec, 3.0);
            en.burnDps = Math.max(en.burnDps, baseDmg * 0.4);
            this.damageEnemy(en, baseDmg, { critBonus: 1, minCritMult: 3.0 });
            this.applyStaticStack(en, baseDmg, 2);
          }
          if ((triLv >= 2 || evolved) && this.run.zones.filter((z) => z.kind === 'plasmaScar').length < 8) {
            this.run.zones.push({
              id: this.nextId++,
              kind: 'plasmaScar',
              x: fx,
              y: fy,
              r: 48 * aoe,
              poly: [],
              life: 3.2,
              maxLife: 3.2,
              tickCd: 0.35,
              dmg: baseDmg * 0.35,
              color: 0xe879f9,
            });
          }
        }
      }
    }

    // 8. Solaris Orbital Mirror (Every 3.8s: 1->3 vertical hyper-lasers + 4 ground-sweeping beams, -35% armor & prismatic nova on kill!)
    const mirLv = this.run.skills.volt_mirror;
    if (mirLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_mirror');
      this.cdVoltMirror -= dt;
      if (this.cdVoltMirror <= 0) {
        const near = this.enemyHash.queryRadius(px, py, 390).filter((e) => e.hp > 0);
        if (near.length > 0) {
          this.cdVoltMirror = (evolved ? 2.6 : 3.8) * cdr;
          near.sort((a, b) => b.hp - a.hp);
          const count = evolved ? 4 : Math.min(3, 1 + Math.floor(mirLv / 2));
          const dmg = (evolved ? 38 : 16 + mirLv * 5) * mult;
          for (let k = 0; k < Math.min(count, near.length); k++) {
            const tgt = near[k];
            this.run.zones.push({
              id: this.nextId++,
              kind: 'solarisMirror',
              x: tgt.x,
              y: tgt.y,
              r: (evolved ? 56 : 44) * aoe,
              poly: [],
              life: 1.5,
              maxLife: 1.5,
              tickCd: 0.25,
              dmg,
              color: 0xfde047,
              targetEnemyId: tgt.id,
              aimAngle: k * 0.8,
              mirrorStripArmor: mirLv >= 2 || evolved,
              mirrorNovaKill: mirLv >= 3 || evolved,
            });
          }
        }
      }
    }

    // ================= PILLAR 3: RAILGUNS & ELECTROMAGNETIC ARTILLERY (3) =================

    // 9. Hyper-Velocity Railgun (2.2s->1.1s CD, halved in Overdrive! 0.35s sightline -> 1->3 screen-piercing shots + sonic booms!)
    const railLv = this.run.skills.volt_railgun;
    if (railLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_railgun');
      this.cdVoltRailgun -= dt;
      if (this.cdVoltRailgun <= 0) {
        this.cdVoltRailgun = (evolved ? 0.85 : Math.max(1.1, 2.2 - (railLv - 1) * 0.28)) * railCdr;
        const near = this.enemyHash.queryRadius(px, py, 440).filter((e) => e.hp > 0);
        near.sort((a, b) => b.hp - a.hp);
        const aimAng = near.length > 0 ? Math.atan2(near[0].y - py, near[0].x - px) : this.run.player.heading;
        const burst = evolved ? 4 : railLv >= 3 ? 3 : railLv >= 2 ? 2 : 1;
        const dmg = (evolved ? 82 : 36 + railLv * 11) * mult;
        const casts = this.consumeKineticOverload() ? 2 : 1;
        for (let c = 0; c < casts; c++) {
          const ang = aimAng + c * 0.08;
          this.run.zones.push({
            id: this.nextId++,
            kind: 'railTelegraph',
            x: px,
            y: py,
            x2: px + Math.cos(ang) * 560 * aoe,
            y2: py + Math.sin(ang) * 560 * aoe,
            r: evolved ? 22 : 16,
            poly: [],
            life: 0.35,
            maxLife: 0.35,
            tickCd: 99,
            dmg,
            color: 0x38bdf8,
            aimAngle: ang,
            railBurst: burst,
            railSonicBoom: railLv >= 3 || evolved,
          });
        }
      }
    }

    // 10. Gauss Coil-Barrage (Every 0.9s: 4->10 magnetized tungsten needles ricocheting homing off Prisms + +2% speed/hit!)
    const gaussLv = this.run.skills.volt_gauss;
    if (gaussLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_gauss');
      this.cdVoltGauss -= dt;
      if (this.cdVoltGauss <= 0) {
        this.cdVoltGauss = (evolved ? 0.65 : 0.9) * railCdr;
        const rounds = evolved ? 12 : Math.min(10, 4 + (gaussLv - 1) * 2);
        const casts = this.consumeKineticOverload() ? 2 : 1;
        const dmg = (evolved ? 22 : 9 + gaussLv * 3) * mult;
        for (let c = 0; c < casts; c++) {
          for (let r = 0; r < rounds; r++) {
            this.voltGaussQueue.push({
              delay: r * 0.045 + c * 0.02,
              dmg,
              explosive: (gaussLv >= 2 || evolved) && (r + 1) % 3 === 0,
              grantsSpeed: gaussLv >= 3 || evolved,
            });
          }
        }
      }
    }

    // 11. Magnetar Lance (Every 3.2s: 1->3 magnetic harpoons yanking 200->320px inward for 0.6s -> guaranteed-crit mega-railgun!)
    const magLv = this.run.skills.volt_magnetar;
    if (magLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_magnetar');
      this.cdVoltMagnetar -= dt;
      if (this.cdVoltMagnetar <= 0) {
        const near = this.enemyHash.queryRadius(px, py, 370).filter((e) => e.hp > 0);
        if (near.length > 0) {
          this.cdVoltMagnetar = (evolved ? 2.2 : 3.2) * railCdr;
          const harpoons = evolved ? 4 : Math.min(3, 1 + Math.floor(magLv / 2));
          const casts = this.consumeKineticOverload() ? 2 : 1;
          const pullR = (evolved ? 340 : Math.min(320, 200 + (magLv - 1) * 30)) * aoe;
          const dmg = (evolved ? 95 : 44 + magLv * 12) * mult;
          for (let c = 0; c < casts; c++) {
            for (let h = 0; h < harpoons; h++) {
              const tgt = near[(h + c) % near.length];
              this.addSpellFx('chain_hook', px, py, 14, 0xc084fc, 0.35, Math.atan2(tgt.y - py, tgt.x - px), tgt.x, tgt.y);
              this.run.zones.push({
                id: this.nextId++,
                kind: 'magnetarPull',
                x: tgt.x,
                y: tgt.y,
                r: pullR,
                poly: [],
                life: 0.6,
                maxLife: 0.6,
                tickCd: 99,
                dmg,
                color: 0xc084fc,
                magnetarCrit: magLv >= 2 || evolved,
              });
            }
          }
        }
      }
    }

    // ================= PILLAR 4: SUIT DEFENSE & OVERDRIVE SYSTEMS (3) =================

    // 12. Faraday Cage Shield (Contact EMP pulse discharge if an enemy touches Volt while intact!)
    const farLv = this.run.skills.volt_faraday;
    if (farLv > 0 && this.run.faradayReady) {
      const touching = this.enemyHash
        .queryRadius(px, py, this.run.player.r + 24)
        .some((en) => en.hp > 0 && Math.hypot(en.x - px, en.y - py) <= en.r + this.run.player.r + 6);
      if (touching) {
        const evolved = this.run.evolvedSkills.includes('volt_faraday');
        this.run.faradayReady = false;
        this.run.faradayCd = (evolved ? 2.5 : Math.max(3.5, 8.0 - (farLv - 1) * 1.1)) * cdr;
        this.triggerFaradayEmp(px, py);
      }
    }

    // 13. Arc-Blink Surge (Auto-triggers when 8+ enemies enter melee range -> 200px invuln blink + lightning fence + Prism!)
    const blinkLv = this.run.skills.volt_blink;
    if (blinkLv > 0 && this.run.blinkCd <= 0) {
      const crowded = this.enemyHash.queryRadius(px, py, 120).filter((e) => e.hp > 0);
      if (crowded.length >= 8) {
        const evolved = this.run.evolvedSkills.includes('volt_blink');
        this.run.blinkCd = (evolved ? 1.6 : Math.max(2.2, 4.5 - (blinkLv - 1) * 0.58)) * cdr;
        const startX = px;
        const startY = py;
        const heading = this.run.player.heading;
        const endX = startX + Math.cos(heading) * 200;
        const endY = startY + Math.sin(heading) * 200;

        this.run.player.x = endX;
        this.run.player.y = endY;
        this.lastKineticX = endX;
        this.lastKineticY = endY;
        this.run.player.invulnSec = Math.max(this.run.player.invulnSec, 0.5);
        if (blinkLv >= 3 || evolved) {
          this.run.blinkSpeedSec = 1.5;
        }
        if (blinkLv >= 2 || evolved) {
          this.deployVoltPrism(startX, startY, Math.max(1, this.run.skills.volt_prism), this.run.evolvedSkills.includes('volt_prism'));
        }
        // Leave lethal high-voltage lightning fence between start & end points!
        this.run.zones.push({
          id: this.nextId++,
          kind: 'blinkFence',
          x: startX,
          y: startY,
          x2: endX,
          y2: endY,
          r: 22 * aoe,
          poly: [],
          life: 4.0,
          maxLife: 4.0,
          tickCd: 0.24,
          dmg: (evolved ? 38 : 16 + blinkLv * 5) * mult,
          color: 0xa78bfa,
        });
        this.run.arcs.push({ x1: startX, y1: startY, x2: endX, y2: endY, color: 0xa78bfa, life: 1.0, width: 4.5 });
        this.events.emit({ type: 'shockwave', x: endX, y: endY, maxR: 110, color: 0xa78bfa });
        this.events.emit({ type: 'sfx', kind: 'electric' });
      }
    }

    // 14. Overclock Capacitor (Every 10s->6s: 3s->5s Overdrive — +4 Chain jumps, 2x Prism width, 1/2 Railgun CD & passive bolts!)
    const overLv = this.run.skills.volt_overclock;
    if (overLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_overclock');
      if (this.run.overdriveSec <= 0 && this.run.overdriveCd <= 0) {
        const dur = evolved ? 6.0 : Math.min(5.0, 3.0 + (overLv - 1) * 0.5);
        this.run.overdriveSec = dur;
        this.run.overdriveCd = (evolved ? 4.8 : Math.max(6.0, 10.0 - (overLv - 1) * 1.0)) * cdr + dur;
        this.addSpellFx('emp_grid', this.run.player.x, this.run.player.y, 130, 0xfde047, 0.42, 0);
        this.events.emit({ type: 'shockwave', x: this.run.player.x, y: this.run.player.y, maxR: 150, color: 0xfde047 });
      }
      if (this.run.overdriveSec > 0 && (overLv >= 2 || evolved)) {
        this.cdVoltOverdriveBolt -= dt;
        if (this.cdVoltOverdriveBolt <= 0) {
          this.cdVoltOverdriveBolt = 0.3;
          this.fireVoltChainBolt(
            4,
            false,
            false,
            (evolved ? 26 : 12 + overLv * 3.5) * mult,
            this.run.player.x,
            this.run.player.y,
            evolved,
          );
        }
      }
    }
  }

  // ===================== 4. NOCTIS — ARCANE ARTIFICER / SHADOW-ENGINEER (14 SKILLS · 4 PILLARS) =====================
  private updateNoctisKit(dt: number): void {
    const mult = this.getNoctisConstructDmgMult();
    const cdr = this.cdrMult();
    const aoe = this.aoeMult();
    const px = this.run.player.x;
    const py = this.run.player.y;

    // ================= PILLAR 1: BALLISTAS & TURRET SYSTEMS (5) =================

    // 1. Obsidian Ballista (Starter — High-Piercing Line Sniper, lasts 10s, max 3->5)
    const balLv = this.run.skills.noctis_ballista;
    if (balLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_ballista');
      this.cdNoctisBallista -= dt;
      if (this.cdNoctisBallista <= 0) {
        this.cdNoctisBallista = (evolved ? 2.1 : Math.max(2.3, 3.2 - (balLv - 1) * 0.2)) * cdr;
        this.spawnSummon(
          'ballista',
          px + (Math.random() - 0.5) * 28,
          py + (Math.random() - 0.5) * 28,
          (evolved ? 38 : 18 + balLv * 5) * mult,
          0xfde047,
          evolved ? 14 : 10,
          evolved,
        );
      }
    }

    // 2. Clockwork Gatling Turret (Rapid-Fire Suppression, lasts 8s, max 4)
    const gatLv = this.run.skills.noctis_gatling;
    if (gatLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_gatling');
      this.cdNoctisGatling -= dt;
      if (this.cdNoctisGatling <= 0) {
        this.cdNoctisGatling = (evolved ? 2.0 : 2.8) * cdr;
        this.spawnSummon(
          'gatling',
          px + Math.cos(this.run.player.heading + 0.6) * 26,
          py + Math.sin(this.run.player.heading + 0.6) * 26,
          (evolved ? 16 : 6.5 + gatLv * 2.2) * mult,
          0xfbbf24,
          evolved ? 11 : 8,
          evolved,
        );
      }
    }

    // 3. Arcane Tesla Pylon (Chain Lightning & 320px High-Voltage Laser Fence, lasts 10s, max 4->6)
    const tesLv = this.run.skills.noctis_tesla;
    if (tesLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_tesla');
      this.cdNoctisTesla -= dt;
      if (this.cdNoctisTesla <= 0) {
        this.cdNoctisTesla = (evolved ? 2.3 : 3.5) * cdr;
        this.spawnSummon(
          'tesla',
          px + (Math.random() - 0.5) * 32,
          py + (Math.random() - 0.5) * 32,
          (evolved ? 32 : 14 + tesLv * 4.5) * mult,
          0xa78bfa,
          evolved ? 14 : 10,
          evolved,
        );
      }
    }

    // 4. Hellfire Brazier Turret (Rotating 360° dark-emerald flame furnace, lasts 9s, max 3)
    const brLv = this.run.skills.noctis_brazier;
    if (brLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_brazier');
      this.cdNoctisBrazier -= dt;
      if (this.cdNoctisBrazier <= 0) {
        this.cdNoctisBrazier = (evolved ? 2.8 : 4.0) * cdr;
        this.spawnSummon(
          'brazier',
          px + Math.cos(this.run.player.heading - 0.6) * 26,
          py + Math.sin(this.run.player.heading - 0.6) * 26,
          (evolved ? 22 : 9 + brLv * 3) * mult,
          0x34d399,
          evolved ? 12 : 9,
          evolved,
        );
      }
    }

    // 5. Gravity-Well Sentinel (Hovering CC sphere pulsing 45% slow & pull, lasts 8s, max 2)
    const grLv = this.run.skills.noctis_gravity;
    if (grLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_gravity');
      this.cdNoctisGravity -= dt;
      if (this.cdNoctisGravity <= 0) {
        this.cdNoctisGravity = (evolved ? 3.2 : 4.5) * cdr;
        const near = this.enemyHash.queryRadius(px, py, 270);
        const gx = near.length > 0 ? near[0].x : px + Math.cos(this.run.player.heading) * 90;
        const gy = near.length > 0 ? near[0].y : py + Math.sin(this.run.player.heading) * 90;
        this.spawnSummon(
          'gravityTurret',
          gx,
          gy,
          (evolved ? 26 : 11 + grLv * 3.5) * mult,
          0x818cf8,
          evolved ? 11 : 8,
          evolved,
        );
      }
    }

    // ================= PILLAR 2: GOLEM CONSTRUCTS (3) =================

    // 6. Obsidian Juggernaut Golem (Permanent frontline tank, 1->3 active, respawns 6s after dying!)
    const golLv = this.run.skills.noctis_golem;
    if (golLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_golem');
      const cap = this.getMaxSummonsForKind('golem', evolved);
      const activeGolems = this.run.summons.filter((s) => s.kind === 'golem').length;
      if (activeGolems < cap) {
        this.cdNoctisGolemRespawn -= dt;
        if (this.cdNoctisGolemRespawn <= 0) {
          this.cdNoctisGolemRespawn = (evolved ? 3.5 : 6.0) * cdr;
          const golemHp = Math.round(this.run.player.maxHp * (evolved ? 2.0 : 1.5));
          this.spawnSummon(
            'golem',
            px + (Math.random() - 0.5) * 48,
            py + (Math.random() - 0.5) * 48,
            (evolved ? 44 : 20 + golLv * 6) * mult,
            0x6366f1,
            999,
            evolved,
            { hp: golemHp, maxHp: golemHp, permanent: true },
          );
        }
      }
    }

    // 7. Volatile Ember-Mites (Every 1.4s hatches 2->5 kamikaze clockwork spider-golems!)
    const miteLv = this.run.skills.noctis_mites;
    if (miteLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_mites');
      this.cdNoctisMites -= dt;
      if (this.cdNoctisMites <= 0) {
        this.cdNoctisMites = (evolved ? 1.0 : 1.4) * cdr;
        const count = evolved ? 7 : Math.min(5, 1 + miteLv);
        const dmg = (evolved ? 38 : 16 + miteLv * 5) * mult;
        for (let m = 0; m < count; m++) {
          const a = (Math.PI * 2 * m) / count + this.run.runSec;
          this.spawnSummon(
            'emberMite',
            px + Math.cos(a) * 18,
            py + Math.sin(a) * 18,
            dmg,
            0xf97316,
            6.5,
            evolved,
          );
        }
      }
    }

    // 8. Soul-Crystal Golem (1->2 orbiting helpers firing homing shards, vacuuming XP & passive healing aura!)
    const cryLv = this.run.skills.noctis_crystal;
    if (cryLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_crystal');
      const cap = this.getMaxSummonsForKind('crystalGolem', evolved);
      const activeCrystals = this.run.summons.filter((s) => s.kind === 'crystalGolem');
      if (activeCrystals.length < cap) {
        this.spawnSummon(
          'crystalGolem',
          px + Math.cos(activeCrystals.length * Math.PI) * 70,
          py + Math.sin(activeCrystals.length * Math.PI) * 70,
          (evolved ? 22 : 9 + cryLv * 3) * mult,
          0x38bdf8,
          999,
          evolved,
          { permanent: true, orbitIdx: activeCrystals.length },
        );
      }
      // Lv.2+: passive healing aura (+1.5 HP/sec per Crystal Golem!)
      if ((cryLv >= 2 || evolved) && activeCrystals.length > 0) {
        this.cdNoctisCrystalHeal -= dt;
        if (this.cdNoctisCrystalHeal <= 0) {
          this.cdNoctisCrystalHeal = 1.0;
          this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 1.5 * activeCrystals.length);
        }
      }
    }

    // ================= PILLAR 3: MORTARS & HEAVY ARTILLERY (3) =================

    // 9. Abyssal Siege Mortar (Every 4.2s deploys heavy mortar, lasts 10s, max 3)
    const morLv = this.run.skills.noctis_mortar;
    if (morLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_mortar');
      this.cdNoctisMortar -= dt;
      if (this.cdNoctisMortar <= 0) {
        this.cdNoctisMortar = (evolved ? 2.8 : 4.2) * cdr;
        this.spawnSummon(
          'mortar',
          px + (Math.random() - 0.5) * 32,
          py + (Math.random() - 0.5) * 32,
          (evolved ? 58 : 26 + morLv * 7.5) * mult,
          0xf59e0b,
          evolved ? 14 : 10,
          evolved,
        );
      }
    }

    // 10. Proximity Mine-Layer (1 permanent following launcher lobbing 4 armed shadow-mines every 2.5s!)
    const mineLv = this.run.skills.noctis_mines;
    if (mineLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_mines');
      const existingLayer = this.run.summons.find((s) => s.kind === 'mineLayer');
      if (!existingLayer) {
        this.spawnSummon(
          'mineLayer',
          px - 40,
          py,
          (evolved ? 46 : 20 + mineLv * 6) * mult,
          0xfb7185,
          999,
          evolved,
          { permanent: true, cd: 0.8 },
        );
      } else {
        existingLayer.dmg = (evolved ? 46 : 20 + mineLv * 6) * mult;
        existingLayer.evolved = evolved;
      }
    }

    // 11. Starfall Target-Painter (Every 3.5s paints beacon under highest-HP enemy -> 0.9s colossal orbital rail beam!)
    const starLv = this.run.skills.noctis_starfall;
    if (starLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_starfall');
      this.cdNoctisStarfall -= dt;
      if (this.cdNoctisStarfall <= 0) {
        const near = this.enemyHash.queryRadius(px, py, 380).filter((e) => e.hp > 0);
        if (near.length > 0) {
          near.sort((a, b) => b.hp - a.hp);
          const tgt = near[0];
          this.cdNoctisStarfall = (evolved ? 2.4 : Math.max(2.6, 3.5 - (starLv - 1) * 0.2)) * cdr;
          const waves = evolved ? 4 : starLv >= 3 ? 3 : 1;
          const dmg = (evolved ? 82 : 38 + starLv * 11) * mult;
          const rad = (evolved ? 105 : 72 + starLv * 6) * aoe;
          this.triggerStarfallStrike(tgt.x, tgt.y, dmg, rad, tgt.id, waves);
        }
      }
    }

    // ================= PILLAR 4: ARCHITECT & OVERCLOCK SUPPORT (3) =================

    // 12. Tactical Recall & Overdrive (Every 6s->3.5s: teleports turrets into formation + +60% speed + Golem heal + shockwaves!)
    const recLv = this.run.skills.noctis_recall;
    if (recLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_recall');
      this.cdNoctisRecall -= dt;
      if (this.cdNoctisRecall <= 0) {
        this.cdNoctisRecall = (evolved ? 2.8 : Math.max(3.5, 6.0 - (recLv - 1) * 0.62)) * cdr;
        const turrets = this.run.summons.filter((s) => this.isNoctisStationaryTurret(s.kind));
        const ringR = 76;
        turrets.forEach((tur, idx) => {
          const ang = this.run.player.heading + (Math.PI * 2 * idx) / Math.max(1, turrets.length);
          this.events.emit({ type: 'burst', x: tur.x, y: tur.y, color: 0x3b0764, count: 6 });
          tur.x = px + Math.cos(ang) * ringR;
          tur.y = py + Math.sin(ang) * ringR;
          tur.overchargedSec = Math.max(tur.overchargedSec, evolved ? 4.0 : 3.0);
          tur.cd = 0;
          if (recLv >= 3 || evolved) {
            this.events.emit({ type: 'shockwave', x: tur.x, y: tur.y, maxR: 96, color: 0xc4b5fd });
            for (const en of this.enemyHash.queryRadius(tur.x, tur.y, 96)) {
              if (en.hp <= 0 || en.kind === 'boss') continue;
              const dx = en.x - tur.x;
              const dy = en.y - tur.y;
              const d = Math.hypot(dx, dy) || 1;
              en.kbVx = (dx / d) * 210;
              en.kbVy = (dy / d) * 210;
              this.damageEnemy(en, (14 + recLv * 4) * mult, { fromConstruct: true });
            }
          }
        });
        // Also grant Overdrive to all active Golems & heal them to full HP at Lv.2+!
        for (const sm of this.run.summons) {
          if (sm.kind === 'golem' || sm.kind === 'crystalGolem') {
            sm.overchargedSec = Math.max(sm.overchargedSec, evolved ? 4.0 : 3.0);
            if ((recLv >= 2 || evolved) && sm.maxHp) {
              sm.hp = sm.maxHp;
            }
          }
        }
        if (turrets.length > 0) {
          this.events.emit({ type: 'shockwave', x: px, y: py, maxR: 140, color: 0xc4b5fd });
        }
      }
    }

    // 13. Live Network Beams: Arcane Tesla Pylon Laser Fences (<320px) + Arcane Conduit Tethers (<400px->600px)!
    const nextLinks: RunState['conduitLinks'] = [];
    const pylons = this.run.summons.filter((s) => s.kind === 'tesla');
    this.cdNoctisTeslaFenceTick -= dt;
    const doFenceTick = this.cdNoctisTeslaFenceTick <= 0;
    if (doFenceTick) this.cdNoctisTeslaFenceTick = 0.22;

    for (let aIdx = 0; aIdx < pylons.length; aIdx++) {
      for (let bIdx = aIdx + 1; bIdx < pylons.length; bIdx++) {
        const pA = pylons[aIdx];
        const pB = pylons[bIdx];
        if (Math.hypot(pA.x - pB.x, pA.y - pB.y) <= 320) {
          nextLinks.push({ x1: pA.x, y1: pA.y, x2: pB.x, y2: pB.y, kind: 'teslaFence' });
          if (doFenceTick) {
            const midX = (pA.x + pB.x) * 0.5;
            const midY = (pA.y + pB.y) * 0.5;
            const fenceDmg = Math.max(pA.dmg, pB.dmg) * 0.55;
            for (const en of this.enemyHash.queryRadius(midX, midY, 175)) {
              if (en.hp <= 0) continue;
              if (pointToSegmentDist(en.x, en.y, pA.x, pA.y, pB.x, pB.y) <= en.r + 10) {
                this.damageEnemy(en, fenceDmg, { fromConstruct: true });
              }
            }
          }
        }
      }
    }

    const conLv = this.run.skills.noctis_conduit;
    if (conLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_conduit');
      const maxRange = evolved ? 750 : conLv >= 3 ? 600 : 400;
      const includeGolems = evolved || conLv >= 3;
      this.cdNoctisConduitTick -= dt;
      const doConduitTick = this.cdNoctisConduitTick <= 0;
      if (doConduitTick) this.cdNoctisConduitTick = 0.22;
      const tickDmg = (evolved ? 22 : 9 + conLv * 3.2) * mult;

      for (const sm of this.run.summons) {
        const eligible =
          this.isNoctisStationaryTurret(sm.kind) ||
          (includeGolems && (sm.kind === 'golem' || sm.kind === 'crystalGolem'));
        if (!eligible) continue;
        if (Math.hypot(sm.x - px, sm.y - py) <= maxRange) {
          nextLinks.push({ x1: px, y1: py, x2: sm.x, y2: sm.y, kind: 'conduit' });
          if (doConduitTick) {
            const midX = (px + sm.x) * 0.5;
            const midY = (py + sm.y) * 0.5;
            const halfLen = Math.hypot(sm.x - px, sm.y - py) * 0.5 + 22;
            for (const en of this.enemyHash.queryRadius(midX, midY, halfLen)) {
              if (en.hp <= 0) continue;
              if (pointToSegmentDist(en.x, en.y, px, py, sm.x, sm.y) <= en.r + 9) {
                this.damageEnemy(en, tickDmg, { fromConstruct: true });
              }
            }
          }
        }
      }
    }
    this.run.conduitLinks = nextLinks;

    // 14. Scrap Salvage (Gear drops in detonateConstruct + pickup scaling/Starfall in updateGems!)
  }

  // ===================== 5. SYLVA — JUGGERNAUT TITAN (14 SKILLS · 3 PILLARS) =====================

  /** Syncs Sylva's passive Max HP (Haymaker Grit + Bulwark of Thorns), Grit Cap & live Armor */
  private syncSylvaStats(): void {
    const hayLv = this.run.skills.sylva_haymaker;
    const hayEvo = this.run.evolvedSkills.includes('sylva_haymaker');
    const bulLv = this.run.skills.sylva_bulwark;
    const bulEvo = this.run.evolvedSkills.includes('sylva_bulwark');

    const hayHpBonus = hayLv > 0 ? (hayEvo ? 460 : 100 + (hayLv - 1) * 60) : 0;
    const bulHpBonus = bulLv > 0 ? (bulEvo ? 200 : 40 + (bulLv - 1) * 25) : 0;
    const desiredBonus = hayHpBonus + bulHpBonus;

    if (desiredBonus !== this.sylvaHpBonusApplied) {
      const delta = desiredBonus - this.sylvaHpBonusApplied;
      this.sylvaHpBonusApplied = desiredBonus;
      this.run.player.maxHp = Math.max(50, this.run.player.maxHp + delta);
      if (delta > 0) {
        this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + delta);
      } else {
        this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp);
      }
    }

    if (hayLv > 0) {
      const maxPct = hayEvo ? 1.2 : Math.min(1.0, 0.5 + (hayLv - 1) * 0.125);
      this.run.gritMax = Math.round(this.run.player.maxHp * maxPct);
      if (this.run.gritGauge > this.run.gritMax) this.run.gritGauge = this.run.gritMax;
    } else {
      this.run.gritMax = 0;
      this.run.gritGauge = 0;
    }

    this.run.sylvaArmor = Math.round(this.getSylvaArmor());
  }

  /** Total effective Armor for Sylva (Base + Bulwark + Rampage, amplified by Counter-Helix & Warlord's Bellow) */
  private getSylvaArmor(): number {
    const bulLv = this.run.skills.sylva_bulwark;
    const bulEvo = this.run.evolvedSkills.includes('sylva_bulwark');
    let armor = 10 + (bulLv > 0 ? (bulEvo ? 65 : 12 + bulLv * 8) : 0);
    if (this.run.rampageSec > 0) armor += 20;
    if (this.run.helixSpinSec > 0) {
      armor *= this.run.evolvedSkills.includes('sylva_helix') ? 1.35 : 1.25;
    }
    if (this.run.bellowArmorSec > 0) {
      armor *= this.run.evolvedSkills.includes('sylva_bellow') ? 1.75 : 1.5;
    }
    return armor;
  }

  /** Core Passive 1 — Weight of the Mountain: flat bonus damage = (3%–8% Max HP) + (50% Armor) */
  private getSylvaMassBonus(): number {
    const s = this.run.skills;
    const totalSylvaLevels =
      s.sylva_cleave +
      s.sylva_helix +
      s.sylva_guillotine +
      s.sylva_maelstrom +
      s.sylva_rend +
      s.sylva_tectonic +
      s.sylva_fissure +
      s.sylva_leap +
      s.sylva_stride +
      s.sylva_upheaval +
      s.sylva_haymaker +
      s.sylva_bulwark +
      s.sylva_juggernaut +
      s.sylva_bellow;
    const hpPct = 0.03 + Math.min(0.05, Math.max(0, totalSylvaLevels - 1) * 0.004);
    return this.run.player.maxHp * hpPct + this.getSylvaArmor() * 0.5;
  }

  /** Spawns a glowing Ruptured Ground zone that any Earth Slam detonates for +75% volcanic damage + 0.5s stun */
  private spawnRupturedGround(x: number, y: number, r: number): void {
    // Avoid stacking duplicate ruptures right on top of each other
    const existing = this.run.zones.find(
      (z) => z.kind === 'rupture' && Math.hypot(z.x - x, z.y - y) < Math.max(36, r * 0.55),
    );
    if (existing) {
      existing.life = Math.max(existing.life, 5.5);
      existing.r = Math.max(existing.r, r);
      return;
    }
    const ruptures = this.run.zones.filter((z) => z.kind === 'rupture');
    if (ruptures.length >= 10) {
      const idx = this.run.zones.findIndex((z) => z.kind === 'rupture');
      if (idx >= 0) this.run.zones.splice(idx, 1);
    }
    this.run.zones.push({
      id: this.nextId++,
      kind: 'rupture',
      x,
      y,
      r,
      poly: [],
      life: 5.5,
      maxLife: 5.5,
      tickCd: 99,
      dmg: 0,
      color: 0xf97316,
    });
  }

  /**
   * Core Passive 2 — Sweet-Spot Cleaving:
   * - Inner handle hitbox (< 56% reach): 75% damage + massive knockback (bowls weak mobs into foes behind them!)
   * - Outer blade edge (>= 56% reach): 200% guaranteed crit, applies Deep Bleed (3s) & heals 1% Max HP (capped/swing)
   * - Cracks earth beneath struck enemies (Ruptured Ground) for Fault-Line Detonation!
   */
  private triggerSylvaAxeCleave(
    x: number,
    y: number,
    heading: number,
    radius: number,
    arcHalfRad: number,
    baseDmg: number,
    color: number,
    knockback: number,
    opts?: { bleedDps?: number; bowling?: boolean; rupture?: boolean; healCapPct?: number },
  ): number {
    const scaledR = radius * this.aoeMult();
    const totalBase = baseDmg + this.getSylvaMassBonus();
    const bleedDps = opts?.bleedDps ?? Math.max(6, totalBase * 0.28);
    const healPerHit = Math.max(1, Math.round(this.run.player.maxHp * 0.01));
    const maxHealSwing = Math.max(4, Math.round(this.run.player.maxHp * (opts?.healCapPct ?? 0.06)));
    let healedThisSwing = 0;
    let hits = 0;
    let ruptureSpawned = 0;

    this.addSpellFx('melee_arc', x, y, scaledR, color, 0.3, heading);

    for (const en of this.enemyHash.queryRadius(x, y, scaledR + 18)) {
      if (en.hp <= 0) continue;
      const dx = en.x - x;
      const dy = en.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > scaledR + en.r) continue;
      if (arcHalfRad < Math.PI - 0.05) {
        let diff = Math.atan2(dy, dx) - heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) > arcHalfRad) continue;
      }

      hits += 1;
      const isOuterSweetSpot = d >= scaledR * 0.56;
      if (isOuterSweetSpot) {
        const critDmg = totalBase * 2.0;
        en.bleedSec = Math.max(en.bleedSec ?? 0, 3.0);
        en.bleedDps = Math.max(en.bleedDps ?? 0, bleedDps);
        if (healedThisSwing < maxHealSwing) {
          const gain = Math.min(healPerHit, maxHealSwing - healedThisSwing);
          this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + gain);
          healedThisSwing += gain;
        }
        this.addSpellFx('x_slash', en.x, en.y, en.r + 14, 0xfef08a, 0.24, Math.atan2(dy, dx));
        this.events.emit({ type: 'crit_hit', x: en.x, y: en.y, dmg: Math.round(critDmg) });
        if (knockback > 0 && en.kind !== 'boss') {
          en.kbVx = (dx / d) * (knockback * 0.65);
          en.kbVy = (dy / d) * (knockback * 0.65);
        }
        this.damageEnemy(en, critDmg, { critBonus: -1 });
      } else {
        // Inner Handle: lighter damage + heavy pushback that bowls weak mobs into enemies behind them!
        const handleDmg = totalBase * 0.75;
        this.events.emit({ type: 'burst', x: en.x, y: en.y, color, count: 4 });
        if (en.kind !== 'boss') {
          const push = Math.max(175, knockback * 1.25);
          en.kbVx = (dx / d) * push;
          en.kbVy = (dy / d) * push;
          if (opts?.bowling) {
            const behindX = en.x + (dx / d) * 34;
            const behindY = en.y + (dy / d) * 34;
            for (const rear of this.enemyHash.queryRadius(behindX, behindY, 34)) {
              if (rear.id !== en.id && rear.hp > 0 && rear.kind !== 'boss') {
                rear.kbVx = (dx / d) * push * 0.85;
                rear.kbVy = (dy / d) * push * 0.85;
                this.damageEnemy(rear, handleDmg * 0.55);
              }
            }
          }
        }
        this.damageEnemy(en, handleDmg);
      }

      if (opts?.rupture !== false && ruptureSpawned < 2) {
        this.spawnRupturedGround(en.x, en.y, Math.max(48, scaledR * 0.44));
        ruptureSpawned += 1;
      }
    }

    // Even if swinging into open ground at the front of the arc, crack a fault-line ahead for slam setups
    if (hits === 0 && opts?.rupture !== false && arcHalfRad < Math.PI - 0.05) {
      this.spawnRupturedGround(
        x + Math.cos(heading) * scaledR * 0.68,
        y + Math.sin(heading) * scaledR * 0.68,
        Math.max(46, scaledR * 0.4),
      );
    }

    if (hits > 0) {
      this.run.furyGauge = Math.min(1, this.run.furyGauge + Math.min(0.25, hits * 0.06));
    }
    return hits;
  }

  /**
   * Core Passive 3 — Fault-Line Detonation:
   * Deals Earth Slam damage (including Weight of the Mountain), stuns/slows enemies,
   * AND detonates every Ruptured Ground zone caught in the slam for +75% volcanic aftershock + 0.5s stun!
   */
  private triggerEarthSlam(
    x: number,
    y: number,
    radius: number,
    baseDmg: number,
    stunSec: number,
    slowSec: number,
    color = 0x34d399,
    opts?: { shrapnelOnKill?: boolean; pullInward?: boolean; burnSec?: number; burnDps?: number; knockback?: number },
  ): { hits: number; kills: number; detonations: number } {
    const scaledR = radius * this.aoeMult();
    const totalDmg = baseDmg + this.getSylvaMassBonus();
    this.addSpellFx('earth_crater', x, y, scaledR, color, 0.48, Math.random() * Math.PI);

    let hits = 0;
    let kills = 0;
    for (const en of this.enemyHash.queryRadius(x, y, scaledR + 14)) {
      if (en.hp <= 0) continue;
      if (Math.hypot(en.x - x, en.y - y) > scaledR + en.r) continue;
      hits += 1;
      if (stunSec > 0) en.stunSec = Math.max(en.stunSec ?? 0, en.kind === 'boss' ? stunSec * 0.4 : stunSec);
      if (slowSec > 0) en.markSlowSec = Math.max(en.markSlowSec ?? 0, slowSec);
      if (opts?.burnSec && opts.burnSec > 0) {
        en.burnSec = Math.max(en.burnSec, opts.burnSec);
        en.burnDps = Math.max(en.burnDps, opts.burnDps ?? totalDmg * 0.35);
      }
      if (en.kind !== 'boss') {
        const dx = en.x - x;
        const dy = en.y - y;
        const d = Math.hypot(dx, dy) || 1;
        if (opts?.pullInward) {
          en.kbVx = -(dx / d) * 145;
          en.kbVy = -(dy / d) * 145;
        } else if (opts?.knockback && opts.knockback > 0) {
          en.kbVx = (dx / d) * opts.knockback;
          en.kbVy = (dy / d) * opts.knockback;
        }
      }
      this.damageEnemy(en, totalDmg);
      if (en.hp <= 0) {
        kills += 1;
        if (opts?.shrapnelOnKill && this.run.projectiles.length < 95) {
          for (let s = 0; s < 4; s++) {
            const sa = (Math.PI * 2 * s) / 4 + Math.random() * 0.5;
            this.run.projectiles.push({
              id: this.nextId++,
              x: en.x,
              y: en.y,
              vx: Math.cos(sa) * 320,
              vy: Math.sin(sa) * 320,
              r: 5,
              dmg: totalDmg * 0.5,
              color: 0xd97706,
              life: 0.65,
              homing: false,
              friendly: true,
              pierce: 1,
              style: 'needle',
              heading: sa,
            });
          }
        }
      }
    }

    // Check every Ruptured Ground zone caught in this Earth Slam -> Volcanic Aftershock (+75% dmg + 0.5s stun)!
    let detonations = 0;
    for (let i = this.run.zones.length - 1; i >= 0; i--) {
      const z = this.run.zones[i];
      if (z.kind !== 'rupture') continue;
      if (Math.hypot(z.x - x, z.y - y) <= scaledR + z.r + 12) {
        this.run.zones.splice(i, 1);
        detonations += 1;
        const afterR = z.r * 1.3;
        const afterDmg = totalDmg * 0.75;
        this.addSpellFx('fire_blast', z.x, z.y, afterR, 0xf97316, 0.45, 0);
        this.events.emit({ type: 'shockwave', x: z.x, y: z.y, maxR: afterR, color: 0xf97316 });
        for (const en of this.enemyHash.queryRadius(z.x, z.y, afterR + 10)) {
          if (en.hp <= 0) continue;
          en.stunSec = Math.max(en.stunSec ?? 0, en.kind === 'boss' ? 0.2 : 0.5);
          this.damageEnemy(en, afterDmg);
          if (en.hp <= 0) kills += 1;
        }
      }
    }

    if (hits > 0 || detonations > 0) {
      this.run.furyGauge = Math.min(1, this.run.furyGauge + Math.min(0.25, (hits + detonations) * 0.05));
    }
    return { hits, kills, detonations };
  }

  /** Counter-Helix Whirlwind (periodic + no-cooldown reactive trigger on taking/blocking a hit!) */
  private triggerCounterHelix(): void {
    const lv = this.run.skills.sylva_helix;
    if (lv <= 0) return;
    const evolved = this.run.evolvedSkills.includes('sylva_helix');
    const mult = this.damageMultiplier();
    const rad = evolved ? 156 : 104 + lv * 10;
    const dmg = (evolved ? 38 : 16 + lv * 5) * mult;
    this.run.helixSpinSec = 0.5;
    this.syncSylvaStats();

    // Lv.2+: wind pressure pulls slightly distant enemies inward into axe sweet-spot!
    if (lv >= 2 || evolved) {
      const outerPullR = rad * 1.65 * this.aoeMult();
      for (const en of this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, outerPullR)) {
        if (en.kind === 'boss' || en.hp <= 0) continue;
        const dx = this.run.player.x - en.x;
        const dy = this.run.player.y - en.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > rad * 0.72) {
          en.kbVx += (dx / d) * (evolved ? 170 : 115);
          en.kbVy += (dy / d) * (evolved ? 170 : 115);
        }
      }
    }

    this.triggerSylvaAxeCleave(
      this.run.player.x,
      this.run.player.y,
      this.run.runSec * 7.5,
      rad,
      Math.PI,
      dmg,
      0x86efac,
      145,
      { bleedDps: (evolved ? 18 : 8 + lv * 2.5) * mult, rupture: true },
    );
  }

  /** Tectonic Slam + delayed 1.0s (up to 3 concentric rings) 160% volcanic Aftershocks! */
  private triggerTectonicSlam(x: number, y: number, lv: number): void {
    const evolved = this.run.evolvedSkills.includes('sylva_tectonic');
    const mult = this.damageMultiplier();
    const baseRad = evolved ? 175 : 96 + lv * 16;
    const baseDmg = (evolved ? 46 : 20 + lv * 6) * mult;

    this.triggerEarthSlam(x, y, baseRad, baseDmg, 0.6, 0, 0x34d399, { knockback: 120 });

    const rings = evolved || lv >= 5 ? 3 : lv >= 3 ? 2 : 1;
    for (let rIdx = 0; rIdx < rings; rIdx++) {
      this.sylvaAftershocks.push({
        delay: 1.0 + rIdx * 0.32,
        x,
        y,
        rad: baseRad * (1.18 + rIdx * 0.28),
        dmg: baseDmg * (evolved ? 1.85 : 1.6),
        slowSec: 3.0,
        color: rIdx === 0 ? 0xf59e0b : 0xf97316,
      });
    }
  }

  /** Cataclysmic Leap touchdown: Max-HP-scaled AoE, brief pull inward, Fault-Line Detonation & Molten Crater! */
  private landCataclysmicLeap(ls: NonNullable<LumenWeaveEngine['sylvaLeapState']>): void {
    this.events.emit({ type: 'shockwave', x: ls.targetX, y: ls.targetY, maxR: ls.rad * 1.25, color: 0xf97316 });
    this.triggerEarthSlam(ls.targetX, ls.targetY, ls.rad, ls.dmg, 0.65, 2.0, 0xf97316, {
      pullInward: true,
      burnSec: 3.0,
      burnDps: ls.craterDmg * 0.7,
    });
    // Spawn pulsing Molten Crater (pulses every 0.5s)
    this.run.zones.push({
      id: this.nextId++,
      kind: 'moltenCrater',
      x: ls.targetX,
      y: ls.targetY,
      r: ls.rad * 0.85 * this.aoeMult(),
      poly: [],
      life: ls.craterLife,
      maxLife: ls.craterLife,
      tickCd: 0.5,
      dmg: ls.craterDmg,
      color: 0xf97316,
    });
  }

  /** Haymaker Grit: colossal True-Damage golden shockwave punch, converts Grit -> Stone Shield & heals 15%! */
  private triggerHaymakerPunch(): void {
    const lv = this.run.skills.sylva_haymaker;
    if (lv <= 0 || this.run.gritGauge <= 0) return;
    const evolved = this.run.evolvedSkills.includes('sylva_haymaker');
    const storedGrit = this.run.gritGauge;
    this.run.gritGauge = 0;

    // Convert 100% stored Grit into decaying Stone Shield!
    const shieldGain = storedGrit * (evolved ? 1.25 : 1.0);
    this.run.stoneShield = Math.min(this.run.player.maxHp * 1.15, this.run.stoneShield + shieldGain);

    // Aim toward nearest dense enemy or facing direction
    const near = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 260);
    const heading =
      near.length > 0
        ? Math.atan2(near[0].y - this.run.player.y, near[0].x - this.run.player.x)
        : this.run.player.heading;

    const coneR = (evolved ? 235 : 175 + lv * 10) * this.aoeMult();
    const coneHalf = Math.PI * 0.28;
    const trueDmg = Math.max(18, storedGrit * (evolved ? 1.4 : 1.0) + this.getSylvaMassBonus() * 0.5);

    this.addSpellFx('melee_arc', this.run.player.x, this.run.player.y, coneR, 0xfde047, 0.36, heading);
    this.events.emit({ type: 'shockwave', x: this.run.player.x, y: this.run.player.y, maxR: coneR, color: 0xfde047 });
    this.clearEnemyBulletsInRadius(this.run.player.x, this.run.player.y, coneR, 0xfde047);

    let totalDealt = 0;
    for (const en of this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, coneR + 18)) {
      if (en.hp <= 0) continue;
      const dx = en.x - this.run.player.x;
      const dy = en.y - this.run.player.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > coneR + en.r) continue;
      let diff = Math.atan2(dy, dx) - heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) > coneHalf && d > 48) continue;

      const beforeHp = en.hp;
      // True Damage bypasses armor & hits hard!
      this.damageEnemy(en, trueDmg, { critBonus: -1 });
      totalDealt += Math.max(0, beforeHp - Math.max(0, en.hp));
      this.events.emit({ type: 'crit_hit', x: en.x, y: en.y, dmg: Math.round(trueDmg) });
      if (en.kind !== 'boss') {
        en.kbVx = (dx / d) * 240;
        en.kbVy = (dy / d) * 240;
      }
    }

    // Heals Sylva for 15% of total Haymaker damage dealt (capped at 35% Max HP per punch)
    if (totalDealt > 0) {
      const heal = Math.min(this.run.player.maxHp * 0.35, totalDealt * 0.15);
      this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + heal);
    }
  }

  /** Bulwark of Thorns Retaliation: obsidian spikes for (Armor × 4) + (8% Max HP) + flying razor stone shards! */
  private triggerBulwarkThorns(): void {
    const lv = this.run.skills.sylva_bulwark;
    if (lv <= 0) return;
    const evolved = this.run.evolvedSkills.includes('sylva_bulwark');
    const armor = this.getSylvaArmor();
    const spikeDmg = armor * (evolved ? 6 : 4) + this.run.player.maxHp * (evolved ? 0.12 : 0.08);
    const rad = (evolved ? 175 : 118 + lv * 10) * this.aoeMult();
    const px = this.run.player.x;
    const py = this.run.player.y;

    this.addSpellFx('emp_grid', px, py, rad, 0x34d399, 0.38, 0);
    this.events.emit({ type: 'shockwave', x: px, y: py, maxR: rad, color: 0x10b981 });
    this.clearEnemyBulletsInRadius(px, py, rad, 0x34d399);

    for (const en of this.enemyHash.queryRadius(px, py, rad + 12)) {
      if (en.hp <= 0) continue;
      if (en.kind !== 'boss') {
        const dx = en.x - px;
        const dy = en.y - py;
        const d = Math.hypot(dx, dy) || 1;
        en.kbVx = (dx / d) * 220;
        en.kbVy = (dy / d) * 220;
      }
      this.damageEnemy(en, spikeDmg);
    }

    // Fire razor stone shards across the screen!
    const shardCount = evolved ? 12 : Math.min(10, 5 + lv);
    if (this.run.projectiles.length < 95) {
      for (let k = 0; k < shardCount; k++) {
        const a = (Math.PI * 2 * k) / shardCount + Math.random() * 0.18;
        this.run.projectiles.push({
          id: this.nextId++,
          x: px,
          y: py,
          vx: Math.cos(a) * 370,
          vy: Math.sin(a) * 370,
          r: 6,
          dmg: spikeDmg * 0.55,
          color: 0x6ee7b7,
          life: 0.95,
          homing: false,
          friendly: true,
          pierce: 2,
          style: 'needle',
          heading: a,
        });
      }
    }
  }

  /** Warlord's Bellow Lv.2+: immediately triggers Sylva's highest-level Axe Cleave! */
  private triggerHighestSylvaCleave(): void {
    const s = this.run.skills;
    const best = Math.max(s.sylva_cleave, s.sylva_helix, s.sylva_rend);
    if (best <= 0) return;
    if (s.sylva_helix >= s.sylva_cleave && s.sylva_helix >= s.sylva_rend && s.sylva_helix > 0) {
      this.triggerCounterHelix();
    } else if (s.sylva_rend > s.sylva_cleave && s.sylva_rend > 0) {
      const mult = this.damageMultiplier();
      const rad = 112 + s.sylva_rend * 8;
      const dmg = (15 + s.sylva_rend * 4.5) * mult;
      this.triggerSylvaAxeCleave(this.run.player.x, this.run.player.y, this.run.player.heading, rad, Math.PI * 0.42, dmg, 0xe4503f, 150, { rupture: true });
    } else {
      const lv = Math.max(1, s.sylva_cleave);
      const evolved = this.run.evolvedSkills.includes('sylva_cleave');
      const mult = this.damageMultiplier();
      const rad = evolved ? 168 : 116 + lv * 12;
      const arcHalf = ((evolved ? 260 : Math.min(240, 160 + (lv - 1) * 20)) * Math.PI) / 360;
      const dmg = (evolved ? 42 : 18 + lv * 5.5) * mult;
      this.triggerSylvaAxeCleave(this.run.player.x, this.run.player.y, this.run.player.heading, rad, arcHalf, dmg, 0x34d399, 195, { bowling: lv >= 2 || evolved, rupture: true });
    }
  }

  private updateSylvaKit(dt: number): void {
    const mult = this.damageMultiplier();
    const cdr = this.cdrMult();
    const aoe = this.aoeMult();
    const px = this.run.player.x;
    const py = this.run.player.y;

    // 0A. Process queued Titanic Cleave wind-ups & backhand second swings
    for (let i = this.sylvaCleaveQueue.length - 1; i >= 0; i--) {
      const q = this.sylvaCleaveQueue[i];
      q.delay -= dt;
      if (q.delay <= 0) {
        this.sylvaCleaveQueue.splice(i, 1);
        this.triggerSylvaAxeCleave(
          this.run.player.x,
          this.run.player.y,
          q.heading,
          q.rad,
          q.arcHalf,
          q.dmg,
          q.color,
          q.kb,
          { bleedDps: q.bleedDps, bowling: q.bowling, rupture: true },
        );
      }
    }

    // 0B. Process delayed Tectonic Slam 1.0s (and concentric) Aftershocks
    for (let i = this.sylvaAftershocks.length - 1; i >= 0; i--) {
      const af = this.sylvaAftershocks[i];
      af.delay -= dt;
      if (af.delay <= 0) {
        this.sylvaAftershocks.splice(i, 1);
        this.events.emit({ type: 'shockwave', x: af.x, y: af.y, maxR: af.rad * aoe, color: af.color });
        this.triggerEarthSlam(af.x, af.y, af.rad, af.dmg, 0.35, af.slowSec, af.color, { knockback: 135 });
      }
    }

    // 0C. Unstoppable Juggernaut Rampage collision trampling (15% Max HP + massive bowling knockback!)
    if (this.run.rampageSec > 0) {
      const jugEvo = this.run.evolvedSkills.includes('sylva_juggernaut');
      const trampleDmg = this.run.player.maxHp * (jugEvo ? 0.22 : 0.15) + this.getSylvaArmor() * 0.5;
      const trampleR = this.run.player.r * 1.45 + 16;
      for (const en of this.enemyHash.queryRadius(px, py, trampleR + 18)) {
        if (en.hp <= 0 || this.sylvaTrampledIds.has(en.id)) continue;
        if (Math.hypot(en.x - px, en.y - py) <= trampleR + en.r) {
          this.sylvaTrampledIds.set(en.id, 0.45);
          if (en.kind !== 'boss') {
            const dx = en.x - px;
            const dy = en.y - py;
            const d = Math.hypot(dx, dy) || 1;
            en.kbVx = (dx / d) * 280;
            en.kbVy = (dy / d) * 280;
          }
          this.events.emit({ type: 'burst', x: en.x, y: en.y, color: 0xf97316, count: 6 });
          this.damageEnemy(en, trampleDmg);
        }
      }
    }

    // ================= PILLAR 1: AUTOMATED HEAVY AXE CLEAVES (5) =================

    // 1. Titanic Cleave (Starter — Facing Direction, 0.25s wind-up, 160°->240°, Sweet-Spot + Lv.2 Backhand)
    const cleaveLv = this.run.skills.sylva_cleave;
    if (cleaveLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_cleave');
      this.cdSylvaCleave -= dt;
      if (this.cdSylvaCleave <= 0) {
        this.cdSylvaCleave = (evolved ? 0.95 : Math.max(1.15, 1.6 - (cleaveLv - 1) * 0.11)) * cdr;
        const rad = evolved ? 168 : 116 + cleaveLv * 12;
        const arcDeg = evolved ? 260 : Math.min(240, 160 + (cleaveLv - 1) * 20);
        const arcHalf = (arcDeg * Math.PI) / 360;
        const dmg = (evolved ? 42 : 18 + cleaveLv * 5.5) * mult;
        const bleedDps = (cleaveLv >= 3 || evolved ? 2 : 1) * (8 + cleaveLv * 2.5) * mult;
        const kb = evolved ? 245 : 185 + cleaveLv * 14;
        const heading = this.run.player.heading;

        // Primary frontal cleave after brief 0.25s heavy wind-up
        this.sylvaCleaveQueue.push({
          delay: 0.25,
          heading,
          rad,
          arcHalf,
          dmg,
          bleedDps,
          color: 0x34d399,
          kb,
          bowling: cleaveLv >= 2 || evolved,
        });
        // Lv.2+: immediate backhand second swing!
        if (cleaveLv >= 2 || evolved) {
          this.sylvaCleaveQueue.push({
            delay: 0.5,
            heading: heading + 0.12,
            rad: rad * 1.04,
            arcHalf,
            dmg: dmg * 0.95,
            bleedDps,
            color: 0x6ee7b7,
            kb: kb * 1.12,
            bowling: true,
          });
        }
      }
    }

    // 2. Counter-Helix Whirlwind (Periodic 360° spin every 3.0s; Reactive Trigger handled in hurtPlayer!)
    const helixLv = this.run.skills.sylva_helix;
    if (helixLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_helix');
      this.cdSylvaHelix -= dt;
      if (this.cdSylvaHelix <= 0) {
        this.cdSylvaHelix = (evolved ? 1.65 : Math.max(2.05, 3.0 - (helixLv - 1) * 0.22)) * cdr;
        this.triggerCounterHelix();
      }
    }

    // 3. Executioner's Guillotine (Vertical chop on highest-HP melee enemy, up to +250% missing HP, resets on kill!)
    const guilLv = this.run.skills.sylva_guillotine;
    if (guilLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_guillotine');
      this.cdSylvaGuillotine -= dt;
      if (this.cdSylvaGuillotine <= 0) {
        const range = (evolved ? 235 : 185 + guilLv * 10) * aoe;
        const maxChains = evolved ? 6 : Math.min(4, guilLv);
        let chained = 0;
        let struckAny = false;

        while (chained <= maxChains) {
          const candidates = this.enemyHash
            .queryRadius(px, py, range)
            .filter((e) => e.hp > 0)
            .sort((a, b) => b.hp - a.hp);
          if (candidates.length === 0) break;

          const target = candidates[0];
          struckAny = true;
          const missingFrac = Math.max(0, Math.min(1, (target.maxHp - target.hp) / Math.max(1, target.maxHp)));
          const missingMult = 1 + missingFrac * 2.5; // up to +250% bonus damage!
          const dmg = ((evolved ? 54 : 26 + guilLv * 7) * mult + this.getSylvaMassBonus()) * missingMult;

          this.addSpellFx('falling_sword', target.x, target.y, 46, 0xef4444, 0.36, 0);
          this.addSpellFx('x_slash', target.x, target.y, target.r + 18, 0xfca5a5, 0.3, 0);
          target.bleedSec = Math.max(target.bleedSec ?? 0, 3.0);
          target.bleedDps = Math.max(target.bleedDps ?? 0, (10 + guilLv * 3) * mult);
          this.spawnRupturedGround(target.x, target.y, 54);
          this.damageEnemy(target, dmg);

          if (target.hp <= 0) {
            // Execution kill! Unleashes blood-shockwave fearing minor foes 1.5s & chains instantly!
            this.events.emit({ type: 'shockwave', x: target.x, y: target.y, maxR: 135, color: 0xef4444 });
            for (const near of this.enemyHash.queryRadius(target.x, target.y, 135)) {
              if (near.hp > 0 && near.kind !== 'boss') {
                near.fearSec = Math.max(near.fearSec ?? 0, 1.5);
              }
            }
            chained += 1;
          } else {
            break;
          }
        }

        if (struckAny) {
          this.cdSylvaGuillotine = (evolved ? 1.45 : Math.max(1.85, 2.8 - (guilLv - 1) * 0.22)) * cdr;
        }
      }
    }

    // 4. Twin-Axe Maelstrom (2 -> 6 spiraling spectral waraxes looping outward & snapping back, shredding armor!)
    const maelLv = this.run.skills.sylva_maelstrom;
    if (maelLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_maelstrom');
      this.cdSylvaMaelstrom -= dt;
      if (this.cdSylvaMaelstrom <= 0) {
        this.cdSylvaMaelstrom = (evolved ? 2.0 : Math.max(2.4, 3.5 - (maelLv - 1) * 0.26)) * cdr;
        const count = evolved ? 8 : Math.min(6, 1 + maelLv);
        const dmg = (evolved ? 34 : 15 + maelLv * 4.5) * mult + this.getSylvaMassBonus() * 0.6;
        const maxLife = 1.9;
        for (let k = 0; k < count; k++) {
          const baseAng = this.run.player.heading + (Math.PI * 2 * k) / count;
          this.run.projectiles.push({
            id: this.nextId++,
            x: px + Math.cos(baseAng) * 20,
            y: py + Math.sin(baseAng) * 20,
            vx: 0,
            vy: 0,
            r: evolved ? 15 : 12,
            dmg,
            color: 0xfde68a,
            life: maxLife,
            maxLife,
            homing: false,
            friendly: true,
            pierce: 99,
            spiralAxe: true,
            spiralOriginAngle: baseAng,
            spiralTime: 0,
            spiralShredArmor: true,
            spiralBleed: true,
            style: 'chakram',
            heading: baseAng,
          });
        }
      }
    }

    // 5. Bloodthirster's Rend (X-pattern frontal slash every 1.1s; scales inversely with HP; <=40% HP: 2× speed + crimson wave!)
    const rendLv = this.run.skills.sylva_rend;
    if (rendLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_rend');
      this.cdSylvaRend -= dt;
      if (this.cdSylvaRend <= 0) {
        const hpFrac = this.run.player.hp / Math.max(1, this.run.player.maxHp);
        const frenzy = hpFrac <= 0.4;
        const speedBonus = frenzy ? 0.5 : Math.max(0.62, 1 - (1 - hpFrac) * 0.65);
        const areaBonus = 1 + (1 - hpFrac) * 0.55;
        this.cdSylvaRend = (evolved ? 0.85 : 1.1) * speedBonus * cdr;

        const rad = (94 + rendLv * 9) * areaBonus;
        const dmg = (evolved ? 32 : 14 + rendLv * 4.5) * mult;
        const heading = this.run.player.heading;
        this.addSpellFx('x_slash', px + Math.cos(heading) * 44, py + Math.sin(heading) * 44, rad * 0.72, 0xe4503f, 0.28, heading);
        this.triggerSylvaAxeCleave(px, py, heading, rad, Math.PI * 0.36, dmg, 0xe4503f, 130, {
          bleedDps: (evolved ? 22 : 10 + rendLv * 3) * mult,
          rupture: true,
        });

        // At <= 40% HP (or evolved): launch a piercing short-range crimson wave!
        if ((frenzy || evolved) && this.run.projectiles.length < 95) {
          this.run.projectiles.push({
            id: this.nextId++,
            x: px + Math.cos(heading) * 18,
            y: py + Math.sin(heading) * 18,
            vx: Math.cos(heading) * 340,
            vy: Math.sin(heading) * 340,
            r: 16,
            dmg: dmg + this.getSylvaMassBonus() * 0.75,
            color: 0xe4503f,
            life: 0.62,
            homing: false,
            friendly: true,
            pierce: 8,
            spiralBleed: true,
            style: 'slash',
            heading,
          });
        }
      }
    }

    // ================= PILLAR 2: AUTOMATED EARTH SLAMS (5) =================

    // 6. Tectonic Slam / Aftershock (Every 2.4s: seismic stun slam + 1.0s later 160% Aftershock rings slowing 40%!)
    const tecLv = this.run.skills.sylva_tectonic;
    if (tecLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_tectonic');
      this.cdSylvaTectonic -= dt;
      if (this.cdSylvaTectonic <= 0) {
        this.cdSylvaTectonic = (evolved ? 1.35 : Math.max(1.65, 2.4 - (tecLv - 1) * 0.18)) * cdr;
        this.triggerTectonicSlam(px, py, tecLv);
      }
    }

    // 7. Sunder Fissure (Every 2.0s: traveling stone spike line toward densest cluster + rock walls + kill shrapnel!)
    const fisLv = this.run.skills.sylva_fissure;
    if (fisLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_fissure');
      this.cdSylvaFissure -= dt;
      if (this.cdSylvaFissure <= 0) {
        this.cdSylvaFissure = (evolved ? 1.15 : Math.max(1.4, 2.0 - (fisLv - 1) * 0.15)) * cdr;
        // Aim toward densest cluster of enemies on screen
        const near = this.enemyHash.queryRadius(px, py, 340);
        let aimAng = this.run.player.heading;
        if (near.length > 0) {
          let bestEn = near[0];
          let bestCount = -1;
          for (let idx = 0; idx < Math.min(12, near.length); idx++) {
            const c = this.enemyHash.queryRadius(near[idx].x, near[idx].y, 90).length;
            if (c > bestCount) {
              bestCount = c;
              bestEn = near[idx];
            }
          }
          aimAng = Math.atan2(bestEn.y - py, bestEn.x - px);
        }

        const rays = evolved ? [-0.42, -0.21, 0, 0.21, 0.42] : fisLv >= 3 ? [-0.28, 0, 0.28] : [0];
        const segs = evolved ? 5 : 4;
        const segDmg = (evolved ? 38 : 17 + fisLv * 5) * mult;
        const wallLife = evolved ? 3.8 : 2.5;
        for (const off of rays) {
          const ang = aimAng + off;
          for (let s = 1; s <= segs; s++) {
            const sx = px + Math.cos(ang) * (s * 58);
            const sy = py + Math.sin(ang) * (s * 58);
            this.triggerEarthSlam(sx, sy, 46, segDmg, 0.25, 0, 0xd97706, { shrapnelOnKill: true });
            // Leave impassable jagged rock wall pillars on alternate segments to funnel hordes!
            if (s === 2 || s === 4) {
              if (this.run.zones.filter((z) => z.kind === 'rockWall').length < 14) {
                this.run.zones.push({
                  id: this.nextId++,
                  kind: 'rockWall',
                  x: sx,
                  y: sy,
                  r: 22,
                  poly: [],
                  life: wallLife,
                  maxLife: wallLife,
                  tickCd: 99,
                  dmg: 0,
                  color: 0x92400e,
                });
              }
            }
          }
        }
      }
    }

    // 8. Cataclysmic Leap (Every 5.0s -> 2.5s: invulnerable 0.6s airborne leap onto largest clump + Molten Crater!)
    const leapLv = this.run.skills.sylva_leap;
    if (leapLv > 0 && !this.sylvaLeapState) {
      const evolved = this.run.evolvedSkills.includes('sylva_leap');
      this.cdSylvaLeap -= dt;
      if (this.cdSylvaLeap <= 0) {
        const near = this.enemyHash.queryRadius(px, py, 340);
        if (near.length > 0) {
          let bestEn = near[0];
          let bestClump = -1;
          for (let idx = 0; idx < Math.min(12, near.length); idx++) {
            const count = this.enemyHash.queryRadius(near[idx].x, near[idx].y, 95).length;
            if (count > bestClump) {
              bestClump = count;
              bestEn = near[idx];
            }
          }
          this.cdSylvaLeap = (evolved ? 2.0 : Math.max(2.5, 5.0 - (leapLv - 1) * 0.62)) * cdr;
          const leapDmg = (evolved ? 52 : 24 + leapLv * 7) * mult + this.run.player.maxHp * 0.15;
          this.sylvaLeapState = {
            startX: px,
            startY: py,
            targetX: bestEn.x,
            targetY: bestEn.y,
            elapsed: 0,
            duration: 0.6,
            dmg: leapDmg,
            rad: evolved ? 158 : 108 + leapLv * 10,
            craterLife: evolved ? 6.0 : 4.0,
            craterDmg: (evolved ? 24 : 10 + leapLv * 3.5) * mult + this.run.player.maxHp * 0.04,
          };
          this.run.leapAirSec = 0.6;
        }
      }
    }

    // 9. Seismic Stride (Movement-triggered tremors every 60px -> 25px walked, scales with Speed + Max HP + rock shards!)
    const strideLv = this.run.skills.sylva_stride;
    if (strideLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_stride');
      const moved = Math.hypot(px - this.lastStrideX, py - this.lastStrideY);
      this.lastStrideX = px;
      this.lastStrideY = py;
      this.strideDistAccum += moved;
      const stepDist = evolved ? 20 : Math.max(25, 60 - (strideLv - 1) * 9);
      if (this.strideDistAccum >= stepDist) {
        this.strideDistAccum = 0;
        const speedMag = Math.hypot(this.run.player.vx, this.run.player.vy);
        const dmg = (evolved ? 24 : 9 + strideLv * 3) * mult + speedMag * 0.08 + this.run.player.maxHp * 0.03;
        const rad = evolved ? 105 : 68 + strideLv * 7;
        this.triggerEarthSlam(px, py, rad, dmg, 0.15, 0, 0xa3e635, { knockback: 165 });

        const rocks = evolved ? 6 : Math.min(5, 2 + Math.ceil(strideLv / 2));
        if (this.run.projectiles.length < 95) {
          for (let r = 0; r < rocks; r++) {
            const ra = (Math.PI * 2 * r) / rocks + this.run.runSec;
            this.run.projectiles.push({
              id: this.nextId++,
              x: px,
              y: py,
              vx: Math.cos(ra) * 290,
              vy: Math.sin(ra) * 290,
              r: 5,
              dmg: dmg * 0.65,
              color: 0xa3e635,
              life: 0.6,
              homing: false,
              friendly: true,
              pierce: 0,
              style: 'needle',
              heading: ra,
            });
          }
        }
      }
    }

    // 10. Volcanic Upheaval (Every 1.5s: 0.5s glowing magma warning beneath 4->14 random foes -> burning pillar + kill chain!)
    const upLv = this.run.skills.sylva_upheaval;
    if (upLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_upheaval');
      this.cdSylvaUpheaval -= dt;
      if (this.cdSylvaUpheaval <= 0) {
        const candidates = this.enemyHash.queryRadius(px, py, 340).filter((e) => e.hp > 0);
        if (candidates.length > 0) {
          this.cdSylvaUpheaval = (evolved ? 1.05 : 1.5) * cdr;
          const count = evolved ? 18 : Math.min(14, 4 + (upLv - 1) * 2.5);
          const pillarDmg = (evolved ? 42 : 18 + upLv * 5.5) * mult;
          for (let k = 0; k < Math.floor(count); k++) {
            const pick = candidates[Math.floor(Math.random() * candidates.length)];
            const jitterX = k >= candidates.length ? (Math.random() - 0.5) * 42 : 0;
            const jitterY = k >= candidates.length ? (Math.random() - 0.5) * 42 : 0;
            if (this.run.zones.filter((z) => z.kind === 'volcanicTelegraph').length < 22) {
              this.run.zones.push({
                id: this.nextId++,
                kind: 'volcanicTelegraph',
                x: pick.x + jitterX,
                y: pick.y + jitterY,
                r: (evolved ? 56 : 42 + upLv * 2) * aoe,
                poly: [],
                life: 0.5,
                maxLife: 0.5,
                tickCd: 99,
                dmg: pillarDmg,
                color: 0xef4444,
                canChain: true,
              });
            }
          }
        }
      }
    }

    // ================= PILLAR 3: HIGH-HP JUGGERNAUT & RETALIATION (4) =================

    // 11. Haymaker Grit (Auto-releases when Grit is full OR every 5.0s with stored Grit & nearby foes!)
    const hayLv = this.run.skills.sylva_haymaker;
    if (hayLv > 0) {
      this.cdSylvaHaymaker -= dt;
      const gritFull = this.run.gritMax > 0 && this.run.gritGauge >= this.run.gritMax;
      if (gritFull || (this.cdSylvaHaymaker <= 0 && this.run.gritGauge > 0 && this.enemyHash.queryRadius(px, py, 240).length > 0)) {
        this.cdSylvaHaymaker = 5.0 * cdr;
        this.triggerHaymakerPunch();
      }
    }

    // 12. Bulwark of Thorns (Passive Max HP + Armor + Retaliation handled in syncSylvaStats & hurtPlayer!)

    // 13. Unstoppable Juggernaut (Every 7.0s: 3.0s->4.5s Rampage — 25% larger, slow/stun immune, +50% spd, tramples!)
    const jugLv = this.run.skills.sylva_juggernaut;
    if (jugLv > 0 && this.run.rampageSec <= 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_juggernaut');
      this.cdSylvaRampage -= dt;
      if (this.cdSylvaRampage <= 0) {
        this.cdSylvaRampage = (evolved ? 5.5 : 7.0) * cdr;
        this.run.rampageSec = evolved ? 5.5 : 3.0 + (jugLv - 1) * 0.375;
        this.syncSylvaStats();
        this.events.emit({ type: 'shockwave', x: px, y: py, maxR: 135, color: 0xf97316 });
      }
    }

    // 14. Warlord's Bellow (Every 4.5s: pulls all enemies 25% closer, weakens -30% dmg, +50% Armor 2.5s, Lv.2+ triggers Cleave!)
    const belLv = this.run.skills.sylva_bellow;
    if (belLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_bellow');
      this.cdSylvaBellow -= dt;
      if (this.cdSylvaBellow <= 0) {
        this.cdSylvaBellow = (evolved ? 2.6 : Math.max(3.2, 4.5 - (belLv - 1) * 0.32)) * cdr;
        const rad = (evolved ? 420 : 340) * aoe;
        this.run.bellowArmorSec = evolved ? 3.5 : 2.5;
        this.syncSylvaStats();
        this.events.emit({ type: 'shockwave', x: px, y: py, maxR: rad, color: 0x38bdf8 });
        this.clearEnemyBulletsInRadius(px, py, rad * 0.55, 0x38bdf8);

        for (const en of this.enemyHash.queryRadius(px, py, rad)) {
          if (en.hp <= 0) continue;
          en.weakenedSec = Math.max(en.weakenedSec ?? 0, 3.5);
          if (en.kind !== 'boss') {
            // Pulls every enemy on screen 25% closer toward Sylva's sweet-spot axe range!
            const pullFrac = evolved ? 0.35 : 0.25;
            en.x += (px - en.x) * pullFrac;
            en.y += (py - en.y) * pullFrac;
          }
        }

        if (belLv >= 2 || evolved) {
          this.triggerHighestSylvaCleave();
        }
      }
    }
  }

  // ===================== 6. AURELIA — PYROMANCER / SOLAR ARCHMAGE (13 SKILLS · 3 PILLARS) =====================

  /** At 100% Heat Gauge (Thermal Overload!), ALL fireballs gain 2× explosion radius! */
  private getAureliaFireballBlastMult(): number {
    return this.run.spiritId === 'aurelia' && this.run.heatGauge >= 99.5 ? 2.0 : 1.0;
  }

  /** Core Passive 1 — Combustion Chain-Reaction: stacks Burn (up to 5) & Combusts at 5 stacks or burning death! */
  private applyAureliaBurn(en: EnemyEntity, stacks = 1, dpsBase = 8): void {
    if (en.hp <= 0) return;
    en.burnSec = Math.max(en.burnSec, 4.0);
    const nextStacks = Math.min(5, (en.burnStacks ?? 0) + stacks);
    en.burnStacks = nextStacks;
    en.burnDps = Math.max(en.burnDps, dpsBase * (1 + nextStacks * 0.22));
    if (nextStacks >= 5 && this.run.spiritId === 'aurelia') {
      en.burnStacks = 0;
      this.triggerCombustion(en, false);
    }
  }

  private triggerCombustion(en: EnemyEntity, _onDeath: boolean): void {
    if (this.combustionDepth >= 2) return;
    this.combustionDepth += 1;
    try {
      const aoe = this.aoeMult();
      const rad = 160 * aoe;
      const dmg = (24 + this.run.level * 2.5) * this.damageMultiplier();
      this.addSpellFx('fire_blast', en.x, en.y, rad * 0.88, 0xf97316, 0.36, 0);
      this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: rad, color: 0xfbbf24 });
      for (const other of this.enemyHash.queryRadius(en.x, en.y, rad)) {
        if (other.id === en.id || other.hp <= 0) continue;
        this.damageEnemy(other, dmg);
        if (other.hp > 0) {
          this.applyAureliaBurn(other, 2, dmg * 0.25);
        }
      }
    } finally {
      this.combustionDepth -= 1;
    }
  }

  /** Core Passive 3 — Scorched Earth: leaves Molten Ground DoT puddles (+25% crit damage from Meteors!) */
  private spawnMoltenGround(x: number, y: number, r: number, dur = 3.0, dmg = 10): void {
    const existing = this.run.zones.find(
      (z) => z.kind === 'moltenGround' && Math.hypot(z.x - x, z.y - y) < Math.max(36, r * 0.55),
    );
    if (existing) {
      existing.life = Math.max(existing.life, dur);
      existing.maxLife = Math.max(existing.maxLife, dur);
      existing.r = Math.max(existing.r, r);
      return;
    }
    const pools = this.run.zones.filter((z) => z.kind === 'moltenGround');
    if (pools.length >= 12) {
      const idx = this.run.zones.findIndex((z) => z.kind === 'moltenGround');
      if (idx >= 0) this.run.zones.splice(idx, 1);
    }
    this.run.zones.push({
      id: this.nextId++,
      kind: 'moltenGround',
      x,
      y,
      r,
      poly: [],
      life: dur,
      maxLife: dur,
      tickCd: 0.32,
      dmg,
      color: 0xf97316,
    });
  }

  /** Heals Aurelia & (Phoenix Ascension Lv.2+) fires homing Phoenix Feathers outward on every heal! */
  private healAurelia(amount: number): void {
    if (amount <= 0) return;
    this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + amount);
    const phLv = this.run.skills.aurelia_phoenix;
    const phEvo = this.run.evolvedSkills.includes('aurelia_phoenix');
    if ((phLv >= 2 || phEvo) && amount >= 0.4 && this.run.projectiles.length < 110) {
      const feathers = phEvo ? 4 : 2;
      const mult = this.damageMultiplier();
      for (let k = 0; k < feathers; k++) {
        const a = Math.random() * Math.PI * 2;
        this.run.projectiles.push({
          id: this.nextId++,
          x: this.run.player.x,
          y: this.run.player.y,
          vx: Math.cos(a) * 340,
          vy: Math.sin(a) * 340,
          r: 6,
          dmg: (16 + phLv * 5) * mult,
          color: 0xfde68a,
          life: 1.5,
          homing: true,
          friendly: true,
          pierce: 1,
          burnStacksToApply: 1,
          style: 'feather',
          heading: a,
        });
      }
    }
  }

  /** Living Bomb detonation: AoE fire blast (+8% host Max HP at Lv.3+) spreading Living Bomb to up to 3 neighbors! */
  private detonateLivingBomb(en: EnemyEntity): void {
    if (this.livingBombDepth >= 3) return;
    this.livingBombDepth += 1;
    try {
      const lv = Math.max(1, this.run.skills.aurelia_living_bomb);
      const evolved = this.run.evolvedSkills.includes('aurelia_living_bomb');
      const aoe = this.aoeMult();
      const rad = (evolved ? 165 : 122 + lv * 8) * aoe;
      const maxHpBonus = lv >= 3 || evolved ? en.maxHp * (evolved ? 0.12 : 0.08) : 0;
      const blastDmg = (en.livingBombDmg ?? 26) + maxHpBonus;
      en.livingBombSec = 0;

      this.addSpellFx('fire_blast', en.x, en.y, rad * 0.9, 0xe4503f, 0.36, 0);
      this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: rad, color: 0xfb7185 });

      const maxHosts = evolved ? 16 : Math.min(12, 4 + lv * 2);
      let currentHosts = this.run.enemies.filter((e) => e.hp > 0 && (e.livingBombSec ?? 0) > 0).length;
      let spreadCount = 0;

      for (const other of this.enemyHash.queryRadius(en.x, en.y, rad)) {
        if (other.id === en.id || other.hp <= 0) continue;
        this.applyAureliaBurn(other, 2, blastDmg * 0.25);
        this.damageEnemy(other, blastDmg);
        if (other.hp > 0 && (other.livingBombSec ?? 0) <= 0 && spreadCount < 3 && currentHosts < maxHosts) {
          other.livingBombSec = 2.5;
          other.livingBombDmg = en.livingBombDmg ?? 26;
          spreadCount += 1;
          currentHosts += 1;
        }
      }
    } finally {
      this.livingBombDepth -= 1;
    }
  }

  /** Launches a single Pyroblast toward nearest enemy */
  private fireSinglePyroblast(dmg: number, blastR: number, leaveMolten: boolean, critDouble: boolean): void {
    const px = this.run.player.x;
    const py = this.run.player.y;
    const near = this.enemyHash.queryRadius(px, py, 360).filter((e) => e.hp > 0);
    near.sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py));
    const ang = near.length > 0 ? Math.atan2(near[0].y - py, near[0].x - px) : this.run.player.heading;
    this.run.projectiles.push({
      id: this.nextId++,
      x: px + Math.cos(ang) * 14,
      y: py + Math.sin(ang) * 14,
      vx: Math.cos(ang) * 315,
      vy: Math.sin(ang) * 315,
      r: 11,
      dmg,
      color: 0xfb7185,
      life: 1.65,
      homing: true,
      friendly: true,
      pierce: 0,
      explodeR: blastR * this.getAureliaFireballBlastMult(),
      knockbackForce: 135,
      burnStacksToApply: 2,
      leaveMoltenGround: leaveMolten,
      critDoubleBlast: critDouble,
      isFireball: true,
      style: 'fireball',
      heading: ang,
    });
  }

  /** Inferno Nova expanding crimson ring sweeping mobs back, igniting, healing & boosting speed! */
  private fireInfernoNovaPulse(dmg: number, lv: number, evolved: boolean): void {
    const px = this.run.player.x;
    const py = this.run.player.y;
    const rad = (evolved ? 340 : 250 + lv * 18) * this.aoeMult();
    this.run.novaRings.push({ x: px, y: py, r: 18, maxR: rad, color: 0xef4444, alpha: 1 });
    this.events.emit({ type: 'sfx', kind: 'explosion' });
    this.clearEnemyBulletsInRadius(px, py, rad * 0.72, 0xef4444);

    let ignited = 0;
    for (const en of this.enemyHash.queryRadius(px, py, rad)) {
      if (en.hp <= 0) continue;
      ignited += 1;
      if (en.kind !== 'boss') {
        const dx = en.x - px;
        const dy = en.y - py;
        const d = Math.hypot(dx, dy) || 1;
        en.kbVx = (dx / d) * 195;
        en.kbVy = (dy / d) * 195;
      }
      this.applyAureliaBurn(en, 2, dmg * 0.35);
      this.damageEnemy(en, dmg);
    }

    if (lv >= 2 || evolved) {
      this.run.novaSpeedSec = Math.max(this.run.novaSpeedSec, 1.5);
      const healAmt = Math.floor(ignited / 8);
      if (healAmt > 0) this.healAurelia(healAmt);
    }
  }

  private updateAureliaKit(dt: number): void {
    const mult = this.damageMultiplier();
    const cdr = this.cdrMult();
    const aoe = this.aoeMult();
    const px = this.run.player.x;
    const py = this.run.player.y;

    // 0A. Process queued sequential Pyroblasts
    for (let i = this.aureliaPyroQueue.length - 1; i >= 0; i--) {
      const q = this.aureliaPyroQueue[i];
      q.delay -= dt;
      if (q.delay <= 0) {
        this.aureliaPyroQueue.splice(i, 1);
        this.fireSinglePyroblast(q.dmg, q.blastR, q.leaveMolten, q.critDouble);
      }
    }

    // 0B. Process queued Inferno Nova double/triple waves
    for (let i = this.aureliaNovaQueue.length - 1; i >= 0; i--) {
      const q = this.aureliaNovaQueue[i];
      q.delay -= dt;
      if (q.delay <= 0) {
        this.aureliaNovaQueue.splice(i, 1);
        this.fireInfernoNovaPulse(q.dmg, q.lv, q.evolved);
      }
    }

    // ================= PILLAR 1: EXPLOSIVE FIREBALLS (5) =================

    // 1. Pyroblast (Starter — Every 1.5s, 1->4 sequential explosive white-hot bolts, 140px blast, 2 Burn stacks!)
    const pyroLv = this.run.skills.aurelia_pyroblast;
    if (pyroLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_pyroblast');
      this.cdAureliaPyroblast -= dt;
      if (this.cdAureliaPyroblast <= 0) {
        this.cdAureliaPyroblast = (evolved ? 1.05 : 1.5) * cdr;
        const count = evolved ? 5 : Math.min(4, pyroLv);
        const dmg = (evolved ? 46 : 20 + pyroLv * 6) * mult;
        const blastR = 140 * (1 + (pyroLv - 1) * 0.15) * aoe;
        const leaveMolten = pyroLv >= 2 || evolved;
        const critDouble = pyroLv >= 3 || evolved;

        this.fireSinglePyroblast(dmg, blastR, leaveMolten, critDouble);
        for (let k = 1; k < count; k++) {
          this.aureliaPyroQueue.push({
            delay: k * 0.14,
            dmg,
            blastR,
            leaveMolten,
            critDouble,
          });
        }
      }
    }

    // 2. Rolling Magma Orb (Every 2.2s: bounces 3->7 times growing +25% per bounce, pulls & splits into 3 mini-fireballs!)
    const magLv = this.run.skills.aurelia_magma;
    if (magLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_magma');
      this.cdAureliaMagma -= dt;
      if (this.cdAureliaMagma <= 0) {
        this.cdAureliaMagma = (evolved ? 1.55 : 2.2) * cdr;
        const near = this.enemyHash.queryRadius(px, py, 340).filter((e) => e.hp > 0);
        const target = near.length > 0 ? near[Math.floor(Math.random() * near.length)] : null;
        const ang = target ? Math.atan2(target.y - py, target.x - px) : this.run.player.heading;
        const bounces = evolved ? 8 : Math.min(7, 2 + magLv);
        this.run.projectiles.push({
          id: this.nextId++,
          x: px + Math.cos(ang) * 14,
          y: py + Math.sin(ang) * 14,
          vx: Math.cos(ang) * 230,
          vy: Math.sin(ang) * 230,
          r: 12,
          dmg: (evolved ? 44 : 20 + magLv * 5.5) * mult,
          color: 0xf97316,
          life: bounces * 0.44 + 0.35,
          homing: false,
          friendly: true,
          pierce: 99,
          magmaBouncesLeft: bounces,
          magmaBounceCd: 0.34,
          magmaBlastR: 62 * aoe,
          magmaPull: magLv >= 2 || evolved,
          magmaSplit: magLv >= 2 || evolved,
          isFireball: true,
          style: 'fireball',
          heading: ang,
        });
      }
    }

    // 3. Living Bomb (Every 1.8s: ignites 2 hosts for 2.5s; spreads to 3 adjacent on expiry/death + 8% Max HP blast!)
    const lbLv = this.run.skills.aurelia_living_bomb;
    if (lbLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_living_bomb');
      this.cdAureliaLivingBomb -= dt;
      if (this.cdAureliaLivingBomb <= 0) {
        const maxHosts = evolved ? 16 : Math.min(12, 4 + lbLv * 2);
        let currentHosts = this.run.enemies.filter((e) => e.hp > 0 && (e.livingBombSec ?? 0) > 0).length;
        const unmarked = this.enemyHash
          .queryRadius(px, py, 340)
          .filter((e) => e.hp > 0 && (e.livingBombSec ?? 0) <= 0)
          .sort((a, b) => b.hp - a.hp);
        if (unmarked.length > 0 && currentHosts < maxHosts) {
          this.cdAureliaLivingBomb = (evolved ? 1.2 : 1.8) * cdr;
          const casts = evolved ? 3 : 2;
          const bombDmg = (evolved ? 52 : 24 + lbLv * 6.5) * mult;
          for (let k = 0; k < Math.min(casts, unmarked.length) && currentHosts < maxHosts; k++) {
            const tgt = unmarked[k];
            tgt.livingBombSec = 2.5;
            tgt.livingBombDmg = bombDmg;
            this.applyAureliaBurn(tgt, 1, bombDmg * 0.25);
            this.events.emit({ type: 'burst', x: tgt.x, y: tgt.y, color: 0xe4503f, count: 6 });
            currentHosts += 1;
          }
        }
      }
    }

    // 4. Dragon's Breath (Every 2.4s: 90°->180° concussive cone, 0.6s stun, wipes bullets & instant Combustion on burning!)
    const brLv = this.run.skills.aurelia_breath;
    if (brLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_breath');
      this.cdAureliaBreath -= dt;
      if (this.cdAureliaBreath <= 0) {
        this.cdAureliaBreath = (evolved ? 1.65 : 2.4) * cdr;
        const rad = (evolved ? 215 : 148 + brLv * 12) * aoe;
        const halfArc = ((evolved ? 220 : Math.min(180, 90 + (brLv - 1) * 22.5)) * Math.PI) / 360;
        const heading = this.run.player.heading;
        const dmg = (evolved ? 54 : 24 + brLv * 7) * mult;

        this.addSpellFx('melee_arc', px, py, rad, 0xfb923c, 0.34, heading);
        if (brLv >= 2 || evolved) {
          this.clearEnemyBulletsInRadius(px, py, rad, 0xfb923c);
        }

        for (const en of this.enemyHash.queryRadius(px, py, rad + 18)) {
          if (en.hp <= 0) continue;
          const dx = en.x - px;
          const dy = en.y - py;
          const d = Math.hypot(dx, dy) || 1;
          if (d > rad + en.r) continue;
          let diff = Math.atan2(dy, dx) - heading;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) > halfArc) continue;

          const wasBurning = en.burnSec > 0;
          en.stunSec = Math.max(en.stunSec ?? 0, en.kind === 'boss' ? 0.25 : 0.6);
          if (en.kind !== 'boss') {
            en.kbVx = (dx / d) * 225;
            en.kbVy = (dy / d) * 225;
          }
          this.damageEnemy(en, dmg);
          if (en.hp > 0) {
            if (wasBurning && (brLv >= 2 || evolved)) {
              this.triggerCombustion(en, false);
            } else {
              this.applyAureliaBurn(en, 2, dmg * 0.3);
            }
          }
        }
      }
    }

    // 5. Volatile Fire-Wisps (Every 0.8s: conjures 1->2 orbiting sentient homing fireballs, max 4->10!)
    const wispLv = this.run.skills.aurelia_wisps;
    if (wispLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_wisps');
      this.cdAureliaWisps -= dt;
      if (this.cdAureliaWisps <= 0) {
        this.cdAureliaWisps = (evolved ? 0.55 : 0.8) * cdr;
        const maxWisps = this.getMaxSummonsForKind('fireWisp', evolved);
        const curWisps = this.run.summons.filter((s) => s.kind === 'fireWisp').length;
        const toSpawn = Math.min(maxWisps - curWisps, evolved ? 3 : wispLv >= 3 ? 2 : 1);
        for (let k = 0; k < toSpawn; k++) {
          const ang = this.run.runSec * 3 + k * 1.4;
          this.spawnSummon(
            'fireWisp',
            px + Math.cos(ang) * 52,
            py + Math.sin(ang) * 52,
            (evolved ? 38 : 16 + wispLv * 5) * mult,
            0xfde047,
            10,
            evolved,
            { wispState: 'orbit', orbitIdx: curWisps + k },
          );
        }
      }
    }

    // ================= PILLAR 2: METEORS & CELESTIAL BOMBARDMENT (4) =================

    // 6. Cataclysmic Meteor (Every 3.4s: 0.75s solar rune under densest pack -> 1..5 staggered meteors + stun + boiling lava!)
    const metLv = this.run.skills.aurelia_meteor;
    if (metLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_meteor');
      this.cdAureliaMeteor -= dt;
      if (this.cdAureliaMeteor <= 0) {
        const near = this.enemyHash.queryRadius(px, py, 360).filter((e) => e.hp > 0);
        if (near.length > 0) {
          this.cdAureliaMeteor = (evolved ? 2.35 : 3.4) * cdr;
          let bestEn = near[0];
          let bestClump = -1;
          for (let idx = 0; idx < Math.min(12, near.length); idx++) {
            const c = this.enemyHash.queryRadius(near[idx].x, near[idx].y, 95).length;
            if (c > bestClump) {
              bestClump = c;
              bestEn = near[idx];
            }
          }
          const drops = evolved ? 6 : metLv >= 5 ? 5 : metLv >= 3 ? 3 : 1;
          const rad = (evolved ? 142 : 98 + metLv * 8) * aoe;
          const dmg = (evolved ? 74 : 34 + metLv * 9.5) * mult;
          const moltenDur = metLv >= 2 || evolved ? 6.0 : 3.0;
          for (let k = 0; k < drops; k++) {
            const ox = k === 0 ? 0 : Math.cos(k * 2.1) * 56;
            const oy = k === 0 ? 0 : Math.sin(k * 2.1) * 56;
            const delay = 0.75 + k * 0.22;
            this.run.zones.push({
              id: this.nextId++,
              kind: 'meteorRune',
              x: bestEn.x + ox,
              y: bestEn.y + oy,
              r: rad,
              poly: [],
              life: delay,
              maxLife: delay,
              tickCd: 99,
              dmg,
              color: 0xfbbf24,
              moltenDur,
              meteorPull: metLv >= 2 || evolved,
            });
          }
        }
      }
    }

    // 7. Chaos Meteor Shower (Every 2.8s: 2->5 rolling meteors crushing lines, bowling mobs & leaving fire trails!)
    const shLv = this.run.skills.aurelia_shower;
    if (shLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_shower');
      this.cdAureliaShower -= dt;
      if (this.cdAureliaShower <= 0) {
        this.cdAureliaShower = (evolved ? 2.0 : 2.8) * cdr;
        const count = evolved ? 6 : Math.min(5, 1 + shLv);
        const rollDist = evolved ? 460 : 240 + (shLv - 1) * 50;
        const speed = 265;
        const dmg = (evolved ? 48 : 22 + shLv * 6) * mult;
        for (let k = 0; k < count; k++) {
          const dropAng = Math.random() * Math.PI * 2;
          const dropDist = 70 + Math.random() * 145;
          const sx = px + Math.cos(dropAng) * dropDist;
          const sy = py + Math.sin(dropAng) * dropDist;
          const rollAng = Math.random() * Math.PI * 2;
          this.addSpellFx('meteor_drop', sx, sy, 52 * aoe, 0xf59e0b, 0.36, rollAng);
          this.run.projectiles.push({
            id: this.nextId++,
            x: sx,
            y: sy,
            vx: Math.cos(rollAng) * speed,
            vy: Math.sin(rollAng) * speed,
            r: 18 * aoe,
            dmg,
            color: 0xf59e0b,
            life: rollDist / speed,
            homing: false,
            friendly: true,
            pierce: 99,
            rollingMeteor: true,
            meteorTrailCd: 0.16,
            knockbackForce: 230,
            burnStacksToApply: 2,
            style: 'mortarShell',
            heading: rollAng,
          });
        }
      }
    }

    // 8. Orbital Solar Beam (Every 4.0s: 1->3 tracking vertical sun-lasers for 2.0s -> molten glass scars, -30% armor & Supernova!)
    const beamLv = this.run.skills.aurelia_beam;
    if (beamLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_beam');
      this.cdAureliaBeam -= dt;
      if (this.cdAureliaBeam <= 0) {
        const near = this.enemyHash.queryRadius(px, py, 380).filter((e) => e.hp > 0);
        if (near.length > 0) {
          this.cdAureliaBeam = (evolved ? 2.8 : 4.0) * cdr;
          near.sort((a, b) => b.hp - a.hp);
          const count = evolved ? 4 : beamLv >= 3 ? 3 : 1;
          const dmg = (evolved ? 38 : 16 + beamLv * 5) * mult;
          for (let k = 0; k < count; k++) {
            const tgt = near[k % near.length];
            this.run.zones.push({
              id: this.nextId++,
              kind: 'solarBeam',
              x: tgt.x,
              y: tgt.y,
              r: (evolved ? 64 : 46 + beamLv * 4) * aoe,
              poly: [],
              life: 2.0,
              maxLife: 2.0,
              tickCd: 0.22,
              scarCd: 0.35,
              dmg,
              color: 0xfef08a,
              targetEnemyId: tgt.id,
            });
          }
        }
      }
    }

    // 9. Comet Barrage (Every 2.5s: diagonal blue-white comet streaking across screen; Lv.3+ X-pattern applying 5 Burn stacks!)
    const comLv = this.run.skills.aurelia_comet;
    if (comLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_comet');
      this.cdAureliaComet -= dt;
      if (this.cdAureliaComet <= 0) {
        this.cdAureliaComet = (evolved ? 1.7 : 2.5) * cdr;
        const base = this.run.player.heading;
        const angles = evolved || comLv >= 3 ? [base + 0.55, base - 0.55] : [base + 0.52];
        const centerX = px + Math.cos(base) * 115;
        const centerY = py + Math.sin(base) * 115;
        const halfSpan = 260 * aoe;
        const dmg = (evolved ? 62 : 28 + comLv * 7.5) * mult;
        const maxBurn = evolved || comLv >= 3 ? 5 : 3;

        for (const a of angles) {
          const sx = centerX - Math.cos(a) * halfSpan;
          const sy = centerY - Math.sin(a) * halfSpan;
          const ex = centerX + Math.cos(a) * halfSpan;
          const ey = centerY + Math.sin(a) * halfSpan;
          this.addSpellFx('rail_beam', sx, sy, 22, 0x38bdf8, 0.36, a, ex, ey);
          // Chain of sonic-fire shockwaves along the entire diagonal path!
          for (let step = 0; step <= 4; step++) {
            const frac = step / 4;
            const bx = sx + (ex - sx) * frac;
            const by = sy + (ey - sy) * frac;
            this.events.emit({ type: 'shockwave', x: bx, y: by, maxR: 72 * aoe, color: 0x38bdf8 });
          }
          for (const en of this.enemyHash.queryRadius(centerX, centerY, halfSpan + 40)) {
            if (en.hp <= 0) continue;
            if (pointToSegmentDist(en.x, en.y, sx, sy, ex, ey) <= en.r + 34 * aoe) {
              this.damageEnemy(en, dmg);
              if (en.hp > 0) this.applyAureliaBurn(en, maxBurn, dmg * 0.3);
            }
          }
        }
      }
    }

    // ================= PILLAR 3: PYROMANCY, FLAME WALLS & PHOENIX ARTS (4) =================

    // 10. Inferno Nova (Every 2.6s: expanding crimson ring across screen, Lv.2+ double-wave + heal + +20% speed!)
    const novLv = this.run.skills.aurelia_nova;
    if (novLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_nova');
      this.cdAureliaNova -= dt;
      if (this.cdAureliaNova <= 0) {
        this.cdAureliaNova = (evolved ? 1.85 : 2.6) * cdr;
        const dmg = (evolved ? 38 : 16 + novLv * 5) * mult;
        this.fireInfernoNovaPulse(dmg, novLv, evolved);
        if (novLv >= 2 || evolved) {
          this.aureliaNovaQueue.push({ delay: 0.3, dmg, lv: novLv, evolved });
        }
        if (evolved) {
          this.aureliaNovaQueue.push({ delay: 0.6, dmg, lv: novLv, evolved });
        }
      }
    }

    // 11. Wildfire Trail / Flame Wall (Moving leaves 3.5s->6s Wall of Fire turning crossing fireballs into split Blue Fire!)
    const wallLv = this.run.skills.aurelia_wall;
    if (wallLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_wall');
      const moved = Math.hypot(px - this.lastWallX, py - this.lastWallY);
      this.lastWallX = px;
      this.lastWallY = py;
      this.aureliaWallDistAccum += moved;
      if (this.aureliaWallDistAccum >= 32) {
        this.aureliaWallDistAccum = 0;
        const walls = this.run.zones.filter((z) => z.kind === 'flameWall');
        if (walls.length >= 16) {
          const idx = this.run.zones.findIndex((z) => z.kind === 'flameWall');
          if (idx >= 0) this.run.zones.splice(idx, 1);
        }
        const dur = evolved ? 7.5 : Math.min(6.0, 3.5 + (wallLv - 1) * 0.62);
        this.run.zones.push({
          id: this.nextId++,
          kind: 'flameWall',
          x: px,
          y: py,
          r: (evolved ? 48 : 30 + wallLv * 3.5) * aoe,
          poly: [],
          life: dur,
          maxLife: dur,
          tickCd: 0.3,
          dmg: (evolved ? 22 : 9 + wallLv * 3) * mult,
          color: 0xf97316,
        });
      }
    }

    // 12. Cinder Hydra (Every 4.5s: 3->5 headed fire Hydra spitting explosive firebolts & close-range flame beams!)
    const hydLv = this.run.skills.aurelia_hydra;
    if (hydLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_hydra');
      this.cdAureliaHydra -= dt;
      if (this.cdAureliaHydra <= 0) {
        this.cdAureliaHydra = (evolved ? 3.2 : 4.5) * cdr;
        const heads = evolved ? 6 : Math.min(5, 3 + Math.floor((hydLv - 1) / 2));
        this.spawnSummon(
          'hydra',
          px + (Math.random() - 0.5) * 32,
          py + (Math.random() - 0.5) * 32,
          (evolved ? 28 : 12 + hydLv * 4) * mult,
          0xfb923c,
          evolved ? 11 : 8.0,
          evolved,
          { heads },
        );
      }
    }

    // 13. Phoenix Ascension (Permanent Solar Corona every 0.5s; Heal-Feathers & Cheat-Death Rebirth handled in healAurelia & hurtPlayer!)
    const phLv = this.run.skills.aurelia_phoenix;
    if (phLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_phoenix');
      this.cdAureliaCorona -= dt;
      if (this.cdAureliaCorona <= 0) {
        this.cdAureliaCorona = 0.5;
        const rad = (evolved ? 175 : 105 + phLv * 14) * aoe;
        const dmg = (evolved ? 24 : 9 + phLv * 3.5) * mult;
        for (const en of this.enemyHash.queryRadius(px, py, rad)) {
          if (en.hp <= 0) continue;
          this.applyAureliaBurn(en, 1, dmg * 0.45);
          this.damageEnemy(en, dmg);
        }
      }
    }
  }

  // ===================== LOOP-SNAP FINISHERS =====================
  private checkLoopSnap(): void {
    const poly = detectRibbonLoop(this.run.ribbon, 10);
    if (!poly) return;

    const spirit = SPIRIT_REGISTRY[this.run.spiritId];
    const center = polygonCentroid(poly);
    const loopSkillLv =
      this.run.skills.kori_detonation +
      this.run.skills.mizu_nova +
      this.run.skills.volt_magnetar +
      this.run.skills.noctis_recall +
      this.run.skills.sylva_tectonic +
      this.run.skills.aurelia_meteor;
    const dailySnapMult = this.run.dailyChallenge?.mutatorId === 'hyper_ribbon' ? 1.4 : 1;
    const sakuraSnapMult = this.run.mapId === 'sakura_shrine' ? 1.15 : 1;
    const dashCut = this.run.dashActiveSec > 0;
    const dashCutMult = dashCut ? 1.45 : 1;
    const pactSnapMult = 1 + this.run.bloodPactStacks * 0.25;
    const snapDmg =
      (26 +
        this.save.upgrades.silkReach * 9 +
        this.run.skills.silkOverdrive * 8 +
        loopSkillLv * 12) *
      this.damageMultiplier() *
      dailySnapMult *
      sakuraSnapMult *
      dashCutMult *
      pactSnapMult;

    let hits = 0;
    for (const en of this.run.enemies) {
      if (en.hp > 0 && pointInPolygon(en.x, en.y, poly)) {
        hits += 1;
        this.damageEnemy(en, snapDmg);
      }
    }

    // Loop-Snapping interactive landmarks (Shrines & Crystals) & Event Fireflies!
    let interactiveHits = 0;
    for (let i = this.run.mapObjects.length - 1; i >= 0; i--) {
      const obj = this.run.mapObjects[i];
      if (!pointInPolygon(obj.x, obj.y, poly)) continue;
      if (obj.kind === 'shrine' && !obj.activated) {
        this.activateShrine(obj);
        interactiveHits += 1;
      } else if (obj.kind === 'blood_altar' && !obj.activated) {
        if (this.activateBloodAltar(obj)) interactiveHits += 1;
      } else if (obj.kind === 'greed_bell' && !obj.activated) {
        this.activateGreedBell(obj);
        interactiveHits += 1;
      } else if (obj.kind === 'crystal') {
        this.shatterCrystal(obj, i);
        interactiveHits += 1;
      }
    }

    if (this.run.activeEvent?.kind === 'firefly_migration') {
      const ev = this.run.activeEvent;
      for (let i = ev.fireflies.length - 1; i >= 0; i--) {
        const ff = ev.fireflies[i];
        if (pointInPolygon(ff.x, ff.y, poly)) {
          this.collectEventFirefly(ff, i);
          interactiveHits += 1;
        }
      }
    }

    for (const g of this.run.gems) {
      if (pointInPolygon(g.x, g.y, poly)) g.magnetized = true;
    }

    // Closing a Silk Loop slices and vaporizes any hostile enemy bullets trapped inside!
    const clearedBullets = this.clearEnemyBulletsInPolygon(poly, spirit.primaryColor);
    if (clearedBullets > 0) interactiveHits += 1;

    // Noctis Grand Summoner Passive: Encircling ANY of your summons Overcharges them (+100% fire rate)!
    if (this.run.spiritId === 'noctis') {
      for (const sm of this.run.summons) {
        if (pointInPolygon(sm.x, sm.y, poly)) {
          sm.overchargedSec = 6.0;
          interactiveHits += 1;
          this.events.emit({ type: 'shockwave', x: sm.x, y: sm.y, maxR: 54, color: 0xfde047 });
        }
      }
    }

    const totalSnapped = hits + interactiveHits;
    if (totalSnapped > 0) {
      this.save.totalSnaps += 1;
      this.run.flowCombo = Math.min(5, this.run.flowCombo + 1);
      this.run.flowTimerSec = 6.5;
      if (totalSnapped > this.run.bestSnap) this.run.bestSnap = totalSnapped;
      if (totalSnapped > this.save.bestSnap) this.save.bestSnap = totalSnapped;
      this.addUltimateCharge(Math.min(0.32, 0.08 + totalSnapped * 0.028));
      this.addFever(22 + totalSnapped * 4);
      // Huge greed loops (8+ targets) vacuum every XP/Essence gem across the arena!
      if (totalSnapped >= 8) {
        for (const g of this.run.gems) g.magnetized = true;
      }

      // Character-Unique Epic Loop-Snap Finishers!
      if (this.run.spiritId === 'kori') {
        const detLv = this.run.skills.kori_detonation;
        const evolved = this.run.evolvedSkills.includes('kori_detonation');
        this.detonateShadowMarks((22 + detLv * 8) * this.damageMultiplier());
        for (const g of this.run.gems) {
          if (Math.hypot(g.x - center.x, g.y - center.y) < center.radius + 190) g.magnetized = true;
        }
        const flares = evolved ? 10 : 4 + detLv * 2;
        for (let k = 0; k < flares; k++) {
          const ang = (Math.PI * 2 * k) / flares;
          this.run.projectiles.push({
            id: this.nextId++,
            x: center.x,
            y: center.y,
            vx: Math.cos(ang) * 340,
            vy: Math.sin(ang) * 340,
            r: 6,
            dmg: (12 + detLv * 4) * this.damageMultiplier(),
            color: 0xfde047,
            life: 2.0,
            homing: true,
            friendly: true,
            pierce: 0,
            appliesMark: true,
            style: 'kunai',
            heading: ang,
          });
        }
      } else if (this.run.spiritId === 'mizu') {
        const evolved = this.run.evolvedSkills.includes('mizu_nova');
        const novLv = this.run.skills.mizu_nova;
        const dur = evolved ? 4.2 : 2.5 + novLv * 0.35;
        this.addSpellFx('ice_shatter', center.x, center.y, center.radius + 55, 0x67e8f9, 0.45, 0);
        for (const en of this.enemyHash.queryRadius(center.x, center.y, center.radius + 55)) {
          if (en.hp <= 0) continue;
          const wasFrozen = this.isEnemyFrozenOrBrittle(en);
          this.freezeEnemy(en, 2.0);
          if (wasFrozen) this.triggerIceShatter(en, 6);
        }
        this.run.zones.push({
          id: this.nextId++,
          kind: 'vortex',
          x: center.x,
          y: center.y,
          r: Math.max(95, center.radius + 45 + novLv * 14) * this.aoeMult(),
          poly,
          life: dur,
          maxLife: dur,
          tickCd: 0.24,
          dmg: (12 + novLv * 5) * this.damageMultiplier(),
          color: spirit.primaryColor,
        });
        this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 6);
      } else if (this.run.spiritId === 'volt') {
        const evolved = this.run.evolvedSkills.includes('volt_magnetar');
        const magLv = this.run.skills.volt_magnetar;
        const dur = evolved ? 4.4 : 3.0 + magLv * 0.3;
        this.addSpellFx('emp_grid', center.x, center.y, center.radius + 50, 0x22d3ee, 0.48, 0);
        this.run.zones.push({
          id: this.nextId++,
          kind: 'thunderCage',
          x: center.x,
          y: center.y,
          r: Math.max(90, center.radius + 32) * this.aoeMult(),
          poly,
          life: dur,
          maxLife: dur,
          tickCd: evolved ? 0.16 : 0.25,
          dmg: (13 + magLv * 5) * this.damageMultiplier(),
          color: spirit.primaryColor,
        });
        this.strikeSkyBolt(center.x, center.y, (18 + magLv * 6) * this.damageMultiplier(), 0xe879f9);
      } else if (this.run.spiritId === 'noctis') {
        const evolved = this.run.evolvedSkills.includes('noctis_recall');
        const recLv = this.run.skills.noctis_recall;
        // Overcharge ALL Constructs + deploy a bonus Obsidian Ballista at loop center!
        for (const sm of this.run.summons) sm.overchargedSec = Math.max(sm.overchargedSec, 5.5);
        this.spawnSummon(
          'ballista',
          center.x,
          center.y,
          (20 + recLv * 5) * this.getNoctisConstructDmgMult(),
          0xfde047,
          evolved ? 14 : 10,
          evolved,
        );
        const count = evolved ? 14 : 6 + recLv * 2;
        for (let k = 0; k < count; k++) {
          const ang = (Math.PI * 2 * k) / count;
          this.run.projectiles.push({
            id: this.nextId++,
            x: center.x,
            y: center.y,
            vx: Math.cos(ang) * 340,
            vy: Math.sin(ang) * 340,
            r: 7,
            dmg: (13 + recLv * 4) * this.getNoctisConstructDmgMult(),
            color: 0xc4b5fd,
            life: 1.5,
            homing: false,
            friendly: true,
            pierce: 3,
            fromConstruct: true,
            style: 'bolt',
            heading: ang,
          });
        }
        if (evolved) this.run.timeSlowSec = Math.max(this.run.timeSlowSec, 1.4);
      } else if (this.run.spiritId === 'sylva') {
        const evolved = this.run.evolvedSkills.includes('sylva_tectonic');
        const tecLv = this.run.skills.sylva_tectonic;
        const slamR = Math.max(110, center.radius + 45 + tecLv * 12);
        this.run.furyGauge = Math.min(1, this.run.furyGauge + 0.45);
        this.triggerEarthSlam(
          center.x,
          center.y,
          slamR,
          (24 + tecLv * 8) * this.damageMultiplier(),
          0.75,
          2.5,
          0x34d399,
          { pullInward: true },
        );
        const dur = evolved ? 5.0 : 3.4 + tecLv * 0.35;
        this.run.zones.push({
          id: this.nextId++,
          kind: 'moltenCrater',
          x: center.x,
          y: center.y,
          r: Math.max(92, center.radius + 32) * this.aoeMult(),
          poly,
          life: dur,
          maxLife: dur,
          tickCd: 0.5,
          dmg: (12 + tecLv * 4) * this.damageMultiplier() + this.run.player.maxHp * 0.04,
          color: 0x34d399,
        });
        this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + Math.round(this.run.player.maxHp * 0.06));
        this.run.stoneShield = Math.min(this.run.player.maxHp, this.run.stoneShield + this.run.player.maxHp * 0.08);
      } else if (this.run.spiritId === 'aurelia') {
        const evolved = this.run.evolvedSkills.includes('aurelia_meteor');
        const metLv = this.run.skills.aurelia_meteor;
        const wallLv = this.run.skills.aurelia_wall;
        const meteors = evolved ? 4 : 1 + Math.ceil(metLv / 2);
        const loopR = (center.radius + 95) * this.aoeMult();
        this.addSpellFx('fire_blast', center.x, center.y, loopR, 0xfbbf24, 0.52, 0);
        // Wildfire Trail Loop Synergy: enclosing a loop erupts the entire interior in a colossal Pillar of Flame!
        if (wallLv > 0) {
          this.events.emit({ type: 'shockwave', x: center.x, y: center.y, maxR: loopR, color: 0x38bdf8 });
          for (const en of this.enemyHash.queryRadius(center.x, center.y, loopR)) {
            if (en.hp <= 0) continue;
            this.applyAureliaBurn(en, 3, (14 + wallLv * 4) * this.damageMultiplier());
            this.damageEnemy(en, (32 + wallLv * 10) * this.damageMultiplier());
          }
          this.spawnMoltenGround(center.x, center.y, Math.max(85, center.radius), 4.5, (14 + wallLv * 3) * this.damageMultiplier());
        }
        for (let k = 0; k < meteors; k++) {
          const a = (Math.PI * 2 * k) / meteors;
          const dist = k === 0 ? 0 : 48;
          const mx = center.x + Math.cos(a) * dist;
          const my = center.y + Math.sin(a) * dist;
          this.addSpellFx('meteor_drop', mx, my, 85 * this.aoeMult(), 0xfbbf24, 0.52, 0);
          for (const en of this.enemyHash.queryRadius(mx, my, 85 * this.aoeMult())) {
            this.applyAureliaBurn(en, 2, (12 + metLv * 3) * this.damageMultiplier());
            this.damageEnemy(en, (28 + metLv * 7) * this.damageMultiplier());
          }
        }
      }

      this.events.emit({
        type: 'loop_snap',
        x: center.x,
        y: center.y,
        poly,
        hits: totalSnapped,
        combo: this.run.flowCombo,
        color: dashCut ? 0xfde047 : spirit.primaryColor,
        finisher: dashCut ? 'Silk Sever' : spirit.loopFinisherName,
      });
    }

    this.run.loopPreview = null;
    this.run.ribbon = [{ x: this.run.player.x, y: this.run.player.y }];
  }

  private updateZones(dt: number): void {
    for (let i = this.run.zones.length - 1; i >= 0; i--) {
      const z = this.run.zones[i];
      z.life -= dt;
      z.tickCd -= dt;

      if (z.kind === 'meteorRune') {
        // Cataclysmic Meteor: briefly pulls edge enemies toward center right before impact!
        if (z.meteorPull && z.life < 0.28) {
          for (const en of this.enemyHash.queryRadius(z.x, z.y, z.r + 36)) {
            if (en.hp <= 0 || en.kind === 'boss') continue;
            const dx = z.x - en.x;
            const dy = z.y - en.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d > 14) {
              en.x += (dx / d) * 160 * dt;
              en.y += (dy / d) * 160 * dt;
            }
          }
        }
      } else if (z.kind === 'solarBeam') {
        // Orbital Solar Beam: tracks target enemy movement & scars Molten Glass along its path!
        if (z.targetEnemyId) {
          const tgt = this.run.enemies.find((e) => e.id === z.targetEnemyId && e.hp > 0);
          if (tgt) {
            z.x += (tgt.x - z.x) * Math.min(1, dt * 6.5);
            z.y += (tgt.y - z.y) * Math.min(1, dt * 6.5);
          }
        }
        z.scarCd = (z.scarCd ?? 0) - dt;
        if (z.scarCd <= 0) {
          z.scarCd = 0.42;
          this.spawnMoltenGround(z.x, z.y, z.r * 0.85, 3.0, z.dmg * 0.4);
        }
      } else if (z.kind === 'starfallBeacon' && z.targetEnemyId) {
        // Starfall Target-Painter tracks target enemy's movement before impact!
        const tgt = this.run.enemies.find((e) => e.id === z.targetEnemyId && e.hp > 0);
        if (tgt) {
          z.x += (tgt.x - z.x) * Math.min(1, dt * 8);
          z.y += (tgt.y - z.y) * Math.min(1, dt * 8);
        }
      } else if (z.kind === 'prismWall') {
        // Glacial Prism Wall physically blocks non-boss foes along its mirror facet & freezes touching foes (Lv.2+)!
        const x2 = z.x2 ?? z.x;
        const y2 = z.y2 ?? z.y;
        const mx = (z.x + x2) * 0.5;
        const my = (z.y + y2) * 0.5;
        const halfSpan = Math.hypot(x2 - z.x, y2 - z.y) * 0.5 + 32;
        const segDx = x2 - z.x;
        const segDy = y2 - z.y;
        const segLenSq = segDx * segDx + segDy * segDy || 1;
        for (const en of this.enemyHash.queryRadius(mx, my, halfSpan)) {
          if (en.hp <= 0 || en.kind === 'boss') continue;
          const t = Math.max(0, Math.min(1, ((en.x - z.x) * segDx + (en.y - z.y) * segDy) / segLenSq));
          const cx = z.x + t * segDx;
          const cy = z.y + t * segDy;
          const dx = en.x - cx;
          const dy = en.y - cy;
          const d = Math.hypot(dx, dy) || 1;
          const minD = en.r + 14;
          if (d < minD) {
            en.x = cx + (dx / d) * minD;
            en.y = cy + (dy / d) * minD;
            if (z.wallFreeze) {
              this.freezeEnemy(en, 1.8);
            }
          }
        }
      } else if (z.kind === 'rockWall') {
        // Sunder Fissure jagged rock walls physically block & funnel non-boss enemies!
        for (const en of this.enemyHash.queryRadius(z.x, z.y, z.r + 22)) {
          if (en.kind === 'boss' || en.hp <= 0) continue;
          const dx = en.x - z.x;
          const dy = en.y - z.y;
          const d = Math.hypot(dx, dy) || 1;
          const minD = z.r + en.r;
          if (d < minD) {
            en.x = z.x + (dx / d) * minD;
            en.y = z.y + (dy / d) * minD;
          }
        }
      } else if (z.kind === 'vortex' || z.kind === 'gravity') {
        const pullSpd = z.kind === 'gravity' ? 165 : 145;
        for (const en of this.enemyHash.queryRadius(z.x, z.y, z.r + 36)) {
          if (z.kind === 'vortex') en.soakedSec = 2.5;
          if (en.kind !== 'boss') {
            const dx = z.x - en.x;
            const dy = z.y - en.y;
            const d = Math.hypot(dx, dy) || 1;
            en.x += (dx / d) * pullSpd * dt;
            en.y += (dy / d) * pullSpd * dt;
          }
        }
      } else if (z.kind === 'fireVortex' || z.kind === 'blizzard') {
        // Roaming Solar Cyclone / Blizzard Tempest steers softly toward nearby flocks!
        const near = this.enemyHash.queryRadius(z.x, z.y, 240);
        if (near.length > 0) {
          const ang = Math.atan2(near[0].y - z.y, near[0].x - z.x);
          const spd = z.kind === 'blizzard' ? 88 : 135;
          z.vx = (z.vx ?? 0) + (Math.cos(ang) * spd - (z.vx ?? 0)) * Math.min(1, dt * 3);
          z.vy = (z.vy ?? 0) + (Math.sin(ang) * spd - (z.vy ?? 0)) * Math.min(1, dt * 3);
        }
        z.x += (z.vx ?? 0) * dt;
        z.y += (z.vy ?? 0) * dt;

        // Blizzard Tempest Lv.2+ pulls foes inward; Lv.3+ drops heavy shattering icicle boulders every 0.8s!
        if (z.kind === 'blizzard') {
          const blizLv = this.run.skills.mizu_blizzard;
          const blizEvo = this.run.evolvedSkills.includes('mizu_blizzard');
          if (blizLv >= 2 || blizEvo) {
            for (const en of this.enemyHash.queryRadius(z.x, z.y, z.r + 28)) {
              if (en.hp <= 0 || en.kind === 'boss') continue;
              const dx = z.x - en.x;
              const dy = z.y - en.y;
              const d = Math.hypot(dx, dy) || 1;
              if (d > 14) {
                en.x += (dx / d) * 95 * dt;
                en.y += (dy / d) * 95 * dt;
              }
            }
          }
          if (blizLv >= 3 || blizEvo) {
            z.boulderCd = (z.boulderCd ?? 0.8) - dt;
            if (z.boulderCd <= 0) {
              z.boulderCd = 0.8;
              const inside = this.enemyHash.queryRadius(z.x, z.y, z.r).filter((e) => e.hp > 0);
              const tgt = inside.length > 0 ? inside[Math.floor(Math.random() * inside.length)] : undefined;
              const bx = tgt ? tgt.x : z.x + (Math.random() - 0.5) * z.r * 0.7;
              const by = tgt ? tgt.y : z.y + (Math.random() - 0.5) * z.r * 0.7;
              const bR = 54 * this.aoeMult();
              this.addSpellFx('ice_shatter', bx, by, bR, 0x38bdf8, 0.36, Math.random());
              this.events.emit({ type: 'shockwave', x: bx, y: by, maxR: bR, color: 0x93c5fd });
              for (const en of this.enemyHash.queryRadius(bx, by, bR)) {
                if (en.hp <= 0) continue;
                const wasFrozen = this.isEnemyFrozenOrBrittle(en);
                this.freezeEnemy(en, 1.8);
                this.damageEnemy(en, z.dmg * 2.1);
                if (wasFrozen) this.triggerIceShatter(en, 6);
              }
            }
          }
        }
      } else if (z.kind === 'stormCloud') {
        // Volt Thunderhead Storm-Cloud: drifts toward densest nearby enemies, rains vertical bolts + shock patches & prism arcs!
        const near = this.enemyHash.queryRadius(z.x, z.y, 260).filter((e) => e.hp > 0);
        if (near.length > 0) {
          const ang = Math.atan2(near[0].y - z.y, near[0].x - z.x);
          z.vx = (z.vx ?? 0) + (Math.cos(ang) * 110 - (z.vx ?? 0)) * Math.min(1, dt * 3.5);
          z.vy = (z.vy ?? 0) + (Math.sin(ang) * 110 - (z.vy ?? 0)) * Math.min(1, dt * 3.5);
        }
        z.x += (z.vx ?? 0) * dt;
        z.y += (z.vy ?? 0) * dt;
        if (z.tickCd <= 0) {
          z.tickCd = z.scarCd ?? 0.35;
          const under = this.enemyHash.queryRadius(z.x, z.y, z.r).filter((e) => e.hp > 0);
          const tgt = under.length > 0 ? under[Math.floor(Math.random() * under.length)] : undefined;
          const bx = tgt ? tgt.x : z.x + (Math.random() - 0.5) * z.r * 0.7;
          const by = tgt ? tgt.y : z.y + (Math.random() - 0.5) * z.r * 0.7;
          this.run.skyBolts.push({ x: bx, y: by, color: 0xa78bfa, life: 0.75 });
          this.clearEnemyBulletsInRadius(bx, by, 54, 0xa78bfa);
          for (const en of this.enemyHash.queryRadius(bx, by, 52 * this.aoeMult())) {
            if (en.hp <= 0) continue;
            this.damageEnemy(en, z.dmg);
            this.applyStaticStack(en, z.dmg, 1);
          }
          if (this.run.zones.filter((zo) => zo.kind === 'shockPatch').length < 10) {
            this.run.zones.push({
              id: this.nextId++,
              kind: 'shockPatch',
              x: bx,
              y: by,
              r: 36 * this.aoeMult(),
              poly: [],
              life: 2.2,
              maxLife: 2.2,
              tickCd: 0.35,
              dmg: z.dmg * 0.32,
              color: 0x38bdf8,
            });
          }
          // Lv.3+: Automatically arcs lightning between Storm Cloud and nearby Laser Prisms!
          if (z.stormArcPrisms) {
            for (const pr of this.run.summons) {
              if (pr.kind === 'prism' && Math.hypot(pr.x - z.x, pr.y - z.y) <= 270) {
                this.run.arcs.push({ x1: z.x, y1: z.y, x2: pr.x, y2: pr.y, color: 0x67e8f9, life: 0.65, width: 3.0 });
                for (const en of this.enemyHash.queryRadius((z.x + pr.x) * 0.5, (z.y + pr.y) * 0.5, 160)) {
                  if (en.hp > 0 && pointToSegmentDist(en.x, en.y, z.x, z.y, pr.x, pr.y) <= en.r + 14) {
                    this.damageEnemy(en, z.dmg * 0.7);
                    this.applyStaticStack(en, z.dmg, 1);
                  }
                }
              }
            }
          }
        }
      } else if (z.kind === 'solarisMirror') {
        // Solaris Orbital Mirror: tracks highest-HP foe, channels vertical hyper-laser + 4 rotating ground beams!
        if (z.targetEnemyId) {
          const tgt = this.run.enemies.find((e) => e.id === z.targetEnemyId && e.hp > 0);
          if (tgt) {
            z.x += (tgt.x - z.x) * Math.min(1, dt * 7.5);
            z.y += (tgt.y - z.y) * Math.min(1, dt * 7.5);
          }
        }
        z.aimAngle = (z.aimAngle ?? 0) + dt * 2.1;
        if (z.tickCd <= 0) {
          z.tickCd = 0.25;
          const aoe = this.aoeMult();
          const overdriveW = this.run.overdriveSec > 0 ? 1.8 : 1.0;
          for (const en of this.enemyHash.queryRadius(z.x, z.y, z.r)) {
            if (en.hp <= 0) continue;
            if (z.mirrorStripArmor) en.armorShredSec = Math.max(en.armorShredSec ?? 0, 3.0);
            if (z.mirrorNovaKill) en.underMirrorSec = 1.0;
            this.damageEnemy(en, z.dmg);
            this.applyStaticStack(en, z.dmg, 1);
          }
          // 4 horizontal ground-sweeping beams refracted outward from the target's feet!
          const beamLen = 195 * aoe;
          for (let k = 0; k < 4; k++) {
            const ba = (z.aimAngle ?? 0) + (Math.PI * 2 * k) / 4;
            const ex = z.x + Math.cos(ba) * beamLen;
            const ey = z.y + Math.sin(ba) * beamLen;
            for (const en of this.enemyHash.queryRadius(z.x, z.y, beamLen + 16)) {
              if (en.hp > 0 && pointToSegmentDist(en.x, en.y, z.x, z.y, ex, ey) <= en.r + 11 * overdriveW) {
                if (z.mirrorStripArmor) en.armorShredSec = Math.max(en.armorShredSec ?? 0, 3.0);
                if (z.mirrorNovaKill) en.underMirrorSec = 1.0;
                this.damageEnemy(en, z.dmg * 0.65);
                this.applyStaticStack(en, z.dmg, 1);
              }
            }
          }
        }
      } else if (z.kind === 'magnetarPull') {
        // Magnetar Lance: yanks enemies within 200->320px tightly inward for 0.6s before mega-railgun blast!
        for (const en of this.enemyHash.queryRadius(z.x, z.y, z.r)) {
          if (en.hp <= 0) continue;
          if (z.magnetarCrit) en.magnetarPulledSec = Math.max(en.magnetarPulledSec ?? 0, 0.9);
          if (en.kind !== 'boss') {
            const dx = z.x - en.x;
            const dy = z.y - en.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d > 14) {
              en.x += (dx / d) * 265 * dt;
              en.y += (dy / d) * 265 * dt;
            }
          }
        }
      } else if (z.kind === 'railTelegraph') {
        // Hyper-Velocity Railgun 0.35s targeting sightline anchored to Volt!
        z.x = this.run.player.x;
        z.y = this.run.player.y;
        const ang = z.aimAngle ?? this.run.player.heading;
        const len = 560 * this.aoeMult();
        z.x2 = z.x + Math.cos(ang) * len;
        z.y2 = z.y + Math.sin(ang) * len;
      } else if (z.kind === 'ionTrail' || z.kind === 'blinkFence') {
        // Ionized Railgun Trail & Arc-Blink Surge high-voltage lightning fence!
        if (z.tickCd <= 0 && z.x2 !== undefined && z.y2 !== undefined) {
          z.tickCd = 0.25;
          const mx = (z.x + z.x2) * 0.5;
          const my = (z.y + z.y2) * 0.5;
          const halfLen = Math.hypot(z.x2 - z.x, z.y2 - z.y) * 0.5 + z.r + 18;
          for (const en of this.enemyHash.queryRadius(mx, my, halfLen)) {
            if (en.hp > 0 && pointToSegmentDist(en.x, en.y, z.x, z.y, z.x2, z.y2) <= en.r + z.r) {
              this.damageEnemy(en, z.dmg);
              this.applyStaticStack(en, z.dmg, 1);
            }
          }
        }
      }

      if (
        z.tickCd <= 0 &&
        z.kind !== 'rupture' &&
        z.kind !== 'rockWall' &&
        z.kind !== 'prismWall' &&
        z.kind !== 'frostPatch' &&
        z.kind !== 'crevasseTelegraph' &&
        z.kind !== 'stormCloud' &&
        z.kind !== 'solarisMirror' &&
        z.kind !== 'magnetarPull' &&
        z.kind !== 'railTelegraph' &&
        z.kind !== 'ionTrail' &&
        z.kind !== 'blinkFence' &&
        z.kind !== 'volcanicTelegraph' &&
        z.kind !== 'mortarTelegraph' &&
        z.kind !== 'starfallBeacon' &&
        z.kind !== 'meteorRune'
      ) {
        z.tickCd =
          z.kind === 'caltrops' || z.kind === 'moltenCrater'
            ? 0.5
            : z.kind === 'blizzard'
              ? 0.4
              : z.kind === 'iceShards' || z.kind === 'shockPatch' || z.kind === 'plasmaScar'
                ? 0.35
                : z.kind === 'solarBeam'
                  ? 0.2
                  : 0.26;
        // Defensive AoE zones dissolve enemy bullets!
        if (z.kind !== 'garden') {
          this.clearEnemyBulletsInRadius(z.x, z.y, z.r, z.color);
        }
        const affected = this.enemyHash.queryRadius(z.x, z.y, z.r);
        for (const en of affected) {
          if (z.kind === 'smoke') {
            // Smoke Bomb Veil blinds & heavily slows foes inside the cloud, stalling ranged casts!
            en.markSlowSec = Math.max(en.markSlowSec ?? 0, 1.2);
            en.shootCd = Math.max(en.shootCd, 1.0);
            if ((en.markSec ?? 0) <= 4.0) this.applyShadowMark(en, 5.0, 1);
            continue;
          }
          if (z.kind === 'solarBeam') {
            // Ramping vertical sun-laser ticks + 30% armor shred!
            const ramp = 1 + (1 - z.life / Math.max(0.1, z.maxLife)) * 0.85;
            en.armorShredSec = Math.max(en.armorShredSec ?? 0, 3.0);
            this.applyAureliaBurn(en, 1, z.dmg * 0.45);
            this.damageEnemy(en, z.dmg * ramp);
            continue;
          }
          if (z.kind === 'moltenGround') {
            en.onMoltenSec = Math.max(en.onMoltenSec ?? 0, 1.2);
            this.applyAureliaBurn(en, 1, z.dmg * 0.4);
            this.damageEnemy(en, z.dmg);
            continue;
          }
          if (z.kind === 'flameWall') {
            this.applyAureliaBurn(en, 1, z.dmg * 0.5);
            this.damageEnemy(en, z.dmg);
            continue;
          }
          if (z.kind === 'blizzard') {
            this.applyMizuChill(en, 1);
            if (Math.random() < 0.14) this.freezeEnemy(en, 2.0);
            this.damageEnemy(en, z.dmg);
            continue;
          }
          if (z.kind === 'iceShards') {
            this.applyMizuChill(en, 1);
            this.damageEnemy(en, z.dmg);
            continue;
          }
          if (z.kind === 'shockPatch') {
            this.damageEnemy(en, z.dmg);
            this.applyStaticStack(en, z.dmg, 1);
            continue;
          }
          if (z.kind === 'plasmaScar') {
            en.burnSec = Math.max(en.burnSec, 2.4);
            en.burnDps = Math.max(en.burnDps, z.dmg * 0.5);
            this.damageEnemy(en, z.dmg);
            this.applyStaticStack(en, z.dmg, 1);
            continue;
          }
          this.damageEnemy(en, z.dmg, { fromConstruct: z.fromConstruct });
          if (z.kind === 'moltenCrater' || z.kind === 'tarPuddle' || z.kind === 'scorchedEarth') {
            en.burnSec = Math.max(en.burnSec, 2.4);
            en.burnDps = Math.max(en.burnDps, z.dmg * 0.5);
          } else if (z.kind === 'radiationZone') {
            en.armorShredSec = Math.max(en.armorShredSec ?? 0, 2.0);
          } else if (z.kind === 'caltrops') {
            // Caltrop Scatter slows enemies by 40% & applies Shadow Marks!
            en.markSlowSec = Math.max(en.markSlowSec ?? 0, 1.1);
            if ((en.markSec ?? 0) <= 4.1) {
              this.applyShadowMark(en, 5.0, 1);
            }
          } else if (z.kind === 'fireVortex') {
            en.burnSec = 3.0;
            en.burnDps = Math.max(en.burnDps, z.dmg * 0.65);
          } else if (z.kind === 'thunderCage') {
            this.run.arcs.push({ x1: z.x, y1: z.y, x2: en.x, y2: en.y, color: z.color, life: 0.9 });
            if (Math.random() < 0.25) {
              this.run.skyBolts.push({ x: en.x, y: en.y, color: 0xe879f9, life: 0.85 });
            }
          }
        }
        // Sylva's Healing Garden restores HP whenever Sylva glides inside it!
        if (z.kind === 'garden' && Math.hypot(this.run.player.x - z.x, this.run.player.y - z.y) < z.r) {
          this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 2.5);
        }
      }

      if (z.life <= 0) {
        if (z.kind === 'railTelegraph') {
          // Hyper-Velocity Railgun fires 1->3 screen-piercing supersonic slugs refracting 3x through Prisms!
          this.run.zones.splice(i, 1);
          const ang = z.aimAngle ?? this.run.player.heading;
          const burst = z.railBurst ?? 1;
          this.fireVoltRailLine(this.run.player.x, this.run.player.y, ang, 580 * this.aoeMult(), z.dmg, {
            width: z.r,
            color: 0x38bdf8,
            leaveIonTrail: true,
            sonicBoom: z.railSonicBoom,
          });
          for (let b = 1; b < burst; b++) {
            this.voltRailBurstQueue.push({
              delay: b * 0.11,
              ang: ang + (b % 2 === 1 ? 0.035 : -0.035),
              dmg: z.dmg * 0.85,
              sonicBoom: Boolean(z.railSonicBoom),
              width: z.r,
            });
          }
          continue;
        }
        if (z.kind === 'magnetarPull') {
          // Magnetar Lance follow-up mega-railgun blast straight through the compressed cluster!
          this.run.zones.splice(i, 1);
          const ang = Math.atan2(z.y - this.run.player.y, z.x - this.run.player.x);
          this.fireVoltRailLine(this.run.player.x, this.run.player.y, ang, 560 * this.aoeMult(), z.dmg, {
            width: 22,
            color: 0xc084fc,
            guaranteedCrit: z.magnetarCrit,
            leaveIonTrail: true,
          });
          continue;
        }
        if (z.kind === 'prismWall') {
          // Glacial Prism Wall expiry: Lv.2+ shatters into 24 outward Ice Splinters!
          this.run.zones.splice(i, 1);
          const x2 = z.x2 ?? z.x;
          const y2 = z.y2 ?? z.y;
          const mx = (z.x + x2) * 0.5;
          const my = (z.y + y2) * 0.5;
          this.addSpellFx('ice_shatter', mx, my, 95 * this.aoeMult(), 0xe0f2fe, 0.44, 0);
          if (z.wallExplode) {
            this.events.emit({ type: 'shockwave', x: mx, y: my, maxR: 120 * this.aoeMult(), color: 0xbae6fd });
            const spd = 370 * this.getMizuProjSpeedMult();
            const count = Math.min(24, Math.max(0, 130 - this.run.projectiles.length));
            for (let k = 0; k < count; k++) {
              const a = (Math.PI * 2 * k) / Math.max(1, count);
              this.run.projectiles.push({
                id: this.nextId++,
                x: mx,
                y: my,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                r: 5.2,
                dmg: z.dmg,
                color: 0xe0f2fe,
                life: 0.68,
                homing: false,
                friendly: true,
                pierce: 1,
                isIceSplinter: true,
                refracted: true,
                chillStacksToApply: 1,
                style: 'icicle',
                heading: a,
              });
            }
          }
          continue;
        }
        if (z.kind === 'crevasseTelegraph') {
          // Hoarfrost Crevasse erupts along the straight ice path: freezes 2.2s & amplifies damage +40%!
          this.run.zones.splice(i, 1);
          const x2 = z.x2 ?? z.x;
          const y2 = z.y2 ?? z.y;
          const ang = Math.atan2(y2 - z.y, x2 - z.x);
          this.addSpellFx('rail_beam', z.x, z.y, 18, 0x5eead4, 0.36, ang, x2, y2);
          for (let s = 1; s <= 4; s++) {
            const f = s / 4;
            this.addSpellFx('ice_shatter', z.x + (x2 - z.x) * f, z.y + (y2 - z.y) * f, 44 * this.aoeMult(), 0x67e8f9, 0.38, ang);
          }
          const mx = (z.x + x2) * 0.5;
          const my = (z.y + y2) * 0.5;
          const halfLen = Math.hypot(x2 - z.x, y2 - z.y) * 0.5 + z.r + 24;
          for (const en of this.enemyHash.queryRadius(mx, my, halfLen)) {
            if (en.hp <= 0) continue;
            if (pointToSegmentDist(en.x, en.y, z.x, z.y, x2, y2) <= en.r + z.r) {
              en.crevasseVulnSec = Math.max(en.crevasseVulnSec ?? 0, 3.5);
              this.freezeEnemy(en, 2.2);
              this.damageEnemy(en, z.dmg);
            }
          }
          continue;
        }
        if (z.kind === 'meteorRune') {
          // Cataclysmic Meteor crashes down: massive AoE (+25% crit bonus on Molten Ground!), 0.8s stun & boiling lava pool!
          this.run.zones.splice(i, 1);
          this.addSpellFx('meteor_drop', z.x, z.y, z.r, 0xfbbf24, 0.52, 0);
          this.addSpellFx('fire_blast', z.x, z.y, z.r * 0.95, 0xf97316, 0.44, 0);
          this.events.emit({ type: 'shockwave', x: z.x, y: z.y, maxR: z.r * 1.15, color: 0xfbbf24 });
          for (const en of this.enemyHash.queryRadius(z.x, z.y, z.r + 12)) {
            if (en.hp <= 0) continue;
            const onMolten = (en.onMoltenSec ?? 0) > 0;
            en.stunSec = Math.max(en.stunSec ?? 0, en.kind === 'boss' ? 0.3 : 0.8);
            const meteorDmg = onMolten ? z.dmg * 1.25 : z.dmg;
            this.damageEnemy(en, meteorDmg, { critBonus: onMolten ? 0.35 : 0 });
            if (en.hp > 0) this.applyAureliaBurn(en, 3, z.dmg * 0.3);
          }
          this.spawnMoltenGround(z.x, z.y, z.r * 0.88, z.moltenDur ?? 3.0, z.dmg * 0.25);
          continue;
        }
        if (z.kind === 'solarBeam') {
          // Orbital Solar Beam collapses into a blinding Solar Flare Supernova explosion!
          this.run.zones.splice(i, 1);
          const supR = z.r * 2.1;
          this.addSpellFx('fire_blast', z.x, z.y, supR, 0xfef08a, 0.48, 0);
          this.events.emit({ type: 'shockwave', x: z.x, y: z.y, maxR: supR * 1.15, color: 0xfbbf24 });
          for (const en of this.enemyHash.queryRadius(z.x, z.y, supR + 12)) {
            if (en.hp <= 0) continue;
            en.armorShredSec = Math.max(en.armorShredSec ?? 0, 4.0);
            this.damageEnemy(en, z.dmg * 2.8);
            if (en.hp > 0) this.applyAureliaBurn(en, 3, z.dmg * 0.4);
          }
          continue;
        }
        if (z.kind === 'mortarTelegraph') {
          // Abyssal Siege Mortar shell lands: massive crater blast (2x dmg vs Gravity-slowed foes!) + 2s Scorched Earth!
          this.run.zones.splice(i, 1);
          const morEvo = this.run.evolvedSkills.includes('noctis_mortar');
          this.addSpellFx('earth_crater', z.x, z.y, z.r, 0xf59e0b, 0.48, 0);
          this.addSpellFx('fire_blast', z.x, z.y, z.r * 0.9, 0xfbbf24, 0.4, 0);
          this.events.emit({ type: 'shockwave', x: z.x, y: z.y, maxR: z.r, color: 0xf59e0b });
          for (const en of this.enemyHash.queryRadius(z.x, z.y, z.r + 12)) {
            if (en.hp <= 0) continue;
            const gravBonus = (en.gravitySlowSec ?? 0) > 0 ? (morEvo ? 2.5 : 2.0) : 1.0;
            if (en.kind !== 'boss') {
              en.stunSec = Math.max(en.stunSec ?? 0, 0.4);
              const dx = en.x - z.x;
              const dy = en.y - z.y;
              const d = Math.hypot(dx, dy) || 1;
              en.kbVx = (dx / d) * 165;
              en.kbVy = (dy / d) * 165;
            }
            this.damageEnemy(en, z.dmg * gravBonus, { fromConstruct: true });
          }
          if (this.run.zones.filter((zo) => zo.kind === 'scorchedEarth').length < 10) {
            this.run.zones.push({
              id: this.nextId++,
              kind: 'scorchedEarth',
              x: z.x,
              y: z.y,
              r: z.r * 0.8,
              poly: [],
              life: 2.0,
              maxLife: 2.0,
              tickCd: 0.35,
              dmg: z.dmg * 0.3,
              color: 0xf59e0b,
              fromConstruct: true,
            });
          }
          continue;
        }
        if (z.kind === 'starfallBeacon') {
          // Starfall Target-Painter colossal dark orbital rail-artillery beam from the sky!
          this.run.zones.splice(i, 1);
          const starLv = Math.max(1, this.run.skills.noctis_starfall);
          const starEvo = this.run.evolvedSkills.includes('noctis_starfall');
          this.run.skyBolts.push({ x: z.x, y: z.y, color: 0xe879f9, life: 1.0 });
          this.addSpellFx('rail_beam', z.x, z.y - 380, 22, 0xe879f9, 0.36, Math.PI / 2, z.x, z.y);
          this.addSpellFx('fire_blast', z.x, z.y, z.r, 0xc084fc, 0.46, 0);
          this.events.emit({ type: 'shockwave', x: z.x, y: z.y, maxR: z.r * 1.2, color: 0xe879f9 });
          for (const en of this.enemyHash.queryRadius(z.x, z.y, z.r + 12)) {
            if (en.hp <= 0) continue;
            const centerBonus = Math.hypot(en.x - z.x, en.y - z.y) < z.r * 0.45 ? 1.45 : 1.0;
            this.damageEnemy(en, z.dmg * centerBonus, { fromConstruct: true });
          }
          if ((starLv >= 2 || starEvo) && this.run.zones.filter((zo) => zo.kind === 'radiationZone').length < 8) {
            this.run.zones.push({
              id: this.nextId++,
              kind: 'radiationZone',
              x: z.x,
              y: z.y,
              r: z.r * 0.9,
              poly: [],
              life: 3.5,
              maxLife: 3.5,
              tickCd: 0.35,
              dmg: z.dmg * 0.25,
              color: 0xc084fc,
              fromConstruct: true,
            });
          }
          // Sequential tracking orbital beams (Lv.3+: 3 beams!)
          if ((z.remainingWaves ?? 1) > 1) {
            const nextTgt =
              this.run.enemies.find((e) => e.id === z.targetEnemyId && e.hp > 0) ??
              this.enemyHash.queryRadius(z.x, z.y, 260).find((e) => e.hp > 0);
            const nx = nextTgt ? nextTgt.x : z.x + (Math.random() - 0.5) * 45;
            const ny = nextTgt ? nextTgt.y : z.y + (Math.random() - 0.5) * 45;
            this.run.zones.push({
              id: this.nextId++,
              kind: 'starfallBeacon',
              x: nx,
              y: ny,
              r: z.r,
              poly: [],
              life: 0.48,
              maxLife: 0.48,
              tickCd: 99,
              dmg: z.dmg * 0.9,
              color: 0xe879f9,
              targetEnemyId: nextTgt?.id,
              remainingWaves: (z.remainingWaves ?? 1) - 1,
              fromConstruct: true,
            });
          }
          continue;
        }
        if (z.kind === 'volcanicTelegraph') {
          // Volcanic Upheaval magma pillar erupts upward, applying Burn & chaining to adjacent foe on kill!
          this.run.zones.splice(i, 1);
          this.addSpellFx('fire_blast', z.x, z.y, z.r * 1.1, 0xef4444, 0.42, 0);
          const res = this.triggerEarthSlam(z.x, z.y, z.r, z.dmg, 0.25, 0, 0xf97316, {
            burnSec: 3.0,
            burnDps: z.dmg * 0.4,
          });
          if (res.kills > 0 && z.canChain) {
            const adj = this.enemyHash
              .queryRadius(z.x, z.y, 175)
              .find((e) => e.hp > 0);
            if (adj) {
              this.run.zones.push({
                id: this.nextId++,
                kind: 'volcanicTelegraph',
                x: adj.x,
                y: adj.y,
                r: z.r * 1.05,
                poly: [],
                life: 0.35,
                maxLife: 0.35,
                tickCd: 99,
                dmg: z.dmg * 1.15,
                color: 0xf97316,
                canChain: false,
              });
            }
          }
          continue;
        }
        if (z.kind === 'gravity') {
          // Nebula Well final cosmic supernova implosion!
          this.events.emit({ type: 'shockwave', x: z.x, y: z.y, maxR: z.r * 1.45, color: 0xc4b5fd });
          this.events.emit({ type: 'burst', x: z.x, y: z.y, color: 0xfde047, count: 16 });
          for (const en of this.enemyHash.queryRadius(z.x, z.y, z.r * 1.25)) {
            this.damageEnemy(en, z.dmg * 2.4);
          }
        }
        this.run.zones.splice(i, 1);
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.run.projectiles.length - 1; i >= 0; i--) {
      const p = this.run.projectiles[i];
      p.life -= dt;

      if (p.spiralAxe && p.maxLife) {
        // Twin-Axe Maelstrom: spirals outward in wide loops around Sylva before snapping back into hand!
        const prevFrac = (p.spiralTime ?? 0) / p.maxLife;
        p.spiralTime = (p.spiralTime ?? 0) + dt;
        const frac = Math.min(1, p.spiralTime / p.maxLife);
        if (prevFrac < 0.5 && frac >= 0.5) {
          p.lastHitId = undefined; // Slice every enemy a second time on the return snap!
        }
        const maxOrbitR = 185 * this.aoeMult();
        const orbitR = Math.sin(Math.PI * frac) * maxOrbitR;
        const ang = (p.spiralOriginAngle ?? 0) + p.spiralTime * 6.2;
        p.x = this.run.player.x + Math.cos(ang) * orbitR;
        p.y = this.run.player.y + Math.sin(ang) * orbitR;
        p.heading += dt * 19;
        p.vx = 0;
        p.vy = 0;
      } else if (p.yoyoPhase) {
        // Spiral Return / Yo-Yo Kunai: flies outward -> pauses briefly -> snaps swiftly back to player!
        p.yoyoTimer = (p.yoyoTimer ?? 0) - dt;
        if (p.yoyoPhase === 'out') {
          p.vx *= Math.pow(0.24, dt);
          p.vy *= Math.pow(0.24, dt);
          if (p.yoyoTimer <= 0) {
            p.yoyoPhase = 'pause';
            p.yoyoTimer = 0.2;
            p.vx = 0;
            p.vy = 0;
            p.lastHitId = undefined;
          }
        } else if (p.yoyoPhase === 'pause') {
          if (p.yoyoTimer <= 0) {
            p.yoyoPhase = 'return';
          }
        } else {
          const toPlayer = Math.atan2(this.run.player.y - p.y, this.run.player.x - p.x);
          p.vx = Math.cos(toPlayer) * 460;
          p.vy = Math.sin(toPlayer) * 460;
          if (Math.hypot(this.run.player.x - p.x, this.run.player.y - p.y) < 22) {
            p.life = 0;
          }
        }
        p.heading += dt * 16;
      } else if (p.boomerang && p.maxLife) {
        // Boomerang Chakram: flies outward first half, whips swiftly back to player second half!
        const frac = p.life / p.maxLife;
        if (frac < 0.52) {
          const toPlayer = Math.atan2(this.run.player.y - p.y, this.run.player.x - p.x);
          p.vx += (Math.cos(toPlayer) * 420 - p.vx) * Math.min(1, dt * 6.5);
          p.vy += (Math.sin(toPlayer) * 420 - p.vy) * Math.min(1, dt * 6.5);
          if (Math.hypot(this.run.player.x - p.x, this.run.player.y - p.y) < 20 && frac < 0.38) {
            p.life = 0;
          }
        } else {
          p.vx *= Math.pow(0.28, dt);
          p.vy *= Math.pow(0.28, dt);
        }
        p.heading += dt * 14;
      } else if (p.friendly && p.homing && this.run.enemies.length > 0) {
        const near = this.enemyHash.queryRadius(p.x, p.y, 340);
        let target: EnemyEntity | undefined;
        if (p.targetMarkedOnly) {
          target =
            near.find((e) => e.hp > 0 && (e.markSec ?? 0) > 0) ??
            this.run.enemies.find((e) => e.hp > 0 && (e.markSec ?? 0) > 0);
        } else {
          target = near.length > 0 ? near[0] : this.run.enemies[0];
        }
        if (target) {
          const ang = Math.atan2(target.y - p.y, target.x - p.x);
          p.vx += Math.cos(ang) * 680 * dt;
          p.vy += Math.sin(ang) * 680 * dt;
          const spd = Math.hypot(p.vx, p.vy);
          const capSpd = p.targetMarkedOnly ? 390 : 315;
          if (spd > capSpd) {
            p.vx = (p.vx / spd) * capSpd;
            p.vy = (p.vy / spd) * capSpd;
          }
          p.heading = Math.atan2(p.vy, p.vx);
        }
      }

      // Winter's Embrace Lv.2+: slows hostile enemy projectiles passing through Mizu's freezing aura by 45% (60% evolved)!
      let projMoveScale = 1;
      if (!p.friendly && this.run.spiritId === 'mizu') {
        const embLv = this.run.skills.mizu_embrace;
        const embEvo = this.run.evolvedSkills.includes('mizu_embrace');
        if (embLv >= 2 || embEvo) {
          const embR = (embEvo ? 360 : Math.min(320, 180 + (embLv - 1) * 35)) * this.aoeMult();
          if (Math.hypot(p.x - this.run.player.x, p.y - this.run.player.y) <= embR) {
            projMoveScale = embEvo ? 0.4 : 0.55;
          }
        }
      }

      // Volt Spark Surge: erratic ground-crawler directional zigs!
      if (p.isVoltSpark) {
        p.voltErraticTimer = (p.voltErraticTimer ?? 0.25) - dt;
        if (p.voltErraticTimer <= 0) {
          p.voltErraticTimer = 0.22 + Math.random() * 0.22;
          const spd = Math.hypot(p.vx, p.vy) || 300;
          const nextAng = p.heading + (Math.random() - 0.5) * 1.45;
          p.vx = Math.cos(nextAng) * spd;
          p.vy = Math.sin(nextAng) * spd;
          p.heading = nextAng;
        }
      }

      p.x += p.vx * dt * projMoveScale;
      p.y += p.vy * dt * projMoveScale;

      // Volt Prismatic Refraction for Projectiles: Spark Surge duplicates 2x & Gauss Needles ricochet homing off Laser Prisms!
      if (p.friendly && (p.isVoltSpark || p.isGaussNeedle) && !p.refracted) {
        for (const s of this.run.summons) {
          if (s.kind !== 'prism') continue;
          if (Math.hypot(p.x - s.x, p.y - s.y) <= s.r + p.r + 16) {
            p.refracted = true;
            p.dmg *= 1.25;
            if (p.isVoltSpark && this.run.projectiles.length < 126) {
              p.pierce = 99;
              p.color = 0xfde047;
              const spd = Math.hypot(p.vx, p.vy) || 320;
              const a1 = p.heading + 0.35;
              const a2 = p.heading - 0.35;
              p.vx = Math.cos(a1) * spd;
              p.vy = Math.sin(a1) * spd;
              p.heading = a1;
              this.run.projectiles.push({
                ...p,
                id: this.nextId++,
                vx: Math.cos(a2) * spd,
                vy: Math.sin(a2) * spd,
                heading: a2,
                pierce: 99,
                refracted: true,
                color: 0xfde047,
              });
              this.events.emit({ type: 'burst', x: s.x, y: s.y, color: 0xfde047, count: 6 });
            } else if (p.isGaussNeedle) {
              p.homing = true;
              p.color = 0x67e8f9;
              const near = this.enemyHash.queryRadius(s.x, s.y, 380).filter((e) => e.hp > 0);
              if (near.length > 0) {
                const na = Math.atan2(near[0].y - p.y, near[0].x - p.x);
                const spd = Math.hypot(p.vx, p.vy) || 490;
                p.vx = Math.cos(na) * spd;
                p.vy = Math.sin(na) * spd;
                p.heading = na;
              }
              this.events.emit({ type: 'burst', x: s.x, y: s.y, color: 0x67e8f9, count: 5 });
            }
            break;
          }
        }
      }

      // Glacial Prism Wall 3x Refraction Synergy: Mizu's Glacial Lances & Ice Splinters passing through split 3x!
      if (p.friendly && p.canRefract && !p.refracted && this.run.projectiles.length < 122) {
        for (const z of this.run.zones) {
          if (z.kind !== 'prismWall') continue;
          const x2 = z.x2 ?? z.x;
          const y2 = z.y2 ?? z.y;
          if (pointToSegmentDist(p.x, p.y, z.x, z.y, x2, y2) <= p.r + 16) {
            p.refracted = true;
            const spd = Math.hypot(p.vx, p.vy) || 360;
            for (const off of [-0.24, 0.24]) {
              const a = p.heading + off;
              this.run.projectiles.push({
                ...p,
                id: this.nextId++,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                heading: a,
                refracted: true,
                color: 0xe0f2fe,
              });
            }
            this.events.emit({ type: 'burst', x: p.x, y: p.y, color: 0xe0f2fe, count: 6 });
            break;
          }
        }
      }

      // Wildfire Trail / Flame Wall Blue-Fire Synergy: Aurelia's fireballs crossing her Flame Wall gain +35% dmg & split into 2!
      if (p.friendly && p.isFireball && !p.blueFire && this.run.projectiles.length < 118) {
        for (const z of this.run.zones) {
          if (z.kind === 'flameWall' && Math.hypot(p.x - z.x, p.y - z.y) <= z.r + p.r + 4) {
            p.blueFire = true;
            p.dmg *= 1.35;
            p.color = 0x38bdf8;
            const spd = Math.hypot(p.vx, p.vy) || 300;
            const a1 = p.heading + 0.22;
            const a2 = p.heading - 0.22;
            p.vx = Math.cos(a1) * spd;
            p.vy = Math.sin(a1) * spd;
            p.heading = a1;
            this.run.projectiles.push({
              ...p,
              id: this.nextId++,
              vx: Math.cos(a2) * spd,
              vy: Math.sin(a2) * spd,
              heading: a2,
              blueFire: true,
              color: 0x38bdf8,
            });
            this.events.emit({ type: 'burst', x: p.x, y: p.y, color: 0x38bdf8, count: 6 });
            break;
          }
        }
      }

      // Rolling Magma Orb: bounces 3->7 times growing +25% larger per bounce, pulling foes & splitting on final bounce!
      if (p.magmaBouncesLeft && p.magmaBouncesLeft > 0) {
        p.magmaBounceCd = (p.magmaBounceCd ?? 0.34) - dt;
        if (p.magmaBounceCd <= 0) {
          p.magmaBouncesLeft -= 1;
          p.magmaBounceCd = 0.36;
          const bR = (p.magmaBlastR ?? 64) * this.getAureliaFireballBlastMult();
          this.addSpellFx('fire_blast', p.x, p.y, bR, p.blueFire ? 0x38bdf8 : 0xf97316, 0.36, 0);
          this.events.emit({ type: 'shockwave', x: p.x, y: p.y, maxR: bR, color: p.blueFire ? 0x38bdf8 : 0xfbbf24 });
          for (const en of this.enemyHash.queryRadius(p.x, p.y, bR + 14)) {
            if (en.hp <= 0) continue;
            if (p.magmaPull && en.kind !== 'boss') {
              const dx = p.x - en.x;
              const dy = p.y - en.y;
              const d = Math.hypot(dx, dy) || 1;
              if (d > 14) {
                en.x += (dx / d) * 28;
                en.y += (dy / d) * 28;
              }
            }
            this.applyAureliaBurn(en, 2, p.dmg * 0.3);
            this.damageEnemy(en, p.dmg);
          }
          p.magmaBlastR = (p.magmaBlastR ?? 64) * 1.25; // +25% larger on every successive bounce!
          if (p.magmaBouncesLeft === 0) {
            if (p.magmaSplit && this.run.projectiles.length < 110) {
              const splits = this.run.evolvedSkills.includes('aurelia_magma') ? 5 : 3;
              for (let k = 0; k < splits; k++) {
                const sa = p.heading + (Math.PI * 2 * k) / splits;
                this.run.projectiles.push({
                  id: this.nextId++,
                  x: p.x,
                  y: p.y,
                  vx: Math.cos(sa) * 320,
                  vy: Math.sin(sa) * 320,
                  r: 7,
                  dmg: p.dmg * 0.65,
                  color: p.blueFire ? 0x38bdf8 : 0xfb923c,
                  life: 0.7,
                  homing: false,
                  friendly: true,
                  pierce: 0,
                  explodeR: 54 * this.aoeMult() * this.getAureliaFireballBlastMult(),
                  burnStacksToApply: 1,
                  isFireball: true,
                  blueFire: p.blueFire,
                  style: 'fireball',
                  heading: sa,
                });
              }
            }
            p.life = 0;
          }
        }
      }

      // Chaos Meteor Shower: rolling meteors lay blazing Molten Ground trails as they crush lines!
      if (p.rollingMeteor) {
        p.meteorTrailCd = (p.meteorTrailCd ?? 0.16) - dt;
        if (p.meteorTrailCd <= 0) {
          p.meteorTrailCd = 0.24;
          this.spawnMoltenGround(p.x, p.y, 44 * this.aoeMult(), 3.0, p.dmg * 0.3);
        }
      }

      // Ricochet Kunai bounces off viewport boundaries around the player & gains +10% dmg per bounce!
      if (p.screenBounce && p.bounces && p.bounces > 0) {
        const halfW = 225;
        const halfH = 385;
        let bouncedEdge = false;
        if (p.x < this.run.player.x - halfW && p.vx < 0) {
          p.vx = Math.abs(p.vx);
          bouncedEdge = true;
        } else if (p.x > this.run.player.x + halfW && p.vx > 0) {
          p.vx = -Math.abs(p.vx);
          bouncedEdge = true;
        }
        if (p.y < this.run.player.y - halfH && p.vy < 0) {
          p.vy = Math.abs(p.vy);
          bouncedEdge = true;
        } else if (p.y > this.run.player.y + halfH && p.vy > 0) {
          p.vy = -Math.abs(p.vy);
          bouncedEdge = true;
        }
        if (bouncedEdge) {
          p.bounces -= 1;
          p.lastHitId = undefined;
          p.dmg *= 1 + (p.bounceDmgStep ?? 0.1);
          p.heading = Math.atan2(p.vy, p.vx);
          this.events.emit({ type: 'burst', x: p.x, y: p.y, color: 0x38bdf8, count: 4 });
        }
      }

      // Special: Volt's Ball Lightning Singularity zaps every foe within 150px/0.25s, pulls light mobs & explodes into 8 sparks!
      if (p.style === 'plasma') {
        const zapR = 150 * this.aoeMult();
        if (p.plasmaPull) {
          for (const en of this.enemyHash.queryRadius(p.x, p.y, zapR)) {
            if (en.hp <= 0 || en.kind === 'boss' || en.kind === 'beetle') continue;
            const dx = p.x - en.x;
            const dy = p.y - en.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d > 16) {
              en.x += (dx / d) * 85 * dt;
              en.y += (dy / d) * 85 * dt;
            }
          }
        }
        p.zapCd = (p.zapCd ?? 0) - dt;
        if (p.zapCd <= 0) {
          p.zapCd = 0.25;
          const zapped = this.enemyHash.queryRadius(p.x, p.y, zapR);
          for (const en of zapped) {
            if (en.hp <= 0) continue;
            this.run.arcs.push({ x1: p.x, y1: p.y, x2: en.x, y2: en.y, color: 0x7dd3fc, life: 0.7 });
            this.damageEnemy(en, p.dmg);
            this.applyStaticStack(en, p.dmg, 1);
          }
        }
        if (p.life <= 0) {
          const px0 = p.x;
          const py0 = p.y;
          const pDmg = p.dmg;
          const explodeSparks = p.plasmaExplodeSparks;
          this.run.projectiles.splice(i, 1);
          if (explodeSparks) {
            const sparksCount = this.run.evolvedSkills.includes('volt_plasma') ? 12 : 8;
            const toSpawn = Math.min(sparksCount, Math.max(0, 128 - this.run.projectiles.length));
            this.events.emit({ type: 'shockwave', x: px0, y: py0, maxR: 88, color: 0x7dd3fc });
            for (let k = 0; k < toSpawn; k++) {
              const a = (Math.PI * 2 * k) / Math.max(1, toSpawn);
              this.run.projectiles.push({
                id: this.nextId++,
                x: px0,
                y: py0,
                vx: Math.cos(a) * 320,
                vy: Math.sin(a) * 320,
                r: 5,
                dmg: pDmg * 0.9,
                color: 0x38bdf8,
                life: 1.6,
                homing: false,
                friendly: true,
                pierce: 1,
                bounces: 2,
                screenBounce: true,
                isVoltSpark: true,
                canRefract: true,
                voltErraticTimer: 0.25,
                style: 'bolt',
                heading: a,
              });
            }
          }
        }
        continue;
      }

      // Special: Mizu's Frozen Orb continuously sprays 360° spirals of piercing ice bolts & detonates in a freezing nova!
      if (p.frozenOrb) {
        p.heading += dt * 4.5;
        p.orbSprayCd = (p.orbSprayCd ?? 0.12) - dt;
        if (p.orbSprayCd <= 0) {
          p.orbSprayCd = 0.12;
          p.orbSprayAng = (p.orbSprayAng ?? 0) + 0.58;
          const spd = 345 * this.getMizuProjSpeedMult();
          for (const off of [0, Math.PI]) {
            if (this.run.projectiles.length >= 126) break;
            const sa = p.orbSprayAng + off;
            this.run.projectiles.push({
              id: this.nextId++,
              x: p.x,
              y: p.y,
              vx: Math.cos(sa) * spd,
              vy: Math.sin(sa) * spd,
              r: 5,
              dmg: p.dmg * 0.72,
              color: 0xbae6fd,
              life: 0.62,
              homing: false,
              friendly: true,
              pierce: 1,
              canRefract: true,
              chillStacksToApply: 1,
              style: 'icicle',
              heading: sa,
            });
          }
        }
        if (p.life <= 0) {
          const ox = p.x;
          const oy = p.y;
          const oDmg = p.dmg;
          const shatterEnd = p.orbShatterEnd;
          this.run.projectiles.splice(i, 1);
          const novaR = 135 * this.aoeMult();
          this.run.novaRings.push({ x: ox, y: oy, r: 16, maxR: novaR, color: 0x38bdf8, alpha: 1 });
          this.addSpellFx('ice_shatter', ox, oy, novaR * 0.85, 0x67e8f9, 0.42, 0);
          for (const en of this.enemyHash.queryRadius(ox, oy, novaR)) {
            if (en.hp <= 0) continue;
            const wasFrozen = this.isEnemyFrozenOrBrittle(en);
            this.freezeEnemy(en, 2.0);
            this.damageEnemy(en, oDmg * 1.9);
            if (shatterEnd && (wasFrozen || this.isEnemyFrozenOrBrittle(en))) {
              this.triggerIceShatter(en, 6);
            }
          }
        }
        continue;
      }

      let remove = p.life <= 0;
      if (p.friendly) {
        // Friendly skill projectiles intercept and vaporize colliding hostile enemy bullets!
        for (let bi = this.run.projectiles.length - 1; bi >= 0; bi--) {
          if (bi === i) continue;
          const other = this.run.projectiles[bi];
          if (other.friendly) continue;
          if (Math.hypot(p.x - other.x, p.y - other.y) <= p.r + other.r + 6) {
            this.events.emit({ type: 'burst', x: other.x, y: other.y, color: 0xfef08a, count: 3 });
            this.run.projectiles.splice(bi, 1);
            if (bi < i) i -= 1;
          }
        }
        const hits = this.enemyHash.queryRadius(p.x, p.y, p.r + 22);
        for (const en of hits) {
          if (en.id === p.lastHitId) continue;
          if (en.hp > 0 && Math.hypot(p.x - en.x, p.y - en.y) < en.r + p.r + 3) {
            let hitDmg = p.dmg;
            // Guillotine Crescent: +50% (+75% evolved) damage per Shadow Mark stack & detonates instantly!
            const wasGuillotineMarked = Boolean(p.guillotineBonus && (en.markSec ?? 0) > 0);
            if (wasGuillotineMarked) {
              const stacks = Math.max(1, en.markStacks ?? 1);
              const perStack = this.run.evolvedSkills.includes('kori_guillotine') ? 0.75 : 0.5;
              hitDmg *= 1 + stacks * perStack;
            }
            const wasFrozenBeforeHit = this.isEnemyFrozenOrBrittle(en);
            const isLanceShatterCrit = Boolean(p.shatterFrozen && wasFrozenBeforeHit);
            this.damageEnemy(en, hitDmg, {
              critBonus: isLanceShatterCrit ? 1 : p.critBonus,
              minCritMult: isLanceShatterCrit ? (this.run.evolvedSkills.includes('mizu_lance') ? 3.5 : 3.0) : undefined,
              ignoreDetonate: wasGuillotineMarked,
              fromConstruct: p.fromConstruct,
            });
            p.lastHitId = en.id;

            // Glacial Refraction: each Ice Splinter hit grants +1 stack of Rime Focus (up to 50)!
            if (p.isIceSplinter && this.run.spiritId === 'mizu') {
              this.run.rimeFocus = Math.min(50, this.run.rimeFocus + 1);
              this.rimeFocusIdleSec = 0;
            }
            // Volt Spark Surge & Gauss Coil-Barrage Static Charge + +2% Move Speed stacks (up to +30%)!
            if (p.isVoltSpark || p.isGaussNeedle) {
              this.applyStaticStack(en, hitDmg, 1);
            }
            if (
              p.isGaussNeedle &&
              this.run.spiritId === 'volt' &&
              (this.run.skills.volt_gauss >= 3 || this.run.evolvedSkills.includes('volt_gauss'))
            ) {
              const cap = this.run.evolvedSkills.includes('volt_gauss') ? 20 : 15;
              this.run.gaussSpeedStacks = Math.min(cap, this.run.gaussSpeedStacks + 1);
              this.run.gaussSpeedSec = 3.5;
            }
            // Glacial Lance: hitting a Frozen/Brittle enemy triggers an immediate Shatter burst even if target survives!
            if (isLanceShatterCrit && en.hp > 0) {
              this.triggerIceShatter(en, 6);
            }
            // Glacial Lance Lv.3+: splits off 2 mini Ice Splinters on hit!
            if (p.splitMiniSplinters && this.run.projectiles.length < 122) {
              const spd = 340 * this.getMizuProjSpeedMult();
              for (const off of [-0.55, 0.55]) {
                const sa = p.heading + off;
                this.run.projectiles.push({
                  id: this.nextId++,
                  x: en.x,
                  y: en.y,
                  vx: Math.cos(sa) * spd,
                  vy: Math.sin(sa) * spd,
                  r: 4.5,
                  dmg: p.dmg * 0.45,
                  color: 0xbae6fd,
                  life: 0.48,
                  homing: false,
                  friendly: true,
                  pierce: 1,
                  lastHitId: en.id,
                  isIceSplinter: true,
                  canRefract: true,
                  chillStacksToApply: 1,
                  style: 'icicle',
                  heading: sa,
                });
              }
            }
            // Chill & Deep Freeze stacks (Rime-Shard Volley Lv.3+ instantly freezes targets at 2+ Chill stacks!)
            if (p.chillStacksToApply && p.chillStacksToApply > 0 && en.hp > 0) {
              if (p.freezeAtTwoChill && (en.chillStacks ?? 0) >= 2) {
                this.freezeEnemy(en, 2.0);
              } else {
                this.applyMizuChill(en, p.chillStacksToApply);
              }
            }

            // Noctis construct projectile riders: stalling knockback, armor shred & elite/boss blasts!
            if (p.knockbackForce && p.knockbackForce > 0 && en.kind !== 'boss') {
              const spd = Math.hypot(p.vx, p.vy) || 1;
              en.kbVx = (p.vx / spd) * p.knockbackForce;
              en.kbVy = (p.vy / spd) * p.knockbackForce;
            }
            if (p.shredArmor) {
              en.armorShredSec = Math.max(en.armorShredSec ?? 0, 4.0);
            }
            if (
              p.explodeElite &&
              (en.kind === 'boss' || en.kind === 'beetle' || en.kind === 'sun_golem' || en.kind === 'bramble')
            ) {
              const expR = 76 * this.aoeMult();
              this.addSpellFx('fire_blast', en.x, en.y, expR, 0xfde047, 0.34, 0);
              for (const nearEn of this.enemyHash.queryRadius(en.x, en.y, expR)) {
                if (nearEn.id !== en.id && nearEn.hp > 0) {
                  this.damageEnemy(nearEn, hitDmg * 0.7, { fromConstruct: p.fromConstruct });
                }
              }
            }

            if (wasGuillotineMarked) {
              en.markSec = 0;
              en.markStacks = 0;
              en.markHits = 0;
              this.triggerShadowMarkPayoff(en, en.hp <= 0);
            }

            // Spiral Return Yo-Yo Kunai: pull small foes inward on return & Mark any enemy pierced twice!
            if (p.yoyoPhase) {
              if (p.yoyoHitIds) {
                if (p.yoyoHitIds.includes(en.id)) {
                  this.applyShadowMark(en, 5.0, 1);
                } else {
                  p.yoyoHitIds.push(en.id);
                }
              }
              if (p.yoyoPhase === 'return' && p.yoyoPull && en.kind !== 'boss') {
                const pa = Math.atan2(this.run.player.y - en.y, this.run.player.x - en.x);
                en.kbVx += Math.cos(pa) * 90;
                en.kbVy += Math.sin(pa) * 90;
              }
            } else if (p.appliesMark) {
              this.applyShadowMark(en, 5.0, 1);
            }

            // Twin-Axe Maelstrom & Bloodthirster's Rend: shred 20% armor & inflict Deep Bleed!
            if (p.spiralShredArmor) {
              en.armorShredSec = Math.max(en.armorShredSec ?? 0, 4.0);
            }
            if (p.spiralBleed) {
              en.bleedSec = Math.max(en.bleedSec ?? 0, 3.0);
              en.bleedDps = Math.max(en.bleedDps ?? 0, Math.max(8, p.dmg * 0.35));
            }

            // Homing Needle Swarm: extend Mark duration & split into 2 mini-kunai on impact!
            if (p.extendMarkSec && (en.markSec ?? 0) > 0) {
              en.markSec = (en.markSec ?? 0) + p.extendMarkSec;
            }
            if (p.splitOnHit && this.run.projectiles.length < 105) {
              for (const off of [-0.45, 0.45]) {
                const sa = p.heading + off;
                this.run.projectiles.push({
                  id: this.nextId++,
                  x: en.x,
                  y: en.y,
                  vx: Math.cos(sa) * 340,
                  vy: Math.sin(sa) * 340,
                  r: 4,
                  dmg: p.dmg * 0.55,
                  color: 0xf9a8d4,
                  life: 0.75,
                  homing: true,
                  targetMarkedOnly: true,
                  friendly: true,
                  pierce: 0,
                  lastHitId: en.id,
                  style: 'kunai',
                  heading: sa,
                });
              }
            }

            if (p.explodeR && p.explodeR > 0) {
              // Explosive Pyroblast Fireball / Celestial Mortar Shell!
              this.addSpellFx(
                p.style === 'mortarShell' ? 'earth_crater' : 'fire_blast',
                p.x,
                p.y,
                p.explodeR,
                p.color,
                0.42,
                0,
              );
              this.events.emit({ type: 'burst', x: p.x, y: p.y, color: p.blueFire ? 0x38bdf8 : 0xfde047, count: 12 });
              for (const nearEn of this.enemyHash.queryRadius(p.x, p.y, p.explodeR)) {
                if (nearEn.id !== en.id) this.damageEnemy(nearEn, p.dmg * 0.78);
                if (p.burnStacksToApply && p.burnStacksToApply > 0) {
                  this.applyAureliaBurn(nearEn, p.burnStacksToApply, p.dmg * 0.28);
                } else if (p.style === 'fireball') {
                  nearEn.burnSec = 3.0;
                  nearEn.burnDps = Math.max(nearEn.burnDps, 6 * this.damageMultiplier());
                }
              }
              if (p.leaveMoltenGround) {
                this.spawnMoltenGround(p.x, p.y, p.explodeR * 0.62, 3.0, p.dmg * 0.28);
              }
              // Pyroblast Lv.3+: critical hits trigger an immediate secondary explosion!
              if (p.critDoubleBlast && Math.random() < 0.32 + this.run.skills.reaperCrit * 0.12) {
                this.addSpellFx('fire_blast', p.x, p.y, p.explodeR * 0.9, 0xfef08a, 0.34, 0);
                for (const nearEn of this.enemyHash.queryRadius(p.x, p.y, p.explodeR * 0.9)) {
                  if (nearEn.hp > 0) this.damageEnemy(nearEn, p.dmg * 0.65);
                }
              }
            } else if (p.burnStacksToApply && p.burnStacksToApply > 0) {
              this.applyAureliaBurn(en, p.burnStacksToApply, p.dmg * 0.28);
            }
            if (p.frostShatter || p.style === 'icicle') {
              en.soakedSec = 4.2;
              this.addSpellFx('ice_shatter', en.x, en.y, 44 * this.aoeMult(), 0x67e8f9, 0.32, p.heading);
            } else if (p.style === 'foxfire' || p.style === 'ember' || p.style === 'fireball' || (p.style === 'chakram' && this.run.spiritId === 'aurelia')) {
              en.burnSec = 2.6;
              en.burnDps = Math.max(6 * this.damageMultiplier(), en.burnDps);
            } else if (p.style === 'pearl' || (p.style === 'needle' && this.run.spiritId === 'mizu')) {
              en.soakedSec = 3.5;
            } else if (p.style === 'butterfly') {
              this.events.emit({ type: 'burst', x: en.x, y: en.y, color: 0xf472b6, count: 6 });
            }
            if (p.bounces && p.bounces > 0) {
              // Ricochet Kunai / Hailstone Needle / Celestial Pearl Pinball Ricochet!
              p.bounces -= 1;
              if (p.bounceDmgStep) p.dmg *= 1 + p.bounceDmgStep;
              this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: 44, color: p.color });
              this.events.emit({ type: 'burst', x: en.x, y: en.y, color: p.isIceSplinter ? 0xbae6fd : 0xfde68a, count: 6 });
              const nextTargets = this.enemyHash
                .queryRadius(p.x, p.y, 280)
                .filter((cand) => cand.hp > 0 && cand.id !== en.id);
              if (p.isIceSplinter) {
                // Hailstone Stream prioritizes Chilled / Frozen targets!
                nextTargets.sort((a, b) => {
                  const ac = (a.chillStacks ?? 0) + (this.isEnemyFrozenOrBrittle(a) ? 4 : 0);
                  const bc = (b.chillStacks ?? 0) + (this.isEnemyFrozenOrBrittle(b) ? 4 : 0);
                  return bc - ac;
                });
              } else if (p.screenBounce) {
                // Ricochet Kunai prioritizes Marked targets first!
                nextTargets.sort((a, b) => {
                  const am = (a.markSec ?? 0) > 0 ? 1 : 0;
                  const bm = (b.markSec ?? 0) > 0 ? 1 : 0;
                  return bm - am;
                });
              }
              if (nextTargets.length > 0) {
                const nt = nextTargets[0];
                const na = Math.atan2(nt.y - p.y, nt.x - p.x);
                const spd = Math.hypot(p.vx, p.vy) || 370;
                p.vx = Math.cos(na) * spd;
                p.vy = Math.sin(na) * spd;
                p.heading = na;
              } else if (!p.screenBounce) {
                remove = true;
              }
              break;
            } else if (p.infinitePierceFrozen && wasFrozenBeforeHit) {
              // Glacial Lance Lv.2+ pierces infinitely through Frozen/Brittle foes!
            } else if (p.pierce > 0) {
              p.pierce -= 1;
            } else {
              remove = true;
              break;
            }
          }
        }
        // Friendly projectiles can shatter Resonance Crystals!
        if (!remove) {
          for (let ci = this.run.mapObjects.length - 1; ci >= 0; ci--) {
            const obj = this.run.mapObjects[ci];
            if (obj.kind !== 'crystal') continue;
            if (Math.hypot(p.x - obj.x, p.y - obj.y) < obj.r + p.r + 3) {
              obj.hp -= p.dmg;
              obj.hitFlash = 1;
              if (obj.hp <= 0) {
                this.shatterCrystal(obj, ci);
              }
              if (p.pierce > 0) {
                p.pierce -= 1;
              } else {
                remove = true;
                break;
              }
            }
          }
        }
      } else {
        // Biome Pillars & Glacial Prism Walls block hostile enemy projectiles for tactical cover!
        for (const obj of this.run.mapObjects) {
          if (obj.kind === 'pillar' && Math.hypot(p.x - obj.x, p.y - obj.y) < obj.r + p.r) {
            this.events.emit({ type: 'burst', x: p.x, y: p.y, color: obj.color, count: 4 });
            remove = true;
            break;
          }
        }
        if (!remove) {
          for (const z of this.run.zones) {
            if (z.kind !== 'prismWall') continue;
            if (pointToSegmentDist(p.x, p.y, z.x, z.y, z.x2 ?? z.x, z.y2 ?? z.y) <= p.r + 15) {
              this.events.emit({ type: 'burst', x: p.x, y: p.y, color: 0xe0f2fe, count: 4 });
              remove = true;
              break;
            }
          }
        }
        // Volt Faraday Cage Shield Lv.2+: reflects incoming hostile bullets back as chaining lightning bolts!
        if (
          !remove &&
          this.run.spiritId === 'volt' &&
          this.run.faradayReady &&
          (this.run.skills.volt_faraday >= 2 || this.run.evolvedSkills.includes('volt_faraday')) &&
          Math.hypot(p.x - this.run.player.x, p.y - this.run.player.y) < p.r + this.run.player.r + 24
        ) {
          this.events.emit({ type: 'burst', x: p.x, y: p.y, color: 0x22d3ee, count: 6 });
          this.fireVoltChainBolt(
            4,
            false,
            false,
            (22 + this.run.skills.volt_faraday * 6) * this.damageMultiplier(),
            p.x,
            p.y,
          );
          remove = true;
        }
        if (
          !remove &&
          this.run.player.invulnSec <= 0 &&
          Math.hypot(p.x - this.run.player.x, p.y - this.run.player.y) < p.r + this.run.player.r
        ) {
          this.hurtPlayer(p.dmg);
          remove = true;
        }
      }

      if (remove) this.run.projectiles.splice(i, 1);
    }
  }

  /** Continuous time-based difficulty curve: calmer, readable opening that escalates steadily into fierce late-game */
  private getTimeDifficulty(): {
    hpMult: number;
    spdMult: number;
    dmgMult: number;
    cdMult: number;
    projSpdMult: number;
  } {
    const mins = this.run.runSec / 60;
    const asc = this.run.ascensionLevel;
    return {
      hpMult: (0.95 + mins * 0.92 + mins * mins * 0.36) * (1 + asc * 0.3),
      spdMult: Math.min(1.82, 0.78 + mins * 0.24) * (1 + asc * 0.06),
      dmgMult: (0.9 + mins * 0.32) * (1 + asc * 0.12),
      cdMult: Math.max(0.62, 1.12 - mins * 0.14),
      projSpdMult: Math.min(1.52, 0.8 + mins * 0.16),
    };
  }

  private spawnFlock(kind: EnemyKind, count: number): void {
    const baseAngle = Math.random() * Math.PI * 2;
    const dist = 310 + Math.random() * 60;
    const anchorX = this.run.player.x + Math.cos(baseAngle) * dist;
    const anchorY = this.run.player.y + Math.sin(baseAngle) * dist;
    const perpX = -Math.sin(baseAngle);
    const perpY = Math.cos(baseAngle);
    const diff = this.getTimeDifficulty();

    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * 26;
      const back = Math.abs(i - (count - 1) / 2) * 14;
      const x = anchorX + perpX * offset + Math.cos(baseAngle) * back;
      const y = anchorY + perpY * offset + Math.sin(baseAngle) * back;
      this.pushEnemy(kind, x, y, diff.hpMult, diff.spdMult);
    }
  }

  private pushEnemy(
    kind: EnemyKind,
    x: number,
    y: number,
    hpScale: number,
    spdScale = 1,
    isFinalBoss = false,
  ): void {
    const base = {
      id: this.nextId++,
      kind,
      animPhase: Math.random() * Math.PI * 2,
      kbVx: 0,
      kbVy: 0,
      aiState: 'approach' as const,
      aiTimer: 1.1 + Math.random() * 1.1,
      x,
      y,
      vx: 0,
      vy: 0,
      rot: 0,
      hitFlash: 0,
      soakedSec: 0,
      burnSec: 0,
      burnDps: 0,
      shootCd: 0,
    };

    const totalScale = hpScale;
    const spdMult = spdScale;

    if (kind === 'boss') {
      const variants: BossVariant[] = ['serpent', 'boar', 'mantis'];
      const names: Record<BossVariant, string> = {
        serpent: 'Masked Serpent',
        boar: 'Eclipse Boar',
        mantis: 'Void Mantis',
      };
      const colors: Record<BossVariant, number> = {
        serpent: 0xf43f5e,
        boar: 0xf97316,
        mantis: 0xe879f9,
      };
      const variant = variants[this.bossCount % variants.length];
      this.bossCount += 1;
      const biome = getMapDefinition(this.run.mapId);
      const bossName = isFinalBoss ? `${biome.name} Guardian` : names[variant];
      const hp = Math.round(240 * totalScale);
      this.run.enemies.push({
        ...base,
        bossVariant: variant,
        bossName,
        bossPhase: 1,
        isFinalBoss,
        bossTail: variant === 'serpent' ? Array.from({ length: 12 }, () => ({ x, y })) : undefined,
        chargePhase: variant === 'boar' ? 'idle' : undefined,
        chargeTimer: variant === 'boar' ? 1.8 : undefined,
        r: isFinalBoss ? 34 : variant === 'boar' ? 30 : 26,
        hp,
        maxHp: hp,
        speed: (variant === 'mantis' ? 76 : variant === 'serpent' ? 68 : 56) * spdMult,
        color: isFinalBoss ? 0xfde047 : colors[variant],
        xpValue: 0,
        shootCd: 1.4,
      });
      this.events.emit({ type: 'boss_spawn', name: bossName });
    } else if (kind === 'thief') {
      // Golden Silk Thief: fast fleeing treasure spirit dropping Essence coins for 14s!
      const hp = Math.round(42 * totalScale);
      this.run.enemies.push({
        ...base,
        r: 15,
        hp,
        maxHp: hp,
        speed: 145,
        color: 0xfde047,
        xpValue: 25,
        aiTimer: 14,
        dropCd: 0.45,
      });
    } else if (kind === 'beetle') {
      const hp = Math.round(38 * totalScale);
      this.run.enemies.push({ ...base, r: 17, hp, maxHp: hp, speed: 58 * spdMult, color: 0xa855f7, xpValue: 15 });
    } else if (kind === 'splitter') {
      const hp = Math.round(25 * totalScale);
      this.run.enemies.push({ ...base, r: 15, hp, maxHp: hp, speed: 64 * spdMult, color: 0x2dd4bf, xpValue: 11 });
    } else if (kind === 'caster') {
      const hp = Math.round(22 * totalScale);
      this.run.enemies.push({
        ...base,
        r: 14,
        hp,
        maxHp: hp,
        speed: 68 * spdMult,
        color: 0xfb923c,
        xpValue: 13,
        aiTimer: 1.1 + Math.random() * 0.7,
      });
    } else if (kind === 'mite') {
      const hp = Math.round(6 * totalScale);
      this.run.enemies.push({ ...base, r: 7.5, hp, maxHp: hp, speed: 110 * spdMult, color: 0x5eead4, xpValue: 3 });
    } else if (kind === 'bramble') {
      const hp = Math.round(32 * totalScale);
      this.run.enemies.push({
        ...base,
        r: 16,
        hp,
        maxHp: hp,
        speed: 72 * spdMult,
        color: 0x34d399,
        xpValue: 14,
        aiTimer: 1.1 + Math.random() * 0.7,
      });
    } else if (kind === 'pulsar') {
      const hp = Math.round(27 * totalScale);
      this.run.enemies.push({
        ...base,
        r: 15,
        hp,
        maxHp: hp,
        speed: 68 * spdMult,
        color: 0xa78bfa,
        xpValue: 15,
        aiTimer: 1.2 + Math.random() * 0.7,
      });
    } else if (kind === 'nautilus') {
      const hp = Math.round(28 * totalScale);
      this.run.enemies.push({
        ...base,
        r: 15.5,
        hp,
        maxHp: hp,
        speed: 82 * spdMult,
        color: 0x2dd4bf,
        xpValue: 14,
        aiTimer: 1.3 + Math.random() * 0.7,
      });
    } else if (kind === 'oni_mask') {
      const hp = Math.round(24 * totalScale);
      this.run.enemies.push({
        ...base,
        r: 14,
        hp,
        maxHp: hp,
        speed: 80 * spdMult,
        color: 0xf472b6,
        xpValue: 15,
        aiTimer: 1.3 + Math.random() * 0.7,
      });
    } else if (kind === 'sun_golem') {
      const hp = Math.round(40 * totalScale);
      this.run.enemies.push({
        ...base,
        r: 17.5,
        hp,
        maxHp: hp,
        speed: 62 * spdMult,
        color: 0xfbbf24,
        xpValue: 16,
        aiTimer: 1.5 + Math.random() * 0.7,
      });
    } else if (kind === 'crow') {
      const hp = Math.round(13 * totalScale);
      this.run.enemies.push({
        ...base,
        r: 11.5,
        hp,
        maxHp: hp,
        speed: 102 * spdMult,
        color: 0xfb7185,
        xpValue: 9,
        aiTimer: 0.9 + Math.random() * 0.6,
      });
    } else {
      const biome = getMapDefinition(this.run.mapId);
      const hp = Math.round(9 * totalScale);
      this.run.enemies.push({ ...base, r: 12, hp, maxHp: hp, speed: 76 * spdMult, color: biome.enemyTint, xpValue: 6 });
    }
  }

  private updateWaveSpawning(dt: number): void {
    this.spawnCd -= dt;
    const swarmFest = this.run.dailyChallenge?.mutatorId === 'swarm_fest';
    const sec = this.run.runSec;
    const mins = sec / 60;
    // Calm, readable arena early (24 foes) ramping smoothly into dense late-game swarms (135 foes)
    const cap = Math.min(135, Math.round((swarmFest ? 40 : 24) + sec * 0.38));
    const bonusCount = Math.floor(sec / 65);

    if (this.spawnCd <= 0 && this.run.enemies.length < cap) {
      const greedMult = this.run.greedFrenzySec > 0 ? 0.52 : 1;
      this.spawnCd = Math.max(0.28, ((swarmFest ? 1.15 : 1.65) - sec * 0.0052) * greedMult);
      const biome = getMapDefinition(this.run.mapId);
      const roster = biome.biomeRoster;

      const spawnPack = () => {
        const r = Math.random();
        if (sec < 30) {
          // Stage 1 (0:00-0:30): Clean, structured wisps + occasional biome scout
          if (r < 0.2) {
            this.spawnFlock(biome.signatureEnemy, 1);
          } else {
            this.spawnFlock('moth', swarmFest ? 5 : 4);
          }
        } else if (sec < 65) {
          // Stage 2 (0:30-1:05): Diving Crows & biome scouts join cleanly
          if (r < 0.24) {
            this.spawnFlock(biome.signatureEnemy, 2);
          } else if (r < 0.52) {
            this.spawnFlock('crow', swarmFest ? 4 : 3);
          } else {
            this.spawnFlock('moth', swarmFest ? 6 : 5);
          }
        } else {
          // Stage 3 (1:05+): Full tactical roster with armored Beetles, Splitters & Casters
          if (r < 0.24) {
            this.spawnFlock(biome.signatureEnemy, (swarmFest ? 3 : 2) + Math.min(3, bonusCount));
          } else if (r < 0.42) {
            this.spawnFlock(roster[2] ?? 'beetle', (swarmFest ? 3 : 2) + Math.min(2, bonusCount));
          } else if (r < 0.58) {
            this.spawnFlock(roster[3] ?? 'splitter', (swarmFest ? 3 : 2) + Math.min(2, bonusCount));
          } else if (r < 0.78) {
            this.spawnFlock('crow', (swarmFest ? 4 : 3) + Math.min(4, bonusCount));
          } else {
            this.spawnFlock('moth', (swarmFest ? 7 : 5) + Math.min(5, bonusCount));
          }
        }
      };

      spawnPack();
      // Escalating multi-flank pincer pressure after 1:25
      if (sec > 85 && Math.random() < Math.min(0.58, 0.14 + (mins - 1.2) * 0.11)) {
        spawnPack();
      }
    }

    // Rare choreographed Wave Setpieces (Encirclement Ring -> Cavalry Stampede -> Golden Silk Thief)
    this.setpieceCd -= dt;
    if (this.setpieceCd <= 0 && this.run.enemies.length < cap + 16) {
      this.setpieceCd = Math.max(46, 62 - mins * 2.4);
      this.triggerSetpiece();
    }

    // Periodic coordinated Wave Surges ramping in mid-to-late game
    this.surgeCd -= dt;
    if (this.surgeCd <= 0 && this.run.enemies.length < cap + 14) {
      this.surgeCd = Math.max(28, 52 - mins * 3.5);
      const biome = getMapDefinition(this.run.mapId);
      const roster = biome.biomeRoster;
      this.spawnFlock('crow', 3 + Math.min(4, bonusCount));
      this.spawnFlock(biome.signatureEnemy, 2 + Math.min(2, bonusCount));
      if (sec >= 70) {
        this.spawnFlock(roster[2] ?? 'beetle', 2 + Math.min(2, bonusCount));
      }
    }

    // Structured Boss encounters (drops a physical Relic Chest you pick up for an upgrade!)
    this.bossCd -= dt;
    if (this.bossCd <= 0) {
      this.bossCd =
        this.run.dailyChallenge?.mutatorId === 'boss_rush'
          ? Math.max(24, 34 - mins * 1.5)
          : Math.max(48, 68 - mins * 3.2);
      this.spawnFlock('boss', 1);
    }
  }

  private updateEnemies(dt: number): void {
    const diff = this.getTimeDifficulty();
    const rushMult = Math.min(1.4, diff.spdMult);
    for (let i = this.run.enemies.length - 1; i >= 0; i--) {
      const en = this.run.enemies[i];
      if (en.hp <= 0) {
        this.run.enemies.splice(i, 1);
        continue;
      }

      en.hitFlash = Math.max(0, en.hitFlash - dt * 7);
      if (en.soakedSec > 0) {
        en.soakedSec = Math.max(0, en.soakedSec - dt);
        if (en.soakedSec <= 0) en.chillStacks = 0;
      }
      if (en.frozenSec && en.frozenSec > 0) en.frozenSec = Math.max(0, en.frozenSec - dt);
      if (en.brittleSec && en.brittleSec > 0) en.brittleSec = Math.max(0, en.brittleSec - dt);
      if (en.crevasseVulnSec && en.crevasseVulnSec > 0) en.crevasseVulnSec = Math.max(0, en.crevasseVulnSec - dt);
      if (en.staticSec && en.staticSec > 0) {
        en.staticSec = Math.max(0, en.staticSec - dt);
        if (en.staticSec <= 0) en.staticStacks = 0;
      }
      if (en.underMirrorSec && en.underMirrorSec > 0) en.underMirrorSec = Math.max(0, en.underMirrorSec - dt);
      if (en.magnetarPulledSec && en.magnetarPulledSec > 0) en.magnetarPulledSec = Math.max(0, en.magnetarPulledSec - dt);
      if (en.markSec && en.markSec > 0) {
        en.markSec = Math.max(0, en.markSec - dt);
        if (en.markSec <= 0) {
          en.markStacks = 0;
          en.markHits = 0;
        }
      }
      if (en.armorShredSec && en.armorShredSec > 0) en.armorShredSec = Math.max(0, en.armorShredSec - dt);
      if (en.markSlowSec && en.markSlowSec > 0) en.markSlowSec = Math.max(0, en.markSlowSec - dt);
      if (en.stunSec && en.stunSec > 0) en.stunSec = Math.max(0, en.stunSec - dt);
      if (en.fearSec && en.fearSec > 0) en.fearSec = Math.max(0, en.fearSec - dt);
      if (en.weakenedSec && en.weakenedSec > 0) en.weakenedSec = Math.max(0, en.weakenedSec - dt);
      if (en.gravitySlowSec && en.gravitySlowSec > 0) en.gravitySlowSec = Math.max(0, en.gravitySlowSec - dt);
      if (en.onMoltenSec && en.onMoltenSec > 0) en.onMoltenSec = Math.max(0, en.onMoltenSec - dt);
      if (en.livingBombSec && en.livingBombSec > 0) {
        en.livingBombSec = Math.max(0, en.livingBombSec - dt);
        this.damageEnemy(en, (en.livingBombDmg ?? 20) * 0.45 * dt, { critBonus: -1 });
        if (en.hp <= 0) {
          this.run.enemies.splice(i, 1);
          continue;
        }
        if (en.livingBombSec <= 0) {
          this.detonateLivingBomb(en);
        }
      }
      if (en.tauntSec && en.tauntSec > 0) {
        en.tauntSec = Math.max(0, en.tauntSec - dt);
        if (en.tauntSec <= 0) en.tauntedBySummonId = undefined;
      }
      if (en.bleedSec && en.bleedSec > 0) {
        en.bleedSec = Math.max(0, en.bleedSec - dt);
        const bleedTick = (en.bleedDps ?? 8) * dt;
        const beforeHp = en.hp;
        this.damageEnemy(en, bleedTick, { critBonus: -1 });
        // Bloodthirster's Rend: converts 30% (45% evolved) of all Deep Bleed damage into decaying Stone Barrier!
        if (this.run.skills.sylva_rend > 0) {
          const dealt = Math.max(0, beforeHp - Math.max(0, en.hp));
          const evo = this.run.evolvedSkills.includes('sylva_rend');
          const cap = this.run.player.maxHp * (evo ? 0.4 : 0.25);
          if (this.run.stoneShield < cap) {
            this.run.stoneShield = Math.min(cap, this.run.stoneShield + dealt * (evo ? 0.45 : 0.3));
          }
        }
        if (en.hp <= 0) {
          this.run.enemies.splice(i, 1);
          continue;
        }
      }
      if (en.burnSec > 0) {
        en.burnSec = Math.max(0, en.burnSec - dt);
        this.damageEnemy(en, en.burnDps * dt);
        if (en.hp <= 0) {
          this.run.enemies.splice(i, 1);
          continue;
        }
      }

      const dx = this.run.player.x - en.x;
      const dy = this.run.player.y - en.y;
      const dist = Math.hypot(dx, dy) || 1;
      const ang = Math.atan2(dy, dx);
      en.rot = ang;

      const grace = 1;
      const soakSlow = en.soakedSec > 0 ? 0.85 : 1;
      const chillSlow = 1 - Math.min(3, en.chillStacks ?? 0) * 0.15;
      const brittleSlow = (en.brittleSec ?? 0) > 0 ? 0.55 : 1;
      const markSlow =
        (en.markSlowSec ?? 0) > 0
          ? this.run.spiritId === 'sylva'
            ? 0.6
            : this.run.skills.kori_smoke > 0
              ? 0.45
              : this.run.skills.kori_caltrops > 0
                ? this.run.evolvedSkills.includes('kori_caltrops')
                  ? 0.45
                  : 0.6
                : this.run.evolvedSkills.includes('kori_unseen')
                  ? 0.7
                  : 0.8
          : 1;
      const timeSlow = this.run.timeSlowSec > 0 ? 0.3 : 1;
      const gravSlow = (en.gravitySlowSec ?? 0) > 0 ? 0.55 : 1;
      let springSlow = 1;
      for (const obj of this.run.mapObjects) {
        if (obj.kind === 'spring' && obj.energy > 0 && Math.hypot(en.x - obj.x, en.y - obj.y) < obj.r) {
          springSlow = 0.62;
          break;
        }
      }
      let frostPatchSlow = 1;
      for (const z of this.run.zones) {
        if (z.kind === 'frostPatch' && Math.hypot(en.x - z.x, en.y - z.y) <= z.r) {
          frostPatchSlow = 0.5;
          break;
        }
      }
      const moveMult = soakSlow * chillSlow * brittleSlow * frostPatchSlow * markSlow * gravSlow * timeSlow * springSlow;

      // Smooth elastic knockback decay on every enemy
      if (Math.abs(en.kbVx) > 0.5 || Math.abs(en.kbVy) > 0.5) {
        en.x += en.kbVx * dt;
        en.y += en.kbVy * dt;
        const decay = Math.pow(0.004, dt);
        en.kbVx *= decay;
        en.kbVy *= decay;
      }

      // Obsidian Juggernaut Golem Taunt: redirects non-boss foes into brawling the Golem + Thorns reflection!
      const tauntGolem =
        (en.tauntSec ?? 0) > 0 && en.tauntedBySummonId && en.kind !== 'boss'
          ? this.run.summons.find((s) => s.id === en.tauntedBySummonId && s.kind === 'golem')
          : undefined;

      if ((en.stunSec ?? 0) > 0 || (en.frozenSec ?? 0) > 0) {
        // Stunned or encased in Solid Ice: completely immobilized!
      } else if ((en.fearSec ?? 0) > 0 && en.kind !== 'boss') {
        // Feared by Executioner's Guillotine blood-shockwave: flees away from Sylva!
        const fleeAng = ang + Math.PI;
        en.rot = fleeAng;
        en.x += Math.cos(fleeAng) * en.speed * 1.15 * moveMult * dt;
        en.y += Math.sin(fleeAng) * en.speed * 1.15 * moveMult * dt;
      } else if (tauntGolem) {
        const tdx = tauntGolem.x - en.x;
        const tdy = tauntGolem.y - en.y;
        const td = Math.hypot(tdx, tdy) || 1;
        en.rot = Math.atan2(tdy, tdx);
        if (td > tauntGolem.r + en.r - 2) {
          en.x += (tdx / td) * en.speed * moveMult * dt;
          en.y += (tdy / td) * en.speed * moveMult * dt;
        } else if (tauntGolem.hp !== undefined) {
          // Enemy strikes the Golem; Lv.2+ Golems reflect contact damage with Thorns!
          tauntGolem.hp -= 12 * diff.dmgMult * dt;
          if (this.run.skills.noctis_golem >= 2 || tauntGolem.evolved) {
            this.damageEnemy(en, tauntGolem.dmg * 0.55 * dt, { fromConstruct: true });
          }
          if (tauntGolem.hp <= 0) {
            const gIdx = this.run.summons.findIndex((s) => s.id === tauntGolem.id);
            if (gIdx >= 0) {
              this.run.summons.splice(gIdx, 1);
              this.detonateConstruct(tauntGolem, 'death');
              this.cdNoctisGolemRespawn = (tauntGolem.evolved ? 3.5 : 6.0) * this.cdrMult();
            }
          }
        }
      } else if (en.kind === 'crow') {
        // Rift Crow: approach -> lock on with red telegraph -> high-speed dive -> recover!
        en.aiTimer = (en.aiTimer ?? 1.0) - dt;
        if (en.aiState === 'approach') {
          en.x += (dx / dist) * en.speed * moveMult * dt;
          en.y += (dy / dist) * en.speed * moveMult * dt;
          if (dist < 235 && en.aiTimer <= 0) {
            en.aiState = 'telegraph';
            en.aiTimer = 0.52 * diff.cdMult;
            en.aimDirX = dx / dist;
            en.aimDirY = dy / dist;
          }
        } else if (en.aiState === 'telegraph') {
          en.rot = Math.atan2(en.aimDirY ?? 0, en.aimDirX ?? 1);
          if (en.aiTimer <= 0) {
            en.aiState = 'action';
            en.aiTimer = 0.48;
          }
        } else if (en.aiState === 'action') {
          en.rot = Math.atan2(en.aimDirY ?? 0, en.aimDirX ?? 1);
          en.x += (en.aimDirX ?? 0) * 350 * rushMult * timeSlow * dt;
          en.y += (en.aimDirY ?? 0) * 350 * rushMult * timeSlow * dt;
          if (en.aiTimer <= 0) {
            en.aiState = 'recover';
            en.aiTimer = 0.55 * diff.cdMult;
          }
        } else {
          en.x += (en.aimDirX ?? 0) * 55 * timeSlow * dt;
          en.y += (en.aimDirY ?? 0) * 55 * timeSlow * dt;
          if (en.aiTimer <= 0) {
            en.aiState = 'approach';
            en.aiTimer = 1.25 * diff.cdMult;
          }
        }
      } else if (en.kind === 'caster') {
        // Lantern Wraith: kites smoothly & fires escalating cursed orbs!
        en.aiTimer = (en.aiTimer ?? 1.4) - dt;
        const desiredDist = 175;
        if (en.aiState === 'telegraph') {
          en.x += -Math.sin(ang) * 32 * moveMult * dt;
          en.y += Math.cos(ang) * 32 * moveMult * dt;
          if (en.aiTimer <= 0) {
            en.aiState = 'approach';
            en.aiTimer = 2.0 * diff.cdMult;
            const pSpd = 142 * diff.projSpdMult;
            this.run.projectiles.push({
              id: this.nextId++,
              x: en.x + Math.cos(ang) * 14,
              y: en.y + Math.sin(ang) * 14,
              vx: Math.cos(ang) * pSpd,
              vy: Math.sin(ang) * pSpd,
              r: 5.8,
              dmg: Math.round(15 * diff.dmgMult),
              color: 0xfb923c,
              life: 3.4,
              homing: false,
              friendly: false,
              pierce: 0,
              style: 'bossOrb',
              heading: ang,
            });
          }
        } else {
          const radial = dist > desiredDist + 20 ? 1 : dist < desiredDist - 25 ? -0.65 : 0;
          const strafeDir = en.id % 2 === 0 ? 1 : -1;
          en.x += (Math.cos(ang) * radial - Math.sin(ang) * 0.65 * strafeDir) * en.speed * moveMult * dt;
          en.y += (Math.sin(ang) * radial + Math.cos(ang) * 0.65 * strafeDir) * en.speed * moveMult * dt;
          if (dist < 285 && en.aiTimer <= 0) {
            en.aiState = 'telegraph';
            en.aiTimer = 0.62 * diff.cdMult;
          }
        }
      } else if (en.kind === 'splitter') {
        // Void Jelly: rhythmic jellyfish pulse-thrust propulsion!
        const pulseThrust = 0.55 + 0.95 * Math.max(0, Math.sin(this.run.runSec * 6.5 + en.animPhase));
        en.x += (dx / dist) * en.speed * pulseThrust * moveMult * dt;
        en.y += (dy / dist) * en.speed * pulseThrust * moveMult * dt;
      } else if (en.kind === 'beetle') {
        // Obsidian Scarab: opens shell & scuttles 55% faster below half HP!
        const enragedBoost = en.hp < en.maxHp * 0.52 ? 1.55 : 1;
        en.x += (dx / dist) * en.speed * enragedBoost * moveMult * dt;
        en.y += (dy / dist) * en.speed * enragedBoost * moveMult * dt;
      } else if (en.kind === 'moth') {
        // Wisp-Moth: graceful sinusoidal fluttering weave!
        const weaveAng = ang + Math.sin(this.run.runSec * 4.2 + en.animPhase) * 0.36;
        en.rot = weaveAng;
        en.x += Math.cos(weaveAng) * en.speed * grace * moveMult * dt;
        en.y += Math.sin(weaveAng) * en.speed * grace * moveMult * dt;
      } else if (en.kind === 'mite') {
        const skitter = ang + Math.sin(this.run.runSec * 9 + en.animPhase) * 0.32;
        en.rot = skitter;
        en.x += Math.cos(skitter) * en.speed * grace * moveMult * dt;
        en.y += Math.sin(skitter) * en.speed * grace * moveMult * dt;
      } else if (en.kind === 'bramble') {
        // Whispering Grove: Bramble Stalker surges in thorny root-lunges!
        en.aiTimer = (en.aiTimer ?? 1.3) - dt;
        if (en.aiState === 'action') {
          en.x += (dx / dist) * en.speed * 2.1 * moveMult * dt;
          en.y += (dy / dist) * en.speed * 2.1 * moveMult * dt;
          if (en.aiTimer <= 0) {
            en.aiState = 'approach';
            en.aiTimer = 1.55 * diff.cdMult;
          }
        } else {
          en.x += (dx / dist) * en.speed * 0.9 * moveMult * dt;
          en.y += (dy / dist) * en.speed * 0.9 * moveMult * dt;
          if (dist < 245 && en.aiTimer <= 0) {
            en.aiState = 'action';
            en.aiTimer = 0.65;
            this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: 46, color: 0x34d399 });
          }
        }
      } else if (en.kind === 'pulsar') {
        // Astral Nebula: Nebula Pulsar orbits & fires a 3-orb cosmic spread!
        en.aiTimer = (en.aiTimer ?? 1.5) - dt;
        const desiredDist = 185;
        if (en.aiState === 'telegraph') {
          en.x += -Math.sin(ang) * 38 * moveMult * dt;
          en.y += Math.cos(ang) * 38 * moveMult * dt;
          if (en.aiTimer <= 0) {
            en.aiState = 'approach';
            en.aiTimer = 2.2 * diff.cdMult;
            const pSpd = 142 * diff.projSpdMult;
            for (const off of [-0.3, 0, 0.3]) {
              const a = ang + off;
              this.run.projectiles.push({
                id: this.nextId++,
                x: en.x + Math.cos(a) * 14,
                y: en.y + Math.sin(a) * 14,
                vx: Math.cos(a) * pSpd,
                vy: Math.sin(a) * pSpd,
                r: 5.8,
                dmg: Math.round(15 * diff.dmgMult),
                color: 0xe879f9,
                life: 3.1,
                homing: false,
                friendly: false,
                pierce: 0,
                style: 'bossOrb',
                heading: a,
              });
            }
          }
        } else {
          const radial = dist > desiredDist + 20 ? 1 : dist < desiredDist - 25 ? -0.6 : 0;
          const dir = en.id % 2 === 0 ? 1 : -1;
          en.x += (Math.cos(ang) * radial - Math.sin(ang) * 0.72 * dir) * en.speed * moveMult * dt;
          en.y += (Math.sin(ang) * radial + Math.cos(ang) * 0.72 * dir) * en.speed * moveMult * dt;
          if (dist < 285 && en.aiTimer <= 0) {
            en.aiState = 'telegraph';
            en.aiTimer = 0.66 * diff.cdMult;
          }
        }
      } else if (en.kind === 'nautilus') {
        // Sunken Sanctum: Abyssal Nautilus jet-spirals around the player & vents aqua orbs!
        en.aiTimer = (en.aiTimer ?? 1.6) - dt;
        const spiralSign = en.id % 2 === 0 ? 1 : -1;
        const spiralAng = ang + spiralSign * 0.56;
        const jet = 0.72 + 0.72 * Math.max(0, Math.sin(this.run.runSec * 5.6 + en.animPhase));
        en.rot = spiralAng;
        en.x += Math.cos(spiralAng) * en.speed * jet * moveMult * dt;
        en.y += Math.sin(spiralAng) * en.speed * jet * moveMult * dt;
        if (dist < 260 && en.aiTimer <= 0) {
          en.aiTimer = 2.15 * diff.cdMult;
          const pSpd = 148 * diff.projSpdMult;
          for (const off of [-0.2, 0.2]) {
            const a = ang + off;
            this.run.projectiles.push({
              id: this.nextId++,
              x: en.x,
              y: en.y,
              vx: Math.cos(a) * pSpd,
              vy: Math.sin(a) * pSpd,
              r: 5.5,
              dmg: Math.round(14 * diff.dmgMult),
              color: 0x2dd4bf,
              life: 2.9,
              homing: false,
              friendly: false,
              pierce: 0,
              style: 'bossOrb',
              heading: a,
            });
          }
        }
      } else if (en.kind === 'oni_mask') {
        // Sakura Twilight: Kitsune-Oni Mask shimmers then phase-blinks along a flanking angle!
        en.aiTimer = (en.aiTimer ?? 1.6) - dt;
        if (en.aiState === 'telegraph') {
          if (en.aiTimer <= 0) {
            en.aiState = 'approach';
            en.aiTimer = 2.05 * diff.cdMult;
            const flank = ang + (en.id % 2 === 0 ? 0.62 : -0.62);
            const jump = Math.min(120, Math.max(0, dist - 82));
            this.events.emit({ type: 'burst', x: en.x, y: en.y, color: 0xf472b6, count: 8 });
            en.x += Math.cos(flank) * jump;
            en.y += Math.sin(flank) * jump;
            this.events.emit({ type: 'burst', x: en.x, y: en.y, color: 0xfde68a, count: 8 });
          }
        } else {
          en.x += (dx / dist) * en.speed * moveMult * dt;
          en.y += (dy / dist) * en.speed * moveMult * dt;
          if (dist < 255 && dist > 105 && en.aiTimer <= 0) {
            en.aiState = 'telegraph';
            en.aiTimer = 0.48 * diff.cdMult;
          }
        }
      } else if (en.kind === 'sun_golem') {
        // Solar Citadel: Solar Sentinel charges a glowing radial Solar Nova ring!
        en.aiTimer = (en.aiTimer ?? 1.7) - dt;
        if (en.aiState === 'telegraph') {
          en.x += (dx / dist) * en.speed * 0.3 * moveMult * dt;
          en.y += (dy / dist) * en.speed * 0.3 * moveMult * dt;
          if (en.aiTimer <= 0) {
            en.aiState = 'approach';
            en.aiTimer = 2.35 * diff.cdMult;
            this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: 92, color: 0xf97316 });
            this.events.emit({ type: 'burst', x: en.x, y: en.y, color: 0xfde047, count: 12 });
            if (this.run.player.invulnSec <= 0 && dist < 88) {
              this.hurtPlayer(Math.round(19 * diff.dmgMult));
            }
          }
        } else {
          en.x += (dx / dist) * en.speed * moveMult * dt;
          en.y += (dy / dist) * en.speed * moveMult * dt;
          if (dist < 150 && en.aiTimer <= 0) {
            en.aiState = 'telegraph';
            en.aiTimer = 0.72 * diff.cdMult;
          }
        }
      } else if (en.kind === 'thief') {
        // Golden Silk Thief: sprints away in a playful weaving escape while shedding golden Essence coins!
        en.aiTimer = (en.aiTimer ?? 14) - dt;
        en.dropCd = (en.dropCd ?? 0.45) - dt;
        const fleeAng = ang + Math.PI + Math.sin(this.run.runSec * 4.5 + en.animPhase) * 0.65;
        en.rot = fleeAng;
        en.x += Math.cos(fleeAng) * en.speed * moveMult * dt;
        en.y += Math.sin(fleeAng) * en.speed * moveMult * dt;
        if (en.dropCd <= 0) {
          en.dropCd = 0.45;
          this.run.gems.push({
            id: this.nextId++,
            x: en.x,
            y: en.y,
            kind: 'essence',
            value: 3,
            magnetized: false,
          });
        }
        if (en.aiTimer <= 0) {
          this.events.emit({ type: 'burst', x: en.x, y: en.y, color: 0xfde047, count: 16 });
          this.run.enemies.splice(i, 1);
          continue;
        }
      } else if (en.kind === 'boss' && en.bossVariant === 'boar') {
        // Eclipse Boar: idle -> glowing red charge telegraph -> high-speed lunge (Phase 2: rapid double-charge + radial burst!)
        const p2 = en.bossPhase === 2;
        en.chargeTimer = (en.chargeTimer ?? 1.7) - dt;
        if (en.chargePhase === 'idle') {
          en.x += (dx / dist) * en.speed * moveMult * dt;
          en.y += (dy / dist) * en.speed * moveMult * dt;
          if (en.chargeTimer <= 0) {
            en.chargePhase = 'telegraph';
            en.chargeTimer = (p2 ? 0.52 : 0.75) * diff.cdMult;
            en.chargeDirX = dx / dist;
            en.chargeDirY = dy / dist;
          }
        } else if (en.chargePhase === 'telegraph') {
          en.rot = Math.atan2(en.chargeDirY ?? 0, en.chargeDirX ?? 1);
          if (en.chargeTimer <= 0) {
            en.chargePhase = 'charging';
            en.chargeTimer = p2 ? 0.74 : 0.68;
            this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: 96, color: 0xf97316 });
          }
        } else if (en.chargePhase === 'charging') {
          en.x += (en.chargeDirX ?? 0) * (p2 ? 410 : 365) * rushMult * timeSlow * dt;
          en.y += (en.chargeDirY ?? 0) * (p2 ? 410 : 365) * rushMult * timeSlow * dt;
          if (en.chargeTimer <= 0) {
            en.chargePhase = 'idle';
            en.chargeTimer = (p2 ? 1.2 : 2.1) * diff.cdMult;
            this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: 112, color: 0xf97316 });
            if (p2) {
              for (let k = 0; k < 6; k++) {
                const a = (Math.PI * 2 * k) / 6 + this.run.runSec;
                this.run.projectiles.push({
                  id: this.nextId++,
                  x: en.x,
                  y: en.y,
                  vx: Math.cos(a) * 145 * diff.projSpdMult,
                  vy: Math.sin(a) * 145 * diff.projSpdMult,
                  r: 6.5,
                  dmg: Math.round(18 * diff.dmgMult),
                  color: 0xf97316,
                  life: 3.0,
                  homing: false,
                  friendly: false,
                  pierce: 0,
                  style: 'bossOrb',
                  heading: a,
                });
              }
            }
          }
        }
      } else if (en.kind === 'boss' && en.bossVariant === 'serpent') {
        // Masked Serpent: sinuous weaving slither + multi-segment body (Phase 2: 8-orb spiral ring!)
        const p2 = en.bossPhase === 2;
        const weave = Math.sin(this.run.runSec * (p2 ? 4.6 : 3.8)) * 0.52;
        const moveAng = ang + weave;
        en.rot = moveAng;
        en.x += Math.cos(moveAng) * en.speed * moveMult * dt;
        en.y += Math.sin(moveAng) * en.speed * moveMult * dt;
        if (en.bossTail && en.bossTail.length > 0) {
          en.bossTail[0].x = en.x;
          en.bossTail[0].y = en.y;
          for (let t = 1; t < en.bossTail.length; t++) {
            const prev = en.bossTail[t - 1];
            const curr = en.bossTail[t];
            const tdx = prev.x - curr.x;
            const tdy = prev.y - curr.y;
            const td = Math.hypot(tdx, tdy) || 1;
            const segGap = 15;
            if (td > segGap) {
              curr.x = prev.x - (tdx / td) * segGap;
              curr.y = prev.y - (tdy / td) * segGap;
            }
          }
        }
        en.shootCd -= dt;
        if (en.shootCd <= 0) {
          en.shootCd = (p2 ? 1.35 : 1.75) * diff.cdMult;
          const pSpd = 142 * diff.projSpdMult;
          if (p2) {
            for (let k = 0; k < 8; k++) {
              const a = ang + (Math.PI * 2 * k) / 8 + Math.sin(this.run.runSec) * 0.3;
              this.run.projectiles.push({
                id: this.nextId++,
                x: en.x,
                y: en.y,
                vx: Math.cos(a) * pSpd,
                vy: Math.sin(a) * pSpd,
                r: 6.5,
                dmg: Math.round(19 * diff.dmgMult),
                color: 0xe4503f,
                life: 3.8,
                homing: false,
                friendly: false,
                pierce: 0,
                style: 'bossOrb',
                heading: a,
              });
            }
          } else {
            for (let k = -2; k <= 2; k++) {
              const a = ang + k * 0.23;
              this.run.projectiles.push({
                id: this.nextId++,
                x: en.x,
                y: en.y,
                vx: Math.cos(a) * pSpd,
                vy: Math.sin(a) * pSpd,
                r: 6.5,
                dmg: Math.round(19 * diff.dmgMult),
                color: 0xfb7185,
                life: 3.8,
                homing: false,
                friendly: false,
                pierce: 0,
                style: 'bossOrb',
                heading: a,
              });
            }
          }
        }
      } else if (en.kind === 'boss' && en.bossVariant === 'mantis') {
        // Void Mantis: agile strafing + scythe crescents (Phase 2: 5-blade fan!)
        const p2 = en.bossPhase === 2;
        const strafe = ang + Math.sin(this.run.runSec * (p2 ? 3.2 : 2.5)) * 0.62;
        en.x += Math.cos(strafe) * en.speed * moveMult * dt;
        en.y += Math.sin(strafe) * en.speed * moveMult * dt;
        en.shootCd -= dt;
        if (en.shootCd <= 0) {
          en.shootCd = (p2 ? 1.15 : 1.45) * diff.cdMult;
          const pSpd = 198 * diff.projSpdMult;
          const offsets = p2 ? [-0.42, -0.21, 0, 0.21, 0.42] : [-0.24, 0, 0.24];
          for (const off of offsets) {
            const a = ang + off;
            this.run.projectiles.push({
              id: this.nextId++,
              x: en.x,
              y: en.y,
              vx: Math.cos(a) * pSpd,
              vy: Math.sin(a) * pSpd,
              r: 12,
              dmg: Math.round(21 * diff.dmgMult),
              color: 0xe879f9,
              life: 2.8,
              homing: false,
              friendly: false,
              pierce: 0,
              style: 'slash',
              heading: a,
            });
          }
        }
      } else {
        en.x += (dx / dist) * en.speed * grace * moveMult * dt;
        en.y += (dy / dist) * en.speed * grace * moveMult * dt;
      }

      // Smooth enemy collision push-out around solid Biome Pillars
      if (en.kind !== 'boss') {
        for (const obj of this.run.mapObjects) {
          if (obj.kind !== 'pillar') continue;
          const pdx = en.x - obj.x;
          const pdy = en.y - obj.y;
          const pd = Math.hypot(pdx, pdy);
          const minD = en.r + obj.r;
          if (pd < minD && pd > 0.001) {
            en.x = obj.x + (pdx / pd) * minD;
            en.y = obj.y + (pdy / pd) * minD;
          }
        }
      }

      if (this.run.player.invulnSec <= 0 && dist < en.r + this.run.player.r) {
        const weakMult = (en.weakenedSec ?? 0) > 0 ? 0.7 : 1;
        this.hurtPlayer(Math.round((en.kind === 'boss' ? 26 : 15) * diff.dmgMult * weakMult));
      }
    }
  }

  private updateGems(dt: number): void {
    const magnetBuffMult = this.run.shrineBuff?.kind === 'magnet' ? 2.2 : 1;
    const pullR =
      96 *
      magnetBuffMult *
      (1 + this.save.upgrades.magnetPull * 0.28 + this.run.skills.swiftHarmony * 0.24);
    for (let i = this.run.gems.length - 1; i >= 0; i--) {
      const g = this.run.gems[i];
      const dx = this.run.player.x - g.x;
      const dy = this.run.player.y - g.y;
      const d = Math.hypot(dx, dy);

      const gearMagnetBonus =
        g.kind === 'gear' && this.run.skills.noctis_salvage > 0
          ? 120 + this.run.skills.noctis_salvage * 36
          : g.kind === 'cinder'
            ? 260
            : 0;
      if (d < pullR + gearMagnetBonus || g.magnetized) {
        g.magnetized = true;
        const inv = d > 0.01 ? 1 / d : 0;
        g.x += dx * inv * 380 * dt;
        g.y += dy * inv * 380 * dt;
      }

      if (d < this.run.player.r + 11) {
        this.run.gems.splice(i, 1);
        this.events.emit({ type: 'gem_pickup', kind: g.kind });
        if (g.kind === 'essence') {
          this.run.runEssence += g.value;
        } else if (g.kind === 'cinder') {
          // Aurelia Stoke the Flame: Cinder Motes charge Heat Gauge (+40% AoE, +25% CDR, 2x blast at 100%!)
          this.run.heatGauge = Math.min(100, this.run.heatGauge + 14);
        } else if (g.kind === 'gear') {
          // Scrap Salvage Shadow Gear: permanent +0.5% Construct Damage, -0.5s all summon CDs, every 10th triggers Orbital Starfall!
          this.run.scrapGears += 1;
          this.shaveNoctisSummonCds(0.5);
          const salLv = this.run.skills.noctis_salvage;
          const salEvo = this.run.evolvedSkills.includes('noctis_salvage');
          if ((salLv >= 3 || salEvo) && this.run.scrapGears % 10 === 0 && this.run.enemies.length > 0) {
            const near = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 400).filter((e) => e.hp > 0);
            const tgt = near.sort((a, b) => b.hp - a.hp)[0] ?? this.run.enemies[0];
            if (tgt) {
              this.triggerStarfallStrike(
                tgt.x,
                tgt.y,
                (55 + salLv * 12) * this.getNoctisConstructDmgMult(),
                86 * this.aoeMult(),
                tgt.id,
                1,
              );
            }
          }
        } else if (g.kind === 'shard') {
          // Soul Siphon Brand Shadow Shard: heals 1-2 HP, pulls nearby XP gems closer, grants Move + Attack Speed stacks!
          const siphonLv = this.run.skills.kori_siphon;
          const evolved = this.run.evolvedSkills.includes('kori_siphon');
          this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + (siphonLv >= 3 || evolved ? 2 : 1));
          const maxStacks = evolved ? 8 : Math.min(5, 1 + siphonLv);
          this.run.shadowShardStacks = Math.min(maxStacks, this.run.shadowShardStacks + 1);
          this.run.shadowShardSec = 6.0;
          const xpPullR = evolved ? 420 : 185 + siphonLv * 24;
          for (const otherGem of this.run.gems) {
            if (otherGem.kind === 'xp' && Math.hypot(otherGem.x - this.run.player.x, otherGem.y - this.run.player.y) < xpPullR) {
              otherGem.magnetized = true;
            }
          }
        } else {
          this.run.xp += g.value;
          if (this.run.xp >= this.run.xpNeed) {
            this.run.xp -= this.run.xpNeed;
            this.run.level += 1;
            this.run.xpNeed = Math.round(this.run.xpNeed * 1.38 + 26);
            this.run.draftChoices = this.rollDraftChoices();
            this.run.phase = 'draft';
            this.events.emit({ type: 'level_up', level: this.run.level });
            return;
          }
        }
      }
    }
  }

  private updateChests(dt: number): void {
    if (this.run.phase !== 'playing') return;
    for (let i = this.run.chests.length - 1; i >= 0; i--) {
      const ch = this.run.chests[i];
      ch.pulse += dt * 4;
      if (ch.pickupDelaySec && ch.pickupDelaySec > 0) {
        ch.pickupDelaySec = Math.max(0, ch.pickupDelaySec - dt);
        continue;
      }
      const d = Math.hypot(this.run.player.x - ch.x, this.run.player.y - ch.y);
      if (d < this.run.player.r + 26) {
        this.run.chests.splice(i, 1);
        if (this.run.chests.length === 0) this.run.chestAlertSec = 0;
        this.openRelicChest(ch.bossName, ch.x, ch.y);
        return;
      }
    }
  }

  private openRelicChest(bossName: string, x: number, y: number): void {
    const bossBountyMult = 1 + this.save.upgrades.bossBounty * 0.35;
    const ascEssMult = 1 + this.run.ascensionLevel * 0.35;
    const greed = (1 + this.save.upgrades.essenceGreed * 0.25) * bossBountyMult * ascEssMult;
    const essenceBonus = Math.round((55 + this.run.level * 6) * greed);
    const healedHp = Math.min(35, Math.round(this.run.player.maxHp - this.run.player.hp));
    this.run.runEssence += essenceBonus;
    this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 35);

    // Prioritize an Awakened Evolution if any Lv.5 skill is ready, else upgrade an active skill!
    const available = getSkillsForSpirit(this.run.spiritId);
    let upgradedSkillId: SkillId | null = null;
    let newLevel = 0;
    let isEvolution = false;

    const evoReady = available.find(
      (s) =>
        this.run.skills[s.id] >= s.maxLevel &&
        s.evolutionName &&
        !this.run.evolvedSkills.includes(s.id),
    );
    if (evoReady) {
      this.run.evolvedSkills.push(evoReady.id);
      if (!this.save.discoveredEvolutions.includes(evoReady.id)) {
        this.save.discoveredEvolutions = [...this.save.discoveredEvolutions, evoReady.id];
        persistSave(this.save);
      }
      upgradedSkillId = evoReady.id;
      newLevel = evoReady.maxLevel + 1;
      isEvolution = true;
    } else {
      const ownedUpgradeable = available.filter(
        (s) => this.run.skills[s.id] > 0 && this.run.skills[s.id] < s.maxLevel,
      );
      const anyUpgradeable = available.filter((s) => this.run.skills[s.id] < s.maxLevel);
      const pool = ownedUpgradeable.length > 0 ? ownedUpgradeable : anyUpgradeable;
      if (pool.length > 0) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        this.run.skills[pick.id] += 1;
        upgradedSkillId = pick.id;
        newLevel = this.run.skills[pick.id];
        if (this.run.spiritId === 'sylva') {
          this.syncSylvaStats();
        }
      }
    }

    const reward: ChestReward = {
      bossName,
      essenceBonus,
      healedHp,
      upgradedSkillId,
      newLevel,
      isEvolution,
    };
    this.run.pendingChestReward = reward;
    this.run.phase = 'chest';
    this.events.emit({ type: 'chest_opened', x, y });
  }

  private damageEnemy(
    en: EnemyEntity,
    amount: number,
    opts?: {
      critBonus?: number;
      minCritMult?: number;
      stunOnCritSec?: number;
      skipChainShare?: boolean;
      skipMarkHitCount?: boolean;
      ignoreDetonate?: boolean;
      fromConstruct?: boolean;
    },
  ): void {
    if (en.hp <= 0) return;
    const soakBonus = en.soakedSec > 0 ? 1.25 : 1;
    const armorShredBonus = (en.armorShredSec ?? 0) > 0 ? 1.25 : 1;
    const crevasseBonus =
      (en.crevasseVulnSec ?? 0) > 0 ? (this.run.evolvedSkills.includes('mizu_crevasse') ? 1.55 : 1.4) : 1;
    const isMarked = (en.markSec ?? 0) > 0;
    const isFrozenOrBrittle = this.isEnemyFrozenOrBrittle(en);
    const constructCrit = opts?.fromConstruct ? this.getNoctisConstructCritBonus() : 0;
    const critChance =
      this.save.upgrades.critResonance * 0.07 +
      this.run.skills.reaperCrit * 0.12 +
      this.run.bloodPactStacks * 0.15 +
      (this.run.spiritId === 'kori' ? 0.08 : 0) +
      (this.run.spiritId === 'mizu' && isFrozenOrBrittle ? 0.14 : 0) +
      constructCrit +
      (opts?.critBonus ?? 0);
    const unseenCritBonus =
      isMarked && this.run.skills.kori_unseen > 0
        ? this.run.evolvedSkills.includes('kori_unseen')
          ? 0.55
          : 0.3
        : 0;
    const frozenCritBonus = isFrozenOrBrittle ? 0.3 : 0;
    const rimeCritBonus = this.run.spiritId === 'mizu' ? this.run.rimeFocus * 0.02 : 0;
    const critMult = Math.max(
      opts?.minCritMult ?? 0,
      2 +
        this.run.skills.reaperCrit * 0.3 +
        this.run.bloodPactStacks * 0.4 +
        unseenCritBonus +
        frozenCritBonus +
        rimeCritBonus,
    );
    const isCrit = (opts?.critBonus ?? 0) >= 0 && critChance > 0 && Math.random() < critChance;
    const finalDmg = amount * soakBonus * armorShredBonus * crevasseBonus * (isCrit ? critMult : 1);
    const beforeHp = en.hp;
    en.hp -= finalDmg;
    en.hitFlash = 1;

    // Arcane Conduit Network: siphons 15% (22% evolved) of ALL construct damage into Noctis's overshield!
    if (opts?.fromConstruct) {
      this.siphonArcaneShield(Math.min(beforeHp, finalDmg));
    }

    // Kori Assassin Passive: Critical hits automatically apply a Shadow Mark!
    if (isCrit && this.run.spiritId === 'kori' && en.hp > 0) {
      this.applyShadowMark(en, 5.0, 1);
    }

    // Soul Siphon Brand: Marked enemies have a chance on hit to drop a Shadow Shard!
    const siphonLv = this.run.skills.kori_siphon;
    if (isMarked && siphonLv > 0 && !opts?.skipChainShare && this.run.gems.length < 180) {
      const chance = this.run.evolvedSkills.includes('kori_siphon') ? 0.45 : 0.15 + (siphonLv - 1) * 0.05;
      if (Math.random() < chance) {
        this.run.gems.push({
          id: this.nextId++,
          x: en.x + (Math.random() - 0.5) * 18,
          y: en.y + (Math.random() - 0.5) * 18,
          kind: 'shard',
          value: 1,
          magnetized: false,
        });
      }
    }

    // Chain of Shadows: share 40% (55% evolved) damage dealt to any linked Marked enemy across the web!
    if (
      !opts?.skipChainShare &&
      this.run.skills.kori_chains > 0 &&
      this.linkedMarkedIds.has(en.id) &&
      this.linkedMarkedIds.size >= 2
    ) {
      const shareRatio = this.run.evolvedSkills.includes('kori_chains') ? 0.55 : 0.4;
      const sharedDmg = finalDmg * shareRatio;
      for (const other of this.run.enemies) {
        if (other.id !== en.id && other.hp > 0 && this.linkedMarkedIds.has(other.id)) {
          this.damageEnemy(other, sharedDmg, { skipChainShare: true, skipMarkHitCount: true });
        }
      }
    }

    // Marked 5-hit Threshold Detonation Payoff!
    if (isMarked && en.hp > 0 && !opts?.skipMarkHitCount && !opts?.ignoreDetonate) {
      en.markHits = (en.markHits ?? 0) + 1;
      if (en.markHits >= 5) {
        en.markHits = 0;
        this.triggerShadowMarkPayoff(en, false);
      }
    }

    // Elastic knockback impulse away from Spirit (armored Beetles & Bosses resist knockback!)
    if (en.kind !== 'boss') {
      const kbDx = en.x - this.run.player.x;
      const kbDy = en.y - this.run.player.y;
      const kbD = Math.hypot(kbDx, kbDy) || 1;
      const kbStrength = en.kind === 'beetle' ? 42 : 115;
      en.kbVx = (kbDx / kbD) * kbStrength;
      en.kbVy = (kbDy / kbD) * kbStrength;
    }
    if (isCrit && opts?.stunOnCritSec && en.hp > 0 && en.kind !== 'boss') {
      en.stunSec = Math.max(en.stunSec ?? 0, opts.stunOnCritSec);
    }
    if (isCrit && finalDmg >= 8) {
      this.events.emit({ type: 'crit_hit', x: en.x, y: en.y, dmg: Math.round(finalDmg) });
    }
    // Boss Phase 2 Enrage trigger at <= 50% HP!
    if (en.kind === 'boss' && en.hp > 0 && en.hp <= en.maxHp * 0.5 && en.bossPhase !== 2) {
      en.bossPhase = 2;
      en.speed *= 1.25;
      const diff = this.getTimeDifficulty();
      for (let eIdx = 0; eIdx < 4; eIdx++) {
        const a = (Math.PI * 2 * eIdx) / 4;
        this.pushEnemy('crow', en.x + Math.cos(a) * 70, en.y + Math.sin(a) * 70, diff.hpMult, diff.spdMult);
      }
      this.events.emit({ type: 'boss_phase2', x: en.x, y: en.y, name: en.bossName ?? 'Eclipse Boss' });
    }
    if (en.hp > 0) return;

    this.run.kills += 1;
    this.save.totalKills += 1;
    this.addUltimateCharge(en.kind === 'boss' ? 0.35 : 0.018);

    // Kori Assassin Core Passive: Killing a Marked enemy triggers automatic Shadow Mark chain detonation!
    if (isMarked && !opts?.ignoreDetonate) {
      en.markSec = 0;
      en.markStacks = 0;
      en.markHits = 0;
      this.triggerShadowMarkPayoff(en, true);
    }

    // Aurelia Pyromancer Core Passives on Kill: Living Bomb early detonation, Combustion, Cinder Mote & Phoenix Heal!
    if ((en.livingBombSec ?? 0) > 0) {
      this.detonateLivingBomb(en);
    }
    if (this.run.spiritId === 'aurelia' && en.burnSec > 0) {
      this.triggerCombustion(en, true);
      if (this.run.gems.length < 210) {
        this.run.gems.push({
          id: this.nextId++,
          x: en.x,
          y: en.y,
          kind: 'cinder',
          value: 1,
          magnetized: true,
        });
      }
      if (this.run.skills.aurelia_phoenix > 0) {
        this.healAurelia(0.5);
      }
    }

    // Hellfire Brazier Turret (Lv.4+/Evolved): Burning enemies explode in dark-emerald fire on death!
    if (
      en.hellfireBurn &&
      en.burnSec > 0 &&
      (this.run.skills.noctis_brazier >= 4 || this.run.evolvedSkills.includes('noctis_brazier'))
    ) {
      en.hellfireBurn = false;
      const blastR = 74 * this.aoeMult();
      this.addSpellFx('fire_blast', en.x, en.y, blastR, 0x34d399, 0.34, 0);
      const blastDmg = (22 + this.run.skills.noctis_brazier * 6) * this.getNoctisConstructDmgMult();
      for (const other of this.enemyHash.queryRadius(en.x, en.y, blastR)) {
        if (other.id !== en.id && other.hp > 0) {
          other.burnSec = Math.max(other.burnSec, 2.5);
          other.burnDps = Math.max(other.burnDps, blastDmg * 0.35);
          this.damageEnemy(other, blastDmg, { fromConstruct: true });
        }
      }
    }

    // Volt Solaris Orbital Mirror (Lv.3+/Evolved): enemies killed under the mirror erupt in a blinding Prismatic Nova!
    if ((en.underMirrorSec ?? 0) > 0) {
      en.underMirrorSec = 0;
      const novaR = 115 * this.aoeMult();
      this.addSpellFx('emp_grid', en.x, en.y, novaR, 0xfde047, 0.42, 0);
      this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: novaR, color: 0xfde047 });
      const novaDmg = (36 + this.run.skills.volt_mirror * 10) * this.damageMultiplier();
      for (const other of this.enemyHash.queryRadius(en.x, en.y, novaR)) {
        if (other.id !== en.id && other.hp > 0) {
          this.damageEnemy(other, novaDmg);
          this.applyStaticStack(other, novaDmg, 2);
        }
      }
    }

    // Mizu Cryomancer Core Passive — Cascade Shatter: Frozen/Brittle enemies violently Shatter into 6 piercing Ice Splinters!
    if (this.run.spiritId === 'mizu' && this.isEnemyFrozenOrBrittle(en)) {
      this.triggerIceShatter(en, 6);
      // Hoarfrost Crevasse chain-shatter: killing an affected enemy shatters up to 2 nearby Frozen/Brittle foes!
      if ((en.crevasseVulnSec ?? 0) > 0) {
        let chained = 0;
        for (const other of this.enemyHash.queryRadius(en.x, en.y, 150)) {
          if (other.id !== en.id && other.hp > 0 && this.isEnemyFrozenOrBrittle(other)) {
            this.triggerIceShatter(other, 6);
            chained += 1;
            if (chained >= 2) break;
          }
        }
      }
    }

    // Void Jelly splits into 3 skittering Void Mites on death!
    if (en.kind === 'splitter' && this.run.enemies.length < 130) {
      const diff = this.getTimeDifficulty();
      for (let m = 0; m < 3; m++) {
        const a = (Math.PI * 2 * m) / 3 + Math.random() * 0.6;
        this.pushEnemy('mite', en.x + Math.cos(a) * 18, en.y + Math.sin(a) * 18, diff.hpMult, diff.spdMult);
        const spawned = this.run.enemies[this.run.enemies.length - 1];
        if (spawned) {
          spawned.kbVx = Math.cos(a) * 140;
          spawned.kbVy = Math.sin(a) * 140;
        }
      }
      this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: 52, color: 0x2dd4bf });
    }

    const spiritDef = SPIRIT_REGISTRY[this.run.spiritId];
    const dailyEssence = this.run.dailyChallenge?.mutatorId === 'swarm_fest' ? 1.5 : 1;
    const ascEssence = 1 + this.run.ascensionLevel * 0.35;
    const mapEssence = this.run.mapId === 'solar_citadel' ? 1.15 : 1;
    const greedFrenzyMult = this.run.greedFrenzySec > 0 ? 2 : 1;
    const greed =
      (1 + this.save.upgrades.essenceGreed * 0.25 + (spiritDef.essenceBonus ?? 0)) *
      (1 + (this.run.flowCombo - 1) * 0.15) *
      dailyEssence *
      ascEssence *
      mapEssence *
      greedFrenzyMult;
    this.events.emit({ type: 'enemy_cleansed', x: en.x, y: en.y, color: en.color, isBoss: en.kind === 'boss' });
    this.addFever(en.kind === 'boss' ? 40 : 3.5);
    if (this.run.feverSec > 0) {
      this.run.runEssence += 1;
    }

    if (en.kind === 'boss') {
      this.save.totalBosses += 1;
      const bossVariant = en.bossVariant ?? 'serpent';
      if (!this.save.cleansedBosses.includes(bossVariant)) {
        this.save.cleansedBosses = [...this.save.cleansedBosses, bossVariant];
      }
      const bossRushMult = this.run.dailyChallenge?.mutatorId === 'boss_rush' ? 1.6 : 1;
      const bossBountyMult = 1 + this.save.upgrades.bossBounty * 0.35;
      const ess = Math.round(45 * greed * bossRushMult * bossBountyMult);
      this.run.runEssence += ess;
      const bossLabel =
        en.bossVariant === 'boar'
          ? 'Eclipse Boar'
          : en.bossVariant === 'mantis'
            ? 'Void Mantis'
            : 'Masked Serpent';
      // Drop a physical radiant Boss Relic Chest that the player must walk over to claim an upgrade!
      this.dropRelicChest(en.x, en.y, bossLabel);
      for (let k = 0; k < 8; k++) {
        this.run.gems.push({
          id: this.nextId++,
          x: en.x + (Math.random() - 0.5) * 52,
          y: en.y + (Math.random() - 0.5) * 52,
          kind: k % 2 === 0 ? 'essence' : 'xp',
          value: k % 2 === 0 ? Math.round(6 * greed) : 14,
          magnetized: false,
        });
      }
      if (en.isFinalBoss && !this.run.endlessMode) {
        const biome = getMapDefinition(this.run.mapId);
        const victoryBonus = Math.round(120 * greed);
        this.run.runEssence += victoryBonus;
        if (
          !this.run.ascensionUnlockedThisRun &&
          this.run.ascensionLevel === this.save.maxAscensionUnlocked &&
          this.save.maxAscensionUnlocked < 10
        ) {
          this.run.ascensionUnlockedThisRun = true;
          this.save.maxAscensionUnlocked += 1;
          persistSave(this.save);
        }
        this.run.phase = 'victory';
        this.events.emit({ type: 'realm_conquered', realmName: biome.name, bonusEssence: victoryBonus });
      }
    } else if (en.kind === 'thief') {
      // Golden Silk Thief caught -> huge Essence burst + physical Spirit Relic Chest to pick up!
      this.run.runEssence += Math.round(35 * greed);
      this.dropRelicChest(en.x, en.y, 'Golden Silk Thief');
      this.events.emit({ type: 'setpiece', title: 'THIEF CAUGHT!', color: 0xfde047 });
    } else {
      const isEssence = en.kind === 'beetle' || Math.random() < 0.24;
      this.run.gems.push({
        id: this.nextId++,
        x: en.x,
        y: en.y,
        kind: isEssence ? 'essence' : 'xp',
        value: isEssence ? Math.round((en.kind === 'beetle' ? 6 : 2) * greed) : en.xpValue,
        magnetized: false,
      });
    }
  }

  private hurtPlayer(dmg: number): void {
    // 1. Smoke Bomb Veil, Cataclysmic Leap, Phoenix Ascension & Absolute Zero Stasis ignore incoming damage cleanly!
    if (
      this.run.smokeCloakSec > 0 ||
      this.run.leapAirSec > 0 ||
      this.run.phoenixFormSec > 0 ||
      this.run.stasisSec > 0
    ) {
      return;
    }

    const px = this.run.player.x;
    const py = this.run.player.y;

    // 2. Phantom Substitution Shield: negates 100% of incoming damage, wipes bullets & knocks attackers back!
    if (this.run.wardCharges > 0) {
      this.run.wardCharges -= 1;
      const wardLv = this.run.skills.kori_ward;
      const evolved = this.run.evolvedSkills.includes('kori_ward');
      this.cdKoriWardRegen = (evolved ? 3.5 : Math.max(4.5, 10.0 - Math.max(0, wardLv - 1) * 1.35)) * this.cdrMult();
      this.run.player.invulnSec = 0.72;
      this.clearEnemyBulletsInRadius(px, py, 160, 0x34d399);
      for (const en of this.enemyHash.queryRadius(px, py, 145)) {
        if (en.kind !== 'boss') {
          const dx = en.x - px;
          const dy = en.y - py;
          const d = Math.hypot(dx, dy) || 1;
          en.kbVx = (dx / d) * 210;
          en.kbVy = (dy / d) * 210;
        }
        this.applyShadowMark(en, 5.0, 1);
      }
      if (wardLv >= 3 || evolved) {
        this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + (evolved ? 10 : 6));
      }
      this.events.emit({ type: 'ward_block', x: px, y: py, kind: 'substitute' });
      this.events.emit({ type: 'shockwave', x: px, y: py, maxR: 150, color: 0x34d399 });
      return;
    }

    // 3. Phantom Substitution Passive Dodge chance (+6% -> +18%, +22% evolved)
    const wardLv = this.run.skills.kori_ward;
    if (wardLv > 0) {
      const dodgeChance = this.run.evolvedSkills.includes('kori_ward') ? 0.22 : 0.06 + (wardLv - 1) * 0.03;
      if (Math.random() < dodgeChance) {
        this.run.player.invulnSec = 0.35;
        this.events.emit({ type: 'ward_block', x: px, y: py, kind: 'evade' });
        return;
      }
    }

    // 4. Sylva Juggernaut Defense Pipeline: Pre-Armor Grit -> Armor & Bulwark Reduction -> Stone Shield -> Retaliation!
    let effectiveDmg = dmg;
    if (this.run.spiritId === 'sylva') {
      // Haymaker Grit stores 100% of incoming PRE-ARMOR damage!
      if (this.run.skills.sylva_haymaker > 0 && this.run.gritMax > 0) {
        this.run.gritGauge = Math.min(this.run.gritMax, this.run.gritGauge + dmg);
      }
      // Armor damage mitigation + Bulwark flat contact reduction
      const armor = this.getSylvaArmor();
      const bulLv = this.run.skills.sylva_bulwark;
      const flatRed = bulLv > 0 ? (this.run.evolvedSkills.includes('sylva_bulwark') ? 18 : 3 + bulLv * 2) : 0;
      effectiveDmg = Math.max(1, dmg * (100 / (100 + armor * 2)) - flatRed);

      // Stone Shield absorbs damage before touching HP!
      if (this.run.stoneShield > 0) {
        const absorbed = Math.min(this.run.stoneShield, effectiveDmg);
        this.run.stoneShield -= absorbed;
        effectiveDmg -= absorbed;
        if (effectiveDmg <= 0) {
          this.events.emit({ type: 'ward_block', x: px, y: py, kind: 'substitute' });
        }
      }

      // Reactive Counter-Helix Whirlwind (35% -> 65%, 80% evolved, NO COOLDOWN!) on taking OR blocking a hit!
      const helixLv = this.run.skills.sylva_helix;
      if (helixLv > 0) {
        const helixChance = this.run.evolvedSkills.includes('sylva_helix')
          ? 0.8
          : Math.min(0.65, 0.35 + (helixLv - 1) * 0.08);
        if (Math.random() < helixChance) {
          this.triggerCounterHelix();
        }
      }

      // Bulwark of Thorns Retaliation spikes + flying razor stone shards!
      if (bulLv > 0) {
        this.triggerBulwarkThorns();
      }

      // If Grit Meter filled completely from this hit, immediately unleash Haymaker Grit!
      if (this.run.skills.sylva_haymaker > 0 && this.run.gritMax > 0 && this.run.gritGauge >= this.run.gritMax) {
        this.triggerHaymakerPunch();
      }

      if (effectiveDmg <= 0) {
        this.run.player.invulnSec = 0.35;
        return;
      }
    }

    // 5. Noctis Arcane Conduit Overshield absorption!
    if (this.run.spiritId === 'noctis' && this.run.arcaneShield > 0) {
      const absorbed = Math.min(this.run.arcaneShield, effectiveDmg);
      this.run.arcaneShield -= absorbed;
      effectiveDmg -= absorbed;
      if (effectiveDmg <= 0) {
        this.run.player.invulnSec = 0.35;
        this.events.emit({ type: 'ward_block', x: px, y: py, kind: 'substitute' });
        return;
      }
    }

    // Phoenix Ascension Cheat-Death Rebirth Supernova (60s -> 35s CD, 25s evolved)!
    if (
      this.run.player.hp - effectiveDmg <= 0 &&
      this.run.spiritId === 'aurelia' &&
      this.run.skills.aurelia_phoenix > 0 &&
      this.run.phoenixRebirthCd <= 0
    ) {
      const phLv = this.run.skills.aurelia_phoenix;
      const phEvo = this.run.evolvedSkills.includes('aurelia_phoenix');
      this.run.phoenixFormSec = 3.0;
      this.run.phoenixRebirthCd = phEvo ? 25 : Math.max(35, 60 - (phLv - 1) * 6);
      this.run.player.invulnSec = 3.0;
      this.run.player.hp = Math.round(this.run.player.maxHp * 0.5);
      this.healAurelia(1); // Triggers Phoenix Heal-Feathers!
      const blastR = 340 * this.aoeMult();
      this.clearEnemyBulletsInRadius(px, py, 440, 0xfde047);
      this.addSpellFx('fire_blast', px, py, blastR, 0xfde047, 0.58, 0);
      this.events.emit({ type: 'shockwave', x: px, y: py, maxR: blastR, color: 0xf97316 });
      this.events.emit({ type: 'setpiece', title: 'PHOENIX REBIRTH!', color: 0xfde047 });
      const dmg = (85 + phLv * 22) * this.damageMultiplier();
      for (const en of this.enemyHash.queryRadius(px, py, blastR)) {
        if (en.hp <= 0) continue;
        this.damageEnemy(en, dmg);
        if (en.hp > 0) this.applyAureliaBurn(en, 5, dmg * 0.35);
      }
      return;
    }

    // Volt Faraday Cage Shield: absorbs 1 hit cleanly & unleashes a stunning 360° EMP Shockwave!
    if (this.run.spiritId === 'volt' && this.run.faradayReady) {
      const farLv = Math.max(1, this.run.skills.volt_faraday);
      const evolved = this.run.evolvedSkills.includes('volt_faraday');
      this.run.faradayReady = false;
      this.run.faradayCd = (evolved ? 2.5 : Math.max(3.5, 8.0 - (farLv - 1) * 1.1)) * this.cdrMult();
      this.run.player.invulnSec = 0.55;
      this.events.emit({ type: 'ward_block', x: px, y: py, kind: 'substitute' });
      this.triggerFaradayEmp(px, py);
      return;
    }

    // Mizu Absolute Zero Stasis auto-trigger on heavy burst (>= 22% Max HP) or dropping below 35% HP!
    if (
      this.run.spiritId === 'mizu' &&
      this.run.skills.mizu_stasis > 0 &&
      this.run.stasisCd <= 0 &&
      (effectiveDmg >= this.run.player.maxHp * 0.22 ||
        this.run.player.hp - effectiveDmg <= this.run.player.maxHp * 0.35)
    ) {
      this.triggerAbsoluteZeroStasis();
      return;
    }

    this.run.player.hp = Math.max(0, this.run.player.hp - effectiveDmg);
    this.run.player.invulnSec = 0.48;
    this.events.emit({ type: 'player_hit', x: px, y: py });
    // Reactive Smoke Bomb Veil escape cloud when struck!
    if (this.run.player.hp > 0) {
      this.triggerSmokeBomb();
    }
    if (this.run.player.hp <= 0) {
      this.bankRunStats(1);
      this.run.phase = 'gameover';
      this.events.emit({ type: 'run_over', essenceEarned: Math.floor(this.run.runEssence) });
    }
  }

  private bankRunStats(mult: number): void {
    const gained = Math.floor(this.run.runEssence * mult);
    this.save.essence += gained;
    if (this.run.runSec > this.save.bestSec) this.save.bestSec = Math.floor(this.run.runSec);
    if (this.run.bestSnap > this.save.bestSnap) this.save.bestSnap = this.run.bestSnap;
    persistSave(this.save);
  }

  private rollDraftChoices(): DraftChoice[] {
    const available = getSkillsForSpirit(this.run.spiritId);
    const pool: DraftChoice[] = [];

    for (const def of available) {
      const lv = this.run.skills[def.id];
      const alreadyEvolved = this.run.evolvedSkills.includes(def.id);
      if (lv >= def.maxLevel && def.evolutionName && !alreadyEvolved) {
        pool.push({ skillId: def.id, currentLevel: lv, nextLevel: lv + 1, isEvolution: true });
      } else if (lv < def.maxLevel) {
        pool.push({ skillId: def.id, currentLevel: lv, nextLevel: lv + 1, isEvolution: false });
      }
    }

    if (pool.length === 0) {
      pool.push({
        skillId: 'swiftHarmony',
        currentLevel: this.run.skills.swiftHarmony,
        nextLevel: this.run.skills.swiftHarmony,
        isEvolution: false,
      });
    }

    const evos = pool.filter((c) => c.isEvolution);
    const normals = pool.filter((c) => !c.isEvolution).sort(() => Math.random() - 0.5);
    const cardLimit = SPIRIT_REGISTRY[this.run.spiritId].draftCards ?? 3;
    return [...evos, ...normals].slice(0, cardLimit);
  }

  public getSkillDefinition(id: SkillId) {
    return SKILL_REGISTRY[id];
  }

  // ===================== INTERACTIVE MAP OBJECTS & TERRAIN =====================
  private seedInitialMapObjects(): void {
    const biome = getMapDefinition(this.run.mapId);
    // Guarantee an inviting starting layout so players immediately see & feel interactive terrain!
    this.spawnMapObject('shrine', 210, -140, biome.accentColor);
    this.spawnMapObject('spring', -185, 130, biome.terrainColor);
    this.spawnMapObject('current', 150, 175, biome.ambientColor);
    this.spawnMapObject('crystal', -220, -155, biome.accentColor);
    this.spawnMapObject('crystal', 260, 75, biome.gridColor);
    this.spawnMapObject('pillar', -130, -250, biome.gridColor);
    this.spawnMapObject('pillar', 290, -210, biome.gridColor);
    // Risk-Reward Blood Pact Altar & Bell of Greed nearby for daring early-run gambles!
    this.spawnMapObject('blood_altar', -320, -240, 0xe4503f);
    this.spawnMapObject('greed_bell', 340, 210, 0xfbbf24);
  }

  private spawnMapObject(kind: MapObjectKind, x: number, y: number, color: number): MapObjectEntity {
    const dirAng = Math.random() * Math.PI * 2;
    const isSpring = kind === 'spring';
    const isShrine = kind === 'shrine' || kind === 'blood_altar' || kind === 'greed_bell';
    const isCurrent = kind === 'current';
    const isCrystal = kind === 'crystal';
    const r = isSpring ? 68 : isCurrent ? 58 : isShrine ? 34 : isCrystal ? 22 : 28;
    const obj: MapObjectEntity = {
      id: this.nextId++,
      kind,
      x,
      y,
      r,
      dirX: Math.cos(dirAng),
      dirY: Math.sin(dirAng),
      hp: isCrystal ? 36 : 999,
      maxHp: isCrystal ? 36 : 999,
      energy: isSpring ? 60 : 0,
      maxEnergy: isSpring ? 60 : 0,
      activated: false,
      charge: 0,
      color,
      animPhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
    };
    this.run.mapObjects.push(obj);
    return obj;
  }

  private updateMapObjects(dt: number): void {
    const px = this.run.player.x;
    const py = this.run.player.y;
    const biome = getMapDefinition(this.run.mapId);

    // Maintain a lively world of landmarks as the player explores
    for (let i = this.run.mapObjects.length - 1; i >= 0; i--) {
      const obj = this.run.mapObjects[i];
      obj.hitFlash = Math.max(0, obj.hitFlash - dt * 6);
      const dist = Math.hypot(px - obj.x, py - obj.y);

      if (dist > 1180) {
        this.run.mapObjects.splice(i, 1);
        continue;
      }

      if (obj.kind === 'spring') {
        if (dist < obj.r && obj.energy > 0) {
          const healBonus = this.run.mapId === 'whispering_grove' ? 1.2 : 1;
          const healRate = 9 * healBonus;
          const drained = Math.min(obj.energy, healRate * dt);
          obj.energy -= drained;
          if (this.run.player.hp < this.run.player.maxHp) {
            this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + drained);
          }
        } else if (obj.energy < obj.maxEnergy) {
          obj.energy = Math.min(obj.maxEnergy, obj.energy + 3.2 * dt);
        }
      } else if (obj.kind === 'current') {
        if (dist < obj.r) {
          this.run.slipstreamSec = 1.15;
          this.run.slipstreamDirX = obj.dirX;
          this.run.slipstreamDirY = obj.dirY;
        }
      } else if (obj.kind === 'shrine' && !obj.activated) {
        // Players can either Loop-Snap a Shrine instantly OR attune inside its rune ring!
        if (dist < obj.r + 36) {
          obj.charge = Math.min(1, obj.charge + dt / 2.2);
          if (obj.charge >= 1) {
            this.activateShrine(obj);
          }
        } else if (obj.charge > 0) {
          obj.charge = Math.max(0, obj.charge - dt * 0.25);
        }
      } else if (obj.kind === 'blood_altar' && !obj.activated) {
        if (dist < obj.r + 32 && this.run.player.hp > this.run.player.maxHp * 0.25) {
          obj.charge = Math.min(1, obj.charge + dt / 1.5);
          if (obj.charge >= 1) {
            this.activateBloodAltar(obj);
          }
        } else if (obj.charge > 0) {
          obj.charge = Math.max(0, obj.charge - dt * 0.3);
        }
      } else if (obj.kind === 'greed_bell' && !obj.activated) {
        if (dist < obj.r + 32) {
          obj.charge = Math.min(1, obj.charge + dt / 1.2);
          if (obj.charge >= 1) {
            this.activateGreedBell(obj);
          }
        } else if (obj.charge > 0) {
          obj.charge = Math.max(0, obj.charge - dt * 0.3);
        }
      } else if (obj.kind === 'crystal') {
        // Active Ultimate dashing near a crystal shatters it automatically!
        if (this.run.ultimateActiveSec > 0 && dist < obj.r + 48) {
          this.shatterCrystal(obj, i);
        }
      }
    }

    // Replenish landmarks smoothly ahead of the player so the infinite world stays rich
    const targetCount = 11;
    if (this.run.mapObjects.length < targetCount) {
      const moveHeading =
        Math.hypot(this.run.player.vx, this.run.player.vy) > 20
          ? Math.atan2(this.run.player.vy, this.run.player.vx)
          : Math.random() * Math.PI * 2;
      const spawnAng = moveHeading + (Math.random() - 0.5) * 2.4;
      const spawnDist = 390 + Math.random() * 290;
      const sx = px + Math.cos(spawnAng) * spawnDist;
      const sy = py + Math.sin(spawnAng) * spawnDist;

      // Avoid crowding existing objects
      const tooClose = this.run.mapObjects.some((o) => Math.hypot(o.x - sx, o.y - sy) < 155);
      if (!tooClose) {
        const activeShrines = this.run.mapObjects.filter((o) => o.kind === 'shrine' && !o.activated).length;
        const activeBlood = this.run.mapObjects.filter((o) => o.kind === 'blood_altar' && !o.activated).length;
        const activeBells = this.run.mapObjects.filter((o) => o.kind === 'greed_bell' && !o.activated).length;
        const springs = this.run.mapObjects.filter((o) => o.kind === 'spring').length;
        const pillars = this.run.mapObjects.filter((o) => o.kind === 'pillar').length;
        const roll = Math.random();
        let kind: MapObjectKind;
        let color = biome.accentColor;

        if (activeBlood < 1 && roll < 0.16) {
          kind = 'blood_altar';
          color = 0xe4503f;
        } else if (activeBells < 1 && roll < 0.3) {
          kind = 'greed_bell';
          color = 0xfbbf24;
        } else if (activeShrines < (this.run.mapId === 'whispering_grove' ? 2 : 1) && roll < 0.44) {
          kind = 'shrine';
          color = biome.accentColor;
        } else if (springs < 2 && roll < 0.58) {
          kind = 'spring';
          color = biome.terrainColor;
        } else if (pillars < 3 && roll < 0.72) {
          kind = 'pillar';
          color = biome.gridColor;
        } else if (roll < 0.87) {
          kind = 'crystal';
          color = biome.accentColor;
        } else {
          kind = 'current';
          color = biome.ambientColor;
        }
        this.spawnMapObject(kind, sx, sy, color);
      }
    }
  }

  /** Risk-Reward Blood Pact Altar: sacrifice 30% current HP -> permanent +15% Crit, +40% Crit DMG & +25% Loop-Snap! */
  private activateBloodAltar(obj: MapObjectEntity): boolean {
    if (obj.activated) return false;
    if (this.run.player.hp <= this.run.player.maxHp * 0.25) return false;
    obj.activated = true;
    obj.charge = 1;
    const cost = Math.round(this.run.player.hp * 0.3);
    this.run.player.hp = Math.max(15, this.run.player.hp - cost);
    this.run.bloodPactStacks += 1;
    this.events.emit({
      type: 'blood_pact',
      x: obj.x,
      y: obj.y,
      stacks: this.run.bloodPactStacks,
    });
    return true;
  }

  /** Risk-Reward Bell of Greed: 2× spawns & 2× Essence for 16s -> guaranteed Spirit Relic Chest on survival! */
  private activateGreedBell(obj: MapObjectEntity): void {
    if (obj.activated) return;
    obj.activated = true;
    obj.charge = 1;
    this.run.greedFrenzySec = Math.max(this.run.greedFrenzySec, 16);
    this.events.emit({ type: 'greed_bell', x: obj.x, y: obj.y, active: true });
    this.events.emit({ type: 'shockwave', x: obj.x, y: obj.y, maxR: 220, color: 0xfbbf24 });
  }

  private activateShrine(obj: MapObjectEntity): void {
    if (obj.activated) return;
    obj.activated = true;
    obj.charge = 1;

    const buffs: { kind: ShrineBuffKind; label: string; color: string }[] = [
      { kind: 'fury', label: 'FURY +45% DMG', color: '#fb7185' },
      { kind: 'haste', label: 'HASTE +30% SPD', color: '#38bdf8' },
      { kind: 'magnet', label: 'MAGNET SURGE', color: '#fde047' },
    ];
    const picked = buffs[Math.floor(Math.random() * buffs.length)];
    this.run.shrineBuff = {
      kind: picked.kind,
      label: picked.label,
      remainingSec: 10,
      color: picked.color,
    };

    // Purification blast + heal + treasure shower!
    const blastDmg = 42 * this.damageMultiplier();
    for (const en of this.enemyHash.queryRadius(obj.x, obj.y, 230)) {
      this.damageEnemy(en, blastDmg);
    }
    this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 16);
    this.addUltimateCharge(0.14);

    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * 2 * k) / 6;
      this.run.gems.push({
        id: this.nextId++,
        x: obj.x + Math.cos(a) * 32,
        y: obj.y + Math.sin(a) * 32,
        kind: k % 2 === 0 ? 'essence' : 'xp',
        value: k % 2 === 0 ? 5 : 10,
        magnetized: true,
      });
    }

    this.events.emit({
      type: 'shrine_activated',
      x: obj.x,
      y: obj.y,
      buffLabel: picked.label,
      color: obj.color,
    });
  }

  private shatterCrystal(obj: MapObjectEntity, index: number): void {
    this.run.mapObjects.splice(index, 1);
    const crystalBonus = this.run.mapId === 'sunken_sanctum' ? 1.15 : 1;
    const blastDmg = 26 * this.damageMultiplier();
    for (const en of this.enemyHash.queryRadius(obj.x, obj.y, 130)) {
      this.damageEnemy(en, blastDmg);
    }

    for (let k = 0; k < 5; k++) {
      const a = (Math.PI * 2 * k) / 5 + Math.random() * 0.4;
      this.run.gems.push({
        id: this.nextId++,
        x: obj.x + Math.cos(a) * 20,
        y: obj.y + Math.sin(a) * 20,
        kind: k < 2 ? 'essence' : 'xp',
        value: k < 2 ? Math.round(4 * crystalBonus) : 8,
        magnetized: false,
      });
    }

    this.events.emit({
      type: 'crystal_shattered',
      x: obj.x,
      y: obj.y,
      color: obj.color,
    });
  }

  // ===================== DYNAMIC TIMED MINI-EVENTS =====================
  public triggerMapEvent(overrideKind?: MapEventKind): ActiveMapEvent {
    const biome = getMapDefinition(this.run.mapId);
    const cycle: MapEventKind[] = [biome.preferredEvent, 'firefly_migration', 'meteor_shower', 'ritual_circle'];
    const kind = overrideKind ?? cycle[this.eventCounter % cycle.length];
    this.eventCounter += 1;

    const px = this.run.player.x;
    const py = this.run.player.y;
    const ang = Math.random() * Math.PI * 2;
    const eventDist = kind === 'ritual_circle' ? 235 : 215;
    const ex = px + Math.cos(ang) * eventDist;
    const ey = py + Math.sin(ang) * eventDist;

    let ev: ActiveMapEvent;
    if (kind === 'firefly_migration') {
      ev = {
        kind,
        title: this.run.mapId === 'astral_nebula' ? 'Stardust Drift' : 'Golden Firefly Migration',
        subtitle: 'Follow the arrow & gather radiant wisps for Essence & Ult!',
        remainingSec: 22,
        maxSec: 22,
        alertSec: 5.5,
        x: ex,
        y: ey,
        r: 130,
        progress: 0,
        targetProgress: 10,
        color: 0xfde047,
        fireflies: [],
        meteors: [],
        spawnCd: 0.1,
      };
    } else if (kind === 'meteor_shower') {
      ev = {
        kind,
        title: this.run.mapId === 'solar_citadel' ? 'Solar Flare Barrage' : 'Celestial Meteor Shower',
        subtitle: 'Follow the arrow & claim Star Shards from the impact zone!',
        remainingSec: 20,
        maxSec: 20,
        alertSec: 5.5,
        x: ex,
        y: ey,
        r: 145,
        progress: 0,
        targetProgress: 1,
        color: 0xf97316,
        fireflies: [],
        meteors: [],
        spawnCd: 0.35,
      };
    } else {
      ev = {
        kind: 'ritual_circle',
        title: 'Sacred Ritual Circle',
        subtitle: 'Follow the arrow & weave inside the mandala to purify!',
        remainingSec: 24,
        maxSec: 24,
        alertSec: 5.5,
        x: ex,
        y: ey,
        r: 108,
        progress: 0,
        targetProgress: 4.5,
        color: biome.accentColor,
        fireflies: [],
        meteors: [],
        spawnCd: 0.9,
      };
    }

    this.run.activeEvent = ev;
    this.events.emit({
      type: 'map_event_start',
      title: ev.title,
      subtitle: ev.subtitle,
      x: ev.x,
      y: ev.y,
      color: ev.color,
    });
    return ev;
  }

  private collectEventFirefly(ff: ActiveMapEvent['fireflies'][number], index: number): void {
    const ev = this.run.activeEvent;
    if (!ev) return;
    ev.fireflies.splice(index, 1);
    ev.progress = Math.min(ev.targetProgress, ev.progress + 1);
    const bonusEss = this.run.mapId === 'sakura_shrine' ? 4 : 3;
    this.run.runEssence += bonusEss;
    this.run.xp += 6;
    this.addUltimateCharge(0.03);
    this.events.emit({ type: 'burst', x: ff.x, y: ff.y, color: ff.color, count: 6 });
    this.events.emit({ type: 'gem_pickup', kind: 'essence' });
  }

  private updateMapEvents(dt: number): void {
    const ev = this.run.activeEvent;
    if (!ev) {
      this.mapEventCd -= dt;
      if (this.mapEventCd <= 0) {
        // Rare, memorable World Events spaced cleanly ~85-110s apart
        this.mapEventCd = 85 + Math.random() * 25;
        this.triggerMapEvent();
      }
      return;
    }

    ev.remainingSec -= dt;
    if (ev.alertSec > 0) ev.alertSec = Math.max(0, ev.alertSec - dt);
    const px = this.run.player.x;
    const py = this.run.player.y;

    if (ev.kind === 'firefly_migration') {
      ev.spawnCd -= dt;
      if (ev.spawnCd <= 0 && ev.fireflies.length < 16) {
        ev.spawnCd = 0.55;
        const side = Math.random() < 0.5 ? -1 : 1;
        const fx = ev.x + side * 190;
        const fy = ev.y + (Math.random() - 0.5) * 210;
        ev.fireflies.push({
          id: this.nextId++,
          x: fx,
          y: fy,
          vx: -side * (75 + Math.random() * 40),
          vy: (Math.random() - 0.5) * 40,
          phase: Math.random() * Math.PI * 2,
          color: Math.random() < 0.5 ? 0xfde047 : 0x67e8f9,
        });
      }

      for (let i = ev.fireflies.length - 1; i >= 0; i--) {
        const ff = ev.fireflies[i];
        ff.phase += dt * 6;
        ff.x += ff.vx * dt;
        ff.y += (ff.vy + Math.sin(ff.phase) * 38) * dt;
        const dist = Math.hypot(px - ff.x, py - ff.y);
        if (dist < this.run.player.r + 22) {
          this.collectEventFirefly(ff, i);
          continue;
        }
        if (Math.hypot(ev.x - ff.x, ev.y - ff.y) > 460) ev.fireflies.splice(i, 1);
      }
    } else if (ev.kind === 'meteor_shower') {
      ev.spawnCd -= dt;
      if (ev.spawnCd <= 0 && ev.meteors.length < 6) {
        ev.spawnCd = 0.85;
        const ang = Math.random() * Math.PI * 2;
        const rad = 25 + Math.random() * 140;
        ev.meteors.push({
          id: this.nextId++,
          x: ev.x + Math.cos(ang) * rad,
          y: ev.y + Math.sin(ang) * rad,
          r: 58,
          delay: 1.15,
          maxDelay: 1.15,
          color: this.run.mapId === 'astral_nebula' ? 0xe879f9 : 0xf97316,
        });
      }

      for (let i = ev.meteors.length - 1; i >= 0; i--) {
        const m = ev.meteors[i];
        m.delay -= dt;
        if (m.delay <= 0) {
          ev.meteors.splice(i, 1);
          const dmg = 78 * this.damageMultiplier();
          this.events.emit({ type: 'shockwave', x: m.x, y: m.y, maxR: m.r * 1.45, color: m.color });
          this.events.emit({ type: 'burst', x: m.x, y: m.y, color: 0xfde68a, count: 16 });
          for (const en of this.enemyHash.queryRadius(m.x, m.y, m.r + 12)) {
            this.damageEnemy(en, dmg);
          }
          if (this.run.player.invulnSec <= 0 && Math.hypot(px - m.x, py - m.y) < m.r * 0.72) {
            this.hurtPlayer(12);
          }
          // Leave behind gleaming Star Shards!
          const shardVal = this.run.mapId === 'astral_nebula' ? 5 : 4;
          this.run.gems.push({
            id: this.nextId++,
            x: m.x,
            y: m.y,
            kind: 'essence',
            value: shardVal,
            magnetized: false,
          });
        }
      }
    } else if (ev.kind === 'ritual_circle') {
      const inside = Math.hypot(px - ev.x, py - ev.y) < ev.r;
      if (inside) {
        ev.progress += dt;
        ev.spawnCd -= dt;
        if (ev.spawnCd <= 0 && this.run.enemies.length < 85) {
          ev.spawnCd = 1.4;
          this.spawnFlock('moth', 3);
        }
        if (ev.progress >= ev.targetProgress) {
          // Grand Purification Nova!
          const novaDmg = 95 * this.damageMultiplier();
          for (const en of this.enemyHash.queryRadius(ev.x, ev.y, 320)) {
            this.damageEnemy(en, novaDmg);
          }
          this.addUltimateCharge(0.35);
          this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 20);
          for (let k = 0; k < 10; k++) {
            const a = (Math.PI * 2 * k) / 10;
            this.run.gems.push({
              id: this.nextId++,
              x: ev.x + Math.cos(a) * 44,
              y: ev.y + Math.sin(a) * 44,
              kind: k % 2 === 0 ? 'essence' : 'xp',
              value: k % 2 === 0 ? 6 : 12,
              magnetized: true,
            });
          }
          this.events.emit({
            type: 'map_event_complete',
            title: 'RITUAL PURIFIED!',
            x: ev.x,
            y: ev.y,
            color: ev.color,
          });
          this.run.activeEvent = null;
          return;
        }
      }
    }

    if (ev.remainingSec <= 0) {
      this.run.activeEvent = null;
    }
  }
}
