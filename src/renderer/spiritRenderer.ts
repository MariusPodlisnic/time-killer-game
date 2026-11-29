import type { Graphics } from 'pixi.js';
import type { SpiritId } from '../core/types';
import { SPIRIT_REGISTRY } from '../data/spirits';
import type { AddGlowFn, DrawSpriteFn } from './enemyRenderer';
import type { PainterlyAtlas } from './textureAtlas';

export interface SpiritRenderOptions {
  spiritId: SpiritId;
  x: number;
  y: number;
  heading: number;
  time: number;
  hurt: boolean;
  alpha: number;
  /** 0 (idle) .. 1+ (full sprint / slipstream) */
  speedRatio?: number;
  /** True while this Spirit's Ultimate is actively blazing */
  ultActive?: boolean;
  /** Uniform visual scale (e.g. 1.32 in Sanctuary Showcase!) */
  scale?: number;
}

/**
 * Handcrafted articulated PixiJS v8 Spirit Animal character renderer.
 * Every Spirit features layered anatomy, expressive markings, flowing secondary
 * physics (kitsune tails, koi undulation, manta wing wave, owl flight feathers,
 * blossoming stag antlers, eclipse phoenix plumes), soft shadows, and Ult Ascended Auras.
 */
export function drawSpiritAnimal(
  g: Graphics,
  fxG: Graphics,
  opts: SpiritRenderOptions,
  addGlow: AddGlowFn,
  atlas?: PainterlyAtlas | null,
  drawSprite?: DrawSpriteFn,
): void {
  const { spiritId, x, y, heading, time, hurt, alpha } = opts;
  const speedRatio = opts.speedRatio ?? 0.6;
  const ultActive = opts.ultActive ?? false;
  const scale = opts.scale ?? 1;
  const spirit = SPIRIT_REGISTRY[spiritId];

  const cos = Math.cos(heading);
  const sin = Math.sin(heading);
  const pt = (lx: number, ly: number): [number, number] => [
    x + (lx * cos - ly * sin) * scale,
    y + (lx * sin + ly * cos) * scale,
  ];

  // Ground shadow for crisp floating diorama depth on painted floor
  if (alpha > 0.7) {
    g.ellipse(x, y + 17 * scale, 18 * scale, 8.5 * scale).fill({
      color: 0x0b0812,
      alpha: 0.48 * alpha,
    });
  }

  // Radiant spirit bloom + Ascended Ultimate sacred halo!
  addGlow(
    x,
    y,
    (ultActive ? 88 : 58) * scale,
    hurt ? 0xfb7185 : ultActive ? 0xfde047 : spirit.primaryColor,
    (ultActive ? 0.72 : 0.52) * alpha,
  );
  if (ultActive) {
    const rOuter = (30 + Math.sin(time * 12) * 3) * scale;
    fxG
      .circle(x, y, rOuter)
      .stroke({ color: 0xfde047, width: 2.4 * scale, alpha: 0.85 * alpha });
    for (let k = 0; k < 6; k++) {
      const a = time * 2.4 + (Math.PI * 2 * k) / 6;
      const sx = x + Math.cos(a) * rOuter;
      const sy = y + Math.sin(a) * rOuter;
      fxG.circle(sx, sy, 2.8 * scale).fill({ color: 0xffffff, alpha: 0.9 * alpha });
    }
  }

  const bodyCol = hurt ? 0xfda4af : 0xf8fafc;
  const primary = hurt ? 0xfb7185 : spirit.primaryColor;
  const secondary = hurt ? 0xfda4af : spirit.secondaryColor;

  if (spiritId === 'kori') {
    drawKoriFox(g, fxG, pt, scale, time, speedRatio, ultActive, bodyCol, primary, secondary, alpha);
  } else if (spiritId === 'mizu') {
    drawMizuKoi(g, fxG, pt, scale, time, speedRatio, ultActive, bodyCol, primary, secondary, alpha);
  } else if (spiritId === 'volt') {
    drawVoltManta(g, fxG, pt, scale, time, speedRatio, ultActive, bodyCol, primary, secondary, alpha);
  } else if (spiritId === 'noctis') {
    drawNoctisOwl(g, fxG, pt, scale, time, speedRatio, ultActive, bodyCol, primary, secondary, alpha);
  } else if (spiritId === 'sylva') {
    drawSylvaStag(g, fxG, pt, scale, time, speedRatio, ultActive, bodyCol, primary, secondary, alpha);
  } else {
    drawAureliaPhoenix(g, fxG, pt, scale, time, speedRatio, ultActive, bodyCol, primary, secondary, alpha);
  }

  // Composite high-DPI painted, shaded & sumi-e inked Spirit Animal + Class Gear Sprite on top
  // of the live articulated wings, tails, and aura!
  if (atlas && drawSprite) {
    const tex = atlas.spirits[spiritId];
    if (tex) {
      const breathe = Math.sin(time * 5.2) * 0.025;
      const sprintStretch = 1 + Math.min(0.1, speedRatio * 0.065);
      const baseScale = 0.44 * scale;
      const tint = hurt ? 0xffb4a8 : ultActive ? 0xfff8d6 : 0xffffff;
      drawSprite(
        tex,
        x,
        y,
        heading,
        baseScale * (sprintStretch + breathe),
        baseScale * (1 / sprintStretch - breathe * 0.5),
        alpha,
        tint,
      );
    }
  }
}

