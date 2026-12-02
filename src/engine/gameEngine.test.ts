import { describe, expect, it } from 'vitest';
import { computeOfflineShrineEssence, createDefaultSave } from '../core/saveManager';
import { getSkillsForSpirit, SKILL_REGISTRY } from '../data/skills';
import { LumenWeaveEngine } from './gameEngine';
import { detectRibbonLoop, pointInPolygon } from './ribbonSystem';
import { SpatialHash } from './spatialHash';

describe('ribbonSystem', () => {
  it('detects a closed ribbon loop and tests point containment accurately', () => {
    const ribbon = [
      { x: 0, y: 0 },
      { x: 40, y: 0 },
      { x: 80, y: 0 },
      { x: 100, y: 20 },
      { x: 100, y: 60 },
      { x: 100, y: 100 },
      { x: 60, y: 100 },
      { x: 20, y: 100 },
      { x: 0, y: 80 },
      { x: 0, y: 40 },
      { x: 20, y: 20 },
      { x: 20, y: -20 },
    ];
    const poly = detectRibbonLoop(ribbon, 6);
    expect(poly).not.toBeNull();
    expect(pointInPolygon(50, 50, poly!)).toBe(true);
    expect(pointInPolygon(200, 200, poly!)).toBe(false);
  });
});

describe('SpatialHash', () => {
  it('returns only entities within query radius', () => {
    const hash = new SpatialHash<{ id: number; x: number; y: number }>(64);
    hash.insert({ id: 1, x: 10, y: 10 });
    hash.insert({ id: 2, x: 45, y: 12 });
    hash.insert({ id: 3, x: 300, y: 300 });

    const hits = hash.queryRadius(0, 0, 50);
    expect(hits.map((h) => h.id).sort()).toEqual([1, 2]);
  });
});

