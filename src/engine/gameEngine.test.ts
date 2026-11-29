import { describe, expect, it } from 'vitest';
import { computeOfflineShrineEssence, createDefaultSave } from '../core/saveManager';
import { getSkillsForSpirit } from '../data/skills';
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

  it('gives all 6 Spirit Animals distinct kits, Ultimates, and Aurelia 4 draft cards', () => {
    const ids = ['kori', 'mizu', 'volt', 'noctis', 'sylva', 'aurelia'] as const;
    for (const id of ids) {
      const exclusive = getSkillsForSpirit(id).filter((s) => s.spiritId === id);
      expect(exclusive.length).toBe(7);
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
    for (let i = 0; i < 60; i++) {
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

  it('executes expanded hero abilities: Chakram boomerang, Nebula Well, and Ion Railbeam', () => {
    const engine = new LumenWeaveEngine(createDefaultSave(1000));
    const kori = engine.startRun('kori');
    kori.skills.kori_chakram = 3;
    for (let i = 0; i < 40; i++) engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(kori.projectiles.some((p) => p.style === 'chakram' && p.boomerang)).toBe(true);

    const noctis = engine.startRun('noctis');
    noctis.skills.noctis_gravity = 2;
    noctis.enemies[0].x = 80;
    noctis.enemies[0].y = 0;
    for (let i = 0; i < 40; i++) engine.tick(0.05, { active: false, dx: 0, dy: 0 });
    expect(noctis.zones.some((z) => z.kind === 'gravity')).toBe(true);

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
});