type PtFn = (lx: number, ly: number) => [number, number];

// ===================== 1. KORI — AURORA FOX =====================
function drawKoriFox(
  g: Graphics,
  fxG: Graphics,
  pt: PtFn,
  scale: number,
  time: number,
  speedRatio: number,
  ultActive: boolean,
  bodyCol: number,
  primary: number,
  secondary: number,
  alpha: number,
): void {
  const waveSpeed = 6.5 + speedRatio * 4.5;
  const tailCount = ultActive ? 7 : 5;
  const half = (tailCount - 1) / 2;

  // 5 (or 7 in Ult) lush layered flowing Kitsune tails with bright luminous tips!
  for (let i = 0; i < tailCount; i++) {
    const off = i - half;
    const spread = (ultActive ? 7.2 : 5.4) * (1 - speedRatio * 0.14);
    const sway1 = Math.sin(time * waveSpeed + off * 0.9) * (4.5 + speedRatio * 2);
    const sway2 = Math.sin(time * waveSpeed - 0.8 + off * 0.9) * (7.5 + speedRatio * 3.5);
    const len = 34 - Math.abs(off) * 2.4;
    const col = Math.abs(off) < 0.6 ? primary : Math.abs(off) <= 1.5 ? secondary : 0x818cf8;

    const [b0x, b0y] = pt(-9, off * 2.2);
    const [m1x, m1y] = pt(-18, off * spread + sway1 * 0.5);
    const [m2x, m2y] = pt(-27, off * spread * 1.45 + sway1);
    const [tipX, tipY] = pt(-len, off * spread * 1.65 + sway2);

    // Outer lush glowing tail plume
    g.moveTo(b0x, b0y)
      .lineTo(m1x, m1y)
      .lineTo(m2x, m2y)
      .lineTo(tipX, tipY)
      .stroke({
        color: col,
        width: (Math.abs(off) < 0.6 ? 6.4 : 4.6) * scale,
        alpha: 0.86 * alpha,
        cap: 'round',
        join: 'round',
      });
    // White-gold luminous tail tip flame
    fxG
      .moveTo(m2x, m2y)
      .lineTo(tipX, tipY)
      .stroke({ color: 0xffffff, width: 2.2 * scale, alpha: 0.85 * alpha, cap: 'round' });
  }

  // Agile tucked running paws (front & rear subtle stride)
  const stride = Math.sin(time * (9 + speedRatio * 5)) * 3.5 * speedRatio;
  for (const side of [-1, 1]) {
    const [fx, fy] = pt(8 + stride * side, side * 8.5);
    const [rx, ry] = pt(-9 - stride * side, side * 7.5);
    g.ellipse(fx, fy, 4.2 * scale, 2.2 * scale).fill({ color: primary, alpha: 0.9 * alpha });
    g.ellipse(rx, ry, 3.8 * scale, 2.1 * scale).fill({ color: secondary, alpha: 0.85 * alpha });
  }

  // Flowing aurora neck scarf ribbons
  for (const side of [-1, 1]) {
    const flutter = Math.sin(time * 10 + side * 1.5) * 4;
    const [s0x, s0y] = pt(4, side * 5);
    const [s1x, s1y] = pt(-6, side * 11 + flutter * 0.5);
    const [s2x, s2y] = pt(-16, side * 14 + flutter);
    fxG
      .moveTo(s0x, s0y)
      .lineTo(s1x, s1y)
      .lineTo(s2x, s2y)
      .stroke({ color: secondary, width: 2.2 * scale, alpha: 0.72 * alpha, cap: 'round' });
  }

  // Sleek fox torso + celestial shoulder mantle
  g.poly([
    ...pt(12, 0),
    ...pt(4, -9.5),
    ...pt(-10, -7.2),
    ...pt(-14, 0),
    ...pt(-10, 7.2),
    ...pt(4, 9.5),
  ])
    .fill({ color: bodyCol, alpha: 0.98 * alpha })
    .stroke({ color: primary, width: 1.7 * scale, alpha });

  // Celestial indigo-aurora shoulder shawl & dorsal stripe
  g.poly([...pt(5, -7.5), ...pt(-6, -6), ...pt(-11, 0), ...pt(-6, 6), ...pt(5, 7.5), ...pt(0, 0)]).fill({
    color: 0x1e1b4b,
    alpha: 0.45 * alpha,
  });
  const [sp1x, sp1y] = pt(3, 0);
  const [sp2x, sp2y] = pt(-9, 0);
  fxG.moveTo(sp1x, sp1y).lineTo(sp2x, sp2y).stroke({ color: primary, width: 2.2 * scale, alpha: 0.85 * alpha });

  // Long expressive pointed Kitsune ears (outer dark/primary + glowing inner rose-gold)
  for (const side of [-1, 1]) {
    const twitch = Math.sin(time * 5 + side) * 0.9;
    g.poly([
      ...pt(6, side * 5.2),
      ...pt(-6, side * (16.5 + twitch)),
      ...pt(-4, side * 5),
    ])
      .fill({ color: bodyCol, alpha: 0.98 * alpha })
      .stroke({ color: primary, width: 1.4 * scale, alpha });
    g.poly([
      ...pt(3.5, side * 6.5),
      ...pt(-3.5, side * (13.5 + twitch)),
      ...pt(-2.5, side * 6.5),
    ]).fill({ color: secondary, alpha: 0.88 * alpha });
    // Glowing ear-tip tuft
    const [etx, ety] = pt(-6, side * (16.5 + twitch));
    g.circle(etx, ety, 2.2 * scale).fill({ color: primary, alpha });
  }

  // Sculpted fox snout & cheek tufts
  g.poly([
    ...pt(19.5, 0),
    ...pt(11, -5.5),
    ...pt(5, -8.5),
    ...pt(2, 0),
    ...pt(5, 8.5),
    ...pt(11, 5.5),
  ])
    .fill({ color: bodyCol, alpha: 0.99 * alpha })
    .stroke({ color: primary, width: 1.4 * scale, alpha });

  // Nose tip + almond glowing golden eyes + aurora forehead crescent
  const [nx, ny] = pt(18.5, 0);
  g.circle(nx, ny, 1.8 * scale).fill({ color: 0x0f172a, alpha });
  for (const side of [-1, 1]) {
    const [ex, ey] = pt(9.5, side * 3.8);
    g.ellipse(ex, ey, 2.6 * scale, 1.5 * scale).fill({ color: 0x0f172a, alpha });
    g.circle(ex, ey, 1.2 * scale).fill({ color: 0xfde047, alpha });
  }
  const [fx, fy] = pt(7.5, 0);
  g.poly([...pt(10, 0), ...pt(7.5, -2.2), ...pt(5.5, 0), ...pt(7.5, 2.2)]).fill({
    color: primary,
    alpha: 0.95 * alpha,
  });
  fxG.circle(fx, fy, 2.2 * scale).fill({ color: 0xffffff, alpha: 0.8 * alpha });
}