describe('LumenWeaveEngine unique character kits', () => {
  it('computes capped offline shrine Essence and claims cleanly', () => {
    const now = 1_700_000_000_000;
    const save = createDefaultSave(now);
    save.lastShrineClaimMs = now - 20 * 60 * 60 * 1000;
    const offline = computeOfflineShrineEssence(save, now);
    expect(offline).toBeGreaterThan(200);

    const engine = new LumenWeaveEngine(save);
    const claimed = engine.claimOfflineShrine(false, now);
    expect(claimed).toBe(offline);
    expect(engine.getOfflineShrineEssence(now)).toBe(0);
  });

  it('gives all 6 Spirit Animals distinct RPG class kits (Kori 15, Sylva 14, Noctis 14, Volt 14, Aurelia 13, Mizu 13) and Aurelia 4 draft cards', () => {
    const ids = ['kori', 'mizu', 'volt', 'noctis', 'sylva', 'aurelia'] as const;
    expect(Object.keys(SKILL_REGISTRY).length).toBe(89);
    for (const id of ids) {
      const exclusive = getSkillsForSpirit(id).filter((s) => s.spiritId === id);
      const expected =
        id === 'kori' ? 15 : id === 'sylva' || id === 'noctis' || id === 'volt' ? 14 : 13;
      expect(exclusive.length).toBe(expected);
    }

    const engine = new LumenWeaveEngine(createDefaultSave());
    const koriRun = engine.startRun('kori');
    koriRun.ultimateCharge = 1;
    expect(engine.triggerUltimate()).toBe(true);
    expect(koriRun.beams.length).toBe(9);

    const noctisRun = engine.startRun('noctis');
    noctisRun.ultimateCharge = 1;
    expect(engine.triggerUltimate()).toBe(true);
    expect(noctisRun.timeSlowSec).toBeGreaterThan(3);

    const aureliaRun = engine.startRun('aurelia');
    aureliaRun.gems.push({ id: 999, x: 0, y: 0, kind: 'xp', value: 100, magnetized: true });
    engine.tick(0.016, { active: false, dx: 0, dy: 0 });
    expect(aureliaRun.phase).toBe('draft');
    expect(aureliaRun.draftChoices.length).toBe(4);
  });

  it('handles 7-day login streak, ribbon skin unlocks, daily mutators, and milestone claims', () => {
    const save = createDefaultSave();
    save.essence = 500;
    save.totalSnaps = 2;
    const engine = new LumenWeaveEngine(save);

    const login = engine.claimDailyLogin('2026-11-29');
    expect(login?.day).toBe(1);
    expect(engine.canClaimDailyLogin('2026-11-29')).toBe(false);

    expect(engine.selectOrUnlockRibbon('prismatic')).toBe(true);
    expect(engine.getSave().selectedRibbon).toBe('prismatic');

    const reward = engine.claimMilestone('first_snap');
    expect(reward).toBe(40);
    expect(engine.claimMilestone('first_snap')).toBe(0);

    const dailyRun = engine.startRun('kori', true);
    expect(dailyRun.dailyChallenge).not.toBeNull();
  });

  it('supports Starting Boon, Free Rerolls, Ascension unlocks, and 180-enemy stress simulation', () => {
    const save = createDefaultSave();
    save.upgrades.startingBoon = 1;
    save.upgrades.freeRerolls = 2;
    const engine = new LumenWeaveEngine(save);

    const run = engine.startRun('volt');
    // Starting Boon immediately opens a draft at 00:00!
    expect(run.phase).toBe('draft');
    expect(run.freeRerollsLeft).toBe(2);
    expect(engine.rerollDraftChoices(true)).toBe(true);
    expect(run.freeRerollsLeft).toBe(1);
    engine.pickDraftChoice(run.draftChoices[0].skillId);
    expect(run.phase).toBe('playing');

    // Surviving past 210s unlocks Ascension 1!
    run.runSec = 209.98;
    engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(engine.getSave().maxAscensionUnlocked).toBe(1);

    // 180-Entity Simulation Stress Test (60 frames must stay fast for 60fps mobile!)
    for (let i = 0; i < 180; i++) {
      run.enemies.push({
        id: 5000 + i,
        kind: 'moth',
        animPhase: i,
        kbVx: 0,
        kbVy: 0,
        x: Math.cos(i) * (120 + (i % 150)),
        y: Math.sin(i) * (120 + (i % 150)),
        vx: 0,
        vy: 0,
        r: 11,
        hp: 30,
        maxHp: 30,
        speed: 55,
        color: 0x818cf8,
        rot: 0,
        hitFlash: 0,
        soakedSec: 0,
        burnSec: 0,
        burnDps: 0,
        xpValue: 5,
        shootCd: 0,
      });
    }

    const t0 = performance.now();
    for (let f = 0; f < 60; f++) {
      engine.tick(0.016, { active: true, dx: Math.cos(f * 0.2), dy: Math.sin(f * 0.2) });
    }
    const elapsedMs = performance.now() - t0;
    expect(elapsedMs).toBeLessThan(250);
  });

  it('runs dynamic enemy AI: Rift Crow telegraph-dive, Lantern Wraith cast, and Void Jelly split', () => {
    const engine = new LumenWeaveEngine(createDefaultSave());
    const run = engine.startRun('kori');
    run.enemies = [
      {
        id: 7001,
        kind: 'crow',
        animPhase: 0,
        kbVx: 0,
        kbVy: 0,
        aiState: 'approach',
        aiTimer: 0,
        x: 150,
        y: 0,
        vx: 0,
        vy: 0,
        r: 11,
        hp: 20,
        maxHp: 20,
        speed: 80,
        color: 0xfb7185,
        rot: 0,
        hitFlash: 0,
        soakedSec: 0,
        burnSec: 0,
        burnDps: 0,
        xpValue: 9,
        shootCd: 0,
      },
      {
        id: 7002,
        kind: 'caster',
        animPhase: 0,
        kbVx: 0,
        kbVy: 0,
        aiState: 'telegraph',
        aiTimer: 0.01,
        x: 170,
        y: 20,
        vx: 0,
        vy: 0,
        r: 14,
        hp: 20,
        maxHp: 20,
        speed: 50,
        color: 0xfb923c,
        rot: 0,
        hitFlash: 0,
        soakedSec: 0,
        burnSec: 0,
        burnDps: 0,
        xpValue: 13,
        shootCd: 0,
      },
    ];

    engine.tick(0.03, { active: false, dx: 0, dy: 0 });
    expect(run.enemies[0].aiState).toBe('telegraph');
    expect(run.projectiles.some((p) => !p.friendly)).toBe(true);
  });

  it('supports selectable realms, interactive shrines/springs/slipstreams, and timed mini-events', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(1000));
    engine.selectMap('astral_nebula');
    const run = engine.startRun('kori');
    expect(run.mapId).toBe('astral_nebula');
    expect(run.mapObjects.some((o) => o.kind === 'shrine')).toBe(true);
    expect(run.mapObjects.some((o) => o.kind === 'spring')).toBe(true);
    expect(run.mapObjects.some((o) => o.kind === 'current')).toBe(true);

    // Move player into Spirit Spring while wounded -> heals smoothly
    const spring = run.mapObjects.find((o) => o.kind === 'spring')!;
    run.player.x = spring.x;
    run.player.y = spring.y;
    run.player.hp = 50;
    engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(run.player.hp).toBeGreaterThan(50);

    // Move player onto Ancient Rune Shrine -> attunes & grants Shrine Blessing
    const shrine = run.mapObjects.find((o) => o.kind === 'shrine')!;
    run.player.x = shrine.x;
    run.player.y = shrine.y;
    run.enemies = [];
    for (let i = 0; i < 60; i++) {
      if (run.phase === 'draft' && run.draftChoices.length > 0) {
        engine.pickDraftChoice(run.draftChoices[0].skillId);
      }
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    }
    expect(shrine.activated).toBe(true);
    expect(run.shrineBuff).not.toBeNull();

    // Trigger Ritual Circle mini-event and complete it inside the mandala
    if (run.phase === 'draft' && run.draftChoices.length > 0) {
      engine.pickDraftChoice(run.draftChoices[0].skillId);
    }
    const ev = engine.triggerMapEvent('ritual_circle');
    expect(run.activeEvent?.kind).toBe('ritual_circle');
    run.player.x = ev.x;
    run.player.y = ev.y;
    run.enemies = [];
    for (let i = 0; i < 100; i++) {
      if (run.phase === 'draft' && run.draftChoices.length > 0) {
        engine.pickDraftChoice(run.draftChoices[0].skillId);
      }
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    }
    expect(run.activeEvent).toBeNull();
  });

  it('executes expanded hero abilities: Spiral Return Yo-Yo Kunai, Nebula Well, and Ion Railbeam', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(1000));
    const kori = engine.startRun('kori');
    kori.skills.kori_yoyo = 3;
    for (let i = 0; i < 40; i++) engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(kori.projectiles.some((p) => p.style === 'chakram' && Boolean(p.yoyoPhase))).toBe(true);

    const noctis = engine.startRun('noctis');
    noctis.skills.noctis_gravity = 2;
    noctis.enemies[0].x = 80;
    noctis.enemies[0].y = 0;
    for (let i = 0; i < 45; i++) engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(noctis.summons.some((s) => s.kind === 'gravityTurret')).toBe(true);

    const volt = engine.startRun('volt');
    volt.skills.volt_railgun = 2;
    let sawRailArc = false;
    for (let i = 0; i < 40; i++) {
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
      if (volt.arcs.some((a) => (a.width ?? 0) >= 4.5)) sawRailArc = true;
    }
    expect(sawRailArc).toBe(true);
  });

  it('spawns unique biome-exclusive signature enemies and runs their distinct AI', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(1000));
    const expected: Array<['whispering_grove' | 'astral_nebula' | 'sunken_sanctum' | 'sakura_shrine' | 'solar_citadel', string]> = [
      ['whispering_grove', 'bramble'],
      ['astral_nebula', 'pulsar'],
      ['sunken_sanctum', 'nautilus'],
      ['sakura_shrine', 'oni_mask'],
      ['solar_citadel', 'sun_golem'],
    ];

    for (const [mapId, sigKind] of expected) {
      const run = engine.startRun('kori', false, mapId);
      expect(run.enemies.some((e) => e.kind === sigKind)).toBe(true);
    }

    // Verify Astral Nebula's Nebula Pulsar fires a 3-orb cosmic spread
    const galRun = engine.startRun('kori', false, 'astral_nebula');
    const pulsar = galRun.enemies.find((e) => e.kind === 'pulsar')!;
    pulsar.x = 180;
    pulsar.y = 0;
    pulsar.aiState = 'telegraph';
    pulsar.aiTimer = 0.01;
    engine.tick(0.03, { active: false, dx: 0, dy: 0 });
    expect(galRun.projectiles.filter((p) => !p.friendly).length).toBe(3);
  });

  it('executes RPG class kits, battlefield summons, distinct spell VFX, and class passives', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(1000));

    // 1. Noctis (Grand Summoner): spawns with an active Astral Ballista firing bolts, deploys Golem & Mortar
    const noctis = engine.startRun('noctis');
    expect(noctis.summons.some((s) => s.kind === 'ballista')).toBe(true);
    noctis.skills.noctis_golem = 2;
    noctis.skills.noctis_mortar = 2;
    noctis.enemies[0].x = 120;
    noctis.enemies[0].y = 0;
    noctis.enemies[0].hp = 500;
    let sawBolt = false;
    for (let i = 0; i < 65; i++) {
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
      if (noctis.projectiles.some((p) => p.style === 'bolt')) sawBolt = true;
    }
    expect(sawBolt).toBe(true);
    expect(noctis.summons.some((s) => s.kind === 'golem')).toBe(true);
    expect(noctis.summons.some((s) => s.kind === 'mortar')).toBe(true);

    // 2. Kori (Assassin): Twin-Fang Slash melee arc + Shadow Mark + Razor Kunai
    const kori = engine.startRun('kori');
    kori.skills.kori_kunai = 2;
    kori.player.heading = 0;
    kori.enemies[0].x = 65;
    kori.enemies[0].y = 0;
    kori.enemies[0].hp = 400;
    let sawKatanaArc = false;
    let sawKunai = false;
    let sawMark = false;
    for (let i = 0; i < 45; i++) {
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
      if (kori.spellFx.some((fx) => fx.kind === 'melee_arc')) sawKatanaArc = true;
      if (kori.projectiles.some((p) => p.style === 'kunai')) sawKunai = true;
      if (kori.enemies.some((e) => (e.markSec ?? 0) > 0)) sawMark = true;
    }
    expect(sawKatanaArc).toBe(true);
    expect(sawKunai).toBe(true);
    expect(sawMark).toBe(true);

    // 3. Sylva (Juggernaut Titan): Titanic Cleave builds Fury, Tectonic Slam leaves Earth Crater, Sunder Fissure raises Rock Walls
    const sylva = engine.startRun('sylva');
    sylva.skills.sylva_tectonic = 2;
    sylva.skills.sylva_fissure = 2;
    sylva.player.heading = 0;
    sylva.enemies[0].x = 75;
    sylva.enemies[0].y = 0;
    sylva.enemies[0].hp = 500;
    let sawCrater = false;
    let sawRockWall = false;
    for (let i = 0; i < 60; i++) {
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
      if (sylva.spellFx.some((fx) => fx.kind === 'earth_crater')) sawCrater = true;
      if (sylva.zones.some((z) => z.kind === 'rockWall')) sawRockWall = true;
    }
    expect(sylva.furyGauge).toBeGreaterThan(0);
    expect(sawCrater).toBe(true);
    expect(sawRockWall).toBe(true);

    // 4. Aurelia (Pyromancer): Pyroblast + Cataclysmic Meteor + Cinder Hydra
    const aurelia = engine.startRun('aurelia');
    aurelia.player.hp = 999;
    aurelia.player.maxHp = 999;
    aurelia.skills.aurelia_meteor = 2;
    aurelia.skills.aurelia_hydra = 2;
    aurelia.enemies[0].x = 130;
    aurelia.enemies[0].y = 0;
    aurelia.enemies[0].hp = 500;
    let sawFireball = false;
    let sawMeteor = false;
    let sawHydra = false;
    for (let i = 0; i < 85; i++) {
      if (aurelia.phase === 'draft' && aurelia.draftChoices.length > 0) {
        engine.pickDraftChoice(aurelia.draftChoices[0].skillId);
      }
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
      if (aurelia.projectiles.some((p) => p.style === 'fireball' && (p.explodeR ?? 0) > 0)) sawFireball = true;
      if (aurelia.spellFx.some((fx) => fx.kind === 'meteor_drop') || aurelia.zones.some((z) => z.kind === 'meteorRune')) sawMeteor = true;
      if (aurelia.summons.some((s) => s.kind === 'hydra')) sawHydra = true;
    }
    expect(sawFireball).toBe(true);
    expect(sawMeteor).toBe(true);
    expect(sawHydra).toBe(true);

    // 5. Mizu (Cryomancer): Glacial Lance icicles + Blizzard zone + Glacial Shatter on chilled death
    const mizu = engine.startRun('mizu');
    mizu.player.hp = 999;
    mizu.player.maxHp = 999;
    mizu.skills.mizu_blizzard = 2;
    mizu.enemies[0].x = 75;
    mizu.enemies[0].y = 0;
    mizu.enemies[0].hp = 10;
    mizu.enemies[0].speed = 0;
    mizu.enemies[0].soakedSec = 4;
    mizu.enemies[0].frozenSec = 2;
    let sawIcicle = false;
    let sawShatter = false;
    let sawBlizzard = false;
    for (let i = 0; i < 65; i++) {
      if (mizu.phase === 'draft' && mizu.draftChoices.length > 0) {
        engine.pickDraftChoice(mizu.draftChoices[0].skillId);
      }
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
      if (mizu.projectiles.some((p) => p.style === 'icicle')) sawIcicle = true;
      if (mizu.spellFx.some((fx) => fx.kind === 'ice_shatter')) sawShatter = true;
      if (mizu.zones.some((z) => z.kind === 'blizzard')) sawBlizzard = true;
    }
    expect(sawIcicle).toBe(true);
    expect(sawShatter).toBe(true);
    expect(sawBlizzard).toBe(true);

    // 6. Volt (Electromancer): Refraction Prism Node + Thunderhead Storm-Cloud + Universal Build Keystones
    const volt = engine.startRun('volt');
    volt.player.hp = 999;
    volt.player.maxHp = 999;
    volt.skills.volt_prism = 2;
    volt.skills.volt_storm = 2;
    volt.skills.arcaneHaste = 3;
    volt.skills.titanReach = 2;
    volt.skills.reaperCrit = 2;
    let sawPrism = false;
    let sawStorm = false;
    for (let i = 0; i < 70; i++) {
      if (volt.phase === 'draft' && volt.draftChoices.length > 0) {
        engine.pickDraftChoice(volt.draftChoices[0].skillId);
      }
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
      if (volt.summons.some((s) => s.kind === 'prism')) sawPrism = true;
      if (volt.zones.some((z) => z.kind === 'stormCloud')) sawStorm = true;
    }
    expect(sawPrism).toBe(true);
    expect(sawStorm).toBe(true);
  });

  it('starts calm and readable at 0:00 and progressively escalates HP, speed & damage over time', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(1000));
    const early = engine.startRun('kori', false, 'whispering_grove');

    // Calm, organized opening skirmish at 0:00 (5 wisps + 1 biome scout = 6 foes, no early crow/caster chaos!)
    expect(early.enemies.length).toBe(6);
    expect(early.enemies.some((e) => e.kind === 'moth')).toBe(true);
    expect(early.enemies.some((e) => e.kind === 'bramble')).toBe(true);
    expect(early.xpNeed).toBeGreaterThanOrEqual(60);

    const earlyMoth = early.enemies.find((e) => e.kind === 'moth')!;
    const earlyHp = earlyMoth.maxHp;
    const earlySpeed = earlyMoth.speed;

    // Fast-forward run time to 3:00 (180s), clear enemies, and let fresh waves spawn
    early.runSec = 180;
    early.enemies = [];
    for (let i = 0; i < 40; i++) {
      if (early.phase === 'draft' && early.draftChoices.length > 0) {
        engine.pickDraftChoice(early.draftChoices[0].skillId);
      }
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    }
    expect(early.enemies.length).toBeGreaterThan(0);

    // Every newly spawned enemy at 3:00 must be dramatically tougher & faster than at 0:00
    const lateSample = early.enemies[0];
    expect(lateSample.maxHp).toBeGreaterThan(earlyHp * 4);
    expect(lateSample.speed).toBeGreaterThan(earlySpeed * 1.3);

    // Verify contact damage also scales up at 3:00 vs 0:00
    early.player.hp = 100;
    early.player.invulnSec = 0;
    lateSample.x = early.player.x;
    lateSample.y = early.player.y;
    engine.tick(0.016, { active: false, dx: 0, dy: 0 });
    const dmgTakenAt3Min = 100 - early.player.hp;
    expect(dmgTakenAt3Min).toBeGreaterThanOrEqual(24);
  });

  it('supports Active Silk Dash, Perfect Dodge cooldown reset, Live Loop Preview, and Silk Fever Overdrive', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(1000));
    const run = engine.startRun('kori');
    run.enemies = [];
    run.ultimateCharge = 0.2;

    // 1. Trigger Silk Dash & graze a hostile projectile -> Perfect Dodge resets Dash CD & boosts Ult + Fever!
    let sawPerfectDodge = false;
    const detach = engine.events.on('perfect_dodge', () => {
      sawPerfectDodge = true;
    });
    run.projectiles.push({
      id: 9001,
      x: 24,
      y: 0,
      vx: -40,
      vy: 0,
      r: 6,
      dmg: 14,
      color: 0xfb7185,
      life: 2,
      homing: false,
      friendly: false,
      pierce: 0,
      style: 'bossOrb',
      heading: Math.PI,
    });
    expect(engine.triggerDash({ active: true, dx: 1, dy: 0 })).toBe(true);
    expect(run.dashActiveSec).toBeGreaterThan(0);
    expect(run.dashCd).toBeGreaterThan(0);

    engine.tick(0.05, { active: true, dx: 1, dy: 0 });
    detach();
    expect(sawPerfectDodge).toBe(true);
    expect(run.dashCd).toBe(0);
    expect(run.ultimateCharge).toBeGreaterThan(0.35);
    expect(run.feverGauge).toBeGreaterThan(20);

    // 2. Live Loop Preview detects >= 2 enclosed enemies when curving back near ribbon anchor
    run.ribbon = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 13) * Math.PI * 2;
      run.ribbon.push({ x: Math.cos(a) * 70, y: Math.sin(a) * 70 });
    }
    run.enemies = [
      {
        id: 8001,
        kind: 'moth',
        animPhase: 0,
        kbVx: 0,
        kbVy: 0,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        r: 12,
        hp: 20,
        maxHp: 20,
        speed: 40,
        color: 0x818cf8,
        rot: 0,
        hitFlash: 0,
        soakedSec: 0,
        burnSec: 0,
        burnDps: 0,
        xpValue: 6,
        shootCd: 0,
      },
      {
        id: 8002,
        kind: 'moth',
        animPhase: 1,
        kbVx: 0,
        kbVy: 0,
        x: 15,
        y: -10,
        vx: 0,
        vy: 0,
        r: 12,
        hp: 20,
        maxHp: 20,
        speed: 40,
        color: 0x818cf8,
        rot: 0,
        hitFlash: 0,
        soakedSec: 0,
        burnSec: 0,
        burnDps: 0,
        xpValue: 6,
        shootCd: 0,
      },
    ];
    engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(run.loopPreview).not.toBeNull();
    expect(run.loopPreview?.count).toBe(2);

    // 3. Filling Fever Gauge to 100 ignites 10s Silk Fever Overdrive!
    run.feverGauge = 95;
    run.projectiles.push({
      id: 9002,
      x: run.player.x + 14,
      y: run.player.y,
      vx: 0,
      vy: 0,
      r: 6,
      dmg: 14,
      color: 0xfb7185,
      life: 2,
      homing: false,
      friendly: false,
      pierce: 0,
      style: 'bossOrb',
      heading: 0,
    });
    run.dashActiveSec = 0;
    run.dashCd = 0;
    expect(engine.triggerDash({ active: true, dx: 1, dy: 0 })).toBe(true);
    engine.tick(0.05, { active: true, dx: 1, dy: 0 });
    expect(run.feverSec).toBeGreaterThan(9);
  });

  it('runs Stage 2 setpieces, Blood Pact & Greed Bell deals, Boss Phase 2 enrage, and 5:00 Realm Victory', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(1000));
    const run = engine.startRun('kori');
    run.enemies = [];

    // 1. Choreographed Wave Setpieces
    engine.triggerSetpiece('encirclement');
    expect(run.enemies.length).toBe(16);

    run.enemies = [];
    engine.triggerSetpiece('stampede');
    expect(run.enemies.length).toBe(9);
    expect(run.enemies.every((e) => e.kind === 'crow' && e.aiState === 'telegraph')).toBe(true);

    run.enemies = [];
    engine.triggerSetpiece('thief');
    const thief = run.enemies.find((e) => e.kind === 'thief')!;
    expect(thief).toBeDefined();
    // Kill thief via close Kori Katana / direct tick (chest either lies on floor or opens immediately!)
    run.player.heading = 0;
    thief.x = run.player.x + 35;
    thief.y = run.player.y;
    thief.hp = 1;
    thief.speed = 0;
    for (let i = 0; i < 35; i++) engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    const gotThiefChest =
      run.chests.some((c) => c.bossName === 'Golden Silk Thief') ||
      run.pendingChestReward?.bossName === 'Golden Silk Thief';
    expect(gotThiefChest).toBe(true);
    if (run.phase === 'chest') engine.dismissChest();

    // 2. Risk-Reward Blood Pact Altar & Bell of Greed
    const blood = run.mapObjects.find((o) => o.kind === 'blood_altar')!;
    expect(blood).toBeDefined();
    run.player.x = blood.x;
    run.player.y = blood.y;
    run.player.hp = 100;
    run.enemies = [];
    for (let i = 0; i < 40; i++) engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(blood.activated).toBe(true);
    expect(run.bloodPactStacks).toBe(1);
    expect(run.player.hp).toBeLessThan(80);

    const bell = run.mapObjects.find((o) => o.kind === 'greed_bell')!;
    expect(bell).toBeDefined();
    run.player.x = bell.x;
    run.player.y = bell.y;
    run.enemies = [];
    for (let i = 0; i < 30; i++) engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(bell.activated).toBe(true);
    expect(run.greedFrenzySec).toBeGreaterThan(10);
    // Survive the last tick of Greed Frenzy -> guaranteed Spirit Relic Chest!
    run.greedFrenzySec = 0.02;
    engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(run.chests.some((c) => c.bossName === 'Bell of Greed')).toBe(true);
    run.chests = [];

    // 3. 5:00 Realm Guardian Finale + Phase 2 Enrage + Victory -> Endless Abyss!
    run.enemies = [];
    run.runSec = 300;
    engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    const guardian = run.enemies.find((e) => e.kind === 'boss' && e.isFinalBoss)!;
    expect(guardian).toBeDefined();
    expect(guardian.bossPhase).toBe(1);

    let sawPhase2 = false;
    engine.events.on('boss_phase2', () => {
      sawPhase2 = true;
    });
    // Drop Guardian below 50% HP via melee hit near player
    run.player.heading = 0;
    guardian.x = run.player.x + 36;
    guardian.y = run.player.y;
    guardian.speed = 0;
    guardian.hp = guardian.maxHp * 0.49;
    run.player.hp = 999;
    run.player.maxHp = 999;
    for (let i = 0; i < 35 && !sawPhase2; i++) {
      if (run.phase === 'draft' && run.draftChoices.length > 0) engine.pickDraftChoice(run.draftChoices[0].skillId);
      if (run.phase === 'chest') engine.dismissChest();
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    }
    expect(sawPhase2).toBe(true);
    expect(guardian.bossPhase).toBe(2);

    // Finish off Guardian -> enters 'victory' phase!
    guardian.x = run.player.x + 36;
    guardian.y = run.player.y;
    guardian.hp = 1;
    for (let i = 0; i < 35 && run.phase !== 'victory'; i++) {
      if (run.phase === 'draft' && run.draftChoices.length > 0) engine.pickDraftChoice(run.draftChoices[0].skillId);
      if (run.phase === 'chest') engine.dismissChest();
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    }
    expect(run.phase).toBe('victory');

    // Choose Endless Abyss -> resumes playing with endlessMode enabled!
    engine.continueEndless();
    expect(run.phase).toBe('playing');
    expect(run.endlessMode).toBe(true);
  });

  it('emits distinct class combat foley sfx events (slash, ballista, slam, explosion, ice, electric)', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(1000));
    const heard = new Set<string>();
    const detach = engine.events.on('sfx', (ev) => {
      heard.add(ev.kind);
    });

    // Kori -> katana 'slash'
    const kori = engine.startRun('kori');
    kori.player.hp = 999;
    kori.player.maxHp = 999;
    kori.enemies[0].x = 50;
    kori.enemies[0].y = 0;
    for (let i = 0; i < 30; i++) engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(heard.has('slash')).toBe(true);

    // Noctis -> Ballista 'ballista'
    const noctis = engine.startRun('noctis');
    noctis.player.hp = 999;
    noctis.player.maxHp = 999;
    noctis.enemies[0].x = 100;
    noctis.enemies[0].y = 0;
    noctis.enemies[0].hp = 400;
    for (let i = 0; i < 30; i++) engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(heard.has('ballista')).toBe(true);

    // Sylva -> Earth Crater 'slam'
    const sylva = engine.startRun('sylva');
    sylva.player.hp = 999;
    sylva.player.maxHp = 999;
    sylva.skills.sylva_tectonic = 2;
    sylva.enemies[0].x = 70;
    sylva.enemies[0].y = 0;
    for (let i = 0; i < 45; i++) engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(heard.has('slam')).toBe(true);

    // Aurelia -> Meteor/Fireball 'explosion'
    const aurelia = engine.startRun('aurelia');
    aurelia.player.hp = 999;
    aurelia.player.maxHp = 999;
    aurelia.skills.aurelia_meteor = 2;
    aurelia.enemies[0].x = 120;
    aurelia.enemies[0].y = 0;
    for (let i = 0; i < 65; i++) {
      if (aurelia.phase === 'draft' && aurelia.draftChoices.length > 0) engine.pickDraftChoice(aurelia.draftChoices[0].skillId);
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    }
    expect(heard.has('explosion')).toBe(true);

    // Mizu -> Cryo 'ice' & Volt -> Railgun/EMP 'electric'
    const mizu = engine.startRun('mizu');
    mizu.player.hp = 999;
    mizu.player.maxHp = 999;
    mizu.ultimateCharge = 1;
    engine.triggerUltimate();
    expect(heard.has('ice')).toBe(true);

    const volt = engine.startRun('volt');
    volt.player.hp = 999;
    volt.player.maxHp = 999;
    volt.skills.volt_railgun = 2;
    volt.enemies[0].x = 110;
    volt.enemies[0].y = 0;
    for (let i = 0; i < 40; i++) engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(heard.has('electric')).toBe(true);

    detach();
  });

  it('destroys enemy bullets with active skills, alerts on rare events, and requires picking up Boss Relic Chests', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(1000));
    const run = engine.startRun('kori');
    run.enemies = [];
    run.player.hp = 999;
    run.player.maxHp = 999;

    // 1. Friendly skill projectiles & melee cleave destroy hostile enemy bullets
    run.projectiles.push({
      id: 7101,
      x: 42,
      y: 0,
      vx: 0,
      vy: 0,
      r: 7,
      dmg: 12,
      color: 0xfb7185,
      life: 5,
      homing: false,
      friendly: false,
      pierce: 0,
      style: 'bossOrb',
      heading: Math.PI,
    });
    run.player.heading = 0;
    for (let i = 0; i < 25; i++) engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(run.projectiles.some((p) => p.id === 7101)).toBe(false);

    // 2. Rare World Events always carry a clear map location and active alert banner timer
    const ev = engine.triggerMapEvent('firefly_migration');
    expect(ev.alertSec).toBeGreaterThan(4);
    expect(Math.hypot(ev.x - run.player.x, ev.y - run.player.y)).toBeGreaterThan(150);

    // 3. Defeating a Boss drops a physical Relic Chest that stays on the ground until picked up!
    run.enemies = [];
    run.chests = [];
    let sawChestDropEvent = false;
    const detachDrop = engine.events.on('chest_dropped', () => {
      sawChestDropEvent = true;
    });
    // Spawn a regular boss away from the player and defeat it via Ultimate
    run.runSec = 70;
    run.enemies.push({
      id: 7201,
      kind: 'boss',
      bossVariant: 'boar',
      bossName: 'Eclipse Boar',
      bossPhase: 1,
      animPhase: 0,
      kbVx: 0,
      kbVy: 0,
      x: run.player.x + 85,
      y: run.player.y,
      vx: 0,
      vy: 0,
      r: 30,
      hp: 1,
      maxHp: 300,
      speed: 0,
      color: 0xf97316,
      rot: 0,
      hitFlash: 0,
      soakedSec: 0,
      burnSec: 0,
      burnDps: 0,
      xpValue: 0,
      shootCd: 5,
    });
    run.player.heading = 0;
    for (let i = 0; i < 30 && !sawChestDropEvent; i++) {
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    }
    detachDrop();

    expect(sawChestDropEvent).toBe(true);
    expect(run.phase).toBe('playing'); // NOT auto-claimed! Player must walk over the dropped chest!
    expect(run.chests.length).toBe(1);
    expect(run.chestAlertSec).toBeGreaterThan(4);

    // Walk onto the Boss Relic Chest after its brief drop-bounce -> opens Relic upgrade modal!
    const chest = run.chests[0];
    run.player.x = chest.x;
    run.player.y = chest.y;
    for (let i = 0; i < 20 && run.phase === 'playing'; i++) {
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    }
    expect(run.phase).toBe('chest');
    expect(run.pendingChestReward?.upgradedSkillId).not.toBeNull();
  });

  it('runs Kori 15-skill Assassin kit including defensive Smoke Bomb Veil & Phantom Substitution shields', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(1000));
    const kori = engine.startRun('kori');
    kori.player.hp = 80;
    kori.player.maxHp = 115;
    kori.player.heading = 0;
    kori.skills.kori_twinfang = 3;
    kori.skills.kori_flicker = 2;
    kori.skills.kori_vortex = 2;
    kori.skills.kori_guillotine = 2;
    kori.skills.kori_ricochet = 2;
    kori.skills.kori_caltrops = 2;
    kori.skills.kori_unseen = 2;
    kori.skills.kori_detonation = 2;
    kori.skills.kori_mimic = 2;
    kori.skills.kori_chains = 2;
    kori.skills.kori_smoke = 2;
    kori.skills.kori_ward = 2;
    kori.skills.kori_siphon = 3;

    // Position sturdy enemies around Kori so Marks, Vortex, Chains, Guillotine, Mimic, Smoke & Shards all fire!
    for (let i = 0; i < kori.enemies.length; i++) {
      const a = (Math.PI * 2 * i) / kori.enemies.length;
      kori.enemies[i].x = Math.cos(a) * 65;
      kori.enemies[i].y = Math.sin(a) * 65;
      kori.enemies[i].hp = 600;
      kori.enemies[i].maxHp = 600;
      kori.enemies[i].speed = 0;
    }

    let sawGuillotine = false;
    let sawRicochet = false;
    let sawCaltrops = false;
    let sawShadowLinks = false;
    let sawClone = false;
    let sawArmorShred = false;
    let sawShard = false;
    let sawSmoke = false;
    let sawWardBlock = false;

    const detachWard = engine.events.on('ward_block', (ev) => {
      if (ev.kind === 'substitute') sawWardBlock = true;
    });

    for (let i = 0; i < 85; i++) {
      if (kori.phase === 'draft' && kori.draftChoices.length > 0) engine.pickDraftChoice(kori.draftChoices[0].skillId);
      engine.tick(0.05, { active: true, dx: 1, dy: 0 });
      for (let eIdx = 0; eIdx < kori.enemies.length; eIdx++) {
        const en = kori.enemies[eIdx];
        if (Math.hypot(en.x - kori.player.x, en.y - kori.player.y) > 130) {
          en.x = kori.player.x + 55 + (eIdx % 3) * 18;
          en.y = kori.player.y + (eIdx - 2) * 20;
        }
      }
      if (kori.projectiles.some((p) => p.guillotineBonus)) sawGuillotine = true;
      if (kori.projectiles.some((p) => p.screenBounce)) sawRicochet = true;
      if (kori.zones.some((z) => z.kind === 'caltrops')) sawCaltrops = true;
      if (kori.zones.some((z) => z.kind === 'smoke')) sawSmoke = true;
      if (kori.shadowLinks.length > 0) sawShadowLinks = true;
      if (kori.clones.length > 0) sawClone = true;
      if (kori.enemies.some((e) => (e.armorShredSec ?? 0) > 0)) sawArmorShred = true;
      if (kori.gems.some((g) => g.kind === 'shard') || kori.shadowShardStacks > 0) sawShard = true;
    }

    // Verify Smoke Bomb Veil triggers cleanly when crowded!
    kori.enemies.push({
      id: 9501,
      kind: 'beetle',
      animPhase: 0,
      kbVx: 0,
      kbVy: 0,
      x: kori.player.x + 8,
      y: kori.player.y,
      vx: 0,
      vy: 0,
      r: 17,
      hp: 800,
      maxHp: 800,
      speed: 0,
      color: 0xa855f7,
      rot: 0,
      hitFlash: 0,
      soakedSec: 0,
      burnSec: 0,
      burnDps: 0,
      xpValue: 15,
      shootCd: 5,
    });
    engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    if (kori.zones.some((z) => z.kind === 'smoke')) sawSmoke = true;

    // Verify Phantom Substitution blocks 100% of an incoming hit when not phase-cloaked!
    kori.smokeCloakSec = 0;
    kori.player.invulnSec = 0;
    kori.wardCharges = 2;
    const hpBefore = kori.player.hp;
    const attacker = kori.enemies[kori.enemies.length - 1];
    attacker.x = kori.player.x;
    attacker.y = kori.player.y;
    engine.tick(0.016, { active: false, dx: 0, dy: 0 });
    detachWard();

    expect(kori.player.hp).toBeGreaterThanOrEqual(hpBefore);
    expect(kori.wardCharges).toBe(1);
    expect(sawWardBlock).toBe(true);
    expect(sawSmoke).toBe(true);
    expect(sawGuillotine).toBe(true);
    expect(sawRicochet).toBe(true);
    expect(sawCaltrops).toBe(true);
    expect(sawShadowLinks).toBe(true);
    expect(sawClone).toBe(true);
    expect(sawArmorShred).toBe(true);
    expect(sawShard).toBe(true);
  });

  it('runs Sylva 14-skill Juggernaut kit (Sweet-Spot Cleave, Fault-Line Detonation, Earth Slams, Grit, Bulwark, Rampage & Bellow)', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(1000));
    const sylva = engine.startRun('sylva');
    const baseMaxHp = sylva.player.maxHp;

    // Equip all 14 Sylva skills across Axes (5), Earth (5) & Juggernaut (4)
    sylva.skills.sylva_cleave = 3;
    sylva.skills.sylva_helix = 3;
    sylva.skills.sylva_guillotine = 3;
    sylva.skills.sylva_maelstrom = 3;
    sylva.skills.sylva_rend = 3;
    sylva.skills.sylva_tectonic = 3;
    sylva.skills.sylva_fissure = 3;
    sylva.skills.sylva_leap = 2;
    sylva.skills.sylva_stride = 3;
    sylva.skills.sylva_upheaval = 3;
    sylva.skills.sylva_haymaker = 2;
    sylva.skills.sylva_bulwark = 2;
    sylva.skills.sylva_juggernaut = 3;
    sylva.skills.sylva_bellow = 2;

    // Seed sturdy tanky foes at sweet-spot axe range & clustered distance
    sylva.enemies = Array.from({ length: 6 }, (_, idx) => ({
      id: 9600 + idx,
      kind: 'beetle' as const,
      animPhase: 0,
      kbVx: 0,
      kbVy: 0,
      x: 92 + (idx % 3) * 32,
      y: -36 + Math.floor(idx / 3) * 72,
      vx: 0,
      vy: 0,
      r: 17,
      hp: 4000,
      maxHp: 4000,
      speed: 20,
      color: 0xa855f7,
      rot: 0,
      hitFlash: 0,
      soakedSec: 0,
      burnSec: 0,
      burnDps: 0,
      xpValue: 15,
      shootCd: 8,
    }));
    sylva.player.heading = 0;

    let sawRupture = false;
    let sawFaultDetonation = false;
    let sawBleed = false;
    let sawStun = false;
    let sawSpiralAxe = false;
    let sawRockWall = false;
    let sawVolcanicTelegraph = false;
    let sawMoltenCrater = false;
    let sawRampage = false;
    let sawWeakened = false;
    let sawStoneShield = false;

    for (let i = 0; i < 110; i++) {
      if (sylva.phase === 'draft' && sylva.draftChoices.length > 0) {
        engine.pickDraftChoice(sylva.draftChoices[0].skillId);
      }
      if (sylva.phase === 'chest') engine.dismissChest();
      engine.tick(0.05, { active: true, dx: i % 30 < 15 ? 1 : -1, dy: 0 });
      if (sylva.zones.some((z) => z.kind === 'rupture')) sawRupture = true;
      if (sylva.spellFx.some((fx) => fx.kind === 'fire_blast')) sawFaultDetonation = true;
      if (sylva.enemies.some((e) => (e.bleedSec ?? 0) > 0)) sawBleed = true;
      if (sylva.enemies.some((e) => (e.stunSec ?? 0) > 0)) sawStun = true;
      if (sylva.projectiles.some((p) => p.spiralAxe)) sawSpiralAxe = true;
      if (sylva.zones.some((z) => z.kind === 'rockWall')) sawRockWall = true;
      if (sylva.zones.some((z) => z.kind === 'volcanicTelegraph')) sawVolcanicTelegraph = true;
      if (sylva.zones.some((z) => z.kind === 'moltenCrater')) sawMoltenCrater = true;
      if (sylva.rampageSec > 0) sawRampage = true;
      if (sylva.enemies.some((e) => (e.weakenedSec ?? 0) > 0)) sawWeakened = true;
      if (sylva.stoneShield > 0) sawStoneShield = true;
    }

    // Verify passive Max HP & Armor scaling from Haymaker Grit + Bulwark of Thorns
    expect(sylva.player.maxHp).toBeGreaterThan(baseMaxHp + 150);
    expect(sylva.sylvaArmor).toBeGreaterThanOrEqual(30);
    expect(sylva.gritMax).toBeGreaterThan(0);

    // Verify Haymaker Grit stores pre-armor damage & Bulwark retaliates on taking a hit!
    sylva.skills.sylva_leap = 0;
    for (let w = 0; w < 20 && sylva.leapAirSec > 0; w++) {
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    }
    sylva.rampageSec = 0;
    sylva.stoneShield = 0;
    sylva.player.invulnSec = 0;
    sylva.gritGauge = 0;
    sylva.enemies.push({
      id: 9701,
      kind: 'beetle',
      animPhase: 0,
      kbVx: 0,
      kbVy: 0,
      x: sylva.player.x,
      y: sylva.player.y,
      vx: 0,
      vy: 0,
      r: 17,
      hp: 800,
      maxHp: 800,
      speed: 0,
      color: 0xa855f7,
      rot: 0,
      hitFlash: 0,
      soakedSec: 0,
      burnSec: 0,
      burnDps: 0,
      xpValue: 15,
      shootCd: 5,
    });
    const projBefore = sylva.projectiles.length;
    engine.tick(0.016, { active: false, dx: 0, dy: 0 });
    const gritOrShieldActive = sylva.gritGauge > 0 || sylva.stoneShield > 0;

    expect(gritOrShieldActive).toBe(true);
    expect(sylva.projectiles.length).toBeGreaterThan(projBefore); // Bulwark razor stone shards!
    expect(sawRupture).toBe(true);
    expect(sawFaultDetonation).toBe(true);
    expect(sawBleed).toBe(true);
    expect(sawStun).toBe(true);
    expect(sawSpiralAxe).toBe(true);
    expect(sawRockWall).toBe(true);
    expect(sawVolcanicTelegraph).toBe(true);
    expect(sawMoltenCrater).toBe(true);
    expect(sawRampage).toBe(true);
    expect(sawWeakened).toBe(true);
    expect(sawStoneShield).toBe(true);
  });

  it('runs Noctis 14-skill Shadow-Engineer kit (Shadow-Phase Relocation, Overclock Aura, Scrap Detonation, Turrets, Golems, Artillery & Conduit)', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(1000));
    const noctis = engine.startRun('noctis');
    noctis.player.hp = 999;
    noctis.player.maxHp = 999;

    // 1. Verify Shadow-Phase Relocation (>650px teleports turret right near Noctis & resets CD!)
    const starterBallista = noctis.summons.find((s) => s.kind === 'ballista')!;
    starterBallista.x = noctis.player.x + 760;
    starterBallista.y = noctis.player.y;
    starterBallista.cd = 5;
    engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(Math.hypot(starterBallista.x - noctis.player.x, starterBallista.y - noctis.player.y)).toBeLessThan(200);
    expect(starterBallista.overclockedAura).toBe(true);

    // 2. Equip all 14 Noctis skills across Turrets (5), Golems (3), Artillery (3) & Architect (3)
    noctis.skills.noctis_ballista = 3;
    noctis.skills.noctis_gatling = 3;
    noctis.skills.noctis_tesla = 3;
    noctis.skills.noctis_brazier = 4;
    noctis.skills.noctis_gravity = 2;
    noctis.skills.noctis_golem = 3;
    noctis.skills.noctis_mites = 3;
    noctis.skills.noctis_crystal = 3;
    noctis.skills.noctis_mortar = 3;
    noctis.skills.noctis_mines = 2;
    noctis.skills.noctis_starfall = 3;
    noctis.skills.noctis_recall = 3;
    noctis.skills.noctis_conduit = 3;
    noctis.skills.noctis_salvage = 3;

    // Seed sturdy clustered foes around Noctis
    noctis.enemies = Array.from({ length: 6 }, (_, idx) => ({
      id: 9800 + idx,
      kind: 'beetle' as const,
      animPhase: 0,
      kbVx: 0,
      kbVy: 0,
      x: 95 + (idx % 3) * 35,
      y: -40 + Math.floor(idx / 3) * 80,
      vx: 0,
      vy: 0,
      r: 17,
      hp: 1800,
      maxHp: 1800,
      speed: 24,
      color: 0xa855f7,
      rot: 0,
      hitFlash: 0,
      soakedSec: 0,
      burnSec: 0,
      burnDps: 0,
      xpValue: 15,
      shootCd: 8,
    }));

    let sawGatling = false;
    let sawTesla = false;
    let sawTeslaFence = false;
    let sawBrazier = false;
    let sawGravity = false;
    let sawGolem = false;
    let sawMite = false;
    let sawCrystal = false;
    let sawMortarZone = false;
    let sawShadowMine = false;
    let sawStarfall = false;
    let sawConduit = false;
    let sawArcaneShield = false;
    let sawGear = false;

    for (let i = 0; i < 230; i++) {
      if (noctis.phase === 'draft' && noctis.draftChoices.length > 0) {
        engine.pickDraftChoice(noctis.draftChoices[0].skillId);
      }
      if (noctis.phase === 'chest') engine.dismissChest();
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
      if (noctis.summons.some((s) => s.kind === 'gatling')) sawGatling = true;
      if (noctis.summons.some((s) => s.kind === 'tesla')) sawTesla = true;
      if (noctis.conduitLinks.some((l) => l.kind === 'teslaFence')) sawTeslaFence = true;
      if (noctis.summons.some((s) => s.kind === 'brazier')) sawBrazier = true;
      if (noctis.summons.some((s) => s.kind === 'gravityTurret')) sawGravity = true;
      if (noctis.summons.some((s) => s.kind === 'golem')) sawGolem = true;
      if (noctis.summons.some((s) => s.kind === 'emberMite')) sawMite = true;
      if (noctis.summons.some((s) => s.kind === 'crystalGolem')) sawCrystal = true;
      if (noctis.zones.some((z) => z.kind === 'mortarTelegraph' || z.kind === 'scorchedEarth')) sawMortarZone = true;
      if (noctis.summons.some((s) => s.kind === 'shadowMine')) sawShadowMine = true;
      if (noctis.zones.some((z) => z.kind === 'starfallBeacon' || z.kind === 'radiationZone')) sawStarfall = true;
      if (noctis.conduitLinks.some((l) => l.kind === 'conduit')) sawConduit = true;
      if (noctis.arcaneShield > 0) sawArcaneShield = true;
      if (noctis.gems.some((g) => g.kind === 'gear') || noctis.scrapGears > 0) sawGear = true;
    }

    // 3. Verify Scrap Salvage gear pickup grants permanent stacks & triggers free Orbital Starfall on 10th gear!
    noctis.enemies.push({
      id: 9989,
      kind: 'beetle',
      animPhase: 0,
      kbVx: 0,
      kbVy: 0,
      x: noctis.player.x + 120,
      y: noctis.player.y,
      vx: 0,
      vy: 0,
      r: 17,
      hp: 800,
      maxHp: 800,
      speed: 0,
      color: 0xa855f7,
      rot: 0,
      hitFlash: 0,
      soakedSec: 0,
      burnSec: 0,
      burnDps: 0,
      xpValue: 15,
      shootCd: 5,
    });
    noctis.scrapGears = 9;
    noctis.gems = [];
    noctis.zones = noctis.zones.filter((z) => z.kind !== 'starfallBeacon');
    noctis.gems.push({ id: 9990, x: noctis.player.x, y: noctis.player.y, kind: 'gear', value: 1, magnetized: true });
    engine.tick(0.016, { active: false, dx: 0, dy: 0 });
    expect(noctis.scrapGears).toBe(10);
    expect(noctis.zones.some((z) => z.kind === 'starfallBeacon')).toBe(true);

    // 4. Verify Arcane Conduit Overshield absorbs incoming damage before Noctis loses HP!
    noctis.summons = [];
    noctis.projectiles = [];
    noctis.zones = [];
    noctis.conduitLinks = [];
    noctis.arcaneShield = 80;
    noctis.player.invulnSec = 0;
    const hpBefore = noctis.player.hp;
    noctis.enemies.push({
      id: 9991,
      kind: 'beetle',
      animPhase: 0,
      kbVx: 0,
      kbVy: 0,
      x: noctis.player.x,
      y: noctis.player.y,
      vx: 0,
      vy: 0,
      r: 17,
      hp: 500,
      maxHp: 500,
      speed: 0,
      color: 0xa855f7,
      rot: 0,
      hitFlash: 0,
      soakedSec: 0,
      burnSec: 0,
      burnDps: 0,
      xpValue: 15,
      shootCd: 5,
    });
    engine.tick(0.016, { active: false, dx: 0, dy: 0 });
    expect(noctis.player.hp).toBeGreaterThanOrEqual(hpBefore);
    expect(noctis.arcaneShield).toBeLessThan(80);

    expect(sawGatling).toBe(true);
    expect(sawTesla).toBe(true);
    expect(sawTeslaFence).toBe(true);
    expect(sawBrazier).toBe(true);
    expect(sawGravity).toBe(true);
    expect(sawGolem).toBe(true);
    expect(sawMite).toBe(true);
    expect(sawCrystal).toBe(true);
    expect(sawMortarZone).toBe(true);
    expect(sawShadowMine).toBe(true);
    expect(sawStarfall).toBe(true);
    expect(sawConduit).toBe(true);
    expect(sawArcaneShield).toBe(true);
    expect(sawGear).toBe(true);
  });

  it('runs Aurelia 13-skill Pyromancer kit (Combustion, Heat Gauge, Molten Ground, Fireballs, Meteors, Flame Wall Blue-Fire & Phoenix Rebirth)', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(1000));
    const aurelia = engine.startRun('aurelia');
    aurelia.player.hp = 999;
    aurelia.player.maxHp = 999;

    // Equip all 13 Aurelia skills across Fireballs (5), Meteors (4) & Pyromancy (4)
    aurelia.skills.aurelia_pyroblast = 3;
    aurelia.skills.aurelia_magma = 3;
    aurelia.skills.aurelia_living_bomb = 3;
    aurelia.skills.aurelia_breath = 3;
    aurelia.skills.aurelia_wisps = 3;
    aurelia.skills.aurelia_meteor = 3;
    aurelia.skills.aurelia_shower = 3;
    aurelia.skills.aurelia_beam = 3;
    aurelia.skills.aurelia_comet = 3;
    aurelia.skills.aurelia_nova = 3;
    aurelia.skills.aurelia_wall = 3;
    aurelia.skills.aurelia_hydra = 3;
    aurelia.skills.aurelia_phoenix = 3;

    // Seed sturdy clustered enemies + 1 frail burning enemy to trigger Cinder Mote drop
    aurelia.enemies = Array.from({ length: 6 }, (_, idx) => ({
      id: 10100 + idx,
      kind: 'beetle' as const,
      animPhase: 0,
      kbVx: 0,
      kbVy: 0,
      x: 95 + (idx % 3) * 34,
      y: -36 + Math.floor(idx / 3) * 72,
      vx: 0,
      vy: 0,
      r: 17,
      hp: idx === 0 ? 12 : 1600,
      maxHp: 1600,
      speed: 20,
      color: 0xa855f7,
      rot: 0,
      hitFlash: 0,
      soakedSec: 0,
      burnSec: idx === 0 ? 4 : 0,
      burnDps: idx === 0 ? 10 : 0,
      xpValue: 15,
      shootCd: 8,
    }));
    aurelia.player.heading = 0;

    let sawMagma = false;
    let sawLivingBomb = false;
    let sawWisp = false;
    let sawMeteorRune = false;
    let sawRollingMeteor = false;
    let sawSolarBeam = false;
    let sawNovaRing = false;
    let sawFlameWall = false;
    let sawHydra = false;
    let sawMoltenGround = false;
    let sawHeatGain = false;

    for (let i = 0; i < 125; i++) {
      if (aurelia.phase === 'draft' && aurelia.draftChoices.length > 0) {
        engine.pickDraftChoice(aurelia.draftChoices[0].skillId);
      }
      if (aurelia.phase === 'chest') engine.dismissChest();
      engine.tick(0.05, { active: true, dx: 1, dy: 0 });
      if (aurelia.projectiles.some((p) => (p.magmaBouncesLeft ?? 0) > 0)) sawMagma = true;
      if (aurelia.enemies.some((e) => (e.livingBombSec ?? 0) > 0)) sawLivingBomb = true;
      if (aurelia.summons.some((s) => s.kind === 'fireWisp')) sawWisp = true;
      if (aurelia.zones.some((z) => z.kind === 'meteorRune')) sawMeteorRune = true;
      if (aurelia.projectiles.some((p) => p.rollingMeteor)) sawRollingMeteor = true;
      if (aurelia.zones.some((z) => z.kind === 'solarBeam')) sawSolarBeam = true;
      if (aurelia.novaRings.length > 0) sawNovaRing = true;
      if (aurelia.zones.some((z) => z.kind === 'flameWall')) sawFlameWall = true;
      if (aurelia.summons.some((s) => s.kind === 'hydra')) sawHydra = true;
      if (aurelia.zones.some((z) => z.kind === 'moltenGround')) sawMoltenGround = true;
      if (aurelia.heatGauge > 0) sawHeatGain = true;
    }

    // Verify Flame Wall Blue-Fire split synergy directly!
    aurelia.zones.push({
      id: 10200,
      kind: 'flameWall',
      x: aurelia.player.x + 50,
      y: aurelia.player.y,
      r: 40,
      poly: [],
      life: 4,
      maxLife: 4,
      tickCd: 1,
      dmg: 10,
      color: 0xf97316,
    });
    aurelia.projectiles = [
      {
        id: 10201,
        x: aurelia.player.x + 48,
        y: aurelia.player.y,
        vx: 200,
        vy: 0,
        r: 10,
        dmg: 30,
        color: 0xfb7185,
        life: 1.5,
        homing: false,
        friendly: true,
        pierce: 0,
        isFireball: true,
        style: 'fireball',
        heading: 0,
      },
    ];
    engine.tick(0.016, { active: false, dx: 0, dy: 0 });
    expect(aurelia.projectiles.filter((p) => p.blueFire).length).toBeGreaterThanOrEqual(2);

    // Verify Phoenix Ascension Cheat-Death Supernova saves Aurelia from lethal damage!
    aurelia.phoenixRebirthCd = 0;
    aurelia.phoenixFormSec = 0;
    aurelia.player.invulnSec = 0;
    aurelia.player.hp = 5;
    aurelia.enemies.push({
      id: 10202,
      kind: 'beetle',
      animPhase: 0,
      kbVx: 0,
      kbVy: 0,
      x: aurelia.player.x,
      y: aurelia.player.y,
      vx: 0,
      vy: 0,
      r: 17,
      hp: 500,
      maxHp: 500,
      speed: 0,
      color: 0xa855f7,
      rot: 0,
      hitFlash: 0,
      soakedSec: 0,
      burnSec: 0,
      burnDps: 0,
      xpValue: 15,
      shootCd: 5,
    });
    engine.tick(0.016, { active: false, dx: 0, dy: 0 });
    expect(aurelia.phase).toBe('playing');
    expect(aurelia.phoenixFormSec).toBeGreaterThan(2);
    expect(aurelia.player.hp).toBeGreaterThan(aurelia.player.maxHp * 0.45);
    expect(aurelia.phoenixRebirthCd).toBeGreaterThan(30);

    expect(sawMagma).toBe(true);
    expect(sawLivingBomb).toBe(true);
    expect(sawWisp).toBe(true);
    expect(sawMeteorRune).toBe(true);
    expect(sawRollingMeteor).toBe(true);
    expect(sawSolarBeam).toBe(true);
    expect(sawNovaRing).toBe(true);
    expect(sawFlameWall).toBe(true);
    expect(sawHydra).toBe(true);
    expect(sawMoltenGround).toBe(true);
    expect(sawHeatGain).toBe(true);
  });

  it('runs Mizu 13-skill Cryomancer kit (Deep Freeze, Brittle Elites, Cascade Shatter, Rime Focus, Prism Wall 3x Refraction, Crevasse, Stasis & Avalanche Comets)', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(5000));
    const mizu = engine.startRun('mizu');
    mizu.player.hp = 900;
    mizu.player.maxHp = 900;

    // Equip all 13 Mizu skills across Lances (5), Fields (4) & Cryo (4)
    mizu.skills.mizu_lance = 3;
    mizu.skills.mizu_volley = 3;
    mizu.skills.mizu_orb = 3;
    mizu.skills.mizu_impale = 3;
    mizu.skills.mizu_hail = 2;
    mizu.skills.mizu_nova = 3;
    mizu.skills.mizu_blizzard = 3;
    mizu.skills.mizu_wall = 3;
    mizu.skills.mizu_crevasse = 3;
    mizu.skills.mizu_embrace = 3;
    mizu.skills.mizu_orbitals = 3;
    mizu.skills.mizu_stasis = 3;
    mizu.skills.mizu_avalanche = 3;

    // Spawn a ring of sturdy moths (can be Frozen solid) + an armored elite Beetle (becomes Brittle!)
    mizu.enemies = [];
    for (let k = 0; k < 8; k++) {
      const a = (Math.PI * 2 * k) / 8;
      mizu.enemies.push({
        id: 11000 + k,
        kind: k === 0 ? 'beetle' : 'moth',
        animPhase: 0,
        kbVx: 0,
        kbVy: 0,
        x: Math.cos(a) * 115,
        y: Math.sin(a) * 115,
        vx: 0,
        vy: 0,
        r: k === 0 ? 17 : 12,
        hp: 4000,
        maxHp: 4000,
        speed: 0,
        color: 0x67e8f9,
        rot: 0,
        hitFlash: 0,
        soakedSec: 0,
        burnSec: 0,
        burnDps: 0,
        xpValue: 10,
        shootCd: 5,
      });
    }

    let sawFrozen = false;
    let sawBrittle = false;
    let sawFrozenOrb = false;
    let sawIceShards = false;
    let sawFrostPatch = false;
    let sawBlizzard = false;
    let sawPrismWall = false;
    let sawCrevasse = false;
    let sawCrevasseVuln = false;
    let sawRimeFocus = false;
    let sawAvalancheComet = false;

    for (let i = 0; i < 120; i++) {
      if (mizu.phase === 'draft' && mizu.draftChoices.length > 0) {
        engine.pickDraftChoice(mizu.draftChoices[0].skillId);
      }
      if (mizu.phase === 'chest') engine.dismissChest();
      engine.tick(0.05, { active: true, dx: i % 40 < 20 ? 1 : -1, dy: 0 });
      if (mizu.enemies.some((e) => (e.frozenSec ?? 0) > 0)) sawFrozen = true;
      if (mizu.enemies.some((e) => (e.brittleSec ?? 0) > 0)) sawBrittle = true;
      if (mizu.projectiles.some((p) => p.frozenOrb)) sawFrozenOrb = true;
      if (mizu.zones.some((z) => z.kind === 'iceShards')) sawIceShards = true;
      if (mizu.zones.some((z) => z.kind === 'frostPatch')) sawFrostPatch = true;
      if (mizu.zones.some((z) => z.kind === 'blizzard')) sawBlizzard = true;
      if (mizu.zones.some((z) => z.kind === 'prismWall')) sawPrismWall = true;
      if (mizu.zones.some((z) => z.kind === 'crevasseTelegraph')) sawCrevasse = true;
      if (mizu.enemies.some((e) => (e.crevasseVulnSec ?? 0) > 0)) sawCrevasseVuln = true;
      if (mizu.rimeFocus > 0) sawRimeFocus = true;
      if (mizu.spellFx.some((fx) => fx.kind === 'meteor_drop' && fx.color === 0x38bdf8)) sawAvalancheComet = true;
    }

    // Verify Glacial Prism Wall 3x Refraction Synergy directly!
    mizu.zones.push({
      id: 11200,
      kind: 'prismWall',
      x: mizu.player.x + 60,
      y: mizu.player.y - 60,
      x2: mizu.player.x + 60,
      y2: mizu.player.y + 60,
      r: 22,
      poly: [],
      life: 0.05,
      maxLife: 4,
      tickCd: 99,
      dmg: 25,
      color: 0xe0f2fe,
      wallFreeze: true,
      wallExplode: true,
    });
    mizu.projectiles = [
      {
        id: 11201,
        x: mizu.player.x + 58,
        y: mizu.player.y,
        vx: 300,
        vy: 0,
        r: 7,
        dmg: 35,
        color: 0x67e8f9,
        life: 1.2,
        homing: false,
        friendly: true,
        pierce: 2,
        canRefract: true,
        style: 'icicle',
        heading: 0,
      },
    ];
    engine.tick(0.016, { active: false, dx: 0, dy: 0 });
    expect(mizu.projectiles.filter((p) => p.refracted).length).toBeGreaterThanOrEqual(3);

    // Let the Prism Wall expire & explode into 24 outward Ice Splinters!
    mizu.projectiles = [];
    engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(mizu.projectiles.filter((p) => p.isIceSplinter).length).toBeGreaterThanOrEqual(20);

    // Verify Absolute Zero Stasis auto-triggers on low HP, encases Mizu invulnerable, heals HP & grants Stasis Haste!
    mizu.stasisCd = 0;
    mizu.stasisSec = 0;
    mizu.stasisHasteSec = 0;
    mizu.player.invulnSec = 0;
    mizu.player.hp = mizu.player.maxHp * 0.3;
    engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(mizu.stasisSec).toBeGreaterThan(1.3);
    const hpAtStasisStart = mizu.player.hp;
    // Tick through full 1.5s Stasis tomb to emerge with healed HP + 3.0s Cooldown Haste!
    for (let t = 0; t < 35; t++) {
      if (mizu.phase === 'draft' && mizu.draftChoices.length > 0) {
        engine.pickDraftChoice(mizu.draftChoices[0].skillId);
      }
      engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    }
    expect(mizu.stasisSec).toBe(0);
    expect(mizu.player.hp).toBeGreaterThan(hpAtStasisStart + 100);
    expect(mizu.stasisHasteSec).toBeGreaterThan(2.0);

    expect(mizu.shatterCount).toBeGreaterThan(0);
    expect(sawFrozen).toBe(true);
    expect(sawBrittle).toBe(true);
    expect(sawFrozenOrb).toBe(true);
    expect(sawIceShards).toBe(true);
    expect(sawFrostPatch).toBe(true);
    expect(sawBlizzard).toBe(true);
    expect(sawPrismWall).toBe(true);
    expect(sawCrevasse).toBe(true);
    expect(sawCrevasseVuln).toBe(true);
    expect(sawRimeFocus).toBe(true);
    expect(sawAvalancheComet).toBe(true);
  });

  it('runs Volt 14-skill Electromancer kit (Conductive Overload, Prismatic Refraction 3x Split, Kinetic Capacitor, Storm Clouds, Lenses, Solaris Mirror, Railgun, Gauss, Magnetar, Faraday, Arc-Blink & Overdrive)', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(6000));
    const volt = engine.startRun('volt');
    volt.player.hp = 1200;
    volt.player.maxHp = 1200;

    // Equip all 14 Volt skills across Arcs (4), Prisms (4), Railguns (3) & Overdrive (3)
    volt.skills.volt_chain = 3;
    volt.skills.volt_plasma = 3;
    volt.skills.volt_storm = 3;
    volt.skills.volt_spark = 3;
    volt.skills.volt_prism = 3;
    volt.skills.volt_lenses = 3;
    volt.skills.volt_tribeam = 3;
    volt.skills.volt_mirror = 3;
    volt.skills.volt_railgun = 3;
    volt.skills.volt_gauss = 3;
    volt.skills.volt_magnetar = 3;
    volt.skills.volt_faraday = 3;
    volt.skills.volt_blink = 3;
    volt.skills.volt_overclock = 3;

    // Spawn sturdy enemies in front & around Volt
    volt.enemies = [];
    for (let k = 0; k < 7; k++) {
      const a = (Math.PI * 2 * k) / 7;
      volt.enemies.push({
        id: 12000 + k,
        kind: k === 0 ? 'beetle' : 'moth',
        animPhase: 0,
        kbVx: 0,
        kbVy: 0,
        x: Math.cos(a) * 140,
        y: Math.sin(a) * 140,
        vx: 0,
        vy: 0,
        r: k === 0 ? 17 : 12,
        hp: 5000,
        maxHp: 5000,
        speed: 0,
        color: 0x22d3ee,
        rot: 0,
        hitFlash: 0,
        soakedSec: 0,
        burnSec: 0,
        burnDps: 0,
        xpValue: 10,
        shootCd: 5,
      });
    }

    let sawKineticGain = false;
    let sawOverdrive = false;
    let sawStormCloud = false;
    let sawSpark = false;
    let sawPlasma = false;
    let sawPrism = false;
    let sawPrismTripwire = false;
    let sawLensSweep = false;
    let sawPlasmaScar = false;
    let sawSolarisMirror = false;
    let sawRailTelegraph = false;
    let sawIonTrail = false;
    let sawGaussNeedle = false;
    let sawMagnetarPull = false;
    let sawArmorStrip = false;

    for (let i = 0; i < 120; i++) {
      if (volt.phase === 'draft' && volt.draftChoices.length > 0) {
        engine.pickDraftChoice(volt.draftChoices[0].skillId);
      }
      if (volt.phase === 'chest') engine.dismissChest();
      engine.tick(0.05, { active: true, dx: i % 40 < 20 ? 1 : -1, dy: 0 });
      if (volt.kineticCharge > 10) sawKineticGain = true;
      if (volt.overdriveSec > 0) sawOverdrive = true;
      if (volt.zones.some((z) => z.kind === 'stormCloud')) sawStormCloud = true;
      if (volt.projectiles.some((p) => p.isVoltSpark)) sawSpark = true;
      if (volt.projectiles.some((p) => p.style === 'plasma')) sawPlasma = true;
      if (volt.summons.some((s) => s.kind === 'prism')) sawPrism = true;
      if (volt.conduitLinks.some((l) => l.kind === 'prismTripwire')) sawPrismTripwire = true;
      if (volt.voltLensSweepSec > 0) sawLensSweep = true;
      if (volt.zones.some((z) => z.kind === 'plasmaScar')) sawPlasmaScar = true;
      if (volt.zones.some((z) => z.kind === 'solarisMirror')) sawSolarisMirror = true;
      if (volt.zones.some((z) => z.kind === 'railTelegraph')) sawRailTelegraph = true;
      if (volt.zones.some((z) => z.kind === 'ionTrail')) sawIonTrail = true;
      if (volt.projectiles.some((p) => p.isGaussNeedle)) sawGaussNeedle = true;
      if (volt.zones.some((z) => z.kind === 'magnetarPull')) sawMagnetarPull = true;
      if (volt.enemies.some((e) => (e.armorShredSec ?? 0) > 0)) sawArmorStrip = true;
    }

    // Verify Prismatic Refraction 3x Railgun Beam Split + 2x Spark Duplication + Gauss Homing Ricochet directly!
    volt.summons = [
      {
        id: 12500,
        kind: 'prism',
        x: volt.player.x + 80,
        y: volt.player.y,
        aimAngle: 0,
        life: 8,
        maxLife: 8,
        cd: 1,
        dmg: 20,
        r: 16,
        color: 0x67e8f9,
        overchargedSec: 0,
        recoil: 0,
      },
    ];
    volt.spellFx = [];
    volt.zones.push({
      id: 12501,
      kind: 'railTelegraph',
      x: volt.player.x,
      y: volt.player.y,
      x2: volt.player.x + 500,
      y2: volt.player.y,
      r: 18,
      poly: [],
      life: 0.01,
      maxLife: 0.35,
      tickCd: 99,
      dmg: 60,
      color: 0x38bdf8,
      aimAngle: 0,
      railBurst: 1,
      railSonicBoom: true,
    });
    volt.projectiles = [
      {
        id: 12502,
        x: volt.player.x + 76,
        y: volt.player.y,
        vx: 300,
        vy: 0,
        r: 5.5,
        dmg: 20,
        color: 0x38bdf8,
        life: 2,
        homing: false,
        friendly: true,
        pierce: 1,
        isVoltSpark: true,
        canRefract: true,
        style: 'bolt',
        heading: 0,
      },
      {
        id: 12503,
        x: volt.player.x + 76,
        y: volt.player.y,
        vx: 450,
        vy: 0,
        r: 5,
        dmg: 20,
        color: 0x60a5fa,
        life: 1.5,
        homing: false,
        friendly: true,
        pierce: 0,
        isGaussNeedle: true,
        canRefract: true,
        style: 'needle',
        heading: 0,
      },
    ];
    engine.tick(0.016, { active: false, dx: 0, dy: 0 });
    // 1 initial rail beam + 3 refracted diverging beams = >= 4 rail_beam spellFx!
    expect(volt.spellFx.filter((fx) => fx.kind === 'rail_beam').length).toBeGreaterThanOrEqual(4);
    expect(volt.projectiles.filter((p) => p.isVoltSpark && p.refracted).length).toBeGreaterThanOrEqual(2);
    expect(volt.projectiles.some((p) => p.isGaussNeedle && p.refracted && p.homing)).toBe(true);

    // Verify Faraday Cage Shield reflects incoming hostile bullet as chain lightning without breaking!
    volt.faradayReady = true;
    volt.faradayCd = 0;
    volt.projectiles = [
      {
        id: 12510,
        x: volt.player.x + 16,
        y: volt.player.y,
        vx: -120,
        vy: 0,
        r: 6,
        dmg: 15,
        color: 0xfb7185,
        life: 2,
        homing: false,
        friendly: false,
        pierce: 0,
        style: 'bossOrb',
        heading: Math.PI,
      },
    ];
    const hpBeforeBullet = volt.player.hp;
    engine.tick(0.016, { active: false, dx: 0, dy: 0 });
    expect(volt.player.hp).toBe(hpBeforeBullet);
    expect(volt.projectiles.some((p) => !p.friendly)).toBe(false);

    // Verify Arc-Blink Surge triggers when 8+ enemies crowd Volt, blinking ~200px & leaving a blinkFence!
    volt.blinkCd = 0;
    volt.player.heading = 0;
    const preBlinkX = volt.player.x;
    for (let c = 0; c < 9; c++) {
      const a = (Math.PI * 2 * c) / 9;
      volt.enemies.push({
        id: 12600 + c,
        kind: 'moth',
        animPhase: 0,
        kbVx: 0,
        kbVy: 0,
        x: volt.player.x + Math.cos(a) * 55,
        y: volt.player.y + Math.sin(a) * 55,
        vx: 0,
        vy: 0,
        r: 12,
        hp: 400,
        maxHp: 400,
        speed: 0,
        color: 0x22d3ee,
        rot: 0,
        hitFlash: 0,
        soakedSec: 0,
        burnSec: 0,
        burnDps: 0,
        xpValue: 6,
        shootCd: 5,
      });
    }
    engine.tick(0.02, { active: false, dx: 0, dy: 0 });
    expect(Math.abs(volt.player.x - preBlinkX)).toBeGreaterThan(170);
    expect(volt.zones.some((z) => z.kind === 'blinkFence')).toBe(true);
    expect(volt.blinkSpeedSec).toBeGreaterThan(1.0);

    expect(sawKineticGain).toBe(true);
    expect(sawOverdrive).toBe(true);
    expect(sawStormCloud).toBe(true);
    expect(sawSpark).toBe(true);
    expect(sawPlasma).toBe(true);
    expect(sawPrism).toBe(true);
    expect(sawPrismTripwire).toBe(true);
    expect(sawLensSweep).toBe(true);
    expect(sawPlasmaScar).toBe(true);
    expect(sawSolarisMirror).toBe(true);
    expect(sawRailTelegraph).toBe(true);
    expect(sawIonTrail).toBe(true);
    expect(sawGaussNeedle).toBe(true);
    expect(sawMagnetarPull).toBe(true);
    expect(sawArmorStrip).toBe(true);
  });
});
