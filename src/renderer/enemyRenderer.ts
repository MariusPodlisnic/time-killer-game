import type { Graphics } from 'pixi.js';
import type { EnemyEntity } from '../core/types';

export type AddGlowFn = (x: number, y: number, radius: number, color: number, alpha?: number) => void;

/**
 * Handcrafted articulated PixiJS v8 procedural renderer for all enemy archetypes & bosses.
 * Adds soft ground shadows, flapping wings, scurrying legs, undulating tentacles,
 * telegraphed dive/charge lanes, and clean wounded HP bars.
 */
export function drawEnemy(
  g: Graphics,
  fx: Graphics,
  en: EnemyEntity,
  time: number,
  addGlow: AddGlowFn,
): void {
  const hit = en.hitFlash > 0.2;
  const fillCol = hit ? 0xffffff : 0x120f24;
  const rimCol = hit ? 0xffffff : en.soakedSec > 0 ? 0x5eead4 : en.color;
  const cos = Math.cos(en.rot);
  const sin = Math.sin(en.rot);
  const pt = (lx: number, ly: number): [number, number] => [
    en.x + lx * cos - ly * sin,
    en.y + lx * sin + ly * cos,
  ];

  // Ground shadow for instant depth separation from background
  if (en.kind !== 'boss') {
    g.ellipse(en.x, en.y + en.r * 0.72, en.r * 0.92, en.r * 0.42).fill({
      color: 0x020208,
      alpha: 0.42,
    });
  }

  // Burning halo accent
  if (en.burnSec > 0) {
    g.circle(en.x, en.y, en.r + 5).stroke({ color: 0xfbbf24, width: 1.5, alpha: 0.7 });
  }

  if (en.kind === 'boss') {
    drawArticulatedBoss(g, fx, en, time, fillCol, rimCol, addGlow);
    return;
  }

  if (en.kind === 'moth') {
    drawWispMoth(g, en, time, fillCol, rimCol, pt, hit);
  } else if (en.kind === 'crow') {
    drawRiftCrow(g, fx, en, time, fillCol, rimCol, pt, hit, addGlow);
  } else if (en.kind === 'beetle') {
    drawObsidianScarab(g, en, time, fillCol, rimCol, pt, hit, addGlow);
  } else if (en.kind === 'splitter') {
    drawVoidJelly(g, en, time, fillCol, rimCol, pt, hit, addGlow);
  } else if (en.kind === 'caster') {
    drawLanternWraith(g, fx, en, time, fillCol, rimCol, pt, hit, addGlow);
  } else {
    drawVoidMite(g, en, time, fillCol, rimCol, pt, hit);
  }

  // Sleek mini health bar only when wounded on tougher enemies
  if (en.hp < en.maxHp && en.maxHp >= 10) {
    const bw = Math.max(22, en.r * 1.9);
    const pct = Math.max(0, en.hp / en.maxHp);
    const by = en.y - en.r - 9;
    g.rect(en.x - bw / 2, by, bw, 3.2).fill({ color: 0x090b1a, alpha: 0.85 });
    g.rect(en.x - bw / 2, by, bw * pct, 3.2).fill({ color: rimCol, alpha: 0.95 });
  }
}

