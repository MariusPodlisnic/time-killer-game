import type { Graphics, Texture } from 'pixi.js';
import type { EnemyEntity } from '../core/types';
import type { EnemySpriteKey, PainterlyAtlas } from './textureAtlas';

export type AddGlowFn = (x: number, y: number, radius: number, color: number, alpha?: number) => void;
export type DrawSpriteFn = (
  texture: Texture,
  x: number,
  y: number,
  rotation: number,
  scaleX: number,
  scaleY: number,
  alpha?: number,
  tint?: number,
) => void;

/**
 * Handcrafted articulated PixiJS v8 + Painterly Atlas renderer for all enemy archetypes & bosses.
 * Combines high-DPI shaded & sumi-e inked creature sprites (with hit squash-and-stretch)
 * with live animated wings, scurrying legs, tentacles, telegraphs, and status brands.
 */
export function drawEnemy(
  g: Graphics,
  fx: Graphics,
  en: EnemyEntity,
  time: number,
  addGlow: AddGlowFn,
  atlas?: PainterlyAtlas | null,
  drawSprite?: DrawSpriteFn,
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

  // Tactile squash-and-stretch impulse on hit + gentle living breathe
  const hitSquash = Math.min(1, en.hitFlash);
  const breathe = Math.sin(time * 6 + en.animPhase) * 0.04;
  const sx = 1 - hitSquash * 0.22 + breathe;
  const sy = 1 + hitSquash * 0.24 - breathe;
  const spriteTint = hit ? 0xffebe6 : en.soakedSec > 0 ? 0xb8f3ff : 0xffffff;

  // Ground shadow for instant depth separation from painted terrain
  if (en.kind !== 'boss') {
    g.ellipse(en.x, en.y + en.r * 0.78, en.r * 1.05, en.r * 0.48).fill({
      color: 0x0b0810,
      alpha: 0.48,
    });
  }

  // Burning / Frost / Shadow Mark / Static Charge class status visuals!
  if (en.burnSec > 0) {
    g.circle(en.x, en.y, en.r + 5).stroke({ color: 0xfbbf24, width: 1.5, alpha: 0.72 });
  }
  if (en.soakedSec > 0) {
    // Crisp translucent frost hexagon around Chilled enemies!
    const hr = en.r + 4;
    const hPts: number[] = [];
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * 2 * k) / 6;
      hPts.push(en.x + Math.cos(a) * hr, en.y + Math.sin(a) * hr);
    }
    fx.poly(hPts).stroke({ color: 0x67e8f9, width: 1.5, alpha: 0.65 });
  }
  if ((en.markSec ?? 0) > 0) {
    // Kori Assassin: glowing crimson-violet Shadow Mark icon + stack pips above target!
    const my = en.y - en.r - 13;
    const stacks = Math.max(1, en.markStacks ?? 1);
    const pulse = 1 + Math.sin(time * 10) * 0.12;
    const mr = 5.2 * pulse;
    fx.poly([en.x, my - mr, en.x + mr * 0.85, my, en.x, my + mr, en.x - mr * 0.85, my])
      .fill({ color: 0xf43f5e, alpha: 0.94 })
      .stroke({ color: 0xffffff, width: 1.2 });
    if (stacks > 1) {
      for (let s = 0; s < Math.min(5, stacks); s++) {
        const px = en.x + (s - (Math.min(5, stacks) - 1) / 2) * 5.2;
        fx.circle(px, my - 9, 1.8).fill({ color: 0xe879f9, alpha: 0.95 });
      }
    }
  }
  if ((en.armorShredSec ?? 0) > 0) {
    // Blade Vortex armor-strip crimson crack ring
    g.circle(en.x, en.y, en.r + 3.5).stroke({ color: 0xf43f5e, width: 1.4, alpha: 0.6 });
  }
  if ((en.staticStacks ?? 0) > 0) {
    // Volt Storm Artificer: orbiting cyan static pips showing EMP prime count!
    const count = en.staticStacks ?? 0;
    for (let s = 0; s < count; s++) {
      const a = time * 6 + (Math.PI * 2 * s) / 3;
      fx.circle(en.x + Math.cos(a) * (en.r + 7), en.y + Math.sin(a) * (en.r + 7), 2.5).fill({
        color: 0x22d3ee,
        alpha: 0.95,
      });
    }
  }

  if (en.kind === 'boss') {
    drawArticulatedBoss(g, fx, en, time, fillCol, rimCol, addGlow, atlas, drawSprite, sx, sy, spriteTint);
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
  } else if (en.kind === 'bramble') {
    drawBrambleStalker(g, fx, en, time, rimCol, pt, hit, addGlow);
  } else if (en.kind === 'pulsar') {
    drawNebulaPulsar(g, fx, en, time, rimCol, hit, addGlow);
  } else if (en.kind === 'nautilus') {
    drawAbyssalNautilus(g, en, time, rimCol, pt, hit, addGlow);
  } else if (en.kind === 'oni_mask') {
    drawOniMask(g, fx, en, time, rimCol, pt, hit, addGlow);
  } else if (en.kind === 'sun_golem') {
    drawSolarSentinel(g, fx, en, time, rimCol, hit, addGlow);
  } else if (en.kind === 'thief') {
    drawGoldenThief(g, fx, en, time, pt, addGlow);
  } else {
    drawVoidMite(g, en, time, fillCol, rimCol, pt, hit);
  }

  // Composite high-DPI shaded & sumi-e inked creature sprite with squash-and-stretch hit recoil!
  if (atlas && drawSprite) {
    const tex = atlas.enemies[en.kind as EnemySpriteKey];
    if (tex) {
      const baseScale = (en.r / 14) * 0.44;
      const rot = en.kind === 'pulsar' || en.kind === 'sun_golem' ? time * 0.6 : en.rot;
      drawSprite(tex, en.x, en.y, rot, baseScale * sx, baseScale * sy, 1, spriteTint);
    }
  }

  // Sylva combat status cues: Stun stars, Deep Bleed droplets, Fear violet shimmer & Weakened ring
  if ((en.stunSec ?? 0) > 0) {
    for (let s = 0; s < 3; s++) {
      const sa = time * 8 + (Math.PI * 2 * s) / 3;
      const sx = en.x + Math.cos(sa) * (en.r * 0.72);
      const sy = en.y - en.r - 4 + Math.sin(sa) * 3.5;
      fx.circle(sx, sy, 2.4).fill({ color: 0xfde047, alpha: 0.96 });
    }
  }
  if ((en.bleedSec ?? 0) > 0) {
    const dripY = ((time * 18 + en.id) % 10) - 2;
    fx.circle(en.x - en.r * 0.45, en.y + dripY, 2.2).fill({ color: 0xef4444, alpha: 0.9 });
    fx.circle(en.x + en.r * 0.4, en.y + ((dripY + 5) % 10) - 2, 1.8).fill({ color: 0xe4503f, alpha: 0.85 });
  }
  if ((en.fearSec ?? 0) > 0) {
    fx.circle(en.x, en.y, en.r + 5).stroke({ color: 0xc084fc, width: 1.8, alpha: 0.75 });
  }
  if ((en.weakenedSec ?? 0) > 0) {
    fx.circle(en.x, en.y, en.r + 3).stroke({ color: 0x38bdf8, width: 1.3, alpha: 0.55 });
  }
  // Aurelia Living Bomb pulsing explosive ring & Burn Stack pips (1..5 -> Combusts!)
  if ((en.livingBombSec ?? 0) > 0) {
    const pulse = 0.65 + Math.abs(Math.sin(time * 12)) * 0.35;
    fx.circle(en.x, en.y, en.r + 6 * pulse).stroke({ color: 0xe4503f, width: 2.2, alpha: 0.92 });
  }
  if ((en.burnStacks ?? 0) > 0) {
    const stacks = Math.min(5, en.burnStacks ?? 0);
    for (let s = 0; s < stacks; s++) {
      const px = en.x - (stacks - 1) * 3.5 + s * 7;
      const py = en.y - en.r - 15;
      fx.circle(px, py, 2.2).fill({ color: stacks >= 4 ? 0xfef08a : 0xf97316, alpha: 0.95 });
    }
  }

  // Mizu Cryomancer status cues: Solid Ice crystal encasement, Brittle cyan shell, Crevasse mark & Chill pips!
  if ((en.frozenSec ?? 0) > 0) {
    const cr = en.r + 5;
    fx.poly([
      en.x, en.y - cr * 1.15,
      en.x + cr * 0.92, en.y - cr * 0.42,
      en.x + cr * 0.85, en.y + cr * 0.82,
      en.x, en.y + cr * 1.05,
      en.x - cr * 0.85, en.y + cr * 0.82,
      en.x - cr * 0.92, en.y - cr * 0.42,
    ])
      .fill({ color: 0x67e8f9, alpha: 0.34 })
      .stroke({ color: 0xe0f2fe, width: 2.2, alpha: 0.94 });
    // Specular ice gleam slash across crystal block
    fx.moveTo(en.x - cr * 0.45, en.y - cr * 0.55)
      .lineTo(en.x + cr * 0.35, en.y + cr * 0.25)
      .stroke({ color: 0xffffff, width: 1.8, alpha: 0.72 });
  } else if ((en.brittleSec ?? 0) > 0) {
    const pulse = 0.78 + Math.sin(time * 10) * 0.22;
    fx.circle(en.x, en.y, en.r + 5).stroke({ color: 0x38bdf8, width: 2.6, alpha: 0.9 * pulse });
    fx.circle(en.x, en.y, en.r + 8).stroke({ color: 0xe0f2fe, width: 1.3, alpha: 0.65 });
  } else if ((en.chillStacks ?? 0) > 0) {
    const stacks = Math.min(3, en.chillStacks ?? 0);
    for (let s = 0; s < stacks; s++) {
      const px = en.x - (stacks - 1) * 4 + s * 8;
      const py = en.y - en.r - 15;
      fx.poly([px, py - 3, px + 2.6, py, px, py + 3, px - 2.6, py]).fill({ color: 0x67e8f9, alpha: 0.95 });
    }
  }
  if ((en.crevasseVulnSec ?? 0) > 0) {
    fx.circle(en.x, en.y, en.r + 4).stroke({ color: 0x2dd4bf, width: 1.8, alpha: 0.82 });
  }

  // Volt Electromancer status cues: Static Charge pips (1..5 -> Arc Discharge!) & Magnetar pull lock ring!
  if ((en.staticStacks ?? 0) > 0) {
    const stacks = Math.min(5, en.staticStacks ?? 0);
    for (let s = 0; s < stacks; s++) {
      const px = en.x - (stacks - 1) * 3.5 + s * 7;
      const py = en.y - en.r - 15;
      fx.circle(px, py, 2.2).fill({ color: stacks >= 4 ? 0xfde047 : 0x22d3ee, alpha: 0.96 });
    }
  }
  if ((en.magnetarPulledSec ?? 0) > 0) {
    fx.circle(en.x, en.y, en.r + 5).stroke({ color: 0xc084fc, width: 2.0, alpha: 0.85 });
  }

  // Sleek ink-framed mini health bar only when wounded on tougher enemies
  if (en.hp < en.maxHp && en.maxHp >= 10) {
    const bw = Math.max(24, en.r * 1.95);
    const pct = Math.max(0, en.hp / en.maxHp);
    const by = en.y - en.r - 10;
    g.rect(en.x - bw / 2 - 1, by - 1, bw + 2, 5.2).fill({ color: 0x120d18, alpha: 0.92 });
    g.rect(en.x - bw / 2, by, bw * pct, 3.2).fill({ color: 0xe04f3e, alpha: 0.98 });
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

// ===================== BIOME-EXCLUSIVE SIGNATURE ENEMIES =====================

/** Whispering Grove (Nature): Tangled root-spirit with glowing emerald antlers & briar tendrils! */
function drawBrambleStalker(
  g: Graphics,
  fx: Graphics,
  en: EnemyEntity,
  time: number,
  rimCol: number,
  pt: (lx: number, ly: number) => [number, number],
  hit: boolean,
  addGlow: AddGlowFn,
): void {
  const surging = en.aiState === 'action';
  addGlow(en.x, en.y, en.r * (surging ? 2.4 : 1.7), rimCol, surging ? 0.45 : 0.26);

  // 4 Waving thorny briar tendrils
  for (const side of [-1, 1]) {
    const wave = Math.sin(time * 9 + en.animPhase + side) * 5;
    const [b0x, b0y] = pt(-4, side * en.r * 0.5);
    const [m1x, m1y] = pt(-en.r * 0.9, side * (en.r * 1.1) + wave);
    const [t2x, t2y] = pt(-en.r * 1.55, side * (en.r * 0.85) - wave * 0.6);
    g.moveTo(b0x, b0y).lineTo(m1x, m1y).lineTo(t2x, t2y).stroke({
      color: rimCol,
      width: 2.4,
      alpha: 0.9,
      cap: 'round',
    });
    // Jagged mossy antler crown prongs
    const [a0x, a0y] = pt(en.r * 0.35, side * 5);
    const [a1x, a1y] = pt(en.r * 0.9, side * 13);
    const [a2x, a2y] = pt(en.r * 1.35, side * 9);
    g.moveTo(a0x, a0y).lineTo(a1x, a1y).lineTo(a2x, a2y).stroke({
      color: 0xa7f3d0,
      width: 2.2,
      cap: 'round',
    });
  }

  // Tangled bark-and-moss core hull
  g.poly([
    ...pt(en.r * 1.05, 0),
    ...pt(en.r * 0.4, -en.r * 0.9),
    ...pt(-en.r * 0.85, -en.r * 0.72),
    ...pt(-en.r * 1.05, 0),
    ...pt(-en.r * 0.85, en.r * 0.72),
    ...pt(en.r * 0.4, en.r * 0.9),
  ])
    .fill({ color: hit ? 0xffffff : 0x10271f, alpha: 0.96 })
    .stroke({ color: rimCol, width: 2.2 });

  // Glowing amber forest spirit eyes
  for (const side of [-1, 1]) {
    const [ex, ey] = pt(en.r * 0.45, side * 4.5);
    g.circle(ex, ey, 2.3).fill({ color: 0xfde047 });
  }
  if (surging) {
    fx.circle(en.x, en.y, en.r + 6).stroke({ color: 0x34d399, width: 2, alpha: 0.7 });
  }
}

/** Astral Nebula (Galactic): Floating cosmic eye with tilted spinning planetary ring & star shards! */
function drawNebulaPulsar(
  g: Graphics,
  fx: Graphics,
  en: EnemyEntity,
  time: number,
  rimCol: number,
  hit: boolean,
  addGlow: AddGlowFn,
): void {
  const charging = en.aiState === 'telegraph';
  addGlow(en.x, en.y, en.r * (charging ? 2.8 : 2.1), charging ? 0xfde047 : rimCol, charging ? 0.6 : 0.36);

  // Tilted spinning cosmic planetary ring
  const ringScale = charging ? 1.2 : 1;
  fx.ellipse(en.x, en.y, en.r * 1.75 * ringScale, en.r * 0.56 * ringScale).stroke({
    color: charging ? 0xfde047 : 0x38bdf8,
    width: charging ? 2.8 : 1.8,
    alpha: 0.85,
  });

  // 4 Orbiting star shards
  for (let k = 0; k < 4; k++) {
    const a = time * (charging ? 6 : 2.6) + en.animPhase + (Math.PI * 2 * k) / 4;
    const sx = en.x + Math.cos(a) * (en.r + 7);
    const sy = en.y + Math.sin(a) * (en.r + 7);
    g.poly([sx, sy - 3.5, sx + 2.8, sy, sx, sy + 3.5, sx - 2.8, sy]).fill({
      color: charging ? 0xfde047 : 0xe879f9,
      alpha: 0.95,
    });
  }

  // Faceted obsidian cosmic core + glowing astral eye!
  g.circle(en.x, en.y, en.r * 0.88)
    .fill({ color: hit ? 0xffffff : 0x160f30, alpha: 0.96 })
    .stroke({ color: rimCol, width: 2.2 });
  g.ellipse(en.x, en.y, en.r * 0.52, en.r * 0.3).fill({ color: charging ? 0xffffff : 0x38bdf8, alpha: 0.95 });
  g.circle(en.x, en.y, 2.8).fill({ color: 0x090418 });
}

/** Sunken Sanctum (Abyssal): Bioluminescent spiral-shelled nautilus with glowing tentacles! */
function drawAbyssalNautilus(
  g: Graphics,
  en: EnemyEntity,
  time: number,
  rimCol: number,
  pt: (lx: number, ly: number) => [number, number],
  hit: boolean,
  addGlow: AddGlowFn,
): void {
  addGlow(en.x, en.y, en.r * 2.1, rimCol, 0.34);

  // 5 Trailing jet-propelled aqua tentacles
  for (let i = -2; i <= 2; i++) {
    const wag = Math.sin(time * 12 + en.animPhase + i * 0.9) * 4.5;
    const [b0x, b0y] = pt(-en.r * 0.4, i * 3.4);
    const [t1x, t1y] = pt(-en.r * 1.75, i * 4.2 + wag);
    g.moveTo(b0x, b0y).lineTo(t1x, t1y).stroke({
      color: i === 0 ? 0x67e8f9 : rimCol,
      width: 2.1,
      alpha: 0.85,
      cap: 'round',
    });
  }

  // Sculpted spiral nautilus shell + glowing bioluminescent ribs
  g.circle(en.x, en.y, en.r * 0.96)
    .fill({ color: hit ? 0xffffff : 0x0a2533, alpha: 0.96 })
    .stroke({ color: rimCol, width: 2.4 });
  g.circle(...pt(-2, -2), en.r * 0.56).stroke({ color: 0x67e8f9, width: 1.6, alpha: 0.8 });
  g.circle(...pt(-3, -2), en.r * 0.25).fill({ color: 0x99f6e4, alpha: 0.9 });

  // Glowing pearl eyes peeking forward
  for (const side of [-1, 1]) {
    const [ex, ey] = pt(en.r * 0.58, side * 4.8);
    g.circle(ex, ey, 2.2).fill({ color: 0xfef08a });
  }
}

/** Sakura Twilight (Twilight): Floating horned Noh/Oni spirit mask with paper talisman streamers! */
function drawOniMask(
  g: Graphics,
  fx: Graphics,
  en: EnemyEntity,
  time: number,
  rimCol: number,
  pt: (lx: number, ly: number) => [number, number],
  hit: boolean,
  addGlow: AddGlowFn,
): void {
  const blinking = en.aiState === 'telegraph';
  addGlow(en.x, en.y, en.r * (blinking ? 2.6 : 1.9), blinking ? 0xf9a8d4 : rimCol, blinking ? 0.58 : 0.32);

  // Twin fluttering paper ofuda talisman streamers trailing behind
  for (const side of [-1, 1]) {
    const sway = Math.sin(time * 10 + en.animPhase + side) * 6;
    const [s0x, s0y] = pt(-en.r * 0.5, side * 6);
    const [s1x, s1y] = pt(-en.r * 1.4, side * 9 + sway * 0.5);
    const [s2x, s2y] = pt(-en.r * 2.1, side * 7 + sway);
    g.moveTo(s0x, s0y).lineTo(s1x, s1y).lineTo(s2x, s2y).stroke({
      color: 0xfde68a,
      width: 3.2,
      alpha: 0.85,
      cap: 'round',
    });
  }

  // Curved golden Oni horns
  for (const side of [-1, 1]) {
    g.poly([
      ...pt(en.r * 0.4, side * 6),
      ...pt(en.r * 1.35, side * 12),
      ...pt(en.r * 0.1, side * 9),
    ]).fill({ color: 0xfbbf24, alpha: 0.96 });
  }

  // Sculpted ivory-and-crimson Oni Spirit Mask
  g.poly([
    ...pt(en.r * 1.05, 0),
    ...pt(en.r * 0.45, -en.r * 0.88),
    ...pt(-en.r * 0.82, -en.r * 0.72),
    ...pt(-en.r * 0.95, 0),
    ...pt(-en.r * 0.82, en.r * 0.72),
    ...pt(en.r * 0.45, en.r * 0.88),
  ])
    .fill({ color: hit ? 0xffffff : 0x2d1026, alpha: 0.96 })
    .stroke({ color: rimCol, width: 2.2 });

  // Fierce glowing slit eyes + crimson forehead stripe
  for (const side of [-1, 1]) {
    const [e1x, e1y] = pt(en.r * 0.3, side * 3);
    const [e2x, e2y] = pt(en.r * 0.05, side * 7.5);
    g.moveTo(e1x, e1y).lineTo(e2x, e2y).stroke({ color: 0xfde047, width: 2.4, cap: 'round' });
  }
  if (blinking) {
    fx.circle(en.x, en.y, en.r * 1.55).stroke({ color: 0xf9a8d4, width: 2.4, alpha: 0.85 });
  }
}

/** Solar Citadel (Solar): Gilded obsidian obelisk construct with 3 orbiting solar blades & nova ring! */
function drawSolarSentinel(
  g: Graphics,
  fx: Graphics,
  en: EnemyEntity,
  time: number,
  rimCol: number,
  hit: boolean,
  addGlow: AddGlowFn,
): void {
  const charging = en.aiState === 'telegraph';
  addGlow(en.x, en.y, en.r * (charging ? 3.0 : 2.1), charging ? 0xf97316 : rimCol, charging ? 0.62 : 0.36);

  // Blazing Solar Nova warning ring when charging!
  if (charging) {
    const frac = Math.max(0, Math.min(1, 1 - (en.aiTimer ?? 0) / 0.85));
    fx.circle(en.x, en.y, 82)
      .fill({ color: 0xf97316, alpha: 0.08 + frac * 0.16 })
      .stroke({ color: 0xfbbf24, width: 2.4, alpha: 0.85 });
    fx.circle(en.x, en.y, 82 * frac).stroke({ color: 0xfef08a, width: 1.8, alpha: 0.9 });
  }

  // 3 Spinning golden solar shield-blades orbiting the core
  for (let b = 0; b < 3; b++) {
    const a = time * (charging ? 7.5 : 3.2) + en.animPhase + (Math.PI * 2 * b) / 3;
    const bx = en.x + Math.cos(a) * (en.r + 8);
    const by = en.y + Math.sin(a) * (en.r + 8);
    const ta = a + Math.PI / 2;
    const c = Math.cos(ta);
    const s = Math.sin(ta);
    g.poly([
      bx + c * 9, by + s * 9,
      bx - s * 3.5, by + c * 3.5,
      bx - c * 9, by - s * 9,
      bx + s * 3.5, by - c * 3.5,
    ])
      .fill({ color: 0xfde047, alpha: 0.96 })
      .stroke({ color: 0xf97316, width: 1.2 });
  }

  // Armored gilded obsidian octagon core
  const pts: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6 + time * 0.4;
    pts.push(en.x + Math.cos(a) * en.r, en.y + Math.sin(a) * en.r);
  }
  g.poly(pts)
    .fill({ color: hit ? 0xffffff : 0x26150a, alpha: 0.97 })
    .stroke({ color: rimCol, width: 2.5 });
  g.circle(en.x, en.y, en.r * 0.42).fill({ color: charging ? 0xffffff : 0xf97316, alpha: 0.95 });
}

