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
  SpiritId,
  UserSettings,
} from '../core/types';
import { BIOMES, getBiomeIndexForTime, getMapDefinition, getMapIndex } from '../data/biomes';
import { getDailyChallenge, getDateKey, LOGIN_STREAK_REWARDS } from '../data/daily';
import { MILESTONES } from '../data/milestones';
import { RIBBON_SKINS } from '../data/ribbons';
import { getSanctuaryUpgradeCost, SANCTUARY_UPGRADES } from '../data/sanctuaryUpgrades';
import { getSkillsForSpirit, SKILL_REGISTRY } from '../data/skills';
import { SPIRIT_REGISTRY } from '../data/spirits';
import { detectRibbonLoop, pointInPolygon, polygonCentroid } from './ribbonSystem';
import { SpatialHash } from './spatialHash';

export interface JoystickInput {
  active: boolean;
  dx: number;
  dy: number;
}

function createZeroSkills(): Record<SkillId, number> {
  return {
    kori_foxfire: 0,
    kori_mirage: 0,
    kori_pounce: 0,
    kori_flare: 0,
    kori_starfall: 0,
    kori_blink: 0,
    kori_chakram: 0,
    mizu_tidal: 0,
    mizu_lotus: 0,
    mizu_dragon: 0,
    mizu_whirlpool: 0,
    mizu_geyser: 0,
    mizu_pearls: 0,
    mizu_monsoon: 0,
    volt_chain: 0,
    volt_pylons: 0,
    volt_plasma: 0,
    volt_cage: 0,
    volt_railgun: 0,
    volt_nova: 0,
    volt_drones: 0,
    noctis_feathers: 0,
    noctis_totem: 0,
    noctis_gale: 0,
    noctis_barrage: 0,
    noctis_gravity: 0,
    noctis_constellation: 0,
    noctis_orbit: 0,
    sylva_petals: 0,
    sylva_spores: 0,
    sylva_thorns: 0,
    sylva_sanctuary: 0,
    sylva_vines: 0,
    sylva_pollen: 0,
    sylva_roots: 0,
    aurelia_pillars: 0,
    aurelia_corona: 0,
    aurelia_embers: 0,
    aurelia_eclipse: 0,
    aurelia_wings: 0,
    aurelia_flare: 0,
    aurelia_feathers: 0,
    swiftHarmony: 0,
    silkOverdrive: 0,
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
  private bossCd = 52;
  private bossCount = 0;
  private mapEventCd = 24;
  private eventCounter = 0;
  private startBiomeIndex = 0;

  // Per-kit ability cooldowns
  private cdPrimary = 0.4;
  private cdSecondary = 1.6;
  private cdTertiary = 1.2;
  private cdAux1 = 1.4;
  private cdAux2 = 1.8;
  private cdAux3 = 1.1;
  private cdRibbonZap = 0;
  private cdPylonTick = 0;
  private cdUltTick = 0;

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
    this.spawnCd = 0.25;
    this.bossCd = daily?.mutatorId === 'boss_rush' ? 24 : 40;
    this.bossCount = 0;
    this.mapEventCd = 22;
    this.eventCounter = 0;
    this.cdPrimary = 0.4;
    this.cdSecondary = 1.4;
    this.cdTertiary = 1.0;
    this.cdAux1 = 1.1;
    this.cdAux2 = 1.5;
    this.cdAux3 = 0.9;
    this.cdRibbonZap = 0;
    this.cdPylonTick = 0;
    this.cdUltTick = 0;

    // Seed interactive biome terrain & landmarks around the starting clearing
    this.seedInitialMapObjects();

    // Choreographed welcoming flock + 1 Realm signature enemy so every biome feels distinct right away!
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

    if (this.run.spiritId === 'kori') {
      // NINE-TAIL ECLIPSE: 9 spinning aurora laser beams for 2.8 seconds!
      this.run.ultimateActiveSec = 2.8;
      this.run.beams = Array.from({ length: 9 }, (_, i) => ({
        angle: (Math.PI * 2 * i) / 9,
        length: 255,
        color: i % 2 === 0 ? 0x38bdf8 : 0xfde047,
      }));
    } else if (this.run.spiritId === 'mizu') {
      // ASCENDING KOI DRAGON: Giant double tidal blast + supercharged golden dragons!
      this.run.ultimateActiveSec = 3.2;
      this.events.emit({
        type: 'shockwave',
        x: this.run.player.x,
        y: this.run.player.y,
        maxR: 270,
        color: 0x2dd4bf,
      });
      this.events.emit({
        type: 'shockwave',
        x: this.run.player.x,
        y: this.run.player.y,
        maxR: 210,
        color: 0xfbbf24,
      });
      for (const en of this.run.enemies) {
        const d = Math.hypot(en.x - this.run.player.x, en.y - this.run.player.y);
        if (d < 270) {
          en.soakedSec = 5;
          const a = Math.atan2(en.y - this.run.player.y, en.x - this.run.player.x);
          en.x += Math.cos(a) * 65;
          en.y += Math.sin(a) * 65;
          this.damageEnemy(en, 32 * mult);
        }
      }
      this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 25);
      // Summon an extra golden surge dragon if fewer than 2 are swimming
      while (this.run.dragons.length < 2) {
        this.spawnSpiritDragon();
      }
    } else if (this.run.spiritId === 'volt') {
      // OVERLOAD TEMPEST: 2.2s electric storm calling down massive vertical Sky-Bolts!
      this.run.ultimateActiveSec = 2.2;
      this.cdUltTick = 0;
    } else if (this.run.spiritId === 'noctis') {
      // LUNAR ECLIPSE: 3.5s 70% Time-Slow + rain 24 piercing Moon Feathers!
      this.run.ultimateActiveSec = 3.5;
      this.run.timeSlowSec = 3.5;
      this.cdUltTick = 0;
      this.events.emit({ type: 'shockwave', x: this.run.player.x, y: this.run.player.y, maxR: 260, color: 0xc4b5fd });
    } else if (this.run.spiritId === 'sylva') {
      // WORLD TREE BLOOM: +50% HP + 3 glowing Sanctuary Gardens + emerald nova!
      this.run.ultimateActiveSec = 2.4;
      this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + this.run.player.maxHp * 0.5);
      this.events.emit({ type: 'shockwave', x: this.run.player.x, y: this.run.player.y, maxR: 250, color: 0x34d399 });
      for (let k = 0; k < 3; k++) {
        const a = (Math.PI * 2 * k) / 3;
        const gx = this.run.player.x + Math.cos(a) * 90;
        const gy = this.run.player.y + Math.sin(a) * 90;
        this.run.zones.push({
          id: this.nextId++,
          kind: 'garden',
          x: gx,
          y: gy,
          r: 105,
          poly: [],
          life: 4.5,
          maxLife: 4.5,
          tickCd: 0.25,
          dmg: 14 * mult,
          color: 0x34d399,
        });
      }
      for (const en of this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 240)) {
        this.damageEnemy(en, 24 * mult);
      }
    } else if (this.run.spiritId === 'aurelia') {
      // SOLAR REBIRTH: 3s Invulnerability, +30% HP & 14 blazing Sunflare Pillars!
      this.run.ultimateActiveSec = 2.6;
      this.run.player.invulnSec = 3.0;
      this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + this.run.player.maxHp * 0.3);
      this.cdUltTick = 0;
      this.events.emit({ type: 'shockwave', x: this.run.player.x, y: this.run.player.y, maxR: 280, color: 0xfbbf24 });
      for (const en of this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 240)) {
        en.burnSec = 4;
        en.burnDps = 10 * mult;
        this.damageEnemy(en, 28 * mult);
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

    // Immediately summon Mizu's Spirit Dragon(s) when drafted/evolved
    if (skillId === 'mizu_dragon') {
      const targetDragons = this.run.evolvedSkills.includes('mizu_dragon') ? 2 : 1;
      while (this.run.dragons.length < targetDragons) {
        this.spawnSpiritDragon();
      }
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

    if (this.save.upgrades.vitality > 0 && this.run.player.hp < this.run.player.maxHp) {
      this.run.player.hp = Math.min(
        this.run.player.maxHp,
        this.run.player.hp + this.save.upgrades.vitality * 0.55 * dt,
      );
    }

    const spirit = SPIRIT_REGISTRY[this.run.spiritId];
    const dailyOverclock = this.run.dailyChallenge?.mutatorId === 'overclock' ? 1.18 : 1;
    const hasteMult = this.run.shrineBuff?.kind === 'haste' ? 1.3 : 1;
    const slipBoost =
      this.run.slipstreamSec > 0
        ? this.run.mapId === 'astral_nebula' || this.run.mapId === 'sunken_sanctum'
          ? 1.7
          : 1.55
        : 1;
    const maxSpeed =
      spirit.baseSpeed * dailyOverclock * hasteMult * slipBoost * (1 + this.run.skills.swiftHarmony * 0.1);

    if (input.active) {
      this.run.player.vx += (input.dx * maxSpeed - this.run.player.vx) * Math.min(1, dt * 11);
      this.run.player.vy += (input.dy * maxSpeed - this.run.player.vy) * Math.min(1, dt * 11);
      if (Math.hypot(input.dx, input.dy) > 0.08) {
        const targetHeading = Math.atan2(input.dy, input.dx);
        let diff = targetHeading - this.run.player.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.run.player.heading += diff * Math.min(1, dt * 12);
      }
    } else if (this.run.slipstreamSec > 0) {
      this.run.player.vx += (this.run.slipstreamDirX * maxSpeed * 0.8 - this.run.player.vx) * Math.min(1, dt * 6);
      this.run.player.vy += (this.run.slipstreamDirY * maxSpeed * 0.8 - this.run.player.vy) * Math.min(1, dt * 6);
    } else {
      this.run.player.vx *= Math.pow(0.06, dt);
      this.run.player.vy *= Math.pow(0.06, dt);
    }

    this.run.player.x += this.run.player.vx * dt;
    this.run.player.y += this.run.player.vy * dt;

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

    // Sample Aurora Silk Ribbon & check Loop-Snap!
    const loopBonusSkill =
      this.run.skills.kori_flare +
      this.run.skills.mizu_whirlpool +
      this.run.skills.volt_cage +
      this.run.skills.noctis_barrage +
      this.run.skills.sylva_sanctuary +
      this.run.skills.aurelia_eclipse;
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

    // Rebuild Spatial Hash
    this.enemyHash.clear();
    for (const en of this.run.enemies) this.enemyHash.insert(en);

    this.updateWaveSpawning(dt);
    this.updateActiveUltimate(dt);

    if (this.run.spiritId === 'kori') this.updateKoriKit(dt);
    else if (this.run.spiritId === 'mizu') this.updateMizuKit(dt);
    else if (this.run.spiritId === 'volt') this.updateVoltKit(dt);
    else if (this.run.spiritId === 'noctis') this.updateNoctisKit(dt);
    else if (this.run.spiritId === 'sylva') this.updateSylvaKit(dt);
    else this.updateAureliaKit(dt);

    this.updateZones(dt);
    this.updateMapObjects(dt);
    this.updateMapEvents(dt);
    this.updateProjectiles(dt);
    this.updateEnemies(dt);
    this.updateGems(dt);
    this.updateChests(dt);

    // Decay transient VFX arrays
    this.run.arcs = this.run.arcs.filter((a) => (a.life -= dt * 5.2) > 0);
    this.run.skyBolts = this.run.skyBolts.filter((b) => (b.life -= dt * 3.8) > 0);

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
      kills: 0,
      bestSnap: 0,
      flowCombo: 1,
      flowTimerSec: 0,
      runEssence: 0,
      level: 1,
      xp: 0,
      xpNeed: 22,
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
      arcs: [],
      skyBolts: [],
      beams: [],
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

  private damageMultiplier(): number {
    const furyMult = this.run.shrineBuff?.kind === 'fury' ? 1.45 : 1;
    return (1 + this.save.upgrades.astralMight * 0.2) * furyMult;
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

  // ===================== 1. KORI (AURORA FOX) KIT =====================
  private updateKoriKit(dt: number): void {
    const mult = this.damageMultiplier();

    // Skill 1: Foxfire Wisps (orbiting spirit-flames + searing comets!)
    const foxLv = this.run.skills.kori_foxfire;
    if (foxLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_foxfire');
      const count = evolved ? 6 : foxLv + 1;
      const orbitR = evolved ? 66 : 52 + foxLv * 3;
      this.run.orbitAngle += (evolved ? 4.4 : 2.9 + foxLv * 0.3) * dt;
      const orbDmg = (evolved ? 13 : 4 + foxLv * 1.8) * mult * dt * 10;

      for (let i = 0; i < count; i++) {
        const a = this.run.orbitAngle + (Math.PI * 2 * i) / count;
        const ox = this.run.player.x + Math.cos(a) * orbitR;
        const oy = this.run.player.y + Math.sin(a) * orbitR;
        for (const en of this.enemyHash.queryRadius(ox, oy, 26)) {
          if (Math.hypot(ox - en.x, oy - en.y) < en.r + 12) {
            this.damageEnemy(en, orbDmg);
            en.burnSec = 2.2;
            en.burnDps = (3 + foxLv * 1.4) * mult;
          }
        }
      }

      // Periodically launch blazing Foxfire comets!
      this.cdPrimary -= dt;
      if (this.cdPrimary <= 0) {
        const near = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 260);
        if (near.length > 0) {
          this.cdPrimary = evolved ? 0.45 : Math.max(0.65, 1.3 - foxLv * 0.12);
          const shots = evolved ? 3 : foxLv >= 3 ? 2 : 1;
          for (let s = 0; s < shots; s++) {
            const t = near[s % near.length];
            const ang = Math.atan2(t.y - this.run.player.y, t.x - this.run.player.x);
            this.run.projectiles.push({
              id: this.nextId++,
              x: this.run.player.x,
              y: this.run.player.y,
              vx: Math.cos(ang) * 280,
              vy: Math.sin(ang) * 280,
              r: evolved ? 7 : 5.5,
              dmg: (evolved ? 20 : 9 + foxLv * 3) * mult,
              color: 0x38bdf8,
              life: 1.9,
              homing: true,
              friendly: true,
              pierce: 0,
              style: 'foxfire',
              heading: ang,
            });
          }
        }
      }
    }

    // Skill 2: Aurora Mirage (glowing Fox Clones that lure shadows & starburst!)
    const mirLv = this.run.skills.kori_mirage;
    if (mirLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_mirage');
      this.cdSecondary -= dt;
      if (this.cdSecondary <= 0) {
        this.cdSecondary = evolved ? 1.5 : Math.max(2.2, 4.2 - mirLv * 0.4);
        this.run.clones.push({
          id: this.nextId++,
          x: this.run.player.x,
          y: this.run.player.y,
          heading: this.run.player.heading,
          life: 1.45,
          maxLife: 1.45,
          blastR: evolved ? 155 : 92 + mirLv * 14,
          dmg: (evolved ? 38 : 14 + mirLv * 6) * mult,
          color: 0xf472b6,
        });
      }
    }

    // Update active Mirage Clones (gently taunt enemies inward, then detonate!)
    for (let i = this.run.clones.length - 1; i >= 0; i--) {
      const c = this.run.clones[i];
      c.life -= dt;
      for (const en of this.enemyHash.queryRadius(c.x, c.y, c.blastR + 40)) {
        if (en.kind !== 'boss') {
          const ang = Math.atan2(c.y - en.y, c.x - en.x);
          en.x += Math.cos(ang) * 36 * dt;
          en.y += Math.sin(ang) * 36 * dt;
        }
      }
      if (c.life <= 0) {
        this.events.emit({ type: 'shockwave', x: c.x, y: c.y, maxR: c.blastR, color: c.color });
        this.events.emit({ type: 'burst', x: c.x, y: c.y, color: 0xfde68a, count: 16 });
        for (const en of this.enemyHash.queryRadius(c.x, c.y, c.blastR)) {
          this.damageEnemy(en, c.dmg);
        }
        this.run.clones.splice(i, 1);
      }
    }

    // Skill 3: Crescent Slash (piercing moon-slash waves fired ahead!)
    const pounceLv = this.run.skills.kori_pounce;
    if (pounceLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_pounce');
      this.cdTertiary -= dt;
      if (this.cdTertiary <= 0) {
        this.cdTertiary = evolved ? 0.6 : Math.max(0.85, 1.75 - pounceLv * 0.18);
        const fan = evolved ? [-0.32, 0, 0.32] : pounceLv >= 3 ? [-0.18, 0.18] : [0];
        for (const offset of fan) {
          const ang = this.run.player.heading + offset;
          this.run.projectiles.push({
            id: this.nextId++,
            x: this.run.player.x + Math.cos(ang) * 18,
            y: this.run.player.y + Math.sin(ang) * 18,
            vx: Math.cos(ang) * 340,
            vy: Math.sin(ang) * 340,
            r: evolved ? 22 : 15 + pounceLv * 2,
            dmg: (evolved ? 26 : 11 + pounceLv * 4) * mult,
            color: 0xbae6fd,
            life: 0.85,
            homing: false,
            friendly: true,
            pierce: evolved ? 8 : 3 + pounceLv,
            style: 'slash',
            heading: ang,
          });
        }
      }
    }

    // Skill 5: Aurora Meteor (blazing cyan-gold star comet crashing onto dense enemy packs!)
    const starLv = this.run.skills.kori_starfall;
    if (starLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_starfall');
      this.cdAux1 -= dt;
      if (this.cdAux1 <= 0 && this.run.enemies.length > 0) {
        const near = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 290);
        if (near.length > 0) {
          this.cdAux1 = evolved ? 1.35 : Math.max(1.8, 3.3 - starLv * 0.28);
          const count = evolved ? 3 : starLv >= 4 ? 2 : 1;
          const rad = evolved ? 112 : 76 + starLv * 8;
          const dmg = (evolved ? 40 : 18 + starLv * 6) * mult;
          for (let k = 0; k < count; k++) {
            const t = near[(k * 2) % near.length];
            this.strikeSkyBolt(t.x, t.y, dmg, 0x67e8f9);
            this.events.emit({ type: 'shockwave', x: t.x, y: t.y, maxR: rad, color: 0x67e8f9 });
            for (const en of this.enemyHash.queryRadius(t.x, t.y, rad)) {
              en.burnSec = 3.0;
              en.burnDps = Math.max(en.burnDps, (5 + starLv * 2) * mult);
              this.damageEnemy(en, dmg * 0.55);
            }
          }
        }
      }
    }

    // Skill 6: Spirit Step (anime-style prismatic fox-lightning blitz chaining through enemies!)
    const blinkLv = this.run.skills.kori_blink;
    if (blinkLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_blink');
      this.cdAux2 -= dt;
      if (this.cdAux2 <= 0) {
        const startTargets = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 250);
        if (startTargets.length > 0) {
          this.cdAux2 = evolved ? 1.45 : Math.max(1.9, 3.4 - blinkLv * 0.28);
          const jumps = evolved ? 10 : blinkLv + 3;
          const dmg = (evolved ? 30 : 13 + blinkLv * 4.5) * mult;
          let cx = this.run.player.x;
          let cy = this.run.player.y;
          const seen = new Set<number>();
          for (let j = 0; j < jumps; j++) {
            const cands = this.enemyHash
              .queryRadius(cx, cy, 195)
              .filter((e) => e.hp > 0 && !seen.has(e.id));
            if (cands.length === 0) break;
            const target = cands[0];
            seen.add(target.id);
            this.run.arcs.push({
              x1: cx,
              y1: cy,
              x2: target.x,
              y2: target.y,
              color: j % 2 === 0 ? 0xe879f9 : 0x38bdf8,
              life: 1.05,
              width: evolved ? 4 : 3.1,
            });
            this.damageEnemy(target, dmg);
            this.events.emit({ type: 'burst', x: target.x, y: target.y, color: 0xf472b6, count: 6 });
            cx = target.x;
            cy = target.y;
          }
        }
      }
    }

    // Skill 7: Starlight Chakram (spinning aurora rings that pierce outward & boomerang back!)
    const chakLv = this.run.skills.kori_chakram;
    if (chakLv > 0) {
      const evolved = this.run.evolvedSkills.includes('kori_chakram');
      this.cdAux3 -= dt;
      if (this.cdAux3 <= 0) {
        this.cdAux3 = evolved ? 1.35 : Math.max(1.75, 2.9 - chakLv * 0.22);
        const count = evolved ? 4 : chakLv >= 3 ? 2 : 1;
        for (let k = 0; k < count; k++) {
          const ang = this.run.player.heading + (Math.PI * 2 * k) / count;
          this.run.projectiles.push({
            id: this.nextId++,
            x: this.run.player.x,
            y: this.run.player.y,
            vx: Math.cos(ang) * 320,
            vy: Math.sin(ang) * 320,
            r: evolved ? 17 : 12 + chakLv,
            dmg: (evolved ? 26 : 12 + chakLv * 3.8) * mult,
            color: 0xa5f3fc,
            life: 1.8,
            maxLife: 1.8,
            homing: false,
            boomerang: true,
            friendly: true,
            pierce: 99,
            style: 'chakram',
            heading: ang,
          });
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

  private updateMizuKit(dt: number): void {
    const mult = this.damageMultiplier();

    // Skill 1: Tidal Surge (concentric moonlit waves that push back & SOAK enemies!)
    const tidLv = this.run.skills.mizu_tidal;
    if (tidLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_tidal');
      this.cdPrimary -= dt;
      if (this.cdPrimary <= 0) {
        this.cdPrimary = evolved ? 0.95 : Math.max(1.25, 2.35 - tidLv * 0.22);
        const rad = evolved ? 185 : 122 + tidLv * 15;
        const dmg = (evolved ? 24 : 9 + tidLv * 4) * mult;
        this.events.emit({ type: 'shockwave', x: this.run.player.x, y: this.run.player.y, maxR: rad, color: 0x2dd4bf });
        if (evolved) {
          this.events.emit({ type: 'shockwave', x: this.run.player.x, y: this.run.player.y, maxR: rad * 0.72, color: 0xfbbf24 });
        }
        for (const en of this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, rad)) {
          en.soakedSec = 4.0;
          const ang = Math.atan2(en.y - this.run.player.y, en.x - this.run.player.x);
          en.x += Math.cos(ang) * (evolved ? 38 : 26);
          en.y += Math.sin(ang) * (evolved ? 38 : 26);
          this.damageEnemy(en, dmg);
        }
      }
    }

    // Skill 2: Blooming Lotus (glowing water-lily mines behind Mizu!)
    const lotLv = this.run.skills.mizu_lotus;
    if (lotLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_lotus');
      this.cdSecondary -= dt;
      if (this.cdSecondary <= 0 && this.run.lotuses.length < (evolved ? 10 : 6)) {
        this.cdSecondary = evolved ? 0.8 : Math.max(1.25, 2.4 - lotLv * 0.24);
        this.run.lotuses.push({
          id: this.nextId++,
          x: this.run.player.x,
          y: this.run.player.y,
          r: evolved ? 15 : 12,
          blastR: evolved ? 115 : 74 + lotLv * 10,
          dmg: (evolved ? 34 : 14 + lotLv * 5) * mult,
          life: 12,
          pulse: 0,
          color: 0xf9a8d4,
        });
      }
    }

    for (let i = this.run.lotuses.length - 1; i >= 0; i--) {
      const l = this.run.lotuses[i];
      l.life -= dt;
      l.pulse += dt * 4;
      const trigger = this.enemyHash.queryRadius(l.x, l.y, l.r + 22);
      if (trigger.length > 0 || l.life <= 0) {
        if (trigger.length > 0) {
          this.events.emit({ type: 'shockwave', x: l.x, y: l.y, maxR: l.blastR, color: l.color });
          this.events.emit({ type: 'burst', x: l.x, y: l.y, color: 0xfbbf24, count: 12 });
          for (const en of this.enemyHash.queryRadius(l.x, l.y, l.blastR)) {
            en.soakedSec = 3.5;
            this.damageEnemy(en, l.dmg);
          }
          if (this.run.evolvedSkills.includes('mizu_lotus')) {
            this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 4);
          }
        }
        this.run.lotuses.splice(i, 1);
      }
    }

    // Skill 3: Spirit Dragon (independent luminous Sky Dragon swimming through flocks!)
    const dragLv = this.run.skills.mizu_dragon;
    const evolvedDrag = this.run.evolvedSkills.includes('mizu_dragon');
    const boosted = this.run.ultimateActiveSec > 0;
    for (const d of this.run.dragons) {
      d.hitCd = Math.max(0, d.hitCd - dt);
      let targetX = this.run.player.x + Math.cos(this.run.runSec * 1.4 + d.id) * 140;
      let targetY = this.run.player.y + Math.sin(this.run.runSec * 1.4 + d.id) * 140;

      if (this.run.enemies.length > 0) {
        const near = this.enemyHash.queryRadius(d.x, d.y, 260);
        const pick = near.length > 0 ? near[0] : this.run.enemies[d.id % this.run.enemies.length];
        if (pick) {
          targetX = pick.x;
          targetY = pick.y;
        }
      }

      const desired = Math.atan2(targetY - d.y, targetX - d.x);
      let diff = desired - d.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      d.heading += diff * Math.min(1, dt * 6.5);

      const spd = (220 + dragLv * 20) * (boosted ? 1.4 : 1);
      d.x += Math.cos(d.heading) * spd * dt;
      d.y += Math.sin(d.heading) * spd * dt;
      d.tail.push({ x: d.x, y: d.y });
      if (d.tail.length > 18) d.tail.shift();

      if (d.hitCd <= 0) {
        const hits = this.enemyHash.queryRadius(d.x, d.y, 28);
        if (hits.length > 0) {
          d.hitCd = 0.18;
          const biteDmg = (evolvedDrag ? 26 : 11 + dragLv * 5) * mult * (boosted ? 1.5 : 1);
          for (const en of hits) {
            this.damageEnemy(en, biteDmg);
            this.events.emit({ type: 'burst', x: en.x, y: en.y, color: 0xfbbf24, count: 5 });
          }
        }
      }
    }

    // Skill 5: Coral Geyser (erupting bioluminescent hydro columns under dense packs!)
    const geyLv = this.run.skills.mizu_geyser;
    if (geyLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_geyser');
      this.cdAux1 -= dt;
      if (this.cdAux1 <= 0 && this.run.enemies.length > 0) {
        const near = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 285);
        if (near.length > 0) {
          this.cdAux1 = evolved ? 1.2 : Math.max(1.65, 3.0 - geyLv * 0.25);
          const count = evolved ? 3 : geyLv >= 3 ? 2 : 1;
          const rad = evolved ? 98 : 66 + geyLv * 7;
          const dmg = (evolved ? 34 : 15 + geyLv * 5) * mult;
          for (let k = 0; k < count; k++) {
            const t = near[(k * 2) % near.length];
            this.strikeSkyBolt(t.x, t.y, dmg, 0x38bdf8);
            this.events.emit({ type: 'shockwave', x: t.x, y: t.y, maxR: rad, color: 0x2dd4bf });
            for (const en of this.enemyHash.queryRadius(t.x, t.y, rad)) {
              en.soakedSec = 4.2;
              this.damageEnemy(en, dmg * 0.5);
            }
          }
        }
      }
    }

    // Skill 6: Pearl Ricochet (celestial pinball pearls bouncing rapidly across flocks!)
    const pearlLv = this.run.skills.mizu_pearls;
    if (pearlLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_pearls');
      this.cdAux2 -= dt;
      if (this.cdAux2 <= 0) {
        const near = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 290);
        if (near.length > 0) {
          this.cdAux2 = evolved ? 0.95 : Math.max(1.25, 2.2 - pearlLv * 0.18);
          const shots = evolved ? 2 : 1;
          for (let s = 0; s < shots; s++) {
            const t = near[s % near.length];
            const ang = Math.atan2(t.y - this.run.player.y, t.x - this.run.player.x);
            this.run.projectiles.push({
              id: this.nextId++,
              x: this.run.player.x,
              y: this.run.player.y,
              vx: Math.cos(ang) * 355,
              vy: Math.sin(ang) * 355,
              r: evolved ? 9 : 6.5,
              dmg: (evolved ? 26 : 12 + pearlLv * 4) * mult,
              color: 0xfde68a,
              life: 3.2,
              homing: false,
              friendly: true,
              pierce: 0,
              bounces: evolved ? 9 : 3 + pearlLv,
              style: 'pearl',
              heading: ang,
            });
          }
        }
      }
    }

    // Skill 7: Monsoon Needles (radial silver rain-needle storms soaking everything!)
    const monLv = this.run.skills.mizu_monsoon;
    if (monLv > 0) {
      const evolved = this.run.evolvedSkills.includes('mizu_monsoon');
      this.cdAux3 -= dt;
      if (this.cdAux3 <= 0) {
        this.cdAux3 = evolved ? 0.62 : Math.max(0.95, 1.85 - monLv * 0.16);
        const count = evolved ? 12 : 4 + monLv * 2;
        const baseA = this.run.runSec * 1.4;
        for (let k = 0; k < count; k++) {
          const ang = baseA + (Math.PI * 2 * k) / count;
          this.run.projectiles.push({
            id: this.nextId++,
            x: this.run.player.x,
            y: this.run.player.y,
            vx: Math.cos(ang) * 330,
            vy: Math.sin(ang) * 330,
            r: 5,
            dmg: (evolved ? 17 : 8 + monLv * 2.5) * mult,
            color: 0x99f6e4,
            life: 0.72,
            homing: false,
            friendly: true,
            pierce: evolved ? 2 : 1,
            style: 'needle',
            heading: ang,
          });
        }
      }
    }
  }

  // ===================== 3. VOLT (ABYSSAL MANTA) KIT =====================
  private updateVoltKit(dt: number): void {
    const mult = this.damageMultiplier();

    // Skill 1: Chain Arc (high-voltage jumping cyan lightning!)
    const chainLv = this.run.skills.volt_chain;
    if (chainLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_chain');
      this.cdPrimary -= dt;
      if (this.cdPrimary <= 0) {
        const near = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 235);
        if (near.length > 0) {
          this.cdPrimary = evolved ? 0.42 : Math.max(0.58, 1.15 - chainLv * 0.11);
          const bounces = evolved ? 10 : chainLv + 3;
          const dmg = (evolved ? 22 : 9 + chainLv * 3.5) * mult;
          let px = this.run.player.x;
          let py = this.run.player.y;
          const hitSet = new Set<number>();

          for (let b = 0; b < bounces; b++) {
            const cands = this.enemyHash
              .queryRadius(px, py, 175)
              .filter((e) => e.hp > 0 && !hitSet.has(e.id));
            if (cands.length === 0) break;
            const next = cands[0];
            hitSet.add(next.id);
            this.run.arcs.push({ x1: px, y1: py, x2: next.x, y2: next.y, color: 0x22d3ee, life: 1, width: evolved ? 3.5 : 2.6 });
            this.damageEnemy(next, dmg);
            px = next.x;
            py = next.y;
          }
        }
      }
    }

    // Skill 2: Tesla Pylons (floating plasma conductors linked by live ELECTRIC FENCES!)
    const pyLv = this.run.skills.volt_pylons;
    if (pyLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_pylons');
      this.cdSecondary -= dt;
      const maxPylons = evolved ? 7 : Math.min(6, 2 + pyLv);
      if (this.cdSecondary <= 0) {
        this.cdSecondary = evolved ? 1.5 : Math.max(2.0, 3.6 - pyLv * 0.35);
        this.run.pylons.push({
          id: this.nextId++,
          x: this.run.player.x,
          y: this.run.player.y,
          life: evolved ? 12 : 8.5,
          maxLife: evolved ? 12 : 8.5,
          dmg: (evolved ? 20 : 8 + pyLv * 3.5) * mult,
          color: 0xa78bfa,
        });
        if (this.run.pylons.length > maxPylons) this.run.pylons.shift();
      }
    }

    // Electric fences between nearby pylons slice everything crossing!
    this.cdPylonTick -= dt;
    for (let i = this.run.pylons.length - 1; i >= 0; i--) {
      this.run.pylons[i].life -= dt;
      if (this.run.pylons[i].life <= 0) this.run.pylons.splice(i, 1);
    }
    if (this.cdPylonTick <= 0 && this.run.pylons.length >= 2) {
      this.cdPylonTick = 0.22;
      const linkDist = this.run.evolvedSkills.includes('volt_pylons') ? 270 : 210;
      for (let i = 0; i < this.run.pylons.length; i++) {
        for (let j = i + 1; j < this.run.pylons.length; j++) {
          const a = this.run.pylons[i];
          const b = this.run.pylons[j];
          if (Math.hypot(a.x - b.x, a.y - b.y) <= linkDist) {
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            for (const en of this.enemyHash.queryRadius(mx, my, linkDist * 0.6)) {
              if (pointToSegmentDist(en.x, en.y, a.x, a.y, b.x, b.y) < en.r + 12) {
                this.damageEnemy(en, a.dmg);
              }
            }
          }
        }
      }
    }

    // Skill 3: Ball Lightning (slow drifting crackling Plasma Spheres!)
    const plLv = this.run.skills.volt_plasma;
    if (plLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_plasma');
      this.cdTertiary -= dt;
      if (this.cdTertiary <= 0) {
        this.cdTertiary = evolved ? 1.4 : Math.max(1.9, 3.2 - plLv * 0.28);
        const ang = this.run.player.heading;
        this.run.projectiles.push({
          id: this.nextId++,
          x: this.run.player.x,
          y: this.run.player.y,
          vx: Math.cos(ang) * 95,
          vy: Math.sin(ang) * 95,
          r: evolved ? 22 : 14 + plLv * 1.5,
          dmg: (evolved ? 18 : 7 + plLv * 3) * mult,
          color: 0x7dd3fc,
          life: evolved ? 4.5 : 3.4,
          homing: false,
          friendly: true,
          pierce: 99,
          style: 'plasma',
          heading: ang,
          zapCd: 0,
        });
      }
    }

    // Volt's innate Electrified Silk Ribbon (stronger with Thunder Cage skill!)
    const cageLv = this.run.skills.volt_cage;
    if (this.run.ribbon.length > 4) {
      this.cdRibbonZap -= dt;
      if (this.cdRibbonZap <= 0) {
        this.cdRibbonZap = Math.max(0.18, 0.42 - cageLv * 0.05);
        const reach = 32 + cageLv * 10;
        const zapDmg = (5 + cageLv * 3) * mult;
        let zaps = 0;
        for (let i = 0; i < this.run.ribbon.length && zaps < 3 + cageLv; i += 3) {
          const pt = this.run.ribbon[i];
          const near = this.enemyHash.queryRadius(pt.x, pt.y, reach);
          if (near.length > 0) {
            this.run.arcs.push({ x1: pt.x, y1: pt.y, x2: near[0].x, y2: near[0].y, color: 0xa78bfa, life: 1 });
            this.damageEnemy(near[0], zapDmg);
            zaps += 1;
          }
        }
      }
    }

    // Skill 5: Ion Railbeam (screen-piercing high-voltage railgun bolt fired ahead!)
    const railLv = this.run.skills.volt_railgun;
    if (railLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_railgun');
      this.cdAux1 -= dt;
      if (this.cdAux1 <= 0) {
        this.cdAux1 = evolved ? 1.4 : Math.max(1.85, 3.2 - railLv * 0.25);
        const ang = this.run.player.heading;
        const len = evolved ? 460 : 340 + railLv * 22;
        const dmg = (evolved ? 48 : 20 + railLv * 7) * mult;
        const offsets = evolved ? [-16, 16] : [0];
        const nx = -Math.sin(ang);
        const ny = Math.cos(ang);
        for (const off of offsets) {
          const sx = this.run.player.x + nx * off;
          const sy = this.run.player.y + ny * off;
          const ex = sx + Math.cos(ang) * len;
          const ey = sy + Math.sin(ang) * len;
          this.run.arcs.push({ x1: sx, y1: sy, x2: ex, y2: ey, color: 0x38bdf8, life: 1.25, width: evolved ? 6.5 : 4.8 });
          for (const en of this.run.enemies) {
            if (en.hp > 0 && pointToSegmentDist(en.x, en.y, sx, sy, ex, ey) < en.r + (evolved ? 24 : 18)) {
              this.damageEnemy(en, dmg);
              this.events.emit({ type: 'burst', x: en.x, y: en.y, color: 0x38bdf8, count: 5 });
            }
          }
        }
        this.events.emit({ type: 'shockwave', x: this.run.player.x, y: this.run.player.y, maxR: 75, color: 0x38bdf8 });
      }
    }

    // Skill 6: Magnetic Pulse (yanks nearby flocks inward & blasts them with electric shock!)
    const novaLv = this.run.skills.volt_nova;
    if (novaLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_nova');
      this.cdAux2 -= dt;
      if (this.cdAux2 <= 0) {
        this.cdAux2 = evolved ? 2.1 : Math.max(2.6, 4.3 - novaLv * 0.32);
        const rad = evolved ? 220 : 145 + novaLv * 14;
        const dmg = (evolved ? 36 : 15 + novaLv * 5) * mult;
        this.events.emit({ type: 'shockwave', x: this.run.player.x, y: this.run.player.y, maxR: rad, color: 0xc084fc });
        for (const en of this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, rad)) {
          if (en.kind !== 'boss') {
            const dx = this.run.player.x - en.x;
            const dy = this.run.player.y - en.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d > 56) {
              en.x += (dx / d) * Math.min(d - 52, evolved ? 72 : 48);
              en.y += (dy / d) * Math.min(d - 52, evolved ? 72 : 48);
            }
          }
          this.run.arcs.push({ x1: this.run.player.x, y1: this.run.player.y, x2: en.x, y2: en.y, color: 0xc084fc, life: 0.9 });
          this.damageEnemy(en, dmg);
        }
      }
    }

    // Skill 7: Spark Drones (orbiting abyssal plasma drones continuously shocking foes!)
    const droneLv = this.run.skills.volt_drones;
    if (droneLv > 0) {
      const evolved = this.run.evolvedSkills.includes('volt_drones');
      this.run.orbitAngle += (evolved ? 3.8 : 2.5 + droneLv * 0.25) * dt;
      this.cdAux3 -= dt;
      if (this.cdAux3 <= 0) {
        this.cdAux3 = evolved ? 0.36 : Math.max(0.5, 0.95 - droneLv * 0.08);
        const count = evolved ? 4 : Math.min(3, Math.ceil(droneLv / 2) + 1);
        const orbitR = evolved ? 72 : 58;
        const dmg = (evolved ? 20 : 9 + droneLv * 3.2) * mult;
        for (let i = 0; i < count; i++) {
          const a = this.run.orbitAngle + (Math.PI * 2 * i) / count;
          const dx = this.run.player.x + Math.cos(a) * orbitR;
          const dy = this.run.player.y + Math.sin(a) * orbitR;
          const near = this.enemyHash.queryRadius(dx, dy, evolved ? 155 : 120);
          if (near.length > 0) {
            this.run.arcs.push({ x1: dx, y1: dy, x2: near[0].x, y2: near[0].y, color: 0x67e8f9, life: 0.85, width: 2.2 });
            this.damageEnemy(near[0], dmg);
          }
        }
      }
    }
  }

  // ===================== 4. NOCTIS (ASTRAL OWL) KIT =====================
  private updateNoctisKit(dt: number): void {
    const mult = this.damageMultiplier();

    // Skill 1: Moon Feathers (homing silver daggers prioritizing toughest targets!)
    const fLv = this.run.skills.noctis_feathers;
    if (fLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_feathers');
      this.cdPrimary -= dt;
      if (this.cdPrimary <= 0 && this.run.enemies.length > 0) {
        const near = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 320);
        if (near.length > 0) {
          near.sort((a, b) => b.maxHp - a.maxHp);
          this.cdPrimary = evolved ? 0.45 : Math.max(0.62, 1.2 - fLv * 0.11);
          const count = evolved ? 5 : Math.min(4, fLv + 1);
          for (let i = 0; i < count; i++) {
            const t = near[i % near.length];
            const ang = Math.atan2(t.y - this.run.player.y, t.x - this.run.player.x) + (i - (count - 1) / 2) * 0.16;
            this.run.projectiles.push({
              id: this.nextId++,
              x: this.run.player.x,
              y: this.run.player.y,
              vx: Math.cos(ang) * 330,
              vy: Math.sin(ang) * 330,
              r: 6.5,
              dmg: (evolved ? 20 : 10 + fLv * 3.5) * mult,
              color: 0xc4b5fd,
              life: 1.9,
              homing: true,
              friendly: true,
              pierce: evolved ? 3 : 1,
              style: 'feather',
              heading: ang,
            });
          }
        }
      }
    }

    // Skill 2: Starlight Totems (crystal Moon Turrets sniping shadows!)
    const tLv = this.run.skills.noctis_totem;
    if (tLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_totem');
      this.cdSecondary -= dt;
      const maxTotems = evolved ? 5 : Math.min(4, 1 + Math.ceil(tLv / 2));
      if (this.cdSecondary <= 0) {
        this.cdSecondary = evolved ? 2.2 : Math.max(2.8, 4.6 - tLv * 0.35);
        this.run.totems.push({
          id: this.nextId++,
          x: this.run.player.x,
          y: this.run.player.y,
          life: evolved ? 12 : 9,
          maxLife: evolved ? 12 : 9,
          cd: 0.25,
          dmg: (evolved ? 24 : 11 + tLv * 4) * mult,
          color: 0xfde047,
        });
        if (this.run.totems.length > maxTotems) this.run.totems.shift();
      }
    }

    for (let i = this.run.totems.length - 1; i >= 0; i--) {
      const tot = this.run.totems[i];
      tot.life -= dt;
      tot.cd -= dt;
      if (tot.cd <= 0) {
        const evolved = this.run.evolvedSkills.includes('noctis_totem');
        const hits = this.enemyHash.queryRadius(tot.x, tot.y, 240);
        if (hits.length > 0) {
          tot.cd = evolved ? 0.38 : 0.68;
          const shots = evolved ? 2 : 1;
          for (let s = 0; s < Math.min(shots, hits.length); s++) {
            const target = hits[s];
            this.run.arcs.push({ x1: tot.x, y1: tot.y, x2: target.x, y2: target.y, color: 0xfde047, life: 0.9, width: 2.8 });
            this.damageEnemy(target, tot.dmg);
          }
        }
      }
      if (tot.life <= 0) this.run.totems.splice(i, 1);
    }

    // Skill 3: Silver Gale (conical fan of razor feathers!)
    const gLv = this.run.skills.noctis_gale;
    if (gLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_gale');
      this.cdTertiary -= dt;
      if (this.cdTertiary <= 0) {
        this.cdTertiary = evolved ? 0.75 : Math.max(1.05, 1.9 - gLv * 0.16);
        const fanCount = evolved ? 7 : 2 + gLv;
        const spread = 0.9;
        for (let k = 0; k < fanCount; k++) {
          const frac = fanCount > 1 ? k / (fanCount - 1) - 0.5 : 0;
          const ang = this.run.player.heading + frac * spread;
          this.run.projectiles.push({
            id: this.nextId++,
            x: this.run.player.x,
            y: this.run.player.y,
            vx: Math.cos(ang) * 310,
            vy: Math.sin(ang) * 310,
            r: 7,
            dmg: (evolved ? 20 : 9 + gLv * 3.5) * mult,
            color: 0xe0e7ff,
            life: 0.85,
            homing: false,
            friendly: true,
            pierce: evolved ? 5 : 2,
            style: 'feather',
            heading: ang,
          });
        }
      }
    }

    // Skill 5: Nebula Well (cosmic black hole pulling enemies inward then imploding!)
    const gravLv = this.run.skills.noctis_gravity;
    if (gravLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_gravity');
      this.cdAux1 -= dt;
      if (this.cdAux1 <= 0 && this.run.zones.length < 6) {
        const near = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 290);
        if (near.length > 0) {
          this.cdAux1 = evolved ? 2.4 : Math.max(3.0, 5.0 - gravLv * 0.36);
          const t = near[0];
          const dur = evolved ? 3.4 : 2.5 + gravLv * 0.15;
          this.run.zones.push({
            id: this.nextId++,
            kind: 'gravity',
            x: t.x,
            y: t.y,
            r: evolved ? 132 : 84 + gravLv * 9,
            poly: [],
            life: dur,
            maxLife: dur,
            tickCd: 0.25,
            dmg: (evolved ? 22 : 9 + gravLv * 3.5) * mult,
            color: 0x818cf8,
          });
        }
      }
    }

    // Skill 6: Star Tether (links nearby foes in a blazing golden constellation & shatters them!)
    const conLv = this.run.skills.noctis_constellation;
    if (conLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_constellation');
      this.cdAux2 -= dt;
      if (this.cdAux2 <= 0) {
        const near = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 290);
        if (near.length >= 2) {
          this.cdAux2 = evolved ? 1.55 : Math.max(2.0, 3.6 - conLv * 0.3);
          const count = Math.min(near.length, evolved ? 8 : conLv + 3);
          const linked = near.slice(0, count);
          const dmg = (evolved ? 38 : 16 + conLv * 5) * mult;
          for (let i = 0; i < linked.length; i++) {
            const a = linked[i];
            const b = linked[(i + 1) % linked.length];
            this.run.arcs.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, color: 0xfef08a, life: 1.2, width: 2.8 });
            this.damageEnemy(a, dmg);
            this.events.emit({ type: 'burst', x: a.x, y: a.y, color: 0xfde047, count: 6 });
          }
        }
      }
    }

    // Skill 7: Lunar Moons (orbiting silver crescents slicing foes & erasing enemy orbs!)
    const orbLv = this.run.skills.noctis_orbit;
    if (orbLv > 0) {
      const evolved = this.run.evolvedSkills.includes('noctis_orbit');
      const count = evolved ? 4 : Math.min(3, Math.ceil(orbLv / 2) + 1);
      const orbitR = evolved ? 88 : 70 + orbLv * 3;
      this.run.orbitAngle += (evolved ? 4.2 : 2.6 + orbLv * 0.28) * dt;
      const dmg = (evolved ? 18 : 6 + orbLv * 2.5) * mult * dt * 10;
      for (let i = 0; i < count; i++) {
        const a = this.run.orbitAngle + (Math.PI * 2 * i) / count;
        const mx = this.run.player.x + Math.cos(a) * orbitR;
        const my = this.run.player.y + Math.sin(a) * orbitR;
        for (const en of this.enemyHash.queryRadius(mx, my, 28)) {
          if (Math.hypot(mx - en.x, my - en.y) < en.r + 14) {
            this.damageEnemy(en, dmg);
          }
        }
        // Erase hostile enemy projectiles on contact!
        for (let pi = this.run.projectiles.length - 1; pi >= 0; pi--) {
          const pr = this.run.projectiles[pi];
          if (!pr.friendly && Math.hypot(mx - pr.x, my - pr.y) < pr.r + 16) {
            this.events.emit({ type: 'burst', x: pr.x, y: pr.y, color: 0xe0e7ff, count: 4 });
            this.run.projectiles.splice(pi, 1);
          }
        }
      }
    }
  }

  // ===================== 5. SYLVA (BLOSSOM STAG) KIT =====================
  private updateSylvaKit(dt: number): void {
    const mult = this.damageMultiplier();

    // Skill 1: Blossom Ring (swirling sakura petal cyclone orbiting Sylva!)
    const pLv = this.run.skills.sylva_petals;
    if (pLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_petals');
      const count = evolved ? 10 : pLv * 2 + 1;
      const orbitR = evolved ? 72 : 56 + pLv * 4;
      this.run.orbitAngle += (evolved ? 4.8 : 2.9 + pLv * 0.32) * dt;
      const dmg = (evolved ? 15 : 4.5 + pLv * 2) * mult * dt * 11;

      for (let i = 0; i < count; i++) {
        const a = this.run.orbitAngle + (Math.PI * 2 * i) / count;
        const px = this.run.player.x + Math.cos(a) * orbitR;
        const py = this.run.player.y + Math.sin(a) * orbitR;
        for (const en of this.enemyHash.queryRadius(px, py, 26)) {
          if (Math.hypot(px - en.x, py - en.y) < en.r + 13) {
            this.damageEnemy(en, dmg);
          }
        }
      }
    }

    // Skill 2: Spore Grove (blooming emerald zones along Sylva's path!)
    const sLv = this.run.skills.sylva_spores;
    if (sLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_spores');
      this.cdSecondary -= dt;
      if (this.cdSecondary <= 0 && this.run.zones.length < 6) {
        this.cdSecondary = evolved ? 1.5 : Math.max(2.1, 3.8 - sLv * 0.35);
        const dur = evolved ? 5.0 : 3.4 + sLv * 0.3;
        this.run.zones.push({
          id: this.nextId++,
          kind: 'garden',
          x: this.run.player.x,
          y: this.run.player.y,
          r: evolved ? 112 : 68 + sLv * 9,
          poly: [],
          life: dur,
          maxLife: dur,
          tickCd: 0.25,
          dmg: (evolved ? 16 : 6 + sLv * 2.8) * mult,
          color: 0x34d399,
        });
      }
    }

    // Skill 3: Starlight Antlers (twin flanking emerald crescent arcs!)
    const tLv = this.run.skills.sylva_thorns;
    if (tLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_thorns');
      this.cdTertiary -= dt;
      if (this.cdTertiary <= 0) {
        this.cdTertiary = evolved ? 0.72 : Math.max(1.0, 1.85 - tLv * 0.16);
        for (const side of [-Math.PI / 2, Math.PI / 2]) {
          const ang = this.run.player.heading + side;
          this.run.projectiles.push({
            id: this.nextId++,
            x: this.run.player.x + Math.cos(ang) * 14,
            y: this.run.player.y + Math.sin(ang) * 14,
            vx: Math.cos(ang) * 300,
            vy: Math.sin(ang) * 300,
            r: evolved ? 24 : 16 + tLv * 2,
            dmg: (evolved ? 26 : 12 + tLv * 4) * mult,
            color: 0x86efac,
            life: 0.85,
            homing: false,
            friendly: true,
            pierce: evolved ? 9 : 4 + tLv,
            style: 'slash',
            heading: ang,
          });
        }
      }
    }

    // Skill 5: Bramble Lash (glowing thorny emerald spirit vines lashing enemy clusters!)
    const vineLv = this.run.skills.sylva_vines;
    if (vineLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_vines');
      this.cdAux1 -= dt;
      if (this.cdAux1 <= 0) {
        const near = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 240);
        if (near.length > 0) {
          this.cdAux1 = evolved ? 1.0 : Math.max(1.35, 2.5 - vineLv * 0.22);
          const whips = evolved ? 4 : vineLv >= 3 ? 2 : 1;
          const dmg = (evolved ? 34 : 15 + vineLv * 5) * mult;
          for (let w = 0; w < whips; w++) {
            const target = near[w % near.length];
            const ang = Math.atan2(target.y - this.run.player.y, target.x - this.run.player.x);
            const len = evolved ? 220 : 165 + vineLv * 12;
            const ex = this.run.player.x + Math.cos(ang) * len;
            const ey = this.run.player.y + Math.sin(ang) * len;
            this.run.arcs.push({ x1: this.run.player.x, y1: this.run.player.y, x2: ex, y2: ey, color: 0x10b981, life: 1.0, width: evolved ? 4.8 : 3.6 });
            for (const en of this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, len + 18)) {
              if (pointToSegmentDist(en.x, en.y, this.run.player.x, this.run.player.y, ex, ey) < en.r + 18) {
                en.soakedSec = 2.6;
                this.damageEnemy(en, dmg);
              }
            }
          }
        }
      }
    }

    // Skill 6: Monarch Bloom (homing glowing sakura butterflies + healing pollen burst!)
    const polLv = this.run.skills.sylva_pollen;
    if (polLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_pollen');
      this.cdAux2 -= dt;
      if (this.cdAux2 <= 0) {
        this.cdAux2 = evolved ? 1.55 : Math.max(2.1, 3.6 - polLv * 0.28);
        const count = evolved ? 6 : polLv + 1;
        this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + (evolved ? 6 : 2 + Math.floor(polLv / 2)));
        for (let k = 0; k < count; k++) {
          const ang = (Math.PI * 2 * k) / count + this.run.runSec;
          this.run.projectiles.push({
            id: this.nextId++,
            x: this.run.player.x,
            y: this.run.player.y,
            vx: Math.cos(ang) * 230,
            vy: Math.sin(ang) * 230,
            r: evolved ? 8 : 6.5,
            dmg: (evolved ? 26 : 12 + polLv * 3.8) * mult,
            color: 0xf472b6,
            life: 2.8,
            homing: true,
            friendly: true,
            pierce: 0,
            style: 'butterfly',
            heading: ang,
          });
        }
      }
    }

    // Skill 7: Sylvan Eruption (cascading line of crystalline emerald root-spikes ahead!)
    const rootLv = this.run.skills.sylva_roots;
    if (rootLv > 0) {
      const evolved = this.run.evolvedSkills.includes('sylva_roots');
      this.cdAux3 -= dt;
      if (this.cdAux3 <= 0) {
        this.cdAux3 = evolved ? 1.45 : Math.max(1.9, 3.3 - rootLv * 0.26);
        const rays = evolved ? [-0.36, 0, 0.36] : [0];
        const spikes = evolved ? 4 : Math.min(4, 2 + Math.ceil(rootLv / 2));
        const dmg = (evolved ? 30 : 14 + rootLv * 4.5) * mult;
        for (const off of rays) {
          const ang = this.run.player.heading + off;
          for (let s = 1; s <= spikes; s++) {
            const sx = this.run.player.x + Math.cos(ang) * (s * 58);
            const sy = this.run.player.y + Math.sin(ang) * (s * 58);
            this.events.emit({ type: 'shockwave', x: sx, y: sy, maxR: 46 + rootLv * 4, color: 0x6ee7b7 });
            this.events.emit({ type: 'burst', x: sx, y: sy, color: 0x34d399, count: 6 });
            for (const en of this.enemyHash.queryRadius(sx, sy, 46 + rootLv * 4)) {
              this.damageEnemy(en, dmg);
            }
          }
        }
      }
    }
  }

  // ===================== 6. AURELIA (ECLIPSE PHOENIX) KIT =====================
  private updateAureliaKit(dt: number): void {
    const mult = this.damageMultiplier();

    // Skill 1: Sunflare Pillars (vertical golden light beams smiting enemy packs!)
    const pLv = this.run.skills.aurelia_pillars;
    if (pLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_pillars');
      this.cdPrimary -= dt;
      if (this.cdPrimary <= 0 && this.run.enemies.length > 0) {
        const near = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 280);
        if (near.length > 0) {
          this.cdPrimary = evolved ? 0.55 : Math.max(0.8, 1.65 - pLv * 0.16);
          const count = evolved ? 3 : pLv >= 3 ? 2 : 1;
          for (let k = 0; k < count; k++) {
            const target = near[Math.floor(Math.random() * near.length)];
            this.strikeSkyBolt(target.x, target.y, (evolved ? 32 : 15 + pLv * 5) * mult, 0xfbbf24);
            target.burnSec = 3.0;
            target.burnDps = (5 + pLv * 2) * mult;
          }
        }
      }
    }

    // Skill 2: Corona Halo (rhythmic molten-gold solar pulses!)
    const cLv = this.run.skills.aurelia_corona;
    if (cLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_corona');
      this.cdSecondary -= dt;
      if (this.cdSecondary <= 0) {
        this.cdSecondary = evolved ? 0.85 : Math.max(1.2, 2.3 - cLv * 0.2);
        const rad = evolved ? 175 : 115 + cLv * 14;
        const dmg = (evolved ? 22 : 9 + cLv * 3.5) * mult;
        this.events.emit({ type: 'shockwave', x: this.run.player.x, y: this.run.player.y, maxR: rad, color: 0xfb923c });
        for (const en of this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, rad)) {
          en.burnSec = 3.2;
          en.burnDps = (5 + cLv * 2) * mult;
          this.damageEnemy(en, dmg);
        }
      }
    }

    // Skill 3: Phoenix Plumes (blazing explosive solar ember volleys!)
    const eLv = this.run.skills.aurelia_embers;
    if (eLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_embers');
      this.cdTertiary -= dt;
      if (this.cdTertiary <= 0) {
        this.cdTertiary = evolved ? 0.62 : Math.max(0.9, 1.6 - eLv * 0.14);
        const count = evolved ? 6 : eLv + 1;
        for (let k = 0; k < count; k++) {
          const frac = count > 1 ? k / (count - 1) - 0.5 : 0;
          const ang = this.run.player.heading + frac * 0.75;
          this.run.projectiles.push({
            id: this.nextId++,
            x: this.run.player.x,
            y: this.run.player.y,
            vx: Math.cos(ang) * 290,
            vy: Math.sin(ang) * 290,
            r: evolved ? 8 : 6,
            dmg: (evolved ? 22 : 11 + eLv * 3.5) * mult,
            color: 0xfb7185,
            life: 1.4,
            homing: true,
            friendly: true,
            pierce: 1,
            style: 'ember',
            heading: ang,
          });
        }
      }
    }

    // Skill 5: Solar Cyclone (roaming blazing golden fire-whirlwinds hunting flocks!)
    const cycLv = this.run.skills.aurelia_wings;
    if (cycLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_wings');
      this.cdAux1 -= dt;
      const activeCyclones = this.run.zones.filter((z) => z.kind === 'fireVortex').length;
      if (this.cdAux1 <= 0 && activeCyclones < (evolved ? 3 : 2)) {
        this.cdAux1 = evolved ? 2.2 : Math.max(2.9, 4.8 - cycLv * 0.35);
        const count = evolved ? 2 : 1;
        for (let k = 0; k < count; k++) {
          const ang = this.run.player.heading + (k === 0 ? 0.35 : -0.35);
          const dur = evolved ? 4.6 : 3.2 + cycLv * 0.25;
          this.run.zones.push({
            id: this.nextId++,
            kind: 'fireVortex',
            x: this.run.player.x + Math.cos(ang) * 32,
            y: this.run.player.y + Math.sin(ang) * 32,
            vx: Math.cos(ang) * 115,
            vy: Math.sin(ang) * 115,
            r: evolved ? 78 : 50 + cycLv * 5,
            poly: [],
            life: dur,
            maxLife: dur,
            tickCd: 0.2,
            dmg: (evolved ? 20 : 8 + cycLv * 3.2) * mult,
            color: 0xf97316,
          });
        }
      }
    }

    // Skill 6: Supernova Chakram (blazing solar eclipse ring that boomerangs back!)
    const ringLv = this.run.skills.aurelia_flare;
    if (ringLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_flare');
      this.cdAux2 -= dt;
      if (this.cdAux2 <= 0) {
        this.cdAux2 = evolved ? 1.45 : Math.max(1.9, 3.2 - ringLv * 0.24);
        const count = evolved ? 2 : 1;
        for (let k = 0; k < count; k++) {
          const ang = this.run.player.heading + (k === 0 ? 0 : Math.PI);
          this.run.projectiles.push({
            id: this.nextId++,
            x: this.run.player.x,
            y: this.run.player.y,
            vx: Math.cos(ang) * 300,
            vy: Math.sin(ang) * 300,
            r: evolved ? 20 : 14 + ringLv * 1.4,
            dmg: (evolved ? 32 : 14 + ringLv * 4.5) * mult,
            color: 0xfde047,
            life: 2.0,
            maxLife: 2.0,
            homing: false,
            boomerang: true,
            friendly: true,
            pierce: 99,
            style: 'chakram',
            heading: ang,
          });
        }
      }
    }

    // Skill 7: Molten Rain (rapid explosive fiery sky-feathers saturating enemy pockets!)
    const rainLv = this.run.skills.aurelia_feathers;
    if (rainLv > 0) {
      const evolved = this.run.evolvedSkills.includes('aurelia_feathers');
      this.cdAux3 -= dt;
      if (this.cdAux3 <= 0 && this.run.enemies.length > 0) {
        const near = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 300);
        if (near.length > 0) {
          this.cdAux3 = evolved ? 0.36 : Math.max(0.55, 1.15 - rainLv * 0.11);
          const strikes = evolved ? 3 : rainLv >= 3 ? 2 : 1;
          const dmg = (evolved ? 26 : 12 + rainLv * 4) * mult;
          for (let s = 0; s < strikes; s++) {
            const t = near[Math.floor(Math.random() * near.length)];
            this.events.emit({ type: 'shockwave', x: t.x, y: t.y, maxR: 54, color: 0xfb923c });
            this.events.emit({ type: 'burst', x: t.x, y: t.y, color: 0xfde047, count: 8 });
            for (const en of this.enemyHash.queryRadius(t.x, t.y, 54)) {
              en.burnSec = 3.2;
              en.burnDps = Math.max(en.burnDps, (6 + rainLv * 2) * mult);
              this.damageEnemy(en, dmg);
            }
          }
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
      this.run.skills.kori_flare +
      this.run.skills.mizu_whirlpool +
      this.run.skills.volt_cage +
      this.run.skills.noctis_barrage +
      this.run.skills.sylva_sanctuary +
      this.run.skills.aurelia_eclipse;
    const dailySnapMult = this.run.dailyChallenge?.mutatorId === 'hyper_ribbon' ? 1.4 : 1;
    const sakuraSnapMult = this.run.mapId === 'sakura_shrine' ? 1.15 : 1;
    const snapDmg =
      (26 +
        this.save.upgrades.silkReach * 9 +
        this.run.skills.silkOverdrive * 8 +
        loopSkillLv * 12) *
      this.damageMultiplier() *
      dailySnapMult *
      sakuraSnapMult;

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

    const totalSnapped = hits + interactiveHits;
    if (totalSnapped > 0) {
      this.save.totalSnaps += 1;
      this.run.flowCombo = Math.min(5, this.run.flowCombo + 1);
      this.run.flowTimerSec = 6.5;
      if (totalSnapped > this.run.bestSnap) this.run.bestSnap = totalSnapped;
      if (totalSnapped > this.save.bestSnap) this.save.bestSnap = totalSnapped;
      this.addUltimateCharge(Math.min(0.32, 0.08 + totalSnapped * 0.028));

      // Character-Unique Epic Loop-Snap Finishers!
      if (this.run.spiritId === 'kori') {
        const evolved = this.run.evolvedSkills.includes('kori_flare');
        const flareLv = this.run.skills.kori_flare;
        for (const g of this.run.gems) {
          if (Math.hypot(g.x - center.x, g.y - center.y) < center.radius + 190) g.magnetized = true;
        }
        if (flareLv > 0 || evolved) {
          this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + (evolved ? 12 : 5));
        }
        const flares = evolved ? 10 : 3 + flareLv * 2;
        for (let k = 0; k < flares; k++) {
          const ang = (Math.PI * 2 * k) / flares;
          this.run.projectiles.push({
            id: this.nextId++,
            x: center.x,
            y: center.y,
            vx: Math.cos(ang) * 260,
            vy: Math.sin(ang) * 260,
            r: 6,
            dmg: (12 + flareLv * 4) * this.damageMultiplier(),
            color: 0xfde047,
            life: 2.0,
            homing: true,
            friendly: true,
            pierce: 0,
            style: 'foxfire',
            heading: ang,
          });
        }
      } else if (this.run.spiritId === 'mizu') {
        const evolved = this.run.evolvedSkills.includes('mizu_whirlpool');
        const whirlLv = this.run.skills.mizu_whirlpool;
        const dur = evolved ? 4.0 : 2.3 + whirlLv * 0.35;
        this.run.zones.push({
          id: this.nextId++,
          kind: 'vortex',
          x: center.x,
          y: center.y,
          r: Math.max(95, center.radius + 45 + whirlLv * 14),
          poly,
          life: dur,
          maxLife: dur,
          tickCd: 0.22,
          dmg: (11 + whirlLv * 5) * this.damageMultiplier(),
          color: spirit.primaryColor,
        });
        if (whirlLv > 0) {
          this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 6);
        }
      } else if (this.run.spiritId === 'volt') {
        const evolved = this.run.evolvedSkills.includes('volt_cage');
        const cageLv = this.run.skills.volt_cage;
        const dur = evolved ? 4.4 : 3.0 + cageLv * 0.3;
        this.run.zones.push({
          id: this.nextId++,
          kind: 'thunderCage',
          x: center.x,
          y: center.y,
          r: Math.max(90, center.radius + 32),
          poly,
          life: dur,
          maxLife: dur,
          tickCd: evolved ? 0.16 : 0.25,
          dmg: (13 + cageLv * 5) * this.damageMultiplier(),
          color: spirit.primaryColor,
        });
        // Immediate celebratory Sky-Bolt right at the loop center!
        this.strikeSkyBolt(center.x, center.y, (18 + cageLv * 6) * this.damageMultiplier(), 0xe879f9);
      } else if (this.run.spiritId === 'noctis') {
        const evolved = this.run.evolvedSkills.includes('noctis_barrage');
        const barLv = this.run.skills.noctis_barrage;
        const count = evolved ? 14 : 6 + barLv * 2;
        for (let k = 0; k < count; k++) {
          const ang = (Math.PI * 2 * k) / count;
          this.run.projectiles.push({
            id: this.nextId++,
            x: center.x,
            y: center.y,
            vx: Math.cos(ang) * 320,
            vy: Math.sin(ang) * 320,
            r: 7,
            dmg: (13 + barLv * 4) * this.damageMultiplier(),
            color: 0xc4b5fd,
            life: 1.5,
            homing: false,
            friendly: true,
            pierce: 3,
            style: 'feather',
            heading: ang,
          });
        }
        if (evolved) this.run.timeSlowSec = Math.max(this.run.timeSlowSec, 1.4);
      } else if (this.run.spiritId === 'sylva') {
        const evolved = this.run.evolvedSkills.includes('sylva_sanctuary');
        const sanLv = this.run.skills.sylva_sanctuary;
        const dur = evolved ? 5.0 : 3.4 + sanLv * 0.35;
        this.run.zones.push({
          id: this.nextId++,
          kind: 'garden',
          x: center.x,
          y: center.y,
          r: Math.max(96, center.radius + 35 + sanLv * 12),
          poly,
          life: dur,
          maxLife: dur,
          tickCd: 0.25,
          dmg: (11 + sanLv * 4) * this.damageMultiplier(),
          color: 0x34d399,
        });
        this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 10 + sanLv * 4);
      } else if (this.run.spiritId === 'aurelia') {
        const evolved = this.run.evolvedSkills.includes('aurelia_eclipse');
        const ecLv = this.run.skills.aurelia_eclipse;
        const pillars = evolved ? 4 : 1 + Math.ceil(ecLv / 2);
        this.events.emit({ type: 'shockwave', x: center.x, y: center.y, maxR: center.radius + 90, color: 0xfbbf24 });
        for (let k = 0; k < pillars; k++) {
          const a = (Math.PI * 2 * k) / pillars;
          const dist = k === 0 ? 0 : 48;
          this.strikeSkyBolt(
            center.x + Math.cos(a) * dist,
            center.y + Math.sin(a) * dist,
            (22 + ecLv * 7) * this.damageMultiplier(),
            0xfbbf24,
          );
        }
      }

      this.events.emit({
        type: 'loop_snap',
        x: center.x,
        y: center.y,
        poly,
        hits: totalSnapped,
        combo: this.run.flowCombo,
        color: spirit.primaryColor,
        finisher: spirit.loopFinisherName,
      });
    }

    this.run.ribbon = [{ x: this.run.player.x, y: this.run.player.y }];
  }

  private updateZones(dt: number): void {
    for (let i = this.run.zones.length - 1; i >= 0; i--) {
      const z = this.run.zones[i];
      z.life -= dt;
      z.tickCd -= dt;

      if (z.kind === 'vortex' || z.kind === 'gravity') {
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
      } else if (z.kind === 'fireVortex') {
        // Roaming Solar Cyclone steers softly toward nearby flocks!
        const near = this.enemyHash.queryRadius(z.x, z.y, 240);
        if (near.length > 0) {
          const ang = Math.atan2(near[0].y - z.y, near[0].x - z.x);
          z.vx = (z.vx ?? 0) + (Math.cos(ang) * 135 - (z.vx ?? 0)) * Math.min(1, dt * 3);
          z.vy = (z.vy ?? 0) + (Math.sin(ang) * 135 - (z.vy ?? 0)) * Math.min(1, dt * 3);
        }
        z.x += (z.vx ?? 0) * dt;
        z.y += (z.vy ?? 0) * dt;
      }

      if (z.tickCd <= 0) {
        z.tickCd = 0.26;
        const affected = this.enemyHash.queryRadius(z.x, z.y, z.r);
        for (const en of affected) {
          this.damageEnemy(en, z.dmg);
          if (z.kind === 'fireVortex') {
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

      if (p.boomerang && p.maxLife) {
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
        const near = this.enemyHash.queryRadius(p.x, p.y, 280);
        const target = near.length > 0 ? near[0] : this.run.enemies[0];
        if (target) {
          const ang = Math.atan2(target.y - p.y, target.x - p.x);
          p.vx += Math.cos(ang) * 620 * dt;
          p.vy += Math.sin(ang) * 620 * dt;
          const spd = Math.hypot(p.vx, p.vy);
          if (spd > 315) {
            p.vx = (p.vx / spd) * 315;
            p.vy = (p.vy / spd) * 315;
          }
          p.heading = Math.atan2(p.vy, p.vx);
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Special: Volt's Ball Lightning continuously radiates radial arcs!
      if (p.style === 'plasma') {
        p.zapCd = (p.zapCd ?? 0) - dt;
        if (p.zapCd <= 0) {
          p.zapCd = 0.24;
          const zapped = this.enemyHash.queryRadius(p.x, p.y, p.r + 75).slice(0, 3);
          for (const en of zapped) {
            this.run.arcs.push({ x1: p.x, y1: p.y, x2: en.x, y2: en.y, color: 0x7dd3fc, life: 0.85 });
            this.damageEnemy(en, p.dmg);
          }
        }
        if (p.life <= 0) this.run.projectiles.splice(i, 1);
        continue;
      }

      let remove = p.life <= 0;
      if (p.friendly) {
        const hits = this.enemyHash.queryRadius(p.x, p.y, p.r + 22);
        for (const en of hits) {
          if (en.id === p.lastHitId) continue;
          if (en.hp > 0 && Math.hypot(p.x - en.x, p.y - en.y) < en.r + p.r + 3) {
            this.damageEnemy(en, p.dmg);
            p.lastHitId = en.id;
            if (p.style === 'foxfire' || p.style === 'ember' || (p.style === 'chakram' && this.run.spiritId === 'aurelia')) {
              en.burnSec = 2.6;
              en.burnDps = Math.max(en.burnDps, 6 * this.damageMultiplier());
            } else if (p.style === 'pearl' || p.style === 'needle') {
              en.soakedSec = 3.5;
            } else if (p.style === 'butterfly') {
              this.events.emit({ type: 'burst', x: en.x, y: en.y, color: 0xf472b6, count: 6 });
            }
            if (p.bounces && p.bounces > 0) {
              // Celestial Pearl Pinball Ricochet!
              p.bounces -= 1;
              this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: 48, color: 0x2dd4bf });
              this.events.emit({ type: 'burst', x: en.x, y: en.y, color: 0xfde68a, count: 6 });
              const nextTargets = this.enemyHash
                .queryRadius(p.x, p.y, 240)
                .filter((cand) => cand.hp > 0 && cand.id !== en.id);
              if (nextTargets.length > 0) {
                const nt = nextTargets[0];
                const na = Math.atan2(nt.y - p.y, nt.x - p.x);
                const spd = Math.hypot(p.vx, p.vy) || 350;
                p.vx = Math.cos(na) * spd;
                p.vy = Math.sin(na) * spd;
                p.heading = na;
              } else {
                remove = true;
              }
              break;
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
        // Biome Pillars block hostile enemy projectiles for tactical cover!
        for (const obj of this.run.mapObjects) {
          if (obj.kind === 'pillar' && Math.hypot(p.x - obj.x, p.y - obj.y) < obj.r + p.r) {
            this.events.emit({ type: 'burst', x: p.x, y: p.y, color: obj.color, count: 4 });
            remove = true;
            break;
          }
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

  private spawnFlock(kind: EnemyKind, count: number): void {
    const baseAngle = Math.random() * Math.PI * 2;
    const dist = 330 + Math.random() * 60;
    const anchorX = this.run.player.x + Math.cos(baseAngle) * dist;
    const anchorY = this.run.player.y + Math.sin(baseAngle) * dist;
    const perpX = -Math.sin(baseAngle);
    const perpY = Math.cos(baseAngle);
    const scale = 1 + this.run.runSec / 50;

    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * 26;
      const back = Math.abs(i - (count - 1) / 2) * 14;
      const x = anchorX + perpX * offset + Math.cos(baseAngle) * back;
      const y = anchorY + perpY * offset + Math.sin(baseAngle) * back;
      this.pushEnemy(kind, x, y, scale);
    }
  }

  private pushEnemy(kind: EnemyKind, x: number, y: number, scale: number): void {
    const base = {
      id: this.nextId++,
      kind,
      animPhase: Math.random() * Math.PI * 2,
      kbVx: 0,
      kbVy: 0,
      aiState: 'approach' as const,
      aiTimer: 1.5 + Math.random() * 1.4,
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

    const ascHpMult = 1 + this.run.ascensionLevel * 0.28;
    const ascSpdMult = 1 + this.run.ascensionLevel * 0.05;
    const totalScale = scale * ascHpMult;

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
      const hp = Math.round(145 * totalScale);
      this.run.enemies.push({
        ...base,
        bossVariant: variant,
        bossTail: variant === 'serpent' ? Array.from({ length: 12 }, () => ({ x, y })) : undefined,
        chargePhase: variant === 'boar' ? 'idle' : undefined,
        chargeTimer: variant === 'boar' ? 2.4 : undefined,
        r: variant === 'boar' ? 30 : 26,
        hp,
        maxHp: hp,
        speed: (variant === 'mantis' ? 62 : variant === 'serpent' ? 54 : 44) * ascSpdMult,
        color: colors[variant],
        xpValue: 0,
        shootCd: 2.0,
      });
      this.events.emit({ type: 'boss_spawn', name: names[variant] });
    } else if (kind === 'beetle') {
      const hp = Math.round(24 * totalScale);
      this.run.enemies.push({ ...base, r: 17, hp, maxHp: hp, speed: 44 * ascSpdMult, color: 0xa855f7, xpValue: 15 });
    } else if (kind === 'splitter') {
      const hp = Math.round(16 * totalScale);
      this.run.enemies.push({ ...base, r: 15, hp, maxHp: hp, speed: 48 * ascSpdMult, color: 0x2dd4bf, xpValue: 11 });
    } else if (kind === 'caster') {
      const hp = Math.round(14 * totalScale);
      this.run.enemies.push({
        ...base,
        r: 14,
        hp,
        maxHp: hp,
        speed: 52 * ascSpdMult,
        color: 0xfb923c,
        xpValue: 13,
        aiTimer: 1.6 + Math.random(),
      });
    } else if (kind === 'mite') {
      const hp = Math.round(3.5 * totalScale);
      this.run.enemies.push({ ...base, r: 7.5, hp, maxHp: hp, speed: 94 * ascSpdMult, color: 0x5eead4, xpValue: 3 });
    } else if (kind === 'bramble') {
      const hp = Math.round(20 * totalScale);
      this.run.enemies.push({
        ...base,
        r: 16,
        hp,
        maxHp: hp,
        speed: 56 * ascSpdMult,
        color: 0x34d399,
        xpValue: 14,
        aiTimer: 1.5 + Math.random() * 0.9,
      });
    } else if (kind === 'pulsar') {
      const hp = Math.round(17 * totalScale);
      this.run.enemies.push({
        ...base,
        r: 15,
        hp,
        maxHp: hp,
        speed: 54 * ascSpdMult,
        color: 0xa78bfa,
        xpValue: 15,
        aiTimer: 1.8 + Math.random() * 0.8,
      });
    } else if (kind === 'nautilus') {
      const hp = Math.round(18 * totalScale);
      this.run.enemies.push({
        ...base,
        r: 15.5,
        hp,
        maxHp: hp,
        speed: 68 * ascSpdMult,
        color: 0x2dd4bf,
        xpValue: 14,
        aiTimer: 1.9 + Math.random() * 0.8,
      });
    } else if (kind === 'oni_mask') {
      const hp = Math.round(15 * totalScale);
      this.run.enemies.push({
        ...base,
        r: 14,
        hp,
        maxHp: hp,
        speed: 66 * ascSpdMult,
        color: 0xf472b6,
        xpValue: 15,
        aiTimer: 2.0 + Math.random() * 0.9,
      });
    } else if (kind === 'sun_golem') {
      const hp = Math.round(26 * totalScale);
      this.run.enemies.push({
        ...base,
        r: 17.5,
        hp,
        maxHp: hp,
        speed: 48 * ascSpdMult,
        color: 0xfbbf24,
        xpValue: 16,
        aiTimer: 2.2 + Math.random() * 0.8,
      });
    } else if (kind === 'crow') {
      const hp = Math.round(8 * totalScale);
      this.run.enemies.push({
        ...base,
        r: 11.5,
        hp,
        maxHp: hp,
        speed: 82 * ascSpdMult,
        color: 0xfb7185,
        xpValue: 9,
        aiTimer: 1.2 + Math.random() * 0.8,
      });
    } else {
      const biome = getMapDefinition(this.run.mapId);
      const hp = Math.round(5.5 * totalScale);
      this.run.enemies.push({ ...base, r: 12, hp, maxHp: hp, speed: 58 * ascSpdMult, color: biome.enemyTint, xpValue: 6 });
    }
  }

  private updateWaveSpawning(dt: number): void {
    this.spawnCd -= dt;
    const swarmFest = this.run.dailyChallenge?.mutatorId === 'swarm_fest';
    const cap = swarmFest ? 96 : 80;
    if (this.spawnCd <= 0 && this.run.enemies.length < cap) {
      this.spawnCd = Math.max(0.38, (swarmFest ? 1.12 : 1.48) - this.run.runSec * 0.006);
      const biome = getMapDefinition(this.run.mapId);
      const roster = biome.biomeRoster;
      const r = Math.random();
      if (this.run.runSec > 8 && r < 0.28) {
        // Biome-Exclusive Signature Enemy!
        this.spawnFlock(biome.signatureEnemy, swarmFest ? 3 : 2);
      } else if (this.run.runSec > 20 && r < 0.48) {
        this.spawnFlock(roster[2] ?? 'beetle', swarmFest ? 3 : 2);
      } else if (this.run.runSec > 14 && r < 0.66) {
        this.spawnFlock(roster[3] ?? 'splitter', swarmFest ? 3 : 2);
      } else if (this.run.runSec > 12 && r < 0.78) {
        this.spawnFlock('crow', swarmFest ? 4 : 3);
      } else {
        this.spawnFlock('moth', swarmFest ? 7 : this.run.runSec > 40 ? 5 : 4);
      }
    }

    this.bossCd -= dt;
    if (this.bossCd <= 0) {
      this.bossCd = this.run.dailyChallenge?.mutatorId === 'boss_rush' ? 26 : 52;
      this.spawnFlock('boss', 1);
    }
  }

  private updateEnemies(dt: number): void {
    for (let i = this.run.enemies.length - 1; i >= 0; i--) {
      const en = this.run.enemies[i];
      if (en.hp <= 0) {
        this.run.enemies.splice(i, 1);
        continue;
      }

      en.hitFlash = Math.max(0, en.hitFlash - dt * 7);
      if (en.soakedSec > 0) en.soakedSec = Math.max(0, en.soakedSec - dt);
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

      const grace = dist < 44 && en.kind !== 'boss' ? 0.82 : 1;
      const soakSlow = en.soakedSec > 0 ? 0.82 : 1;
      const timeSlow = this.run.timeSlowSec > 0 ? 0.3 : 1;
      let springSlow = 1;
      for (const obj of this.run.mapObjects) {
        if (obj.kind === 'spring' && obj.energy > 0 && Math.hypot(en.x - obj.x, en.y - obj.y) < obj.r) {
          springSlow = 0.62;
          break;
        }
      }
      const moveMult = soakSlow * timeSlow * springSlow;

      // Smooth elastic knockback decay on every enemy
      if (Math.abs(en.kbVx) > 0.5 || Math.abs(en.kbVy) > 0.5) {
        en.x += en.kbVx * dt;
        en.y += en.kbVy * dt;
        const decay = Math.pow(0.004, dt);
        en.kbVx *= decay;
        en.kbVy *= decay;
      }

      if (en.kind === 'crow') {
        // Rift Crow: approach -> lock on with red telegraph -> high-speed dive -> recover!
        en.aiTimer = (en.aiTimer ?? 1.2) - dt;
        if (en.aiState === 'approach') {
          en.x += (dx / dist) * en.speed * moveMult * dt;
          en.y += (dy / dist) * en.speed * moveMult * dt;
          if (dist < 210 && en.aiTimer <= 0) {
            en.aiState = 'telegraph';
            en.aiTimer = 0.62;
            en.aimDirX = dx / dist;
            en.aimDirY = dy / dist;
          }
        } else if (en.aiState === 'telegraph') {
          en.rot = Math.atan2(en.aimDirY ?? 0, en.aimDirX ?? 1);
          if (en.aiTimer <= 0) {
            en.aiState = 'action';
            en.aiTimer = 0.46;
          }
        } else if (en.aiState === 'action') {
          en.rot = Math.atan2(en.aimDirY ?? 0, en.aimDirX ?? 1);
          en.x += (en.aimDirX ?? 0) * 310 * timeSlow * dt;
          en.y += (en.aimDirY ?? 0) * 310 * timeSlow * dt;
          if (en.aiTimer <= 0) {
            en.aiState = 'recover';
            en.aiTimer = 0.75;
          }
        } else {
          en.x += (en.aimDirX ?? 0) * 45 * timeSlow * dt;
          en.y += (en.aimDirY ?? 0) * 45 * timeSlow * dt;
          if (en.aiTimer <= 0) {
            en.aiState = 'approach';
            en.aiTimer = 1.6;
          }
        }
      } else if (en.kind === 'caster') {
        // Lantern Wraith: kites smoothly at ~170px, charges lantern, fires slow cursed orbs!
        en.aiTimer = (en.aiTimer ?? 1.8) - dt;
        const desiredDist = 175;
        if (en.aiState === 'telegraph') {
          // Hover while lantern flares bright
          en.x += -Math.sin(ang) * 28 * moveMult * dt;
          en.y += Math.cos(ang) * 28 * moveMult * dt;
          if (en.aiTimer <= 0) {
            en.aiState = 'approach';
            en.aiTimer = 2.6;
            this.run.projectiles.push({
              id: this.nextId++,
              x: en.x + Math.cos(ang) * 14,
              y: en.y + Math.sin(ang) * 14,
              vx: Math.cos(ang) * 112,
              vy: Math.sin(ang) * 112,
              r: 5.5,
              dmg: 11,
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
          if (dist < 260 && en.aiTimer <= 0) {
            en.aiState = 'telegraph';
            en.aiTimer = 0.72;
          }
        }
      } else if (en.kind === 'splitter') {
        // Void Jelly: rhythmic jellyfish pulse-thrust propulsion!
        const pulseThrust = 0.45 + 0.95 * Math.max(0, Math.sin(this.run.runSec * 6 + en.animPhase));
        en.x += (dx / dist) * en.speed * pulseThrust * moveMult * dt;
        en.y += (dy / dist) * en.speed * pulseThrust * moveMult * dt;
      } else if (en.kind === 'beetle') {
        // Obsidian Scarab: opens shell & scuttles 45% faster below half HP!
        const enragedBoost = en.hp < en.maxHp * 0.52 ? 1.45 : 1;
        en.x += (dx / dist) * en.speed * enragedBoost * moveMult * dt;
        en.y += (dy / dist) * en.speed * enragedBoost * moveMult * dt;
      } else if (en.kind === 'moth') {
        // Wisp-Moth: graceful sinusoidal fluttering weave!
        const weaveAng = ang + Math.sin(this.run.runSec * 4.2 + en.animPhase) * 0.42;
        en.rot = weaveAng;
        en.x += Math.cos(weaveAng) * en.speed * grace * moveMult * dt;
        en.y += Math.sin(weaveAng) * en.speed * grace * moveMult * dt;
      } else if (en.kind === 'mite') {
        const skitter = ang + Math.sin(this.run.runSec * 9 + en.animPhase) * 0.35;
        en.rot = skitter;
        en.x += Math.cos(skitter) * en.speed * grace * moveMult * dt;
        en.y += Math.sin(skitter) * en.speed * grace * moveMult * dt;
      } else if (en.kind === 'bramble') {
        // Whispering Grove: Bramble Stalker surges in thorny root-lunges!
        en.aiTimer = (en.aiTimer ?? 1.6) - dt;
        if (en.aiState === 'action') {
          en.x += (dx / dist) * en.speed * 1.95 * moveMult * dt;
          en.y += (dy / dist) * en.speed * 1.95 * moveMult * dt;
          if (en.aiTimer <= 0) {
            en.aiState = 'approach';
            en.aiTimer = 1.9;
          }
        } else {
          en.x += (dx / dist) * en.speed * 0.85 * moveMult * dt;
          en.y += (dy / dist) * en.speed * 0.85 * moveMult * dt;
          if (dist < 220 && en.aiTimer <= 0) {
            en.aiState = 'action';
            en.aiTimer = 0.6;
            this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: 46, color: 0x34d399 });
          }
        }
      } else if (en.kind === 'pulsar') {
        // Astral Nebula: Nebula Pulsar orbits & fires a 3-orb cosmic spread!
        en.aiTimer = (en.aiTimer ?? 1.9) - dt;
        const desiredDist = 185;
        if (en.aiState === 'telegraph') {
          en.x += -Math.sin(ang) * 35 * moveMult * dt;
          en.y += Math.cos(ang) * 35 * moveMult * dt;
          if (en.aiTimer <= 0) {
            en.aiState = 'approach';
            en.aiTimer = 2.8;
            for (const off of [-0.32, 0, 0.32]) {
              const a = ang + off;
              this.run.projectiles.push({
                id: this.nextId++,
                x: en.x + Math.cos(a) * 14,
                y: en.y + Math.sin(a) * 14,
                vx: Math.cos(a) * 116,
                vy: Math.sin(a) * 116,
                r: 5.5,
                dmg: 11,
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
          if (dist < 265 && en.aiTimer <= 0) {
            en.aiState = 'telegraph';
            en.aiTimer = 0.78;
          }
        }
      } else if (en.kind === 'nautilus') {
        // Sunken Sanctum: Abyssal Nautilus jet-spirals around the player & vents aqua orbs!
        en.aiTimer = (en.aiTimer ?? 2.0) - dt;
        const spiralSign = en.id % 2 === 0 ? 1 : -1;
        const spiralAng = ang + spiralSign * 0.62;
        const jet = 0.65 + 0.7 * Math.max(0, Math.sin(this.run.runSec * 5.2 + en.animPhase));
        en.rot = spiralAng;
        en.x += Math.cos(spiralAng) * en.speed * jet * moveMult * dt;
        en.y += Math.sin(spiralAng) * en.speed * jet * moveMult * dt;
        if (dist < 235 && en.aiTimer <= 0) {
          en.aiTimer = 2.7;
          for (const off of [-0.2, 0.2]) {
            const a = ang + off;
            this.run.projectiles.push({
              id: this.nextId++,
              x: en.x,
              y: en.y,
              vx: Math.cos(a) * 122,
              vy: Math.sin(a) * 122,
              r: 5,
              dmg: 10,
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
        en.aiTimer = (en.aiTimer ?? 2.1) - dt;
        if (en.aiState === 'telegraph') {
          if (en.aiTimer <= 0) {
            en.aiState = 'approach';
            en.aiTimer = 2.6;
            const flank = ang + (en.id % 2 === 0 ? 0.68 : -0.68);
            const jump = Math.min(105, Math.max(0, dist - 95));
            this.events.emit({ type: 'burst', x: en.x, y: en.y, color: 0xf472b6, count: 8 });
            en.x += Math.cos(flank) * jump;
            en.y += Math.sin(flank) * jump;
            this.events.emit({ type: 'burst', x: en.x, y: en.y, color: 0xfde68a, count: 8 });
          }
        } else {
          en.x += (dx / dist) * en.speed * moveMult * dt;
          en.y += (dy / dist) * en.speed * moveMult * dt;
          if (dist < 240 && dist > 115 && en.aiTimer <= 0) {
            en.aiState = 'telegraph';
            en.aiTimer = 0.55;
          }
        }
      } else if (en.kind === 'sun_golem') {
        // Solar Citadel: Solar Sentinel charges a glowing radial Solar Nova ring!
        en.aiTimer = (en.aiTimer ?? 2.2) - dt;
        if (en.aiState === 'telegraph') {
          en.x += (dx / dist) * en.speed * 0.25 * moveMult * dt;
          en.y += (dy / dist) * en.speed * 0.25 * moveMult * dt;
          if (en.aiTimer <= 0) {
            en.aiState = 'approach';
            en.aiTimer = 2.9;
            this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: 86, color: 0xf97316 });
            this.events.emit({ type: 'burst', x: en.x, y: en.y, color: 0xfde047, count: 12 });
            if (this.run.player.invulnSec <= 0 && dist < 82) {
              this.hurtPlayer(14);
            }
          }
        } else {
          en.x += (dx / dist) * en.speed * moveMult * dt;
          en.y += (dy / dist) * en.speed * moveMult * dt;
          if (dist < 135 && en.aiTimer <= 0) {
            en.aiState = 'telegraph';
            en.aiTimer = 0.85;
          }
        }
      } else if (en.kind === 'boss' && en.bossVariant === 'boar') {
        // Eclipse Boar: idle -> glowing red charge telegraph -> high-speed lunge!
        en.chargeTimer = (en.chargeTimer ?? 2.2) - dt;
        if (en.chargePhase === 'idle') {
          en.x += (dx / dist) * en.speed * moveMult * dt;
          en.y += (dy / dist) * en.speed * moveMult * dt;
          if (en.chargeTimer <= 0) {
            en.chargePhase = 'telegraph';
            en.chargeTimer = 0.9;
            en.chargeDirX = dx / dist;
            en.chargeDirY = dy / dist;
          }
        } else if (en.chargePhase === 'telegraph') {
          // Hold position while red telegraph lane warns the player!
          en.rot = Math.atan2(en.chargeDirY ?? 0, en.chargeDirX ?? 1);
          if (en.chargeTimer <= 0) {
            en.chargePhase = 'charging';
            en.chargeTimer = 0.65;
            this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: 85, color: 0xf97316 });
          }
        } else if (en.chargePhase === 'charging') {
          en.x += (en.chargeDirX ?? 0) * 320 * timeSlow * dt;
          en.y += (en.chargeDirY ?? 0) * 320 * timeSlow * dt;
          if (en.chargeTimer <= 0) {
            en.chargePhase = 'idle';
            en.chargeTimer = 2.8;
            this.events.emit({ type: 'shockwave', x: en.x, y: en.y, maxR: 95, color: 0xf97316 });
          }
        }
      } else if (en.kind === 'boss' && en.bossVariant === 'serpent') {
        // Masked Serpent: sinuous weaving slither + multi-segment trailing body!
        const weave = Math.sin(this.run.runSec * 3.4) * 0.55;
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
          en.shootCd = 2.3;
          for (let k = -2; k <= 2; k++) {
            const a = ang + k * 0.24;
            this.run.projectiles.push({
              id: this.nextId++,
              x: en.x,
              y: en.y,
              vx: Math.cos(a) * 110,
              vy: Math.sin(a) * 110,
              r: 6,
              dmg: 14,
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
      } else if (en.kind === 'boss' && en.bossVariant === 'mantis') {
        // Void Mantis: agile strafing + twin crossing scythe crescents!
        const strafe = ang + Math.sin(this.run.runSec * 2.2) * 0.65;
        en.x += Math.cos(strafe) * en.speed * moveMult * dt;
        en.y += Math.sin(strafe) * en.speed * moveMult * dt;
        en.shootCd -= dt;
        if (en.shootCd <= 0) {
          en.shootCd = 1.9;
          for (const off of [-0.22, 0.22]) {
            const a = ang + off;
            this.run.projectiles.push({
              id: this.nextId++,
              x: en.x,
              y: en.y,
              vx: Math.cos(a) * 165,
              vy: Math.sin(a) * 165,
              r: 12,
              dmg: 16,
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
        this.hurtPlayer(en.kind === 'boss' ? 20 : 11);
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

      if (d < pullR || g.magnetized) {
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
        } else {
          this.run.xp += g.value;
          if (this.run.xp >= this.run.xpNeed) {
            this.run.xp -= this.run.xpNeed;
            this.run.level += 1;
            this.run.xpNeed = Math.round(this.run.xpNeed * 1.28 + 10);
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
      const d = Math.hypot(this.run.player.x - ch.x, this.run.player.y - ch.y);
      if (d < this.run.player.r + 24) {
        this.run.chests.splice(i, 1);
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
        if (pick.id === 'mizu_dragon' && this.run.dragons.length === 0) {
          this.spawnSpiritDragon();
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

  private damageEnemy(en: EnemyEntity, amount: number): void {
    if (en.hp <= 0) return;
    const soakBonus = en.soakedSec > 0 ? 1.4 : 1;
    const critChance = this.save.upgrades.critResonance * 0.07;
    const isCrit = critChance > 0 && Math.random() < critChance;
    const finalDmg = amount * soakBonus * (isCrit ? 2 : 1);
    en.hp -= finalDmg;
    en.hitFlash = 1;
    // Elastic knockback impulse away from Spirit (armored Beetles & Bosses resist knockback!)
    if (en.kind !== 'boss') {
      const kbDx = en.x - this.run.player.x;
      const kbDy = en.y - this.run.player.y;
      const kbD = Math.hypot(kbDx, kbDy) || 1;
      const kbStrength = en.kind === 'beetle' ? 42 : 115;
      en.kbVx = (kbDx / kbD) * kbStrength;
      en.kbVy = (kbDy / kbD) * kbStrength;
    }
    if (isCrit && finalDmg >= 8) {
      this.events.emit({ type: 'crit_hit', x: en.x, y: en.y, dmg: Math.round(finalDmg) });
    }
    if (en.hp > 0) return;

    this.run.kills += 1;
    this.save.totalKills += 1;
    this.addUltimateCharge(en.kind === 'boss' ? 0.35 : 0.018);

    // Void Jelly splits into 3 skittering Void Mites on death!
    if (en.kind === 'splitter' && this.run.enemies.length < 95) {
      const scale = 1 + this.run.runSec / 50;
      for (let m = 0; m < 3; m++) {
        const a = (Math.PI * 2 * m) / 3 + Math.random() * 0.6;
        this.pushEnemy('mite', en.x + Math.cos(a) * 18, en.y + Math.sin(a) * 18, scale);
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
    const greed =
      (1 + this.save.upgrades.essenceGreed * 0.25 + (spiritDef.essenceBonus ?? 0)) *
      (1 + (this.run.flowCombo - 1) * 0.15) *
      dailyEssence *
      ascEssence *
      mapEssence;
    this.events.emit({ type: 'enemy_cleansed', x: en.x, y: en.y, color: en.color, isBoss: en.kind === 'boss' });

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
      // Drop a radiant Boss Relic Chest right where the Boss fell!
      this.run.chests.push({
        id: this.nextId++,
        x: en.x,
        y: en.y,
        pulse: 0,
        bossName: bossLabel,
      });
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
    this.run.player.hp = Math.max(0, this.run.player.hp - dmg);
    this.run.player.invulnSec = 0.6;
    this.events.emit({ type: 'player_hit', x: this.run.player.x, y: this.run.player.y });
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
  }

  private spawnMapObject(kind: MapObjectKind, x: number, y: number, color: number): MapObjectEntity {
    const dirAng = Math.random() * Math.PI * 2;
    const isSpring = kind === 'spring';
    const isShrine = kind === 'shrine';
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
        const springs = this.run.mapObjects.filter((o) => o.kind === 'spring').length;
        const pillars = this.run.mapObjects.filter((o) => o.kind === 'pillar').length;
        const roll = Math.random();
        let kind: MapObjectKind;
        let color = biome.accentColor;

        if (activeShrines < (this.run.mapId === 'whispering_grove' ? 2 : 1) && roll < 0.32) {
          kind = 'shrine';
          color = biome.accentColor;
        } else if (springs < 2 && roll < 0.48) {
          kind = 'spring';
          color = biome.terrainColor;
        } else if (pillars < 3 && roll < 0.66) {
          kind = 'pillar';
          color = biome.gridColor;
        } else if (roll < 0.84) {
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

    let ev: ActiveMapEvent;
    if (kind === 'firefly_migration') {
      ev = {
        kind,
        title: this.run.mapId === 'astral_nebula' ? 'Stardust Drift' : 'Golden Firefly Migration',
        subtitle: 'Catch or Loop-Snap wisps for Essence & Ult!',
        remainingSec: 14,
        maxSec: 14,
        x: px,
        y: py,
        r: 0,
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
        subtitle: 'Bait swarms into impact zones & claim Star Shards!',
        remainingSec: 13,
        maxSec: 13,
        x: px,
        y: py,
        r: 0,
        progress: 0,
        targetProgress: 1,
        color: 0xf97316,
        fireflies: [],
        meteors: [],
        spawnCd: 0.35,
      };
    } else {
      const ang = Math.random() * Math.PI * 2;
      const rx = px + Math.cos(ang) * 185;
      const ry = py + Math.sin(ang) * 185;
      ev = {
        kind: 'ritual_circle',
        title: 'Sacred Ritual Circle',
        subtitle: 'Weave inside the glowing mandala to purify the arena!',
        remainingSec: 18,
        maxSec: 18,
        x: rx,
        y: ry,
        r: 105,
        progress: 0,
        targetProgress: 4.5,
        color: biome.accentColor,
        fireflies: [],
        meteors: [],
        spawnCd: 0.9,
      };
    }

    this.run.activeEvent = ev;
    this.events.emit({ type: 'map_event_start', title: ev.title, color: ev.color });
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
        this.mapEventCd = 34 + Math.random() * 6;
        this.triggerMapEvent();
      }
      return;
    }

    ev.remainingSec -= dt;
    const px = this.run.player.x;
    const py = this.run.player.y;

    if (ev.kind === 'firefly_migration') {
      ev.spawnCd -= dt;
      if (ev.spawnCd <= 0 && ev.fireflies.length < 16) {
        ev.spawnCd = 0.55;
        const side = Math.random() < 0.5 ? -1 : 1;
        const fx = px + side * 320;
        const fy = py + (Math.random() - 0.5) * 320;
        ev.fireflies.push({
          id: this.nextId++,
          x: fx,
          y: fy,
          vx: -side * (85 + Math.random() * 45),
          vy: (Math.random() - 0.5) * 45,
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
        if (dist > 620) ev.fireflies.splice(i, 1);
      }
    } else if (ev.kind === 'meteor_shower') {
      ev.spawnCd -= dt;
      if (ev.spawnCd <= 0 && ev.meteors.length < 6) {
        ev.spawnCd = 0.85;
        const ang = Math.random() * Math.PI * 2;
        const rad = 70 + Math.random() * 190;
        ev.meteors.push({
          id: this.nextId++,
          x: px + Math.cos(ang) * rad,
          y: py + Math.sin(ang) * rad,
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