function drawWispMoth(
  g: Graphics,
  en: EnemyEntity,
  time: number,
  fillCol: number,
  rimCol: number,
  pt: (lx: number, ly: number) => [number, number],
  hit: boolean,
): void {
  const flap = Math.sin(time * 14 + en.animPhase) * 0.36;
  const wingSpan = en.r * (1.28 + flap);
  const hindSpan = en.r * (0.88 + flap * 0.7);

  // Upper forewings + lower hindwings
  for (const side of [-1, 1]) {
    g.poly([
      ...pt(3, side * 2),
      ...pt(en.r * 0.55, side * wingSpan),
      ...pt(-en.r * 0.45, side * wingSpan * 0.92),
      ...pt(-en.r * 0.4, side * 2),
    ])
      .fill({ color: hit ? 0xffffff : 0x1b1538, alpha: 0.92 })
      .stroke({ color: rimCol, width: 1.5, alpha: 0.95 });

    g.poly([
      ...pt(-2, side * 2),
      ...pt(-en.r * 0.35, side * hindSpan),
      ...pt(-en.r * 1.15, side * hindSpan * 0.55),
      ...pt(-en.r * 0.75, side * 1.5),
    ])
      .fill({ color: fillCol, alpha: 0.88 })
      .stroke({ color: rimCol, width: 1.2, alpha: 0.75 });

    // Glowing wing eye-spot
    const [sx, sy] = pt(0.5, side * wingSpan * 0.62);
    g.circle(sx, sy, 2.2).fill({ color: hit ? 0xffffff : 0xfde047, alpha: 0.9 });
  }

  // Velvet moth thorax + twin curved antennae + glowing eyes
  g.poly([...pt(en.r * 0.7, 0), ...pt(0, -3.5), ...pt(-en.r * 0.95, 0), ...pt(0, 3.5)]).fill({
    color: hit ? 0xffffff : 0x2a2052,
  });
  for (const side of [-1, 1]) {
    const [ax, ay] = pt(en.r * 0.55, side * 2);
    const [tx, ty] = pt(en.r * 1.1, side * 6.5);
    g.moveTo(ax, ay).lineTo(tx, ty).stroke({ color: rimCol, width: 1.1, alpha: 0.8 });
    const [ex, ey] = pt(en.r * 0.45, side * 2.2);
    g.circle(ex, ey, 1.5).fill({ color: 0xf472b6 });
  }
}

function drawRiftCrow(
  g: Graphics,
  fx: Graphics,
  en: EnemyEntity,
  time: number,
  fillCol: number,
  rimCol: number,
  pt: (lx: number, ly: number) => [number, number],
  hit: boolean,
  addGlow: AddGlowFn,
): void {
  const diving = en.aiState === 'action';
  const telegraphing = en.aiState === 'telegraph';

  // Crisp glowing crimson dive-lane warning while locking on!
  if (telegraphing) {
    const dx = en.aimDirX ?? Math.cos(en.rot);
    const dy = en.aimDirY ?? Math.sin(en.rot);
    const pulse = 0.4 + 0.45 * Math.abs(Math.sin(time * 24));
    fx.moveTo(en.x, en.y)
      .lineTo(en.x + dx * 210, en.y + dy * 210)
      .stroke({ color: 0xf43f5e, width: 12, alpha: pulse * 0.25 });
    fx.moveTo(en.x, en.y)
      .lineTo(en.x + dx * 210, en.y + dy * 210)
      .stroke({ color: 0xfda4af, width: 1.8, alpha: pulse });
    addGlow(en.x, en.y, 26, 0xf43f5e, 0.45);
  }

  const flap = diving ? -0.45 : Math.sin(time * 11 + en.animPhase) * 0.3;
  const wingW = en.r * (diving ? 1.05 : 1.75 + flap);
  const sweepBack = diving ? -en.r * 1.45 : -en.r * 0.65;

  // Swept feathered raven wings
  for (const side of [-1, 1]) {
    g.poly([
      ...pt(en.r * 0.5, side * 2),
      ...pt(en.r * 0.1, side * wingW),
      ...pt(sweepBack, side * wingW * 0.72),
      ...pt(-en.r * 0.4, side * 2.5),
    ])
      .fill({ color: fillCol, alpha: 0.94 })
      .stroke({ color: rimCol, width: 1.7, alpha: 1 });
  }

  // Forked tail plumes
  g.poly([...pt(-en.r * 0.6, 0), ...pt(-en.r * 1.65, -4.5), ...pt(-en.r * 1.25, 0), ...pt(-en.r * 1.65, 4.5)]).fill({
    color: fillCol,
    alpha: 0.9,
  });

  // Sleek body + sharp ivory beak + piercing crimson eyes
  g.poly([...pt(en.r * 1.05, 0), ...pt(en.r * 0.2, -5.5), ...pt(-en.r * 0.85, 0), ...pt(en.r * 0.2, 5.5)])
    .fill({ color: hit ? 0xffffff : 0x1a1228 })
    .stroke({ color: rimCol, width: 1.5 });
  g.poly([...pt(en.r * 1.65, 0), ...pt(en.r * 0.95, -2.6), ...pt(en.r * 0.95, 2.6)]).fill({
    color: 0xfef3c7,
  });

  for (const side of [-1, 1]) {
    const [ex, ey] = pt(en.r * 0.65, side * 2.4);
    g.circle(ex, ey, 1.8).fill({ color: 0xf43f5e });
  }
}