// ===================== 2. MIZU — CELESTIAL KOI =====================
function drawMizuKoi(
  g: Graphics,
  fxG: Graphics,
  pt: PtFn,
  scale: number,
  time: number,
  speedRatio: number,
  ultActive: boolean,
  bodyCol: number,
  primary: number,
  secondary: number,
  alpha: number,
): void {
  const swimSpd = 6.8 + speedRatio * 4;
  const w1 = Math.sin(time * swimSpd) * 3.2;
  const w2 = Math.sin(time * swimSpd - 1.1) * 6.5;
  const w3 = Math.sin(time * swimSpd - 2.1) * 10.5;

  // Flowing double-veil gossamer Koi fan tail!
  g.poly([
    ...pt(-13, w2 * 0.6),
    ...pt(-28, -14 + w3),
    ...pt(-34, -6 + w3 * 1.1),
    ...pt(-24, w3 * 0.8),
    ...pt(-34, 6 + w3 * 1.1),
    ...pt(-28, 14 + w3),
  ])
    .fill({ color: secondary, alpha: 0.62 * alpha })
    .stroke({ color: 0xfef08a, width: 1.3 * scale, alpha: 0.85 * alpha });

  g.poly([
    ...pt(-12, w2 * 0.5),
    ...pt(-25, -9 + w3 * 0.9),
    ...pt(-21, w3 * 0.65),
    ...pt(-25, 9 + w3 * 0.9),
  ]).fill({ color: primary, alpha: 0.85 * alpha });

  // Translucent sweeping ribbon pectoral fins with golden rays
  for (const side of [-1, 1]) {
    const finWave = Math.sin(time * swimSpd + side * 0.7) * 3.5;
    g.poly([
      ...pt(7, side * 6),
      ...pt(1, side * (22 + finWave)),
      ...pt(-11, side * (20 + finWave * 0.8)),
      ...pt(-9, side * 6),
    ])
      .fill({ color: primary, alpha: 0.45 * alpha })
      .stroke({ color: 0x99f6e4, width: 1.4 * scale, alpha: 0.85 * alpha });
    // Delicate golden fin rays
    const [r0x, r0y] = pt(4, side * 7);
    const [r1x, r1y] = pt(-4, side * (19 + finWave * 0.8));
    fxG.moveTo(r0x, r0y).lineTo(r1x, r1y).stroke({ color: 0xfde68a, width: 1.2 * scale, alpha: 0.75 * alpha });
  }

  // Sinuous undulating koi torso (head -> mid -> curved tail base)
  g.poly([
    ...pt(19, 0),
    ...pt(12, -8.2),
    ...pt(0, -9 + w1 * 0.35),
    ...pt(-14, -4.5 + w2 * 0.75),
    ...pt(-14, 4.5 + w2 * 0.75),
    ...pt(0, 9 + w1 * 0.35),
    ...pt(12, 8.2),
  ])
    .fill({ color: bodyCol, alpha: 0.97 * alpha })
    .stroke({ color: primary, width: 1.8 * scale, alpha });

  // Calico vermilion-gold Koi dorsal patches + shimmering pearl scales
  const [p1x, p1y] = pt(6, -1.5);
  const [p2x, p2y] = pt(-3, 2.2 + w1 * 0.3);
  g.ellipse(p1x, p1y, 5.2 * scale, 4.2 * scale).fill({ color: secondary, alpha: 0.92 * alpha });
  g.ellipse(p2x, p2y, 4.8 * scale, 3.6 * scale).fill({ color: 0xf97316, alpha: 0.85 * alpha });

  // Floating dorsal crest ribbon along spine
  const [d0x, d0y] = pt(8, 0);
  const [d1x, d1y] = pt(-2, w1 * 0.5);
  const [d2x, d2y] = pt(-12, w2 * 0.8);
  fxG
    .moveTo(d0x, d0y)
    .lineTo(d1x, d1y)
    .lineTo(d2x, d2y)
    .stroke({ color: ultActive ? 0xfde047 : 0x5eead4, width: 2.8 * scale, alpha: 0.9 * alpha, cap: 'round' });

  // Twin long flowing golden Koi barbels (whiskers!)
  for (const side of [-1, 1]) {
    const whiskWave = Math.sin(time * 8 + side) * 3;
    const [b0x, b0y] = pt(16.5, side * 3.2);
    const [b1x, b1y] = pt(12, side * (11 + whiskWave * 0.5));
    const [b2x, b2y] = pt(2, side * (15 + whiskWave));
    g.moveTo(b0x, b0y)
      .lineTo(b1x, b1y)
      .lineTo(b2x, b2y)
      .stroke({ color: 0xfde68a, width: 1.5 * scale, alpha: 0.9 * alpha, cap: 'round' });
  }

  // Serene obsidian Koi eyes with pearl glint + glowing crown pearl
  for (const side of [-1, 1]) {
    const [ex, ey] = pt(12.5, side * 5.2);
    g.circle(ex, ey, 2.1 * scale).fill({ color: 0x0f172a, alpha });
    g.circle(ex + 0.6 * scale, ey - 0.6 * scale, 0.8 * scale).fill({ color: 0xffffff, alpha });
  }
  const [cx, cy] = pt(12.5, 0);
  fxG.circle(cx, cy, 2.6 * scale).fill({ color: 0xfef08a, alpha: 0.95 * alpha });
}

