import { createEventBus } from '../core/eventBus';
import { computeOfflineShrineEssence, loadSave, persistSave } from '../core/saveManager';
import type {
  BossVariant,
  ChestReward,
  DraftChoice,
  EnemyEntity,
  EnemyKind,
  GameEventBus,
  RunState,
  SanctuaryUpgradeId,
  SaveData,
  SkillId,
  SpiritId,
} from '../core/types';
import { BIOMES, getBiomeIndexForTime } from '../data/biomes';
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
    mizu_tidal: 0,
    mizu_lotus: 0,
    mizu_dragon: 0,
    mizu_whirlpool: 0,
    volt_chain: 0,
    volt_pylons: 0,
    volt_plasma: 0,
    volt_cage: 0,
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

  // Per-kit ability cooldowns
  private cdPrimary = 0.4;
  private cdSecondary = 1.6;
  private cdTertiary = 1.2;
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

  /**
   * Starts a run with the selected Spirit (or an optional preview Spirit via "Try Free"!).
   */
  public startRun(overrideSpiritId?: SpiritId): RunState {
    const spiritId = overrideSpiritId ?? this.save.selectedSpirit;
    this.run = this.createFreshRunState(spiritId, 'playing');
    this.spawnCd = 0.25;
    this.bossCd = 40;
    this.bossCount = 0;
    this.cdPrimary = 0.4;
    this.cdSecondary = 1.4;
    this.cdTertiary = 1.0;
    this.cdRibbonZap = 0;
    this.cdPylonTick = 0;
    this.cdUltTick = 0;

    // Choreographed welcoming V-flock
    this.spawnFlock('moth', 6);
    return this.run;
  }

  public returnToMenu(bankEssence = true): void {
    if (bankEssence && this.run.phase === 'playing') {
      this.bankRunStats(1);
    }
    this.run.phase = 'menu';
    this.run.spiritId = this.save.selectedSpirit;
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

    this.run.draftChoices = [];
    this.run.phase = 'playing';
  }

  public rerollDraftChoices(): boolean {
    if (this.run.phase !== 'draft') return false;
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

    const nextBiome = getBiomeIndexForTime(this.run.runSec);
    if (nextBiome !== this.run.biomeIndex) {
      this.run.biomeIndex = nextBiome;
      this.events.emit({ type: 'biome_shift', biomeName: BIOMES[nextBiome].name });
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
    const maxSpeed = spirit.baseSpeed * (1 + this.run.skills.swiftHarmony * 0.1);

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
    } else {
      this.run.player.vx *= Math.pow(0.06, dt);
      this.run.player.vy *= Math.pow(0.06, dt);
    }

    this.run.player.x += this.run.player.vx * dt;
    this.run.player.y += this.run.player.vy * dt;

    // Sample Aurora Silk Ribbon & check Loop-Snap!
    const loopBonusSkill =
      this.run.skills.kori_flare + this.run.skills.mizu_whirlpool + this.run.skills.volt_cage;
    const maxRibbonPts = Math.round(
      44 *
        spirit.ribbonBonus *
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
    else this.updateVoltKit(dt);

    this.updateZones(dt);
    this.updateProjectiles(dt);
    this.updateEnemies(dt);
    this.updateGems(dt);
    this.updateChests(dt);

    // Decay transient VFX arrays
    this.run.arcs = this.run.arcs.filter((a) => (a.life -= dt * 5.2) > 0);
    this.run.skyBolts = this.run.skyBolts.filter((b) => (b.life -= dt * 3.8) > 0);

    return this.run;
  }

  private createFreshRunState(spiritId: SpiritId, phase: RunState['phase']): RunState {
    const spirit = SPIRIT_REGISTRY[spiritId];
    const maxHp = spirit.baseHp + this.save.upgrades.vitality * 25;
    const skills = createZeroSkills();
    skills[spirit.starterSkill] = 1;

    return {
      phase,
      spiritId,
      runSec: 0,
      biomeIndex: 0,
      kills: 0,
      bestSnap: 0,
      flowCombo: 1,
      flowTimerSec: 0,
      runEssence: 0,
      level: 1,
      xp: 0,
      xpNeed: 22,
      reviveUsed: false,
      rerollsLeft: 1,
      ultimateCharge: 0.35, // Starts partially charged so players reach their first epic Ult quickly!
      ultimateActiveSec: 0,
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
    const rate = 1 + this.run.skills.silkOverdrive * 0.25;
    this.run.ultimateCharge = Math.min(1, this.run.ultimateCharge + amount * rate);
  }

  private damageMultiplier(): number {
    return 1 + this.save.upgrades.astralMight * 0.2;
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
  }

  // ===================== LOOP-SNAP FINISHERS =====================
  private checkLoopSnap(): void {
    const poly = detectRibbonLoop(this.run.ribbon, 10);
    if (!poly) return;

    const spirit = SPIRIT_REGISTRY[this.run.spiritId];
    const center = polygonCentroid(poly);
    const loopSkillLv =
      this.run.skills.kori_flare + this.run.skills.mizu_whirlpool + this.run.skills.volt_cage;
    const snapDmg =
      (26 +
        this.save.upgrades.silkReach * 9 +
        this.run.skills.silkOverdrive * 8 +
        loopSkillLv * 12) *
      this.damageMultiplier();

    let hits = 0;
    for (const en of this.run.enemies) {
      if (en.hp > 0 && pointInPolygon(en.x, en.y, poly)) {
        hits += 1;
        this.damageEnemy(en, snapDmg);
      }
    }

    for (const g of this.run.gems) {
      if (pointInPolygon(g.x, g.y, poly)) g.magnetized = true;
    }

    if (hits > 0) {
      this.run.flowCombo = Math.min(5, this.run.flowCombo + 1);
      this.run.flowTimerSec = 6.5;
      if (hits > this.run.bestSnap) this.run.bestSnap = hits;
      this.addUltimateCharge(Math.min(0.32, 0.08 + hits * 0.028));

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
      }

      this.events.emit({
        type: 'loop_snap',
        x: center.x,
        y: center.y,
        poly,
        hits,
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

      if (z.kind === 'vortex') {
        for (const en of this.enemyHash.queryRadius(z.x, z.y, z.r + 30)) {
          en.soakedSec = 2.5;
          const dx = z.x - en.x;
          const dy = z.y - en.y;
          const d = Math.hypot(dx, dy) || 1;
          en.x += (dx / d) * 145 * dt;
          en.y += (dy / d) * 145 * dt;
        }
      }

      if (z.tickCd <= 0) {
        z.tickCd = 0.26;
        const affected = this.enemyHash.queryRadius(z.x, z.y, z.r);
        for (const en of affected) {
          this.damageEnemy(en, z.dmg);
          if (z.kind === 'thunderCage') {
            this.run.arcs.push({ x1: z.x, y1: z.y, x2: en.x, y2: en.y, color: z.color, life: 0.9 });
            if (Math.random() < 0.25) {
              this.run.skyBolts.push({ x: en.x, y: en.y, color: 0xe879f9, life: 0.85 });
            }
          }
        }
      }

      if (z.life <= 0) this.run.zones.splice(i, 1);
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.run.projectiles.length - 1; i >= 0; i--) {
      const p = this.run.projectiles[i];
      p.life -= dt;

      if (p.friendly && p.homing && this.run.enemies.length > 0) {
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
          if (en.hp > 0 && Math.hypot(p.x - en.x, p.y - en.y) < en.r + p.r + 3) {
            this.damageEnemy(en, p.dmg);
            if (p.style === 'foxfire') {
              en.burnSec = 2.4;
              en.burnDps = Math.max(en.burnDps, 5 * this.damageMultiplier());
            }
            if (p.pierce > 0) {
              p.pierce -= 1;
            } else {
              remove = true;
              break;
            }
          }
        }
      } else if (
        this.run.player.invulnSec <= 0 &&
        Math.hypot(p.x - this.run.player.x, p.y - this.run.player.y) < p.r + this.run.player.r
      ) {
        this.hurtPlayer(p.dmg);
        remove = true;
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
      const hp = Math.round(145 * scale);
      this.run.enemies.push({
        ...base,
        bossVariant: variant,
        bossTail: variant === 'serpent' ? Array.from({ length: 12 }, () => ({ x, y })) : undefined,
        chargePhase: variant === 'boar' ? 'idle' : undefined,
        chargeTimer: variant === 'boar' ? 2.4 : undefined,
        r: variant === 'boar' ? 30 : 26,
        hp,
        maxHp: hp,
        speed: variant === 'mantis' ? 62 : variant === 'serpent' ? 54 : 44,
        color: colors[variant],
        xpValue: 0,
        shootCd: 2.0,
      });
      this.events.emit({ type: 'boss_spawn', name: names[variant] });
    } else if (kind === 'beetle') {
      const hp = Math.round(22 * scale);
      this.run.enemies.push({ ...base, r: 16, hp, maxHp: hp, speed: 43, color: 0xa855f7, xpValue: 14 });
    } else if (kind === 'crow') {
      const hp = Math.round(7 * scale);
      this.run.enemies.push({ ...base, r: 10, hp, maxHp: hp, speed: 92, color: 0xfb7185, xpValue: 8 });
    } else {
      const hp = Math.round(5.5 * scale);
      this.run.enemies.push({ ...base, r: 11, hp, maxHp: hp, speed: 58, color: 0x818cf8, xpValue: 6 });
    }
  }

  private updateWaveSpawning(dt: number): void {
    this.spawnCd -= dt;
    if (this.spawnCd <= 0 && this.run.enemies.length < 78) {
      this.spawnCd = Math.max(0.42, 1.5 - this.run.runSec * 0.006);
      const r = Math.random();
      if (this.run.runSec > 32 && r < 0.2) this.spawnFlock('beetle', 2);
      else if (this.run.runSec > 15 && r < 0.45) this.spawnFlock('crow', 3);
      else this.spawnFlock('moth', this.run.runSec > 40 ? 5 : 4);
    }

    this.bossCd -= dt;
    if (this.bossCd <= 0) {
      this.bossCd = 55;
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

      if (en.kind === 'boss' && en.bossVariant === 'boar') {
        // Eclipse Boar: idle -> glowing red charge telegraph -> high-speed lunge!
        en.chargeTimer = (en.chargeTimer ?? 2.2) - dt;
        if (en.chargePhase === 'idle') {
          en.x += (dx / dist) * en.speed * soakSlow * dt;
          en.y += (dy / dist) * en.speed * soakSlow * dt;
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
          en.x += (en.chargeDirX ?? 0) * 320 * dt;
          en.y += (en.chargeDirY ?? 0) * 320 * dt;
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
        en.x += Math.cos(moveAng) * en.speed * soakSlow * dt;
        en.y += Math.sin(moveAng) * en.speed * soakSlow * dt;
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
        en.x += Math.cos(strafe) * en.speed * soakSlow * dt;
        en.y += Math.sin(strafe) * en.speed * soakSlow * dt;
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
        en.x += (dx / dist) * en.speed * grace * soakSlow * dt;
        en.y += (dy / dist) * en.speed * grace * soakSlow * dt;
      }

      if (this.run.player.invulnSec <= 0 && dist < en.r + this.run.player.r) {
        this.hurtPlayer(en.kind === 'boss' ? 20 : 11);
      }
    }
  }

  private updateGems(dt: number): void {
    const pullR = 96 * (1 + this.save.upgrades.magnetPull * 0.28 + this.run.skills.swiftHarmony * 0.24);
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
    const greed = 1 + this.save.upgrades.essenceGreed * 0.25;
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
    en.hp -= amount * soakBonus;
    en.hitFlash = 1;
    if (en.hp > 0) return;

    this.run.kills += 1;
    this.addUltimateCharge(en.kind === 'boss' ? 0.35 : 0.018);

    const greed = (1 + this.save.upgrades.essenceGreed * 0.25) * (1 + (this.run.flowCombo - 1) * 0.15);
    this.events.emit({ type: 'enemy_cleansed', x: en.x, y: en.y, color: en.color, isBoss: en.kind === 'boss' });

    if (en.kind === 'boss') {
      const ess = Math.round(45 * greed);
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
    return [...evos, ...normals].slice(0, 3);
  }

  public getSkillDefinition(id: SkillId) {
    return SKILL_REGISTRY[id];
  }
}