function drawObsidianScarab(
  g: Graphics,
  en: EnemyEntity,
  time: number,
  fillCol: number,
  rimCol: number,
  pt: (lx: number, ly: number) => [number, number],
  hit: boolean,
  addGlow: AddGlowFn,
): void {
  const enraged = en.hp < en.maxHp * 0.52;
  const runeCol = hit ? 0xffffff : enraged ? 0xfde047 : 0xc084fc;
  if (enraged) addGlow(en.x, en.y, 32, 0xfbbf24, 0.38);

  // 6 Animated Scurrying Legs
  for (const side of [-1, 1]) {
    for (let leg = 0; leg < 3; leg++) {
      const lx = (1 - leg) * 7;
      const stride = Math.sin(time * (enraged ? 18 : 11) + en.animPhase + leg * 2 + side) * 4;
      const [bx, by] = pt(lx, side * (en.r * 0.6));
      const [ex, ey] = pt(lx + stride, side * (en.r * 1.32));
      g.moveTo(bx, by).lineTo(ex, ey).stroke({ color: rimCol, width: 1.8, alpha: 0.85, cap: 'round' });
    }
  }

  // Curved armored mandibles
  for (const side of [-1, 1]) {
    g.poly([
      ...pt(en.r * 0.8, side * 4),
      ...pt(en.r * 1.45, side * 7),
      ...pt(en.r * 1.15, side * 1.8),
    ]).fill({ color: runeCol, alpha: 0.92 });
  }

  // Split armored carapace plates (flare open when enraged!)
  const split = enraged ? 4.5 : 1.2;
  for (const side of [-1, 1]) {
    g.poly([
      ...pt(en.r * 0.85, side * 1.5),
      ...pt(en.r * 0.35, side * (en.r * 0.95 + split * 0.5)),
      ...pt(-en.r * 0.8, side * (en.r * 0.78 + split)),
      ...pt(-en.r * 1.05, side * (1.5 + split * 0.6)),
    ])
      .fill({ color: fillCol, alpha: 0.96 })
      .stroke({ color: rimCol, width: 2 });
  }

  // Glowing core rune spine pulsing through the shell split
  const [c1x, c1y] = pt(en.r * 0.45, 0);
  const [c2x, c2y] = pt(-en.r * 0.75, 0);
  g.moveTo(c1x, c1y).lineTo(c2x, c2y).stroke({ color: runeCol, width: enraged ? 4 : 2.5, alpha: 0.95, cap: 'round' });
}

function drawVoidJelly(
  g: Graphics,
  en: EnemyEntity,
  time: number,
  _fillCol: number,
  rimCol: number,
  pt: (lx: number, ly: number) => [number, number],
  hit: boolean,
  addGlow: AddGlowFn,
): void {
  const pulse = Math.sin(time * 6 + en.animPhase);
  const bellW = en.r * (1.05 + pulse * 0.14);
  const bellL = en.r * (1.0 - pulse * 0.1);
  addGlow(en.x, en.y, en.r * 2.2, rimCol, 0.34);

  // 4 Undulating trailing tentacles
  for (const idx of [-1.5, -0.5, 0.5, 1.5]) {
    const wave1 = Math.sin(time * 9 + en.animPhase + idx * 1.3) * 4.5;
    const wave2 = Math.cos(time * 9 + en.animPhase + idx * 1.3) * 6;
    const [b0x, b0y] = pt(-bellL * 0.3, idx * 4.5);
    const [m1x, m1y] = pt(-bellL * 1.15, idx * 5 + wave1);
    const [t2x, t2y] = pt(-bellL * 2.0, idx * 4.5 + wave2);
    g.moveTo(b0x, b0y).lineTo(m1x, m1y).lineTo(t2x, t2y).stroke({
      color: rimCol,
      width: 2.1,
      alpha: 0.78,
      cap: 'round',
    });
  }

  // Translucent pulsing bell dome
  g.poly([
    ...pt(bellL * 1.05, 0),
    ...pt(bellL * 0.55, -bellW * 0.85),
    ...pt(-bellL * 0.45, -bellW),
    ...pt(-bellL * 0.35, 0),
    ...pt(-bellL * 0.45, bellW),
    ...pt(bellL * 0.55, bellW * 0.85),
  ])
    .fill({ color: hit ? 0xffffff : 0x162b3a, alpha: 0.85 })
    .stroke({ color: rimCol, width: 2.2, alpha: 0.98 });

  // Bright splitting nucleus inside the bell
  const [nx, ny] = pt(bellL * 0.25, 0);
  g.circle(nx, ny, 4.5 + pulse * 1).fill({ color: hit ? 0xffffff : 0xa7f3d0, alpha: 0.95 });
}