// ===================== 3. VOLT — ABYSSAL MANTA =====================
function drawVoltManta(
  g: Graphics,
  fxG: Graphics,
  pt: PtFn,
  scale: number,
  time: number,
  speedRatio: number,
  ultActive: boolean,
  bodyCol: number,
  primary: number,
  secondary: number,
  alpha: number,
): void {
  const flapSpd = 6 + speedRatio * 3.5;
  const innerFlap = Math.sin(time * flapSpd) * 3.5;
  const tipFlap = Math.sin(time * flapSpd - 0.9) * 6.5;

  // Sinuous electric whip-tail + twin crackling plasma filaments
  const t1 = Math.sin(time * 11) * 4;
  const t2 = Math.sin(time * 11 - 1.2) * 8;
  const [tbx, tby] = pt(-12, 0);
  const [tmx, tmy] = pt(-24, t1);
  const [ttx, tty] = pt(-38, t2);
  g.moveTo(tbx, tby)
    .lineTo(tmx, tmy)
    .lineTo(ttx, tty)
    .stroke({ color: primary, width: 2.8 * scale, alpha: 0.95 * alpha, cap: 'round' });
  fxG
    .moveTo(tbx, tby)
    .lineTo(tmx, tmy)
    .lineTo(ttx, tty)
    .stroke({ color: 0xffffff, width: 1.2 * scale, alpha: 0.9 * alpha, cap: 'round' });

  for (const side of [-1, 1]) {
    const [f0x, f0y] = pt(-11, side * 5);
    const [f1x, f1y] = pt(-26, side * 8 + Math.sin(time * 13 + side) * 4);
    fxG.moveTo(f0x, f0y).lineTo(f1x, f1y).stroke({ color: secondary, width: 1.6 * scale, alpha: 0.72 * alpha });
  }

  // Sweeping sculpted diamond Manta wings (dark abyssal underside + bright electric trim)
  g.poly([
    ...pt(14, 0),
    ...pt(8, -11 + innerFlap * 0.4),
    ...pt(-1, -28 + tipFlap),
    ...pt(-12, -14 + innerFlap * 0.6),
    ...pt(-16, 0),
    ...pt(-12, 14 - innerFlap * 0.6),
    ...pt(-1, 28 - tipFlap),
    ...pt(8, 11 - innerFlap * 0.4),
  ])
    .fill({ color: 0x0f172a, alpha: 0.94 * alpha })
    .stroke({ color: primary, width: 2.2 * scale, alpha });

  // Inner luminous white-cyan dorsal carapace
  g.poly([
    ...pt(14, 0),
    ...pt(4, -13 + innerFlap * 0.35),
    ...pt(-10, -7),
    ...pt(-14, 0),
    ...pt(-10, 7),
    ...pt(4, 13 - innerFlap * 0.35),
  ]).fill({ color: bodyCol, alpha: 0.94 * alpha });

  // Glowing electric circuit veins running out to each wingtip
  for (const side of [-1, 1]) {
    const [v0x, v0y] = pt(3, side * 4);
    const [v1x, v1y] = pt(1, side * (16 - side * innerFlap * 0.4));
    const [v2x, v2y] = pt(-1, side * (25 - side * tipFlap));
    fxG
      .moveTo(v0x, v0y)
      .lineTo(v1x, v1y)
      .lineTo(v2x, v2y)
      .stroke({ color: primary, width: 2.2 * scale, alpha: 0.9 * alpha, cap: 'round' });
    // Wingtip plasma spark
    fxG.circle(v2x, v2y, (ultActive ? 3.8 : 2.5) * scale).fill({ color: secondary, alpha: 0.95 * alpha });
  }

  // Twin curved cephalic horn-fins framing a crackling front plasma orb!
  for (const side of [-1, 1]) {
    g.poly([
      ...pt(11, side * 5.5),
      ...pt(21, side * 7),
      ...pt(18, side * 3.5),
      ...pt(12, side * 3),
    ])
      .fill({ color: bodyCol, alpha: 0.95 * alpha })
      .stroke({ color: primary, width: 1.4 * scale, alpha });
  }
  const [orbX, orbY] = pt(18.5, 0);
  const orbR = (3.1 + Math.sin(time * 16) * 0.9) * scale;
  fxG.circle(orbX, orbY, orbR * 1.6).fill({ color: primary, alpha: 0.45 * alpha });
  fxG.circle(orbX, orbY, orbR).fill({ color: 0xffffff, alpha: 0.95 * alpha });

  // Glowing magenta core diamond + gill chevron vents on spine
  const [cx, cy] = pt(1, 0);
  g.poly([...pt(6, 0), ...pt(1, -4.5), ...pt(-4, 0), ...pt(1, 4.5)]).fill({
    color: secondary,
    alpha: 0.95 * alpha,
  });
  fxG.circle(cx, cy, 2.2 * scale).fill({ color: 0xffffff, alpha: 0.9 * alpha });
}