/** Golden Silk Thief: panicked gilded treasure spirit trailing shimmering coins! */
function drawGoldenThief(
  g: Graphics,
  fx: Graphics,
  en: EnemyEntity,
  time: number,
  pt: (lx: number, ly: number) => [number, number],
  addGlow: AddGlowFn,
): void {
  addGlow(en.x, en.y, en.r * 2.8, 0xfde047, 0.62);
  const flap = Math.sin(time * 24 + en.animPhase) * 7;
  // Fluttering silk wings
  for (const side of [-1, 1]) {
    g.poly([
      ...pt(4, side * 3),
      ...pt(-6, side * (19 + flap)),
      ...pt(-15, side * (11 + flap * 0.6)),
    ])
      .fill({ color: 0xfef08a, alpha: 0.88 })
      .stroke({ color: 0x16111d, width: 1.5 });
  }
  // Pulsing target ring so players spot the Thief immediately!
  fx.circle(en.x, en.y, en.r + 7 + Math.sin(time * 12) * 2.5).stroke({
    color: 0xfde047,
    width: 2.2,
    alpha: 0.85,
  });
}

function drawArticulatedBoss(
  g: Graphics,
  fx: Graphics,
  en: EnemyEntity,
  time: number,
  fillCol: number,
  rimCol: number,
  addGlow: AddGlowFn,
  atlas?: PainterlyAtlas | null,
  drawSprite?: DrawSpriteFn,
  sx = 1,
  sy = 1,
  spriteTint = 0xffffff,
): void {
  addGlow(en.x, en.y, en.bossPhase === 2 ? 98 : 74, en.bossPhase === 2 ? 0xe4503f : rimCol, en.bossPhase === 2 ? 0.65 : 0.48);
  if (en.bossPhase === 2) {
    // Phase 2 Enraged crimson-gold sacred aura ring!
    fx.circle(en.x, en.y, en.r + 16 + Math.sin(time * 12) * 3).stroke({
      color: 0xe4503f,
      width: 3,
      alpha: 0.85,
    });
    fx.circle(en.x, en.y, en.r + 24).stroke({
      color: 0xfde047,
      width: 1.6,
      alpha: 0.55,
    });
  }
  if (en.isFinalBoss) {
    // 5:00 Realm Guardian golden crown mandala!
    fx.circle(en.x, en.y, en.r + 32).stroke({
      color: 0xfde047,
      width: 2.2,
      alpha: 0.72,
    });
  }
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

  // Composite high-DPI shaded & inked Boss Head/Body Sprite over articulated tail/scythes!
  if (atlas && drawSprite) {
    const bKey: EnemySpriteKey =
      en.bossVariant === 'serpent'
        ? 'boss_serpent'
        : en.bossVariant === 'boar'
          ? 'boss_boar'
          : 'boss_mantis';
    const tex = atlas.enemies[bKey];
    if (tex) {
      drawSprite(tex, en.x, en.y, en.rot, 0.5 * sx, 0.5 * sy, 1, spriteTint);
    }
  }

  // Crisp Ink-Framed Boss HP Bar
  const bw = 78;
  const pct = Math.max(0, en.hp / en.maxHp);
  g.rect(en.x - bw / 2 - 1.5, en.y - en.r - 21.5, bw + 3, 8.5).fill({ color: 0x120d18, alpha: 0.95 });
  g.rect(en.x - bw / 2, en.y - en.r - 20, bw * pct, 5.5).fill({ color: 0xe04f3e, alpha: 1 });
}