function drawLanternWraith(
  g: Graphics,
  fx: Graphics,
  en: EnemyEntity,
  time: number,
  fillCol: number,
  rimCol: number,
  pt: (lx: number, ly: number) => [number, number],
  hit: boolean,
  addGlow: AddGlowFn,
): void {
  const charging = en.aiState === 'telegraph';
  const sway = Math.sin(time * 5 + en.animPhase) * 4;

  // Flowing tattered shadow cloak
  g.poly([
    ...pt(en.r * 0.85, 0),
    ...pt(en.r * 0.2, -en.r * 0.95),
    ...pt(-en.r * 1.4, -en.r * 0.7 + sway),
    ...pt(-en.r * 1.05, sway * 0.4),
    ...pt(-en.r * 1.4, en.r * 0.7 + sway),
    ...pt(en.r * 0.2, en.r * 0.95),
  ])
    .fill({ color: fillCol, alpha: 0.92 })
    .stroke({ color: rimCol, width: 1.8, alpha: 0.9 });

  // Pale spirit mask face + hollow eyes
  const [mx, my] = pt(en.r * 0.32, 0);
  g.circle(mx, my, 6.2).fill({ color: hit ? 0xffffff : 0xe2e8f0, alpha: 0.95 });
  const [e1x, e1y] = pt(en.r * 0.48, -2.3);
  const [e2x, e2y] = pt(en.r * 0.48, 2.3);
  g.circle(e1x, e1y, 1.5).fill({ color: 0x0f172a });
  g.circle(e2x, e2y, 1.5).fill({ color: 0x0f172a });

  // Floating cursed orb lantern held in front (swells bright before firing!)
  const [lx, ly] = pt(en.r * 1.25, Math.sin(time * 4 + en.animPhase) * 3);
  const orbR = charging ? 6.5 + Math.sin(time * 24) * 1.5 : 4.2;
  addGlow(lx, ly, charging ? 28 : 16, 0xfb923c, charging ? 0.65 : 0.38);
  fx.circle(lx, ly, orbR * 1.7).fill({ color: 0xf97316, alpha: charging ? 0.55 : 0.25 });
  g.circle(lx, ly, orbR).fill({ color: 0xfef08a, alpha: 0.98 });
}

function drawVoidMite(
  g: Graphics,
  en: EnemyEntity,
  time: number,
  fillCol: number,
  rimCol: number,
  pt: (lx: number, ly: number) => [number, number],
  hit: boolean,
): void {
  const wiggle = Math.sin(time * 20 + en.animPhase) * 3;
  g.poly([
    ...pt(en.r * 1.1, 0),
    ...pt(0, -en.r * 0.9 + wiggle * 0.3),
    ...pt(-en.r * 1.1, wiggle * 0.4),
    ...pt(0, en.r * 0.9 + wiggle * 0.3),
  ])
    .fill({ color: fillCol, alpha: 0.92 })
    .stroke({ color: rimCol, width: 1.6 });
  const [ax, ay] = pt(-en.r * 0.25, 0);
  g.circle(ax, ay, 2.6).fill({ color: hit ? 0xffffff : 0x5eead4 });
}