// ===================== 4. NOCTIS — ASTRAL OWL =====================
function drawNoctisOwl(
  g: Graphics,
  fxG: Graphics,
  pt: PtFn,
  scale: number,
  time: number,
  speedRatio: number,
  ultActive: boolean,
  bodyCol: number,
  primary: number,
  secondary: number,
  alpha: number,
): void {
  const beat = Math.sin(time * (6.8 + speedRatio * 3.2)) * (6.5 + speedRatio * 2);

  // Fanned crescent astral tail feathers (5 overlapping feathers)
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.22;
    const tx = -12 - Math.cos(a) * 14;
    const ty = Math.sin(a) * 14;
    const [bx, by] = pt(-9, i * 2);
    const [ex, ey] = pt(tx, ty);
    g.moveTo(bx, by).lineTo(ex, ey).stroke({
      color: i === 0 ? secondary : primary,
      width: 3.8 * scale,
      alpha: 0.85 * alpha,
      cap: 'round',
    });
  }

  // Multi-layered Owl Wings: dark astral covert base + 4 fanned silver-tipped flight feathers per side!
  for (const side of [-1, 1]) {
    const wBeat = side * beat;
    // Inner dark starry wing covert
    g.poly([
      ...pt(8, side * 5),
      ...pt(0, side * 24 - wBeat),
      ...pt(-13, side * 19 - wBeat * 0.7),
      ...pt(-10, side * 5),
    ])
      .fill({ color: 0x1e1b4b, alpha: 0.94 * alpha })
      .stroke({ color: primary, width: 1.8 * scale, alpha });

    // 4 sculpted fanned primary flight feathers with crisp silver tips
    for (let f = 0; f < 4; f++) {
      const lx = 2 - f * 4.2;
      const tipY = side * (27 - f * 3.4) - wBeat * (1 - f * 0.14);
      const [f0x, f0y] = pt(lx + 2, side * 10);
      const [f1x, f1y] = pt(lx - 4, tipY);
      g.moveTo(f0x, f0y)
        .lineTo(f1x, f1y)
        .stroke({ color: primary, width: 3.4 * scale, alpha: 0.92 * alpha, cap: 'round' });
      fxG.circle(f1x, f1y, 1.7 * scale).fill({ color: 0xffffff, alpha: 0.85 * alpha });
    }
  }

  // Sculpted owl torso & plumage mantle
  g.poly([
    ...pt(15, 0),
    ...pt(8, -10),
    ...pt(-8, -8.5),
    ...pt(-14, 0),
    ...pt(-8, 8.5),
    ...pt(8, 10),
  ])
    .fill({ color: bodyCol, alpha: 0.97 * alpha })
    .stroke({ color: primary, width: 1.7 * scale, alpha });

  // Astral indigo breast crescent
  g.poly([...pt(6, -6), ...pt(-6, -5), ...pt(-10, 0), ...pt(-6, 5), ...pt(6, 6)]).fill({
    color: 0x312e81,
    alpha: 0.52 * alpha,
  });

  // Sweeping horned ear-tufts (iconic owl silhouette!)
  for (const side of [-1, 1]) {
    g.poly([
      ...pt(11, side * 4.5),
      ...pt(3, side * 14),
      ...pt(4, side * 6),
    ])
      .fill({ color: primary, alpha: 0.95 * alpha })
      .stroke({ color: 0xffffff, width: 1 * scale, alpha: 0.8 * alpha });
  }

  // Ivory owl facial disc + golden curved beak + large hypnotic amber-gold eyes!
  const [fx, fy] = pt(9, 0);
  g.circle(fx, fy, 6.2 * scale).fill({ color: bodyCol, alpha: 0.98 * alpha });
  g.poly([...pt(16.8, 0), ...pt(12.2, -2.5), ...pt(12.2, 2.5)]).fill({
    color: 0xfbbf24,
    alpha: 0.98 * alpha,
  });
  for (const side of [-1, 1]) {
    const [ex, ey] = pt(10, side * 3.8);
    g.circle(ex, ey, 2.8 * scale).fill({ color: 0x0f172a, alpha });
    g.circle(ex, ey, 2.1 * scale).fill({ color: secondary, alpha });
    g.circle(ex + 0.4 * scale, ey, 0.95 * scale).fill({ color: 0x0f172a, alpha });
  }

  // Orbiting miniature constellation halo (3 golden stars)
  for (let s = 0; s < 3; s++) {
    const a = time * (ultActive ? 4.5 : 2.1) + (Math.PI * 2 * s) / 3;
    const [hx, hy] = pt(-2 + Math.cos(a) * 14, Math.sin(a) * 14);
    fxG.circle(hx, hy, 2 * scale).fill({ color: secondary, alpha: 0.85 * alpha });
  }
}

