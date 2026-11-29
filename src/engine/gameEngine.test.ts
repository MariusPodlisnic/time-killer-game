import { describe, expect, it } from 'vitest';
import { computeOfflineShrineEssence, createDefaultSave } from '../core/saveManager';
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

describe('LumenWeaveEngine', () => {
  it('computes capped offline shrine Essence and claims cleanly', () => {
    const now = 1_700_000_000_000;
    const save = createDefaultSave(now);
    save.lastShrineClaimMs = now - 20 * 60 * 60 * 1000; // 20h elapsed -> caps at 8h
    const offline = computeOfflineShrineEssence(save, now);
    expect(offline).toBeGreaterThan(200);

    const engine = new LumenWeaveEngine(save);
    const claimed = engine.claimOfflineShrine(false, now);
    expect(claimed).toBe(offline);
    expect(engine.getOfflineShrineEssence(now)).toBe(0);
  });

  it('unlocks Mizu when player has enough Essence and starts a run with Mizu', () => {
    const save = createDefaultSave();
    save.essence = 200;
    const engine = new LumenWeaveEngine(save);

    expect(engine.selectOrUnlockSpirit('mizu')).toBe(true);
    expect(engine.getSave().selectedSpirit).toBe('mizu');
    const run = engine.startRun();
    expect(run.spiritId).toBe('mizu');
    expect(run.enemies.length).toBeGreaterThan(0);
  });
});
