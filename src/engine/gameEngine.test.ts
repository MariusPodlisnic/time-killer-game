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

  it('gives Kori, Mizu, and Volt completely distinct skill pools & Ultimates', () => {
    const koriSkills = getSkillsForSpirit('kori').map((s) => s.id);
    const mizuSkills = getSkillsForSpirit('mizu').map((s) => s.id);
    const voltSkills = getSkillsForSpirit('volt').map((s) => s.id);

    expect(koriSkills).toContain('kori_mirage');
    expect(koriSkills).not.toContain('mizu_dragon');
    expect(mizuSkills).toContain('mizu_dragon');
    expect(voltSkills).toContain('volt_pylons');

    const engine = new LumenWeaveEngine(createDefaultSave());
    const run = engine.startRun('kori');
    expect(run.skills.kori_foxfire).toBe(1);
    run.ultimateCharge = 1;
    expect(engine.triggerUltimate()).toBe(true);
    expect(run.beams.length).toBe(9);
  });
});
