import { createEventBus } from '../core/eventBus';
import { computeOfflineShrineEssence, loadSave, persistSave } from '../core/saveManager';
import type {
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
import { SKILL_LIST, SKILL_REGISTRY } from '../data/skills';
import { SPIRIT_REGISTRY } from '../data/spirits';
import { detectRibbonLoop, pointInPolygon, polygonCentroid } from './ribbonSystem';
import { SpatialHash } from './spatialHash';

export interface JoystickInput {
  active: boolean;
  dx: number;
  dy: number;
}

export class LumenWeaveEngine {
  public readonly events: GameEventBus = createEventBus();
  private save: SaveData;
  private run: RunState;
  private readonly enemyHash = new SpatialHash<EnemyEntity>(96);

  private nextId = 1;
  private spawnCd = 0;
  private bossCd = 55;
  private signatureCd = 0.6;
  private echoCd = 1.4;
  private starfallCd = 1.1;
  private ribbonZapCd = 0;
  private bossCount = 0;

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

  public startRun(): RunState {
    this.run = this.createFreshRunState(this.save.selectedSpirit, 'playing');
    this.spawnCd = 0.25;
    this.bossCd = 55;
    this.signatureCd = 0.5;
    this.echoCd = 1.4;
    this.starfallCd = 1.0;
    this.ribbonZapCd = 0;
    this.bossCount = 0;

    // Choreographed welcoming V-flock of Ink Moths
    this.spawnFlock('moth', 6);
    return this.run;
  }

  public returnToMenu(bankEssence = true): void {
    if (bankEssence && this.run.phase === 'playing') {
      this.bankRunStats(1);
    }
    this.run.phase = 'menu';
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

    // Gentle shockwave pushing nearby threats clear
    for (const en of this.run.enemies) {
      const dx = en.x - this.run.player.x;
      const dy = en.y - this.run.player.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 200) {
        en.x += (dx / d) * 140;
        en.y += (dy / d) * 140;
      }
    }
    this.events.emit({
      type: 'shockwave',
      x: this.run.player.x,
      y: this.run.player.y,
      maxR: 200,
      color: 0x5eead4,
    });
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
      this.run.player.hp = Math.min(this.run.player.maxHp, this.run.player.hp + 30);
    }

    this.run.draftChoices = [];
    this.run.phase = 'playing';
  }

  public rerollDraftChoices(): boolean {
    if (this.run.phase !== 'draft') return false;
    this.run.draftChoices = this.rollDraftChoices();
    return true;
  }

  public tick(rawDt: number, input: JoystickInput): RunState {
    if (this.run.phase !== 'playing') return this.run;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    this.run.runSec += dt;
    this.run.player.invulnSec = Math.max(0, this.run.player.invulnSec - dt);

    // Seamless Biome Shift check
    const nextBiome = getBiomeIndexForTime(this.run.runSec);
    if (nextBiome !== this.run.biomeIndex) {
      this.run.biomeIndex = nextBiome;
      this.events.emit({ type: 'biome_shift', biomeName: BIOMES[nextBiome].name });
    }

    // Flow Combo decay
    if (this.run.flowTimerSec > 0) {
      this.run.flowTimerSec -= dt;
      if (this.run.flowTimerSec <= 0) {
        this.run.flowCombo = 1;
      }
    }

    // Passive shield regen from Vitality Sanctuary upgrade
    if (this.save.upgrades.vitality > 0 && this.run.player.hp < this.run.player.maxHp) {
      this.run.player.hp = Math.min(
        this.run.player.maxHp,
        this.run.player.hp + this.save.upgrades.vitality * 0.55 * dt,
      );
    }

    const spirit = SPIRIT_REGISTRY[this.run.spiritId];
    const maxSpeed = spirit.baseSpeed * (1 + this.run.skills.swiftHarmony * 0.1);

    // Silky 1-thumb glide steering with soft inertia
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
    const maxRibbonPts = Math.round(
      44 *
        spirit.ribbonBonus *
        (1 + this.save.upgrades.silkReach * 0.22 + this.run.skills.spiritLanterns * 0.16),
    );
    const lastPt = this.run.ribbon[this.run.ribbon.length - 1];
    if (!lastPt || Math.hypot(this.run.player.x - lastPt.x, this.run.player.y - lastPt.y) >= 11) {
      this.run.ribbon.push({ x: this.run.player.x, y: this.run.player.y });
      if (this.run.ribbon.length > maxRibbonPts) this.run.ribbon.shift();
      this.checkLoopSnap();
    }

    // Rebuild Spatial Hash for O(1) combat broad-phase
    this.enemyHash.clear();
    for (const en of this.run.enemies) this.enemyHash.insert(en);

    this.updateWaveSpawning(dt);
    this.updateSpiritSignatureAttack(dt);
    this.updateActiveSkills(dt);
    this.updateZones(dt);
    this.updateProjectiles(dt);
    this.updateEnemies(dt);
    this.updateGems(dt);

    // Decay lightning arcs
    this.run.arcs = this.run.arcs.filter((arc) => {
      arc.life -= dt * 5.2;
      return arc.life > 0;
    });

    return this.run;
  }

  private createFreshRunState(spiritId: SpiritId, phase: RunState['phase']): RunState {
    const spirit = SPIRIT_REGISTRY[spiritId];
    const maxHp = spirit.baseHp + this.save.upgrades.vitality * 25;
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
      xpNeed: 24,
      reviveUsed: false,
      rerollsLeft: 1,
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
      zones: [],
      arcs: [],
      skills: {
        petals: 1,
        silkLightning: 0,
        echoPulse: 0,
        starfall: 0,
        spiritLanterns: 0,
        swiftHarmony: 0,
      },
      evolvedSkills: [],
      bladeAngle: 0,
      draftChoices: [],
    };
  }

  private damageMultiplier(): number {
    return 1 + this.save.upgrades.astralMight * 0.2;
  }

  private spawnFlock(kind: EnemyKind, count: number): void {
    const baseAngle = Math.random() * Math.PI * 2;
    const dist = 330 + Math.random() * 60;
    const anchorX = this.run.player.x + Math.cos(baseAngle) * dist;
    const anchorY = this.run.player.y + Math.sin(baseAngle) * dist;
    const perpX = -Math.sin(baseAngle);
    const perpY = Math.cos(baseAngle);
    const scale = 1 + this.run.runSec / 52;

    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * 26;
      const back = Math.abs(i - (count - 1) / 2) * 14;
      const x = anchorX + perpX * offset + Math.cos(baseAngle) * back;
      const y = anchorY + perpY * offset + Math.sin(baseAngle) * back;
      this.pushEnemy(kind, x, y, scale);
    }
  }

  private pushEnemy(kind: EnemyKind, x: number, y: number, scale: number): void {
    if (kind === 'boss') {
      const hp = Math.round(135 * scale);
      this.run.enemies.push({
        id: this.nextId++,
        kind: 'boss',
        x,
        y,
        vx: 0,
        vy: 0,
        r: 28,
        hp,
        maxHp: hp,
        speed: 45,
        color: 0xf43f5e,
        rot: 0,
        hitFlash: 0,
        xpValue: 0,
        shootCd: 2.2,
      });
      this.bossCount += 1;
      const bossNames = ['Masked Serpent', 'Eclipse Boar', 'Void Mantis'];
      this.events.emit({
        type: 'boss_spawn',
        name: bossNames[(this.bossCount - 1) % bossNames.length],
      });
      return;
    }

    if (kind === 'beetle') {
      const hp = Math.round(20 * scale);
      this.run.enemies.push({
        id: this.nextId++,
        kind,
        x,
        y,
        vx: 0,
        vy: 0,
        r: 16,
        hp,
        maxHp: hp,
        speed: 42,
        color: 0xa855f7,
        rot: 0,
        hitFlash: 0,
        xpValue: 14,
        shootCd: 0,
      });
    } else if (kind === 'crow') {
      const hp = Math.round(6 * scale);
      this.run.enemies.push({
        id: this.nextId++,
        kind,
        x,
        y,
        vx: 0,
        vy: 0,
        r: 10,
        hp,
        maxHp: hp,
        speed: 92,
        color: 0xfb7185,
        rot: 0,
        hitFlash: 0,
        xpValue: 8,
        shootCd: 0,
      });
    } else {
      const hp = Math.round(5 * scale);
      this.run.enemies.push({
        id: this.nextId++,
        kind: 'moth',
        x,
        y,
        vx: 0,
        vy: 0,
        r: 11,
        hp,
        maxHp: hp,
        speed: 58,
        color: 0x818cf8,
        rot: 0,
        hitFlash: 0,
        xpValue: 6,
        shootCd: 0,
      });
    }
  }

  private updateWaveSpawning(dt: number): void {
    this.spawnCd -= dt;
    const cap = 75;
    if (this.spawnCd <= 0 && this.run.enemies.length < cap) {
      this.spawnCd = Math.max(0.45, 1.55 - this.run.runSec * 0.006);
      const r = Math.random();
      if (this.run.runSec > 35 && r < 0.2) {
        this.spawnFlock('beetle', 2);
      } else if (this.run.runSec > 16 && r < 0.45) {
        this.spawnFlock('crow', 3);
      } else {
        this.spawnFlock('moth', this.run.runSec > 45 ? 5 : 4);
      }
    }

    this.bossCd -= dt;
    if (this.bossCd <= 0) {
      this.bossCd = 58;
      this.spawnFlock('boss', 1);
    }
  }

  /**
   * Each Spirit Animal has its own distinct Signature Auto-Attack!
   */
  private updateSpiritSignatureAttack(dt: number): void {
    this.signatureCd -= dt;
    if (this.signatureCd > 0) return;

    const spirit = SPIRIT_REGISTRY[this.run.spiritId];
    const mult = this.damageMultiplier();

    if (this.run.spiritId === 'kori') {
      // Kori (Aurora Fox): Twin Foxfire Wisps dart out to sear nearby Ink Spirits
      const nearby = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 240);
      if (nearby.length === 0) return;
      this.signatureCd = 1.15;
      for (let i = 0; i < 2; i++) {
        const target = nearby[i % nearby.length];
        const ang = Math.atan2(target.y - this.run.player.y, target.x - this.run.player.x);
        this.run.projectiles.push({
          id: this.nextId++,
          x: this.run.player.x,
          y: this.run.player.y,
          vx: Math.cos(ang) * 260,
          vy: Math.sin(ang) * 260,
          r: 6,
          dmg: 8 * mult,
          color: spirit.primaryColor,
          life: 1.8,
          homing: true,
          friendly: true,
        });
      }
    } else if (this.run.spiritId === 'mizu') {
      // Mizu (Celestial Koi): Concentric Tidal Ripples push back swarms & deal wave damage
      this.signatureCd = 1.9;
      const rad = 128;
      const hits = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, rad);
      this.events.emit({
        type: 'shockwave',
        x: this.run.player.x,
        y: this.run.player.y,
        maxR: rad,
        color: spirit.primaryColor,
      });
      for (const en of hits) {
        const ang = Math.atan2(en.y - this.run.player.y, en.x - this.run.player.x);
        en.x += Math.cos(ang) * 26;
        en.y += Math.sin(ang) * 26;
        this.damageEnemy(en, 9 * mult);
      }
    } else if (this.run.spiritId === 'volt') {
      // Volt (Abyssal Manta): High-voltage cyan chain lightning jumps across up to 4 shadows
      const nearby = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, 210);
      if (nearby.length === 0) return;
      this.signatureCd = 1.05;
      let prevX = this.run.player.x;
      let prevY = this.run.player.y;
      const targets = nearby.slice(0, 4);
      for (const en of targets) {
        this.run.arcs.push({
          x1: prevX,
          y1: prevY,
          x2: en.x,
          y2: en.y,
          color: spirit.primaryColor,
          life: 1,
        });
        prevX = en.x;
        prevY = en.y;
        this.damageEnemy(en, 10 * mult);
      }
    }
  }

  private updateActiveSkills(dt: number): void {
    const mult = this.damageMultiplier();

    // 1. Origami Petals (Evolution: Blossom Cyclone — dual razor rings!)
    if (this.run.skills.petals > 0) {
      const evolved = this.run.evolvedSkills.includes('petals');
      const count = evolved ? 10 : this.run.skills.petals + 1;
      const orbitR = evolved ? 68 : 54 + this.run.skills.petals * 4;
      this.run.bladeAngle += (evolved ? 5.2 : 2.8 + this.run.skills.petals * 0.35) * dt;
      const bladeDmg = (evolved ? 14 : 3.5 + this.run.skills.petals * 1.6) * mult * dt * 11;

      for (let b = 0; b < count; b++) {
        const a = this.run.bladeAngle + (Math.PI * 2 * b) / count;
        const bx = this.run.player.x + Math.cos(a) * orbitR;
        const by = this.run.player.y + Math.sin(a) * orbitR;
        const hits = this.enemyHash.queryRadius(bx, by, 26);
        for (const en of hits) {
          if (Math.hypot(bx - en.x, by - en.y) < en.r + 13) {
            this.damageEnemy(en, bladeDmg);
          }
        }
      }
    }

    // 2. Silk Lightning (electrified ribbon trail; Volt also gets subtle base filament!)
    const arcLv = this.run.skills.silkLightning + (this.run.spiritId === 'volt' ? 1 : 0);
    if (arcLv > 0 && this.run.ribbon.length > 4) {
      const evolved = this.run.evolvedSkills.includes('silkLightning');
      this.ribbonZapCd -= dt;
      if (this.ribbonZapCd <= 0) {
        this.ribbonZapCd = evolved ? 0.14 : Math.max(0.2, 0.48 - arcLv * 0.05);
        const reach = (evolved ? 56 : 28 + arcLv * 9);
        const zapDmg = (evolved ? 16 : 4 + arcLv * 2.5) * mult;
        let zaps = 0;
        const maxZaps = evolved ? 8 : 3 + arcLv;

        for (let i = 0; i < this.run.ribbon.length && zaps < maxZaps; i += 3) {
          const pt = this.run.ribbon[i];
          const nearby = this.enemyHash.queryRadius(pt.x, pt.y, reach);
          if (nearby.length > 0) {
            const target = nearby[0];
            this.run.arcs.push({
              x1: pt.x,
              y1: pt.y,
              x2: target.x,
              y2: target.y,
              color: 0xc084fc,
              life: 1,
            });
            this.damageEnemy(target, zapDmg);
            zaps += 1;
          }
        }
      }
    }

    // 3. Echo Pulse (harmonic shockwave)
    if (this.run.skills.echoPulse > 0) {
      const evolved = this.run.evolvedSkills.includes('echoPulse');
      this.echoCd -= dt;
      if (this.echoCd <= 0) {
        this.echoCd = evolved ? 1.05 : Math.max(1.3, 2.9 - this.run.skills.echoPulse * 0.3);
        const rad = evolved ? 185 : 118 + this.run.skills.echoPulse * 20;
        const dmg = (evolved ? 22 : 7 + this.run.skills.echoPulse * 3.5) * mult;
        this.events.emit({
          type: 'shockwave',
          x: this.run.player.x,
          y: this.run.player.y,
          maxR: rad,
          color: 0x34d399,
        });
        const hits = this.enemyHash.queryRadius(this.run.player.x, this.run.player.y, rad);
        for (const en of hits) {
          const ang = Math.atan2(en.y - this.run.player.y, en.x - this.run.player.x);
          en.x += Math.cos(ang) * 28;
          en.y += Math.sin(ang) * 28;
          this.damageEnemy(en, dmg);
        }
      }
    }

    // 4. Starfall Chimes (homing comets)
    if (this.run.skills.starfall > 0 && this.run.enemies.length > 0) {
      const evolved = this.run.evolvedSkills.includes('starfall');
      this.starfallCd -= dt;
      if (this.starfallCd <= 0) {
        this.starfallCd = evolved ? 0.55 : Math.max(0.7, 1.55 - this.run.skills.starfall * 0.14);
        const count = evolved ? 5 : this.run.skills.starfall;
        for (let k = 0; k < count; k++) {
          const target = this.run.enemies[Math.floor(Math.random() * this.run.enemies.length)];
          const ang =
            Math.atan2(target.y - this.run.player.y, target.x - this.run.player.x) +
            (Math.random() - 0.5) * 0.5;
          this.run.projectiles.push({
            id: this.nextId++,
            x: this.run.player.x,
            y: this.run.player.y,
            vx: Math.cos(ang) * 250,
            vy: Math.sin(ang) * 250,
            r: evolved ? 6.5 : 5,
            dmg: (evolved ? 20 : 8 + this.run.skills.starfall * 3) * mult,
            color: 0xfbbf24,
            life: 2.3,
            homing: true,
            friendly: true,
          });
        }
      }
    }
  }

  /**
   * Signature Loop-Snap Mechanic — every Spirit Animal triggers its own Finisher!
   */
  private checkLoopSnap(): void {
    const poly = detectRibbonLoop(this.run.ribbon, 10);
    if (!poly) return;

    const spirit = SPIRIT_REGISTRY[this.run.spiritId];
    const center = polygonCentroid(poly);
    const baseSnapDmg =
      (24 + this.save.upgrades.silkReach * 9 + this.run.skills.spiritLanterns * 12) *
      this.damageMultiplier();

    let hits = 0;
    for (const en of this.run.enemies) {
      if (en.hp > 0 && pointInPolygon(en.x, en.y, poly)) {
        hits += 1;
        this.damageEnemy(en, baseSnapDmg);
      }
    }

    // Auto-vacuum all gems inside the closed loop
    for (const g of this.run.gems) {
      if (pointInPolygon(g.x, g.y, poly)) g.magnetized = true;
    }

    if (hits > 0) {
      this.run.flowCombo = Math.min(5, this.run.flowCombo + 1);
      this.run.flowTimerSec = 6.0;
      if (hits > this.run.bestSnap) this.run.bestSnap = hits;

      // Spirit-Specific Loop-Snap Finishers!
      if (this.run.spiritId === 'kori') {
        // Nine-Tail Flare: Extra golden AoE + wide XP vacuum
        for (const g of this.run.gems) {
          if (Math.hypot(g.x - center.x, g.y - center.y) < center.radius + 140) {
            g.magnetized = true;
          }
        }
      } else if (this.run.spiritId === 'mizu') {
        // Whirlpool Surge: Spawns a 2.2s spinning vortex pulling nearby foes in!
        this.run.zones.push({
          id: this.nextId++,
          kind: 'vortex',
          x: center.x,
          y: center.y,
          r: Math.max(85, center.radius + 35),
          poly,
          life: 2.2,
          maxLife: 2.2,
          tickCd: 0.25,
          dmg: 9 * this.damageMultiplier(),
          color: spirit.primaryColor,
        });
      } else if (this.run.spiritId === 'volt') {
        // Thunder Cage: Electrifies the polygon for 3s frying trapped enemies!
        this.run.zones.push({
          id: this.nextId++,
          kind: 'thunderCage',
          x: center.x,
          y: center.y,
          r: Math.max(85, center.radius + 25),
          poly,
          life: 3.0,
          maxLife: 3.0,
          tickCd: 0.22,
          dmg: 11 * this.damageMultiplier(),
          color: spirit.primaryColor,
        });
      }

      // Loop Supernova Skill (and Awakened Constellation Burst!)
      if (this.run.skills.spiritLanterns > 0) {
        const evolved = this.run.evolvedSkills.includes('spiritLanterns');
        this.run.player.hp = Math.min(
          this.run.player.maxHp,
          this.run.player.hp + (evolved ? 12 : 5),
        );
        const wispCount = evolved ? 10 : 2 + this.run.skills.spiritLanterns * 2;
        for (let w = 0; w < wispCount; w++) {
          const ang = (Math.PI * 2 * w) / wispCount;
          this.run.projectiles.push({
            id: this.nextId++,
            x: center.x,
            y: center.y,
            vx: Math.cos(ang) * 230,
            vy: Math.sin(ang) * 230,
            r: 5.5,
            dmg: 10 * this.damageMultiplier(),
            color: 0xf472b6,
            life: 2.1,
            homing: true,
            friendly: true,
          });
        }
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
        const affected = this.enemyHash.queryRadius(z.x, z.y, z.r);
        for (const en of affected) {
          const dx = z.x - en.x;
          const dy = z.y - en.y;
          const d = Math.hypot(dx, dy) || 1;
          en.x += (dx / d) * 115 * dt;
          en.y += (dy / d) * 115 * dt;
        }
      }

      if (z.tickCd <= 0) {
        z.tickCd = 0.28;
        const affected = this.enemyHash.queryRadius(z.x, z.y, z.r);
        for (const en of affected) {
          this.damageEnemy(en, z.dmg);
          if (z.kind === 'thunderCage') {
            this.run.arcs.push({
              x1: z.x,
              y1: z.y,
              x2: en.x,
              y2: en.y,
              color: z.color,
              life: 0.9,
            });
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
        const near = this.enemyHash.queryRadius(p.x, p.y, 260);
        const target = near.length > 0 ? near[0] : this.run.enemies[0];
        if (target) {
          const ang = Math.atan2(target.y - p.y, target.x - p.x);
          p.vx += Math.cos(ang) * 580 * dt;
          p.vy += Math.sin(ang) * 580 * dt;
          const spd = Math.hypot(p.vx, p.vy);
          if (spd > 300) {
            p.vx = (p.vx / spd) * 300;
            p.vy = (p.vy / spd) * 300;
          }
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      let remove = p.life <= 0;
      if (p.friendly) {
        const hits = this.enemyHash.queryRadius(p.x, p.y, 32);
        for (const en of hits) {
          if (en.hp > 0 && Math.hypot(p.x - en.x, p.y - en.y) < en.r + p.r + 3) {
            this.damageEnemy(en, p.dmg);
            remove = true;
            break;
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

  private updateEnemies(dt: number): void {
    for (let i = this.run.enemies.length - 1; i >= 0; i--) {
      const en = this.run.enemies[i];
      if (en.hp <= 0) {
        this.run.enemies.splice(i, 1);
        continue;
      }

      en.hitFlash = Math.max(0, en.hitFlash - dt * 7);
      const dx = this.run.player.x - en.x;
      const dy = this.run.player.y - en.y;
      const dist = Math.hypot(dx, dy) || 1;
      const ang = Math.atan2(dy, dx);
      en.rot = ang;

      // Subtle cozy "grace slow" right at melee edge for silky dodging feel
      const grace = dist < 44 && en.kind !== 'boss' ? 0.82 : 1;
      en.x += (dx / dist) * en.speed * grace * dt;
      en.y += (dy / dist) * en.speed * grace * dt;

      if (en.kind === 'boss') {
        en.shootCd -= dt;
        if (en.shootCd <= 0) {
          en.shootCd = 2.5;
          for (let k = 0; k < 6; k++) {
            const a = ang + (Math.PI * 2 * k) / 6;
            this.run.projectiles.push({
              id: this.nextId++,
              x: en.x,
              y: en.y,
              vx: Math.cos(a) * 95,
              vy: Math.sin(a) * 95,
              r: 6,
              dmg: 14,
              color: 0xfb7185,
              life: 4,
              homing: false,
              friendly: false,
            });
          }
        }
      }

      if (this.run.player.invulnSec <= 0 && dist < en.r + this.run.player.r) {
        this.hurtPlayer(en.kind === 'boss' ? 20 : 11);
      }
    }
  }

  private updateGems(dt: number): void {
    const pullR =
      94 * (1 + this.save.upgrades.magnetPull * 0.28 + this.run.skills.swiftHarmony * 0.22);

    for (let i = this.run.gems.length - 1; i >= 0; i--) {
      const g = this.run.gems[i];
      const dx = this.run.player.x - g.x;
      const dy = this.run.player.y - g.y;
      const d = Math.hypot(dx, dy);

      if (d < pullR || g.magnetized) {
        g.magnetized = true;
        const inv = d > 0.01 ? 1 / d : 0;
        g.x += dx * inv * 370 * dt;
        g.y += dy * inv * 370 * dt;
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
            this.run.xpNeed = Math.round(this.run.xpNeed * 1.3 + 10);
            this.run.draftChoices = this.rollDraftChoices();
            this.run.phase = 'draft';
            this.events.emit({ type: 'level_up', level: this.run.level });
            return;
          }
        }
      }
    }
  }

  private damageEnemy(en: EnemyEntity, amount: number): void {
    if (en.hp <= 0) return;
    en.hp -= amount;
    en.hitFlash = 1;
    if (en.hp > 0) return;

    this.run.kills += 1;
    const greed = (1 + this.save.upgrades.essenceGreed * 0.25) * (1 + (this.run.flowCombo - 1) * 0.15);

    this.events.emit({
      type: 'enemy_cleansed',
      x: en.x,
      y: en.y,
      color: en.color,
      isBoss: en.kind === 'boss',
    });

    if (en.kind === 'boss') {
      const ess = Math.round(40 * greed);
      this.run.runEssence += ess;
      for (let k = 0; k < 10; k++) {
        this.run.gems.push({
          id: this.nextId++,
          x: en.x + (Math.random() - 0.5) * 48,
          y: en.y + (Math.random() - 0.5) * 48,
          kind: k % 3 === 0 ? 'essence' : 'xp',
          value: k % 3 === 0 ? Math.round(5 * greed) : 14,
          magnetized: false,
        });
      }
    } else {
      const isEssence = en.kind === 'beetle' || Math.random() < 0.22;
      this.run.gems.push({
        id: this.nextId++,
        x: en.x,
        y: en.y,
        kind: isEssence ? 'essence' : 'xp',
        value: isEssence ? Math.round((en.kind === 'beetle' ? 5 : 2) * greed) : en.xpValue,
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
    const pool: DraftChoice[] = [];

    for (const def of SKILL_LIST) {
      const lv = this.run.skills[def.id];
      const alreadyEvolved = this.run.evolvedSkills.includes(def.id);
      if (lv >= def.maxLevel && def.evolutionName && !alreadyEvolved) {
        pool.push({
          skillId: def.id,
          currentLevel: lv,
          nextLevel: lv + 1,
          isEvolution: true,
        });
      } else if (lv < def.maxLevel) {
        pool.push({
          skillId: def.id,
          currentLevel: lv,
          nextLevel: lv + 1,
          isEvolution: false,
        });
      }
    }

    // Fallback: always allow Swift Harmony heal/speed if everything is maxed!
    if (pool.length === 0) {
      pool.push({
        skillId: 'swiftHarmony',
        currentLevel: this.run.skills.swiftHarmony,
        nextLevel: this.run.skills.swiftHarmony,
        isEvolution: false,
      });
    }

    // Prioritize Evolutions at the front of the shuffled options!
    const evolutions = pool.filter((c) => c.isEvolution);
    const normals = pool.filter((c) => !c.isEvolution).sort(() => Math.random() - 0.5);
    return [...evolutions, ...normals].slice(0, 3);
  }

  public getSkillDefinition(id: SkillId) {
    return SKILL_REGISTRY[id];
  }
}