function drawArticulatedBoss(
  g: Graphics,
  fx: Graphics,
  en: EnemyEntity,
  time: number,
  fillCol: number,
  rimCol: number,
  addGlow: AddGlowFn,
): void {
  addGlow(en.x, en.y, 74, rimCol, 0.48);
  const cos = Math.cos(en.rot);
  const sin = Math.sin(en.rot);
  const pt = (lx: number, ly: number): [number, number] => [
    en.x + lx * cos - ly * sin,
    en.y + lx * sin + ly * cos,
  ];

  if (en.bossVariant === 'serpent' && en.bossTail) {
    for (let t = en.bossTail.length - 1; t >= 1; t--) {
      const seg = en.bossTail[t];
      const frac = 1 - t / en.bossTail.length;
      const rad = 7 + frac * 16;
      g.ellipse(seg.x, seg.y + rad * 0.65, rad, rad * 0.45).fill({ color: 0x020208, alpha: 0.35 });
      g.circle(seg.x, seg.y, rad)
        .fill({ color: 0x160f24, alpha: 0.95 })
        .stroke({ color: rimCol, width: 2.3, alpha: 0.88 });
      if (t % 2 === 0) {
        g.circle(seg.x, seg.y, rad * 0.34).fill({ color: 0xfde047, alpha: 0.65 });
      }
    }
    g.poly([...pt(30, 0), ...pt(5, -23), ...pt(-18, -14), ...pt(-18, 14), ...pt(5, 23)])
      .fill({ color: en.hitFlash > 0.2 ? 0xffffff : 0xf1f5f9, alpha: 0.98 })
      .stroke({ color: rimCol, width: 3 });
    const [e1x, e1y] = pt(9, -7.5);
    const [e2x, e2y] = pt(9, 7.5);
    g.circle(e1x, e1y, 3.8).fill({ color: 0xf43f5e });
    g.circle(e2x, e2y, 3.8).fill({ color: 0xf43f5e });
  } else if (en.bossVariant === 'boar') {
    if (en.chargePhase === 'telegraph') {
      const dx = en.chargeDirX ?? 1;
      const dy = en.chargeDirY ?? 0;
      const flash = 0.35 + 0.35 * Math.abs(Math.sin(time * 22));
      fx.moveTo(en.x, en.y)
        .lineTo(en.x + dx * 270, en.y + dy * 270)
        .stroke({ color: 0xf97316, width: 44, alpha: flash * 0.38 });
      fx.moveTo(en.x, en.y)
        .lineTo(en.x + dx * 270, en.y + dy * 270)
        .stroke({ color: 0xfde047, width: 3, alpha: flash });
    }
    g.ellipse(en.x, en.y + 22, 34, 15).fill({ color: 0x020208, alpha: 0.45 });
    g.poly([...pt(30, -14), ...pt(44, -25), ...pt(18, -22)]).fill({ color: 0xfde047, alpha: 0.96 });
    g.poly([...pt(30, 14), ...pt(44, 25), ...pt(18, 22)]).fill({ color: 0xfde047, alpha: 0.96 });
    g.poly([...pt(33, 0), ...pt(12, -26), ...pt(-24, -20), ...pt(-31, 0), ...pt(-24, 20), ...pt(12, 26)])
      .fill({ color: fillCol, alpha: 0.96 })
      .stroke({ color: rimCol, width: 3.5 });
    const [e1x, e1y] = pt(15, -9);
    const [e2x, e2y] = pt(15, 9);
    g.circle(e1x, e1y, 3.4).fill({ color: 0xfef08a });
    g.circle(e2x, e2y, 3.4).fill({ color: 0xfef08a });
  } else {
    const swing = Math.sin(time * 7.5) * 6;
    g.ellipse(en.x, en.y + 20, 26, 12).fill({ color: 0x020208, alpha: 0.4 });
    g.poly([...pt(10, -12), ...pt(36, -30 + swing), ...pt(22, -6)]).fill({ color: 0xe879f9, alpha: 0.9 });
    g.poly([...pt(10, 12), ...pt(36, 30 - swing), ...pt(22, 6)]).fill({ color: 0xe879f9, alpha: 0.9 });
    g.poly([...pt(28, 0), ...pt(0, -19), ...pt(-27, 0), ...pt(0, 19)])
      .fill({ color: fillCol, alpha: 0.96 })
      .stroke({ color: rimCol, width: 3 });
    const [e1x, e1y] = pt(12, -5.5);
    const [e2x, e2y] = pt(12, 5.5);
    g.circle(e1x, e1y, 3).fill({ color: 0xfde047 });
    g.circle(e2x, e2y, 3).fill({ color: 0xfde047 });
  }

  // Crisp Boss HP Bar
  const bw = 72;
  const pct = Math.max(0, en.hp / en.maxHp);
  g.rect(en.x - bw / 2, en.y - en.r - 19, bw, 5.5).fill({ color: 0x0f172a, alpha: 0.88 });
  g.rect(en.x - bw / 2, en.y - en.r - 19, bw * pct, 5.5).fill({ color: rimCol, alpha: 1 });
}