// ===================== 5. SYLVA — BLOSSOM STAG =====================
function drawSylvaStag(
  g: Graphics,
  fxG: Graphics,
  pt: PtFn,
  scale: number,
  time: number,
  speedRatio: number,
  ultActive: boolean,
  bodyCol: number,
  primary: number,
  secondary: number,
  alpha: number,
): void {
  const sway = Math.sin(time * 4.5) * 1.4;
  const stride = Math.sin(time * (8 + speedRatio * 5)) * 4 * speedRatio;

  // Flowing emerald-moss spirit tail & bounding hoof wisps
  const [t0x, t0y] = pt(-13, 0);
  const [t1x, t1y] = pt(-24, Math.sin(time * 7) * 4);
  g.moveTo(t0x, t0y).lineTo(t1x, t1y).stroke({ color: primary, width: 4.5 * scale, alpha: 0.85 * alpha, cap: 'round' });
  for (const side of [-1, 1]) {
    const [hx, hy] = pt(6 + stride * side, side * 9.5);
    fxG.circle(hx, hy, 2.4 * scale).fill({ color: primary, alpha: 0.72 * alpha });
  }

  // Graceful cervine body + layered emerald-forest spirit mantle
  g.poly([
    ...pt(15, 0),
    ...pt(7, -8.5),
    ...pt(-12, -7.2),
    ...pt(-17, 0),
    ...pt(-12, 7.2),
    ...pt(7, 8.5),
  ])
    .fill({ color: bodyCol, alpha: 0.97 * alpha })
    .stroke({ color: primary, width: 1.9 * scale, alpha });

  // Emerald forest cloak with glowing rune spine
  g.poly([...pt(6, -7), ...pt(-10, -6.2), ...pt(-15, 0), ...pt(-10, 6.2), ...pt(6, 7), ...pt(2, 0)]).fill({
    color: 0x065f46,
    alpha: 0.65 * alpha,
  });
  const [r0x, r0y] = pt(3, 0);
  const [r1x, r1y] = pt(-12, 0);
  fxG.moveTo(r0x, r0y).lineTo(r1x, r1y).stroke({ color: 0xa7f3d0, width: 2.2 * scale, alpha: 0.9 * alpha });

  // Alert deer ears
  for (const side of [-1, 1]) {
    g.poly([...pt(8, side * 5), ...pt(2, side * 12), ...pt(4, side * 5.5)]).fill({
      color: bodyCol,
      alpha: 0.96 * alpha,
    });
  }

  // Majestic Multi-Branched Crystalline Antlers tipped with Blooming Sakura Flowers!
  for (const side of [-1, 1]) {
    const [a0x, a0y] = pt(8, side * 4.5);
    const [a1x, a1y] = pt(12, side * (14 + sway * 0.4));
    const [a2x, a2y] = pt(19, side * (22 + sway));
    const [a3x, a3y] = pt(25, side * (19 + sway));
    const [tineX, tineY] = pt(18, side * (11 + sway * 0.5));
    const [crownX, crownY] = pt(12, side * (24 + sway));

    const antlerCol = ultActive ? 0xfde047 : 0xfde68a;
    g.moveTo(a0x, a0y)
      .lineTo(a1x, a1y)
      .lineTo(a2x, a2y)
      .lineTo(a3x, a3y)
      .stroke({ color: antlerCol, width: 2.6 * scale, alpha: 0.95 * alpha, cap: 'round', join: 'round' });
    g.moveTo(a1x, a1y)
      .lineTo(tineX, tineY)
      .stroke({ color: antlerCol, width: 2 * scale, alpha: 0.92 * alpha, cap: 'round' });
    g.moveTo(a2x, a2y)
      .lineTo(crownX, crownY)
      .stroke({ color: antlerCol, width: 1.9 * scale, alpha: 0.9 * alpha, cap: 'round' });

    // Glowing Sakura Blossoms blooming on antler tips!
    g.circle(a2x, a2y, 3.6 * scale).fill({ color: secondary, alpha: 0.95 * alpha });
    g.circle(a2x, a2y, 1.4 * scale).fill({ color: 0xfef08a, alpha });
    g.circle(crownX, crownY, 2.8 * scale).fill({ color: secondary, alpha: 0.9 * alpha });
    fxG.circle(a3x, a3y, 2.4 * scale).fill({ color: primary, alpha: 0.9 * alpha });
  }

  // Sculpted stag head + serene glowing emerald eyes + blossom forehead jewel
  g.poly([...pt(19.5, 0), ...pt(12, -5.2), ...pt(6, -5.5), ...pt(6, 5.5), ...pt(12, 5.2)])
    .fill({ color: bodyCol, alpha: 0.98 * alpha })
    .stroke({ color: primary, width: 1.4 * scale, alpha });
  for (const side of [-1, 1]) {
    const [ex, ey] = pt(12, side * 3.4);
    g.circle(ex, ey, 1.8 * scale).fill({ color: 0x064e3b, alpha });
    g.circle(ex, ey, 1.0 * scale).fill({ color: 0x6ee7b7, alpha });
  }
  const [bx, by] = pt(9, 0);
  g.circle(bx, by, 3.2 * scale).fill({ color: secondary, alpha: 0.95 * alpha });
  fxG.circle(bx, by, 1.5 * scale).fill({ color: 0xffffff, alpha });
}

// ===================== 6. AURELIA — ECLIPSE PHOENIX =====================
function drawAureliaPhoenix(
  g: Graphics,
  fxG: Graphics,
  pt: PtFn,
  scale: number,
  time: number,
  speedRatio: number,
  ultActive: boolean,
  bodyCol: number,
  primary: number,
  secondary: number,
  alpha: number,
): void {
  const beat = Math.sin(time * (7.5 + speedRatio * 3.5)) * (7.5 + speedRatio * 2);

  // Rotating Sacred Solar Eclipse Halo behind Aurelia
  const [hx, hy] = pt(-2, 0);
  const haloR = (22 + Math.sin(time * 5) * 1.5) * scale;
  g.circle(hx, hy, haloR).stroke({ color: 0x0f081c, width: 4 * scale, alpha: 0.65 * alpha });
  fxG.circle(hx, hy, haloR).stroke({ color: primary, width: 2.2 * scale, alpha: 0.8 * alpha });

  // 3 Long Undulating Ribbon Tail Plumes with Solar Peacock Eye-Crests!
  for (const off of [-1, 0, 1]) {
    const w1 = Math.sin(time * 8 + off * 1.1) * 5;
    const w2 = Math.sin(time * 8 - 1.2 + off * 1.1) * 9;
    const len = off === 0 ? 40 : 33;
    const [b0x, b0y] = pt(-10, off * 3);
    const [m1x, m1y] = pt(-23, off * 8 + w1);
    const [t2x, t2y] = pt(-len, off * 11 + w2);
    g.moveTo(b0x, b0y)
      .lineTo(m1x, m1y)
      .lineTo(t2x, t2y)
      .stroke({
        color: off === 0 ? 0xfef08a : secondary,
        width: (off === 0 ? 4.4 : 3.2) * scale,
        alpha: 0.92 * alpha,
        cap: 'round',
      });
    // Peacock-like solar eye-crest at each plume tip!
    g.circle(t2x, t2y, (off === 0 ? 4.5 : 3.4) * scale).fill({ color: primary, alpha: 0.95 * alpha });
    g.circle(t2x, t2y, (off === 0 ? 2.4 : 1.7) * scale).fill({ color: 0x4c1d95, alpha: 0.95 * alpha });
    fxG.circle(t2x, t2y, 1.3 * scale).fill({ color: 0xffffff, alpha });
  }

  // Layered Blazing Phoenix Wings: crimson inner flame + 5 sculpted golden primary feathers per wing!
  for (const side of [-1, 1]) {
    const wBeat = side * beat;
    g.poly([
      ...pt(9, side * 4),
      ...pt(2, side * 26 - wBeat),
      ...pt(-13, side * 20 - wBeat * 0.65),
      ...pt(-11, side * 4),
    ])
      .fill({ color: secondary, alpha: 0.92 * alpha })
      .stroke({ color: 0xfef08a, width: 1.6 * scale, alpha });

    for (let f = 0; f < 5; f++) {
      const lx = 4 - f * 3.6;
      const tipY = side * (30 - f * 3.4) - wBeat * (1 - f * 0.12);
      const [f0x, f0y] = pt(lx + 2, side * 9);
      const [f1x, f1y] = pt(lx - 4, tipY);
      g.moveTo(f0x, f0y)
        .lineTo(f1x, f1y)
        .stroke({ color: f % 2 === 0 ? primary : 0xfef08a, width: 3.3 * scale, alpha: 0.95 * alpha, cap: 'round' });
      fxG.circle(f1x, f1y, (ultActive ? 2.8 : 1.8) * scale).fill({ color: 0xffffff, alpha: 0.9 * alpha });
    }
  }

  // Regal Phoenix Torso + Gold Collar
  g.poly([
    ...pt(18.5, 0),
    ...pt(8, -8.2),
    ...pt(-9, -6.5),
    ...pt(-14, 0),
    ...pt(-9, 6.5),
    ...pt(8, 8.2),
  ])
    .fill({ color: bodyCol, alpha: 0.98 * alpha })
    .stroke({ color: primary, width: 2 * scale, alpha });

  // Solar eclipse core sigil on chest
  const [cx, cy] = pt(1, 0);
  g.circle(cx, cy, 4.2 * scale).fill({ color: 0x3b0764, alpha: 0.9 * alpha });
  fxG.circle(cx, cy, 4.2 * scale).stroke({ color: 0xfde047, width: 1.6 * scale, alpha: 0.95 * alpha });

  // Swept-back 3-feather Flame Crown Crest + sharp golden beak + fierce eyes
  for (const off of [-1, 0, 1]) {
    const [c0x, c0y] = pt(10, off * 2);
    const [c1x, c1y] = pt(2, off * 8.5);
    fxG.moveTo(c0x, c0y).lineTo(c1x, c1y).stroke({
      color: off === 0 ? 0xfef08a : secondary,
      width: 2.3 * scale,
      alpha: 0.95 * alpha,
      cap: 'round',
    });
  }
  g.poly([...pt(22, 0), ...pt(15.5, -2.6), ...pt(15.5, 2.6)]).fill({ color: 0xfbbf24, alpha });
  for (const side of [-1, 1]) {
    const [ex, ey] = pt(12.2, side * 3.4);
    g.circle(ex, ey, 2 * scale).fill({ color: 0x4c1d95, alpha });
    g.circle(ex, ey, 1.1 * scale).fill({ color: 0xfde047, alpha });
  }
}
