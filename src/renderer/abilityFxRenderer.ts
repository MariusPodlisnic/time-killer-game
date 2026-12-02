import type { Graphics } from 'pixi.js';
import type { RunState } from '../core/types';
import type { AddGlowFn, DrawSpriteFn } from './enemyRenderer';
import { drawSpiritAnimal } from './spiritRenderer';
import type { PainterlyAtlas } from './textureAtlas';

export type LerpColorFn = (a: number, b: number, t: number) => number;

/**
 * Helper: draws a dramatic multi-segment jagged lightning bolt with a glowing outer
 * bloom, crisp pure-white core, and optional crackling side-branch fork.
 */
function drawJaggedLightning(
  fxG: Graphics,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: number,
  width: number,
  alpha: number,
  segments = 5,
  jitter = 14,
  withBranch = false,
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const pts: [number, number][] = [[x1, y1]];
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const envelope = Math.sin(t * Math.PI);
    const offset = (Math.random() - 0.5) * 2 * jitter * envelope;
    pts.push([x1 + dx * t + nx * offset, y1 + dy * t + ny * offset]);
  }
  pts.push([x2, y2]);

  // Outer electric aura
  fxG.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) fxG.lineTo(pts[i][0], pts[i][1]);
  fxG.stroke({ color, width: width * 3.1, alpha: alpha * 0.34, cap: 'round', join: 'round' });

  // Mid vivid core
  fxG.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) fxG.lineTo(pts[i][0], pts[i][1]);
  fxG.stroke({ color, width: width * 1.45, alpha: alpha * 0.78, cap: 'round', join: 'round' });

  // Pure white hot filament
  fxG.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) fxG.lineTo(pts[i][0], pts[i][1]);
  fxG.stroke({ color: 0xffffff, width: Math.max(1.1, width * 0.65), alpha: Math.min(1, alpha * 1.05), cap: 'round', join: 'round' });

  // Optional tiny crackling side branch
  if (withBranch && pts.length >= 4) {
    const [bx, by] = pts[Math.floor(pts.length * 0.5)];
    const side = Math.random() < 0.5 ? 1 : -1;
    const bx2 = bx + (dx * 0.22 + nx * side * len * 0.18);
    const by2 = by + (dy * 0.22 + ny * side * len * 0.18);
    fxG
      .moveTo(bx, by)
      .lineTo(bx2, by2)
      .stroke({ color, width: width * 1.2, alpha: alpha * 0.55, cap: 'round' });
    fxG
      .moveTo(bx, by)
      .lineTo(bx2, by2)
      .stroke({ color: 0xffffff, width: 1, alpha: alpha * 0.8, cap: 'round' });
  }
}

/**
 * Helper: crisp 4-point starburst cross-flare for high-dopamine ability impacts & cores.
 */
export function drawStarFlare(
  fxG: Graphics,
  x: number,
  y: number,
  radius: number,
  color: number,
  alpha: number,
  rot = 0,
): void {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const pt = (lx: number, ly: number): [number, number] => [x + lx * c - ly * s, y + lx * s + ly * c];
  const inner = radius * 0.2;

  fxG
    .poly([
      ...pt(0, -radius),
      ...pt(inner, -inner),
      ...pt(radius, 0),
      ...pt(inner, inner),
      ...pt(0, radius),
      ...pt(-inner, inner),
      ...pt(-radius, 0),
      ...pt(-inner, -inner),
    ])
    .fill({ color, alpha: alpha * 0.65 });

  const coreR = radius * 0.58;
  const coreIn = coreR * 0.22;
  fxG
    .poly([
      ...pt(0, -coreR),
      ...pt(coreIn, -coreIn),
      ...pt(coreR, 0),
      ...pt(coreIn, coreIn),
      ...pt(0, coreR),
      ...pt(-coreIn, coreIn),
      ...pt(-coreR, 0),
      ...pt(-coreIn, -coreIn),
    ])
    .fill({ color: 0xffffff, alpha: Math.min(1, alpha * 0.95) });
}

/**
 * 1. Ground-level Ability Zones: Mizu's Caustic Whirlpools, Sylva's Blooming Gardens,
 * and Volt's Crackling Thunder Cages.
 */
export function drawAbilityZones(
  zoneG: Graphics,
  fxG: Graphics,
  state: RunState,
  time: number,
  addGlow: AddGlowFn,
): void {
  for (const z of state.zones) {
    const alpha = Math.min(1, z.life / Math.max(0.01, z.maxLife));
    const fadeIn = Math.min(1, (z.maxLife - z.life) * 6);
    const a = alpha * fadeIn;

    if (z.kind === 'vortex') {
      // Mizu's Caustic Whirlpool: glowing vortex eye + 4 sweeping spiral foam arms + spray droplets!
      addGlow(z.x, z.y, z.r * 1.25, z.color, a * 0.34);
      zoneG.circle(z.x, z.y, z.r).fill({ color: 0x082f49, alpha: a * 0.26 });
      zoneG.circle(z.x, z.y, z.r * 0.45).fill({ color: z.color, alpha: a * 0.2 });

      for (let arm = 0; arm < 4; arm++) {
        const baseA = time * 5.8 + (Math.PI * 2 * arm) / 4;
        for (let step = 0; step <= 16; step++) {
          const frac = step / 16;
          const rad = z.r * (0.12 + frac * 0.88);
          const ang = baseA + frac * 2.6;
          const px = z.x + Math.cos(ang) * rad;
          const py = z.y + Math.sin(ang) * rad;
          if (step === 0) zoneG.moveTo(px, py);
          else zoneG.lineTo(px, py);
        }
        zoneG.stroke({ color: z.color, width: 3.4, alpha: a * 0.72, cap: 'round' });

        // Bright foaming water-crest highlight on outer half of each arm
        for (let step = 7; step <= 15; step++) {
          const frac = step / 16;
          const rad = z.r * (0.12 + frac * 0.88);
          const ang = baseA + frac * 2.6;
          const px = z.x + Math.cos(ang) * rad;
          const py = z.y + Math.sin(ang) * rad;
          if (step === 7) fxG.moveTo(px, py);
          else fxG.lineTo(px, py);
        }
        fxG.stroke({ color: 0x99f6e4, width: 1.8, alpha: a * 0.65, cap: 'round' });
      }
      // Swirling vortex eye star
      fxG.circle(z.x, z.y, 12 + Math.sin(time * 12) * 2.5).stroke({ color: 0xffffff, width: 2, alpha: a * 0.8 });
    } else if (z.kind === 'garden') {
      // Sylva's Blooming Emerald & Sakura Sanctuary Garden!
      addGlow(z.x, z.y, z.r * 1.25, 0x34d399, a * 0.32);
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x10b981, alpha: a * 0.14 })
        .stroke({ color: 0x34d399, width: 2.2, alpha: a * 0.75 });

      // Expanding life-pulse ring
      const pulsePhase = (time * 0.85 + z.id * 0.3) % 1;
      zoneG.circle(z.x, z.y, z.r * (0.25 + pulsePhase * 0.75)).stroke({
        color: 0xf9a8d4,
        width: 1.8,
        alpha: (1 - pulsePhase) * a * 0.7,
      });

      // 8 Orbiting 5-petal Sakura Blossoms!
      for (let p = 0; p < 8; p++) {
        const ang = time * 0.75 + (Math.PI * 2 * p) / 8;
        const rad = z.r * (p % 2 === 0 ? 0.78 : 0.48);
        const bx = z.x + Math.cos(ang) * rad;
        const by = z.y + Math.sin(ang) * rad;
        for (let pet = 0; pet < 5; pet++) {
          const pa = ang + (Math.PI * 2 * pet) / 5;
          zoneG
            .circle(bx + Math.cos(pa) * 3.4, by + Math.sin(pa) * 3.4, 2.5)
            .fill({ color: 0xf9a8d4, alpha: a * 0.85 });
        }
        fxG.circle(bx, by, 2).fill({ color: 0xfde047, alpha: a * 0.95 });
      }
    } else if (z.kind === 'gravity') {
      // Noctis's Nebula Well: swirling cosmic black hole + violet-gold accretion disk!
      addGlow(z.x, z.y, z.r * 1.35, 0x818cf8, a * 0.45);
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x312e81, alpha: a * 0.16 })
        .stroke({ color: 0xc4b5fd, width: 1.8, alpha: a * 0.55 });
      for (let arm = 0; arm < 3; arm++) {
        const baseA = -time * 5.2 + (Math.PI * 2 * arm) / 3;
        for (let step = 0; step <= 14; step++) {
          const frac = step / 14;
          const rad = z.r * (0.18 + frac * 0.8);
          const ang = baseA + frac * 2.5;
          const px = z.x + Math.cos(ang) * rad;
          const py = z.y + Math.sin(ang) * rad;
          if (step === 0) fxG.moveTo(px, py);
          else fxG.lineTo(px, py);
        }
        fxG.stroke({ color: 0xa78bfa, width: 2.6, alpha: a * 0.72, cap: 'round' });
      }
      // Dark obsidian singularity core rimmed in burning gold-violet
      zoneG
        .circle(z.x, z.y, 17 + Math.sin(time * 10) * 2)
        .fill({ color: 0x04030c, alpha: a * 0.96 })
        .stroke({ color: 0xfde047, width: 2.5, alpha: a * 0.95 });
    } else if (z.kind === 'fireVortex') {
      // Aurelia's Roaming Solar Cyclone: roaring molten fire-whirlwind!
      addGlow(z.x, z.y, z.r * 1.4, 0xf97316, a * 0.52);
      zoneG.circle(z.x, z.y, z.r).fill({ color: 0xf97316, alpha: a * 0.16 });
      for (let arm = 0; arm < 4; arm++) {
        const baseA = time * 8.5 + (Math.PI * 2 * arm) / 4;
        for (let step = 0; step <= 12; step++) {
          const frac = step / 12;
          const rad = z.r * (0.15 + frac * 0.85);
          const ang = baseA + frac * 2.2;
          const px = z.x + Math.cos(ang) * rad;
          const py = z.y + Math.sin(ang) * rad;
          if (step === 0) fxG.moveTo(px, py);
          else fxG.lineTo(px, py);
        }
        fxG.stroke({ color: arm % 2 === 0 ? 0xfbbf24 : 0xfb7185, width: 3.6, alpha: a * 0.82, cap: 'round' });
      }
      drawStarFlare(fxG, z.x, z.y, 18, 0xfde047, a * 0.95, time * 7);
    } else if (z.kind === 'blizzard') {
      // Mizu's Roaming Blizzard Tempest: icy frost storm with rotating 6-arm snowflake mandala!
      addGlow(z.x, z.y, z.r * 1.25, 0x67e8f9, a * 0.36);
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x0ea5e9, alpha: a * 0.13 })
        .stroke({ color: 0xbae6fd, width: 1.8, alpha: a * 0.6 });
      for (let arm = 0; arm < 6; arm++) {
        const ang = time * 1.5 + (Math.PI * 2 * arm) / 6;
        const ex = z.x + Math.cos(ang) * z.r * 0.86;
        const ey = z.y + Math.sin(ang) * z.r * 0.86;
        fxG.moveTo(z.x, z.y).lineTo(ex, ey).stroke({ color: 0x67e8f9, width: 1.8, alpha: a * 0.55 });
        // Tiny orbiting icy crystal flecks
        const sx = z.x + Math.cos(ang + time * 2) * z.r * (0.4 + (arm % 3) * 0.18);
        const sy = z.y + Math.sin(ang + time * 2) * z.r * (0.4 + (arm % 3) * 0.18);
        fxG.poly([sx, sy - 4, sx + 3, sy, sx, sy + 4, sx - 3, sy]).fill({ color: 0xffffff, alpha: a * 0.85 });
      }
    } else if (z.kind === 'caltrops') {
      // Kori's Caltrop Scatter: spiked shadow-kunai cluster slowing & branding enemies!
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x3b0764, alpha: a * 0.16 })
        .stroke({ color: 0xf472b6, width: 1.5, alpha: a * 0.52 });
      const spikeCount = Math.min(9, Math.max(5, Math.round(z.r / 7)));
      for (let k = 0; k < spikeCount; k++) {
        const ang = (Math.PI * 2 * k) / spikeCount + (z.id % 7) * 0.5;
        const rad = z.r * (0.28 + ((k * 37) % 10) * 0.055);
        const cx = z.x + Math.cos(ang) * rad;
        const cy = z.y + Math.sin(ang) * rad;
        zoneG
          .poly([cx, cy - 5, cx + 4.5, cy + 3.5, cx - 4.5, cy + 3.5])
          .fill({ color: 0x1e1b2e, alpha: a * 0.92 })
          .stroke({ color: 0xf472b6, width: 1.2, alpha: a * 0.85 });
        fxG.circle(cx, cy - 3.5, 1.3).fill({ color: 0xfde047, alpha: a * 0.8 });
      }
    } else if (z.kind === 'smoke') {
      // Kori's Smoke Bomb Veil: billowing layered sumi-ink & indigo smoke puffs blinding foes & wiping bullets!
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x0f172a, alpha: a * 0.42 })
        .stroke({ color: 0x94a3b8, width: 1.8, alpha: a * 0.55 });
      for (let p = 0; p < 7; p++) {
        const ang = time * 0.5 + (Math.PI * 2 * p) / 7;
        const dist = z.r * (0.28 + (p % 3) * 0.16);
        const px = z.x + Math.cos(ang) * dist;
        const py = z.y + Math.sin(ang) * dist;
        const puffR = z.r * (0.34 + Math.sin(time * 2 + p) * 0.05);
        zoneG.circle(px, py, puffR).fill({ color: p % 2 === 0 ? 0x1e293b : 0x334155, alpha: a * 0.34 });
      }
      fxG.circle(z.x, z.y, z.r * 0.72).stroke({ color: 0xcbd5e1, width: 1.2, alpha: a * 0.25 });
    } else if (z.kind === 'rupture') {
      // Sylva's Fault-Line Detonation: glowing cracked-earth fault-lines ready to erupt on any Earth Slam!
      const pulse = 0.72 + Math.sin(time * 7 + z.id) * 0.28;
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x451a03, alpha: a * 0.22 })
        .stroke({ color: 0xf97316, width: 1.8, alpha: a * 0.55 * pulse });
      for (let c = 0; c < 6; c++) {
        const ang = (Math.PI * 2 * c) / 6 + (z.id % 5) * 0.35;
        const mx = z.x + Math.cos(ang + 0.14) * z.r * 0.5;
        const my = z.y + Math.sin(ang + 0.14) * z.r * 0.5;
        const ex = z.x + Math.cos(ang) * z.r * 0.92;
        const ey = z.y + Math.sin(ang) * z.r * 0.92;
        zoneG
          .moveTo(z.x, z.y)
          .lineTo(mx, my)
          .lineTo(ex, ey)
          .stroke({ color: 0xfb923c, width: 2.2, alpha: a * 0.85 * pulse, cap: 'round' });
      }
      fxG.circle(z.x, z.y, 7 + pulse * 3).fill({ color: 0xfde047, alpha: a * 0.65 * pulse });
    } else if (z.kind === 'moltenCrater') {
      // Cataclysmic Leap / Loop-Snap Molten Crater: bubbling volcanic lava pool pulsing every 0.5s!
      const pulse = 0.7 + Math.abs(Math.sin(time * 6.2 + z.id)) * 0.3;
      addGlow(z.x, z.y, z.r * 1.25, 0xf97316, a * 0.38 * pulse);
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x431407, alpha: a * 0.36 })
        .stroke({ color: 0xf97316, width: 2.6, alpha: a * 0.85 });
      zoneG
        .circle(z.x, z.y, z.r * (0.42 + pulse * 0.18))
        .fill({ color: 0xf59e0b, alpha: a * 0.25 });
      for (let b = 0; b < 5; b++) {
        const ang = time * 1.4 + (Math.PI * 2 * b) / 5;
        const br = z.r * (0.3 + ((b * 17) % 5) * 0.11);
        fxG.circle(z.x + Math.cos(ang) * br, z.y + Math.sin(ang) * br, 3.5).fill({
          color: 0xfef08a,
          alpha: a * 0.78,
        });
      }
    } else if (z.kind === 'rockWall') {
      // Sunder Fissure jagged obsidian-amber rock wall barricade funneling hordes!
      zoneG
        .poly([
          z.x, z.y - z.r * 1.15,
          z.x + z.r * 0.95, z.y - z.r * 0.25,
          z.x + z.r * 0.72, z.y + z.r * 0.95,
          z.x - z.r * 0.78, z.y + z.r * 0.9,
          z.x - z.r * 0.98, z.y - z.r * 0.2,
        ])
        .fill({ color: 0x292524, alpha: a * 0.95 })
        .stroke({ color: 0xd97706, width: 2.4, alpha: a * 0.92 });
      fxG
        .moveTo(z.x - z.r * 0.35, z.y - z.r * 0.5)
        .lineTo(z.x + z.r * 0.15, z.y + z.r * 0.1)
        .lineTo(z.x - z.r * 0.1, z.y + z.r * 0.55)
        .stroke({ color: 0xf59e0b, width: 1.8, alpha: a * 0.8 });
    } else if (z.kind === 'volcanicTelegraph') {
      // Volcanic Upheaval 0.5s glowing magma warning ring filling inward right before eruption!
      const prog = Math.max(0, Math.min(1, 1 - z.life / Math.max(0.01, z.maxLife)));
      addGlow(z.x, z.y, z.r * 1.15, 0xef4444, 0.28 + prog * 0.45);
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0xef4444, alpha: 0.14 + prog * 0.26 })
        .stroke({ color: 0xf97316, width: 2.2, alpha: 0.85 });
      fxG
        .circle(z.x, z.y, Math.max(4, z.r * prog))
        .stroke({ color: 0xfef08a, width: 2.4, alpha: 0.95 });
    } else if (z.kind === 'tarPuddle' || z.kind === 'scorchedEarth') {
      // Burning Tar Puddle (Ember-Mites) / Scorched Earth (Abyssal Siege Mortar)
      const col = z.kind === 'tarPuddle' ? 0xf97316 : 0xf59e0b;
      addGlow(z.x, z.y, z.r * 1.15, col, a * 0.3);
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x271206, alpha: a * 0.44 })
        .stroke({ color: col, width: 2.0, alpha: a * 0.78 });
      for (let b = 0; b < 4; b++) {
        const ang = time * 2.1 + (Math.PI * 2 * b) / 4;
        const br = z.r * 0.48;
        fxG.circle(z.x + Math.cos(ang) * br, z.y + Math.sin(ang) * br, 2.8).fill({ color: 0xfef08a, alpha: a * 0.75 });
      }
    } else if (z.kind === 'mortarTelegraph') {
      // Abyssal Siege Mortar 0.6s incoming blast target ring filling inward!
      const prog = Math.max(0, Math.min(1, 1 - z.life / Math.max(0.01, z.maxLife)));
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0xf59e0b, alpha: 0.1 + prog * 0.22 })
        .stroke({ color: 0xfbbf24, width: 2.2, alpha: 0.85 });
      fxG
        .circle(z.x, z.y, Math.max(4, z.r * prog))
        .stroke({ color: 0xfef08a, width: 2.6, alpha: 0.95 });
    } else if (z.kind === 'starfallBeacon') {
      // Starfall Target-Painter 0.9s orbital laser target-lock crosshairs!
      const prog = Math.max(0, Math.min(1, 1 - z.life / Math.max(0.01, z.maxLife)));
      addGlow(z.x, z.y, z.r * 1.1, 0xe879f9, 0.25 + prog * 0.5);
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x581c87, alpha: 0.14 + prog * 0.24 })
        .stroke({ color: 0xe879f9, width: 2.4, alpha: 0.92 });
      const lockR = Math.max(8, z.r * (1 - prog * 0.75));
      fxG.circle(z.x, z.y, lockR).stroke({ color: 0xffffff, width: 2.2, alpha: 0.95 });
      fxG.moveTo(z.x - z.r * 0.7, z.y).lineTo(z.x + z.r * 0.7, z.y).stroke({ color: 0xf0abfc, width: 1.5, alpha: 0.8 });
      fxG.moveTo(z.x, z.y - z.r * 0.7).lineTo(z.x, z.y + z.r * 0.7).stroke({ color: 0xf0abfc, width: 1.5, alpha: 0.8 });
    } else if (z.kind === 'radiationZone') {
      // Starfall Target-Painter lingering dark-violet radiation DoT field!
      addGlow(z.x, z.y, z.r * 1.15, 0xc084fc, a * 0.34);
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x3b0764, alpha: a * 0.28 })
        .stroke({ color: 0xe879f9, width: 2.0, alpha: a * 0.72 });
      fxG.circle(z.x, z.y, z.r * (0.4 + Math.abs(Math.sin(time * 4)) * 0.3)).stroke({
        color: 0xf0abfc,
        width: 1.6,
        alpha: a * 0.55,
      });
    } else if (z.kind === 'moltenGround') {
      // Aurelia Scorched Earth: bubbling Molten Ground lava pool (+25% Meteor crit!)
      const pulse = 0.72 + Math.abs(Math.sin(time * 5 + z.id)) * 0.28;
      addGlow(z.x, z.y, z.r * 1.15, 0xf97316, a * 0.34 * pulse);
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x431407, alpha: a * 0.38 })
        .stroke({ color: 0xf97316, width: 2.2, alpha: a * 0.8 });
      zoneG.circle(z.x, z.y, z.r * 0.52).fill({ color: 0xf59e0b, alpha: a * 0.26 * pulse });
    } else if (z.kind === 'meteorRune') {
      // Cataclysmic Meteor 0.75s glowing solar rune circle!
      const prog = Math.max(0, Math.min(1, 1 - z.life / Math.max(0.01, z.maxLife)));
      addGlow(z.x, z.y, z.r * 1.15, 0xfbbf24, 0.28 + prog * 0.5);
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0xf97316, alpha: 0.1 + prog * 0.24 })
        .stroke({ color: 0xfde047, width: 2.4, alpha: 0.92 });
      fxG.circle(z.x, z.y, Math.max(6, z.r * prog)).stroke({ color: 0xffffff, width: 2.4, alpha: 0.95 });
      for (let k = 0; k < 6; k++) {
        const ang = time * 2.5 + (Math.PI * 2 * k) / 6;
        fxG
          .moveTo(z.x + Math.cos(ang) * z.r * 0.4, z.y + Math.sin(ang) * z.r * 0.4)
          .lineTo(z.x + Math.cos(ang) * z.r * 0.92, z.y + Math.sin(ang) * z.r * 0.92)
          .stroke({ color: 0xfbbf24, width: 1.6, alpha: 0.8 });
      }
    } else if (z.kind === 'solarBeam') {
      // Orbital Solar Beam: continuous concentrated vertical sun-laser scorching target from the sky!
      const pulse = 0.85 + Math.sin(time * 24 + z.id) * 0.15;
      addGlow(z.x, z.y, z.r * 1.8, 0xfef08a, 0.58 * pulse);
      fxG.rect(z.x - z.r * 0.65, z.y - 420, z.r * 1.3, 420).fill({ color: 0xfbbf24, alpha: 0.32 * pulse });
      fxG.rect(z.x - z.r * 0.26, z.y - 420, z.r * 0.52, 420).fill({ color: 0xffffff, alpha: 0.88 * pulse });
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0xfbbf24, alpha: 0.28 })
        .stroke({ color: 0xffffff, width: 2.6, alpha: 0.95 });
    } else if (z.kind === 'flameWall') {
      // Wildfire Trail / Flame Wall: roaring flame pillars that ignite fireballs into Blue Fire!
      const flicker = 0.82 + Math.sin(time * 16 + z.id) * 0.18;
      addGlow(z.x, z.y, z.r * 1.3, 0xf97316, a * 0.42 * flicker);
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0xea580c, alpha: a * 0.28 })
        .stroke({ color: 0xfde047, width: 2.0, alpha: a * 0.82 * flicker });
      fxG.circle(z.x, z.y - 4, z.r * 0.45 * flicker).fill({ color: 0xfef08a, alpha: a * 0.55 });
    } else if (z.kind === 'frostPatch') {
      // Frost Nova icy floor sheet: slows enemies by 50%!
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x0ea5e9, alpha: a * 0.15 })
        .stroke({ color: 0xbae6fd, width: 1.8, alpha: a * 0.52 });
      for (let k = 0; k < 6; k++) {
        const ang = (Math.PI * 2 * k) / 6 + (z.id % 5) * 0.2;
        zoneG
          .moveTo(z.x, z.y)
          .lineTo(z.x + Math.cos(ang) * z.r * 0.82, z.y + Math.sin(ang) * z.r * 0.82)
          .stroke({ color: 0xe0f2fe, width: 1.2, alpha: a * 0.42 });
      }
    } else if (z.kind === 'iceShards') {
      // Permafrost Impale jagged black-ice floor hazard spikes!
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x083344, alpha: a * 0.34 })
        .stroke({ color: 0x2dd4bf, width: 1.8, alpha: a * 0.72 });
      for (let k = 0; k < 6; k++) {
        const ang = (Math.PI * 2 * k) / 6 + (z.id % 4) * 0.3;
        const rad = z.r * (0.32 + (k % 2) * 0.28);
        const sx = z.x + Math.cos(ang) * rad;
        const sy = z.y + Math.sin(ang) * rad;
        zoneG
          .poly([sx, sy - 7, sx + 4.5, sy + 4, sx - 4.5, sy + 4])
          .fill({ color: 0x164e63, alpha: a * 0.92 })
          .stroke({ color: 0x67e8f9, width: 1.3, alpha: a * 0.88 });
      }
    } else if (z.kind === 'prismWall' && z.x2 !== undefined && z.y2 !== undefined) {
      // Glacial Prism Wall: shimmering crystalline mirror barrier that blocks foes/bullets & refracts Lances 3x!
      const mx = (z.x + z.x2) * 0.5;
      const my = (z.y + z.y2) * 0.5;
      const shimmer = 0.78 + Math.sin(time * 9 + z.id) * 0.22;
      addGlow(mx, my, Math.hypot(z.x2 - z.x, z.y2 - z.y) * 0.65, 0xbae6fd, a * 0.48 * shimmer);
      zoneG
        .moveTo(z.x, z.y)
        .lineTo(z.x2, z.y2)
        .stroke({ color: 0x38bdf8, width: 16, alpha: a * 0.44, cap: 'round' });
      fxG
        .moveTo(z.x, z.y)
        .lineTo(z.x2, z.y2)
        .stroke({ color: 0xe0f2fe, width: 6, alpha: a * 0.92 * shimmer, cap: 'round' });
      fxG
        .moveTo(z.x, z.y)
        .lineTo(z.x2, z.y2)
        .stroke({ color: 0xffffff, width: 2.2, alpha: a * 0.98, cap: 'round' });
      for (let f = 0; f <= 4; f++) {
        const frac = f / 4;
        const px = z.x + (z.x2 - z.x) * frac;
        const py = z.y + (z.y2 - z.y) * frac;
        fxG
          .poly([px, py - 7, px + 5, py, px, py + 7, px - 5, py])
          .fill({ color: 0xffffff, alpha: a * 0.82 * shimmer })
          .stroke({ color: 0x67e8f9, width: 1.2, alpha: a * 0.9 });
      }
    } else if (z.kind === 'crevasseTelegraph' && z.x2 !== undefined && z.y2 !== undefined) {
      // Hoarfrost Crevasse 0.4s glowing fissure line cracking across the battlefield!
      const prog = Math.max(0, Math.min(1, 1 - z.life / Math.max(0.01, z.maxLife)));
      zoneG
        .moveTo(z.x, z.y)
        .lineTo(z.x2, z.y2)
        .stroke({ color: 0x2dd4bf, width: z.r * 1.4, alpha: 0.14 + prog * 0.24, cap: 'round' });
      fxG
        .moveTo(z.x, z.y)
        .lineTo(z.x2, z.y2)
        .stroke({ color: 0x67e8f9, width: 3 + prog * 5, alpha: 0.65 + prog * 0.35, cap: 'round' });
      fxG
        .moveTo(z.x, z.y)
        .lineTo(z.x2, z.y2)
        .stroke({ color: 0xffffff, width: 1.8, alpha: 0.9, cap: 'round' });
    } else if (z.kind === 'stormCloud') {
      // Volt Thunderhead Storm-Cloud: dark violet-indigo supercell crackling with internal arcs!
      addGlow(z.x, z.y, z.r * 1.25, 0xa78bfa, a * 0.42);
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x1e1b4b, alpha: a * 0.34 })
        .stroke({ color: 0xa78bfa, width: 2.0, alpha: a * 0.65 });
      for (let p = 0; p < 5; p++) {
        const ang = time * 0.7 + (Math.PI * 2 * p) / 5;
        const cx = z.x + Math.cos(ang) * z.r * 0.38;
        const cy = z.y - 12 + Math.sin(ang) * z.r * 0.28;
        zoneG.circle(cx, cy, z.r * 0.42).fill({ color: p % 2 === 0 ? 0x312e81 : 0x1e1b4b, alpha: a * 0.42 });
      }
      if (Math.sin(time * 24 + z.id) > 0.35) {
        drawJaggedLightning(fxG, z.x - z.r * 0.45, z.y - 8, z.x + z.r * 0.45, z.y + 4, 0x67e8f9, 1.8, a * 0.85, 4, 8, false);
      }
    } else if (z.kind === 'shockPatch') {
      // Electrified ground patch left by Thunderhead bolts
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x0ea5e9, alpha: a * 0.18 })
        .stroke({ color: 0x38bdf8, width: 1.6, alpha: a * 0.7 });
      drawStarFlare(fxG, z.x, z.y, z.r * 0.45, 0x67e8f9, a * 0.7, time * 5);
    } else if (z.kind === 'plasmaScar') {
      // Tri-Beam Convergence burning violet-magenta plasma ground scar
      addGlow(z.x, z.y, z.r * 1.15, 0xe879f9, a * 0.38);
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0x701a75, alpha: a * 0.34 })
        .stroke({ color: 0xf0abfc, width: 2.2, alpha: a * 0.85 });
    } else if (z.kind === 'solarisMirror') {
      // Solaris Orbital Mirror: vertical golden-cyan hyper-laser + 4 rotating ground-sweeping beams!
      const pulse = 0.84 + Math.sin(time * 22 + z.id) * 0.16;
      addGlow(z.x, z.y, z.r * 1.8, 0xfde047, 0.56 * pulse);
      fxG.rect(z.x - z.r * 0.48, z.y - 380, z.r * 0.96, 380).fill({ color: 0xfde047, alpha: 0.34 * pulse });
      fxG.rect(z.x - z.r * 0.18, z.y - 380, z.r * 0.36, 380).fill({ color: 0xffffff, alpha: 0.92 * pulse });
      zoneG
        .circle(z.x, z.y, z.r)
        .fill({ color: 0xfde047, alpha: 0.22 })
        .stroke({ color: 0xffffff, width: 2.4, alpha: 0.95 });
      const beamLen = 195 * (1 + state.skills.titanReach * 0.16);
      const bw = state.overdriveSec > 0 ? 7.5 : 4.2;
      for (let k = 0; k < 4; k++) {
        const ba = (z.aimAngle ?? 0) + (Math.PI * 2 * k) / 4;
        const ex = z.x + Math.cos(ba) * beamLen;
        const ey = z.y + Math.sin(ba) * beamLen;
        fxG.moveTo(z.x, z.y).lineTo(ex, ey).stroke({ color: 0x67e8f9, width: bw * 1.8, alpha: 0.45, cap: 'round' });
        fxG.moveTo(z.x, z.y).lineTo(ex, ey).stroke({ color: 0xffffff, width: bw * 0.65, alpha: 0.95, cap: 'round' });
      }
    } else if (z.kind === 'railTelegraph' && z.x2 !== undefined && z.y2 !== undefined) {
      // Hyper-Velocity Railgun 0.35s laser targeting sightline!
      const prog = Math.max(0, Math.min(1, 1 - z.life / Math.max(0.01, z.maxLife)));
      fxG
        .moveTo(z.x, z.y)
        .lineTo(z.x2, z.y2)
        .stroke({ color: 0x38bdf8, width: 2 + prog * 4.5, alpha: 0.4 + prog * 0.55 });
      fxG
        .moveTo(z.x, z.y)
        .lineTo(z.x2, z.y2)
        .stroke({ color: 0xffffff, width: 1.2, alpha: 0.85 });
    } else if ((z.kind === 'ionTrail' || z.kind === 'blinkFence') && z.x2 !== undefined && z.y2 !== undefined) {
      // Lingering Ionized Railgun Trail or Arc-Blink High-Voltage Lightning Fence!
      const col = z.kind === 'blinkFence' ? 0xa78bfa : 0x38bdf8;
      zoneG
        .moveTo(z.x, z.y)
        .lineTo(z.x2, z.y2)
        .stroke({ color: col, width: z.r * 0.85, alpha: a * 0.25, cap: 'round' });
      drawJaggedLightning(fxG, z.x, z.y, z.x2, z.y2, col, z.kind === 'blinkFence' ? 3.2 : 2.2, a * 0.92, 7, 10, false);
    } else if (z.kind === 'magnetarPull') {
      // Magnetar Lance collapsing violet-cyan gravity ring yanking enemies inward!
      const prog = Math.max(0, Math.min(1, 1 - z.life / Math.max(0.01, z.maxLife)));
      const ringR = Math.max(14, z.r * (1 - prog * 0.72));
      addGlow(z.x, z.y, ringR * 0.9, 0xc084fc, 0.45);
      zoneG
        .circle(z.x, z.y, ringR)
        .fill({ color: 0x581c87, alpha: 0.16 + prog * 0.2 })
        .stroke({ color: 0xc084fc, width: 2.8, alpha: 0.92 });
      fxG.circle(z.x, z.y, 12 + prog * 8).fill({ color: 0xe879f9, alpha: 0.85 });
    } else if (z.poly && z.poly.length >= 3) {
      // Volt's Electrified Thunder Cage: crackling plasma fence around every polygon edge!
      addGlow(z.x, z.y, z.r * 1.2, z.color, a * 0.3);
      const flat = z.poly.flatMap((p) => [p.x, p.y]);
      zoneG.poly(flat).fill({ color: z.color, alpha: a * 0.15 });

      // Draw crackling jagged lightning along sampled polygon perimeter edges
      const step = Math.max(1, Math.floor(z.poly.length / 10));
      for (let i = 0; i < z.poly.length; i += step) {
        const p1 = z.poly[i];
        const p2 = z.poly[(i + step) % z.poly.length];
        drawJaggedLightning(fxG, p1.x, p1.y, p2.x, p2.y, 0xe879f9, 1.8, a * 0.9, 3, 7, false);
      }
    }
  }
}

/**
 * 2. Active Spirit Summons & Orbitals: Lotuses, Mirage Clones, Star Totems,
 * Tesla Pylons + Electric Fences, Swimming Sky Dragons, Foxfire Wisps, Sakura Ring.
 */
export function drawAbilitySummons(
  entityG: Graphics,
  ribbonG: Graphics,
  fxG: Graphics,
  state: RunState,
  time: number,
  addGlow: AddGlowFn,
  lerpColor: LerpColorFn,
  atlas?: PainterlyAtlas | null,
  drawSprite?: DrawSpriteFn,
): void {
  // Mizu's Multi-Layered Blooming Lotuses
  for (const l of state.lotuses) {
    const scale = 1 + Math.sin(l.pulse) * 0.14;
    const r = l.r * scale;
    addGlow(l.x, l.y, r * 2.8, l.color, 0.48);

    // Expanding water-ripple ring under each lotus
    const rip = (time * 0.9 + l.id * 0.25) % 1;
    entityG.circle(l.x, l.y, r * (0.9 + rip * 1.4)).stroke({
      color: 0x5eead4,
      width: 1.5,
      alpha: (1 - rip) * 0.55,
    });

    // Outer 6-petal ring + counter-rotating inner 6-petal pearl ring
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * 2 * k) / 6 + time * 0.7;
      const px = l.x + Math.cos(a) * r * 0.72;
      const py = l.y + Math.sin(a) * r * 0.72;
      entityG
        .circle(px, py, r * 0.48)
        .fill({ color: l.color, alpha: 0.78 })
        .stroke({ color: 0xffffff, width: 1, alpha: 0.55 });
    }
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * 2 * k) / 6 - time * 1.1 + 0.5;
      const px = l.x + Math.cos(a) * r * 0.4;
      const py = l.y + Math.sin(a) * r * 0.4;
      entityG.circle(px, py, r * 0.3).fill({ color: 0xfef08a, alpha: 0.85 });
    }
    drawStarFlare(fxG, l.x, l.y, r * 0.65, 0xfde68a, 0.9, time * 1.8);
  }

  // Kori's Shimmering Mirage Fox Clones (countdown burst ring + pulsing spirit)
  for (const c of state.clones) {
    const pct = Math.max(0, c.life / Math.max(0.01, c.maxLife));
    const chargeR = c.blastR * (1 - pct * 0.68);
    addGlow(c.x, c.y, 44, c.color, 0.42);
    fxG
      .circle(c.x, c.y, chargeR)
      .stroke({ color: c.color, width: 2.2, alpha: 0.45 + (1 - pct) * 0.45 });
    fxG
      .circle(c.x, c.y, c.blastR)
      .stroke({ color: 0xfde047, width: 1.2, alpha: (1 - pct) * 0.5 });
    drawSpiritAnimal(
      entityG,
      fxG,
      {
        spiritId: 'kori',
        x: c.x,
        y: c.y,
        heading: c.heading,
        time,
        hurt: false,
        alpha: 0.45 + (1 - pct) * 0.35,
        speedRatio: 0.4,
      },
      addGlow,
      atlas,
      drawSprite,
    );
  }

  // Noctis's Crystal Starlight Totems (levitating obelisk + twin astrolabe rings!)
  for (const tot of state.totems) {
    const bob = Math.sin(time * 5 + tot.id) * 3;
    const ty = tot.y + bob;
    const r = 12 + Math.sin(time * 6 + tot.id) * 1.6;
    addGlow(tot.x, ty, 44, tot.color, 0.5);

    // Spinning golden astrolabe rings
    fxG.ellipse(tot.x, ty, r * 1.65, r * 0.62).stroke({ color: 0xfde047, width: 1.6, alpha: 0.72 });
    fxG.ellipse(tot.x, ty, r * 0.62, r * 1.65).stroke({ color: 0xc4b5fd, width: 1.4, alpha: 0.65 });

    // Sculpted crystal obelisk body
    entityG
      .poly([tot.x, ty - r * 1.45, tot.x + r * 0.85, ty, tot.x, ty + r * 1.45, tot.x - r * 0.85, ty])
      .fill({ color: 0xfffbeb, alpha: 0.96 })
      .stroke({ color: 0xfde047, width: 2.2 });
    drawStarFlare(fxG, tot.x, ty - r * 1.45, 9, 0xfde047, 0.9, time * 3);
  }

  // Legacy Pylons & Multi-Segment Crackling Electric Fences
  const pylonLinkDist = 220;
  for (let i = 0; i < state.pylons.length; i++) {
    const p = state.pylons[i];
    const rad = 11 + Math.sin(time * 9 + i) * 2;
    addGlow(p.x, p.y, 38, p.color, 0.48);

    // Energized magnetic ground ring
    entityG.circle(p.x, p.y, 20).stroke({ color: 0x22d3ee, width: 1.6, alpha: 0.48 });
    entityG
      .poly([p.x, p.y - rad, p.x + rad, p.y, p.x, p.y + rad, p.x - rad, p.y])
      .fill({ color: 0x0f172a, alpha: 0.95 })
      .stroke({ color: 0x22d3ee, width: 2.2 });
    drawStarFlare(fxG, p.x, p.y, rad * 1.1, 0x7dd3fc, 0.95, time * 4 + i);

    // Connect live jagged crackling electric fences to nearby pylons!
    for (let j = i + 1; j < state.pylons.length; j++) {
      const b = state.pylons[j];
      if (Math.hypot(p.x - b.x, p.y - b.y) <= pylonLinkDist) {
        drawJaggedLightning(fxG, p.x, p.y, b.x, b.y, 0x22d3ee, 2.2, 0.92, 5, 11, true);
      }
    }
  }

  // Mizu's Independent Swimming Golden Sky Dragons (sculpted oriental dragon head + glowing ribbon spine!)
  for (const d of state.dragons) {
    if (d.tail.length > 1) {
      for (let i = 1; i < d.tail.length; i++) {
        const frac = i / d.tail.length;
        const col = lerpColor(d.secondaryColor, d.color, frac);
        ribbonG
          .moveTo(d.tail[i - 1].x, d.tail[i - 1].y)
          .lineTo(d.tail[i].x, d.tail[i].y)
          .stroke({ color: col, width: 4 + frac * 14, alpha: frac * 0.55, cap: 'round' });
        ribbonG
          .moveTo(d.tail[i - 1].x, d.tail[i - 1].y)
          .lineTo(d.tail[i].x, d.tail[i].y)
          .stroke({ color: 0xffffff, width: 1.2 + frac * 3.2, alpha: frac * 0.78, cap: 'round' });
      }
    }
    const c = Math.cos(d.heading);
    const s = Math.sin(d.heading);
    const dp = (lx: number, ly: number): [number, number] => [d.x + lx * c - ly * s, d.y + lx * s + ly * c];
    addGlow(d.x, d.y, 38, d.color, 0.52);

    // Twin flowing dragon horns & whiskers!
    for (const side of [-1, 1]) {
      const [h0x, h0y] = dp(2, side * 4);
      const [h1x, h1y] = dp(-11, side * 12);
      entityG.moveTo(h0x, h0y).lineTo(h1x, h1y).stroke({ color: 0xfde047, width: 2.2, cap: 'round' });
      const wWave = Math.sin(time * 10 + side) * 4;
      const [w0x, w0y] = dp(12, side * 3);
      const [w1x, w1y] = dp(4, side * (13 + wWave));
      fxG.moveTo(w0x, w0y).lineTo(w1x, w1y).stroke({ color: 0x5eead4, width: 1.6, alpha: 0.85, cap: 'round' });
    }
    entityG
      .poly([...dp(17, 0), ...dp(4, -9), ...dp(-11, -5), ...dp(-11, 5), ...dp(4, 9)])
      .fill({ color: 0xfffbeb, alpha: 0.98 })
      .stroke({ color: d.color, width: 2.2 });
    const [e1x, e1y] = dp(7, -3.5);
    const [e2x, e2y] = dp(7, 3.5);
    entityG.circle(e1x, e1y, 1.8).fill({ color: 0x0f172a });
    entityG.circle(e2x, e2y, 1.8).fill({ color: 0x0f172a });
  }

  // Kori's Blade Vortex / Crimson Waltz (Continuous spinning ring of spectral blade slashes!)
  if (state.spiritId === 'kori' && state.skills.kori_vortex > 0) {
    const evolved = state.evolvedSkills.includes('kori_vortex');
    const aoe = 1 + state.skills.titanReach * 0.16;
    const rad = (evolved ? 132 : 68 + state.skills.kori_vortex * 10) * aoe;
    const bladeCount = evolved ? 6 : Math.min(5, 2 + Math.ceil(state.skills.kori_vortex / 2));
    const col = evolved ? 0xf43f5e : 0xf472b6;
    fxG.circle(state.player.x, state.player.y, rad).stroke({ color: col, width: 1.6, alpha: 0.34 });
    for (let i = 0; i < bladeCount; i++) {
      const a = state.orbitAngle + (Math.PI * 2 * i) / bladeCount;
      for (let t = 0; t <= 7; t++) {
        const ta = a - t * 0.095;
        const tx = state.player.x + Math.cos(ta) * rad;
        const ty = state.player.y + Math.sin(ta) * rad;
        if (t === 0) fxG.moveTo(tx, ty);
        else fxG.lineTo(tx, ty);
      }
      fxG.stroke({ color: col, width: evolved ? 7.5 : 5.5, alpha: 0.65, cap: 'round' });
      const bx = state.player.x + Math.cos(a) * rad;
      const by = state.player.y + Math.sin(a) * rad;
      fxG.circle(bx, by, 3.2).fill({ color: 0xffffff, alpha: 0.9 });
    }
    if (evolved) {
      // Twin counter-rotating inner ring for Awakened Crimson Waltz
      const innerR = rad * 0.66;
      for (let i = 0; i < 4; i++) {
        const a = -state.orbitAngle * 1.2 + (Math.PI * 2 * i) / 4;
        for (let t = 0; t <= 6; t++) {
          const ta = a + t * 0.1;
          const tx = state.player.x + Math.cos(ta) * innerR;
          const ty = state.player.y + Math.sin(ta) * innerR;
          if (t === 0) fxG.moveTo(tx, ty);
          else fxG.lineTo(tx, ty);
        }
        fxG.stroke({ color: 0x38bdf8, width: 4.5, alpha: 0.58, cap: 'round' });
      }
    }
  }

  // Kori's Phantom Substitution Orbiting Shield Talismans (shows live damage-blocking charges!)
  if (state.spiritId === 'kori' && state.wardCharges > 0) {
    const count = state.wardCharges;
    const shieldR = 32;
    fxG.circle(state.player.x, state.player.y, shieldR).stroke({
      color: 0x34d399,
      width: 1.3,
      alpha: 0.34,
    });
    for (let i = 0; i < count; i++) {
      const a = time * 2.8 + (Math.PI * 2 * i) / count;
      const sx = state.player.x + Math.cos(a) * shieldR;
      const sy = state.player.y + Math.sin(a) * shieldR;
      addGlow(sx, sy, 16, 0x34d399, 0.52);
      entityG
        .poly([sx, sy - 6.5, sx + 5.2, sy, sx, sy + 6.5, sx - 5.2, sy])
        .fill({ color: 0x34d399, alpha: 0.96 })
        .stroke({ color: 0xffffff, width: 1.4 });
    }
  }

  // Kori's Chain of Shadows (Dark-violet glowing energy web linking Marked enemies!)
  for (const link of state.shadowLinks) {
    const a = Math.min(1, link.life * 2.4);
    fxG
      .moveTo(link.x1, link.y1)
      .lineTo(link.x2, link.y2)
      .stroke({ color: 0x818cf8, width: 5.5, alpha: a * 0.35, cap: 'round' });
    fxG
      .moveTo(link.x1, link.y1)
      .lineTo(link.x2, link.y2)
      .stroke({ color: 0xe879f9, width: 2.2, alpha: a * 0.88, cap: 'round' });
    fxG.circle((link.x1 + link.x2) * 0.5, (link.y1 + link.y2) * 0.5, 3).fill({
      color: 0xffffff,
      alpha: a * 0.8,
    });
  }

  // Sylva Juggernaut Live Auras: Stone Shield Barrier, Unstoppable Rampage, Counter-Helix Spin & Warlord Armor!
  if (state.spiritId === 'sylva') {
    const px = state.player.x;
    const py = state.player.y;
    if (state.stoneShield > 1) {
      const shieldFrac = Math.min(1, state.stoneShield / Math.max(1, state.player.maxHp * 0.5));
      const sr = (state.rampageSec > 0 ? 34 : 27) + Math.sin(time * 7) * 1.8;
      addGlow(px, py, sr * 1.4, 0xfde047, 0.22 + shieldFrac * 0.25);
      const hexPts: number[] = [];
      for (let k = 0; k < 6; k++) {
        const a = time * 0.7 + (Math.PI * 2 * k) / 6;
        hexPts.push(px + Math.cos(a) * sr, py + Math.sin(a) * sr);
      }
      fxG
        .poly(hexPts)
        .fill({ color: 0xfbbf24, alpha: 0.1 + shieldFrac * 0.12 })
        .stroke({ color: 0xfde047, width: 2.4, alpha: 0.72 + shieldFrac * 0.24 });
    }
    if (state.rampageSec > 0) {
      const rr = 38 + Math.sin(time * 16) * 4;
      addGlow(px, py, rr * 1.8, 0xf97316, 0.52);
      fxG.circle(px, py, rr).stroke({ color: 0xf97316, width: 3.2, alpha: 0.82 });
      fxG.circle(px, py, rr * 0.78).stroke({ color: 0xfde047, width: 1.8, alpha: 0.65 });
    }
    if (state.helixSpinSec > 0) {
      const hr = (104 + state.skills.sylva_helix * 10) * (1 + state.skills.titanReach * 0.16);
      const spinA = time * 22;
      for (let b = 0; b < 2; b++) {
        const base = spinA + b * Math.PI;
        for (let t = 0; t <= 8; t++) {
          const a = base - t * 0.14;
          const bx = px + Math.cos(a) * hr;
          const by = py + Math.sin(a) * hr;
          if (t === 0) fxG.moveTo(bx, by);
          else fxG.lineTo(bx, by);
        }
        fxG.stroke({ color: 0x86efac, width: 8.5, alpha: 0.68, cap: 'round' });
      }
    }
    if (state.bellowArmorSec > 0) {
      fxG.circle(px, py, 32).stroke({ color: 0x38bdf8, width: 2.0, alpha: 0.62 });
    }
  }

  // ===================== PHYSICAL CLASS SUMMONS (Ballistas, Mortars, Golems, Prisms, Mines, Sigils, Banners!) =====================
  for (const sm of state.summons) {
    const overcharged = sm.overchargedSec > 0;
    const c = Math.cos(sm.aimAngle);
    const s = Math.sin(sm.aimAngle);
    const sp = (lx: number, ly: number): [number, number] => [sm.x + lx * c - ly * s, sm.y + lx * s + ly * c];

    if (overcharged) {
      fxG.circle(sm.x, sm.y, 26 + Math.sin(time * 12) * 2).stroke({ color: 0xfde047, width: 2.2, alpha: 0.85 });
    }

    if (sm.kind === 'ballista') {
      // Pivoting Mechanical Spirit Ballista Turret (shaded oak & brass sprite + live taut bowstring & bolt!)
      addGlow(sm.x, sm.y, 34, overcharged ? 0xfde047 : 0xc4b5fd, overcharged ? 0.55 : 0.34);
      entityG.ellipse(sm.x, sm.y + 11, 16, 7.5).fill({ color: 0x0b0812, alpha: 0.52 });
      const pull = sm.recoil * 6;
      if (atlas && drawSprite) {
        const kick = 1 - sm.recoil * 0.16;
        drawSprite(
          atlas.summons.ballista,
          sm.x - c * (sm.recoil * 4),
          sm.y - s * (sm.recoil * 4),
          sm.aimAngle,
          0.48 * kick,
          0.48 * (1 + sm.recoil * 0.12),
          1,
          overcharged ? 0xfff5c2 : 0xffffff,
        );
      } else {
        entityG.circle(sm.x, sm.y, 11).fill({ color: 0x1e1938, alpha: 0.96 }).stroke({ color: 0xd4a853, width: 2 });
      }
      // Live snapping glowing bowstring + loaded golden siege bolt tip!
      fxG
        .moveTo(...sp(8, -17))
        .lineTo(...sp(-7 + pull, 0))
        .lineTo(...sp(8, 17))
        .stroke({ color: overcharged ? 0xffffff : 0x38bdf8, width: 1.8, alpha: 0.94 });
      fxG.circle(...sp(18 - pull, 0), 3).fill({ color: 0xfffbeb, alpha: 0.95 });
    } else if (sm.kind === 'mortar') {
      // Celestial Bronze-Gold Artillery Mortar Cauldron with recoil squash-and-stretch!
      const r = 15 - sm.recoil * 3;
      addGlow(sm.x, sm.y, 38, 0xfbbf24, 0.42);
      entityG.ellipse(sm.x, sm.y + 12, 18, 8.5).fill({ color: 0x0b0812, alpha: 0.52 });
      if (atlas && drawSprite) {
        const sq = 1 + sm.recoil * 0.22;
        drawSprite(atlas.summons.mortar, sm.x, sm.y, 0, 0.48 * sq, 0.48 / sq, 1, overcharged ? 0xfff5c2 : 0xffffff);
      } else {
        entityG.circle(sm.x, sm.y, r).fill({ color: 0x26170b, alpha: 0.97 }).stroke({ color: 0xfbbf24, width: 2.6 });
      }
      fxG.circle(sm.x, sm.y, r * 0.35).fill({ color: 0xfde047, alpha: 0.85 });
    } else if (sm.kind === 'golem') {
      // Autonomous Armored Starforged Rune Golem (carved stone bust sprite + punching gauntlets!)
      const bob = Math.sin(time * 6 + sm.id) * 2.5;
      const punch = sm.recoil * 10;
      addGlow(sm.x, sm.y + bob, 40, 0x818cf8, 0.48);
      entityG.ellipse(sm.x, sm.y + 18, 19, 9).fill({ color: 0x0b0812, alpha: 0.52 });
      if (atlas && drawSprite) {
        drawSprite(atlas.summons.golem, sm.x, sm.y + bob, 0, 0.54, 0.54, 1, overcharged ? 0xfff5c2 : 0xffffff);
      } else {
        entityG
          .poly([...sp(12, 0), ...sp(4, -17), ...sp(-10, -14), ...sp(-13, 0), ...sp(-10, 14), ...sp(4, 17)])
          .fill({ color: 0x1e1b4b, alpha: 0.97 })
          .stroke({ color: 0xc4b5fd, width: 2.4 });
      }
      // Twin floating stone-and-gold gauntlets punching forward!
      for (const side of [-1, 1]) {
        const [fx, fy] = sp(14 + punch, side * 16);
        entityG
          .circle(fx, fy, 6.4)
          .fill({ color: 0xd9a441, alpha: 0.98 })
          .stroke({ color: 0x16111d, width: 2 });
      }
      if (sm.hp !== undefined && sm.maxHp && sm.hp < sm.maxHp) {
        const bw = 30;
        const pct = Math.max(0, sm.hp / sm.maxHp);
        entityG.rect(sm.x - bw / 2, sm.y - 25, bw, 4).fill({ color: 0x120d18, alpha: 0.9 });
        entityG.rect(sm.x - bw / 2, sm.y - 25, bw * pct, 3.2).fill({ color: 0x818cf8, alpha: 0.96 });
      }
      drawStarFlare(fxG, sm.x, sm.y + bob, 11, 0xfde047, 0.95, time * 2);
    } else if (sm.kind === 'gatling') {
      // Clockwork Gatling Multi-Barrel Repeater Turret
      addGlow(sm.x, sm.y, 28, 0xfbbf24, 0.38);
      entityG.ellipse(sm.x, sm.y + 10, 14, 6.5).fill({ color: 0x0b0812, alpha: 0.48 });
      if (atlas && drawSprite) {
        drawSprite(atlas.summons.gatling, sm.x - c * (sm.recoil * 3), sm.y - s * (sm.recoil * 3), sm.aimAngle, 0.44, 0.44, 1, overcharged ? 0xfff5c2 : 0xffffff);
      }
      if (sm.recoil > 0.25) {
        drawStarFlare(fxG, ...sp(16, 0), 8, 0xfef08a, sm.recoil, time * 14);
      }
    } else if (sm.kind === 'tesla') {
      // Floating Obsidian Arcane Tesla Pylon Obelisk
      const bob = Math.sin(time * 5 + sm.id) * 2.5;
      addGlow(sm.x, sm.y + bob, 36, 0xa78bfa, 0.48);
      entityG.ellipse(sm.x, sm.y + 14, 13, 6).fill({ color: 0x0b0812, alpha: 0.46 });
      if (atlas && drawSprite) {
        drawSprite(atlas.summons.tesla, sm.x, sm.y + bob, 0, 0.48, 0.48, 1, overcharged ? 0xfff5c2 : 0xffffff);
      }
      drawStarFlare(fxG, sm.x, sm.y - 12 + bob, 9, 0xe879f9, 0.9, time * 5);
    } else if (sm.kind === 'brazier') {
      // Rotating Hellfire Brazier Furnace + live sweeping dark-emerald flame cones!
      const brLv = Math.max(1, state.skills.noctis_brazier);
      const dualCone = Boolean(sm.evolved) || brLv >= 3;
      const reach = (sm.evolved ? 160 : 95 + (brLv - 1) * 12) * (1 + state.skills.titanReach * 0.16);
      const cones = dualCone ? [sm.aimAngle, sm.aimAngle + Math.PI] : [sm.aimAngle];
      for (const coneAng of cones) {
        const halfArc = Math.PI * 0.25;
        const pts: number[] = [sm.x, sm.y];
        for (let step = 0; step <= 6; step++) {
          const a = coneAng - halfArc + (step / 6) * (halfArc * 2);
          const flicker = reach * (0.88 + Math.sin(time * 18 + step + sm.id) * 0.12);
          pts.push(sm.x + Math.cos(a) * flicker, sm.y + Math.sin(a) * flicker);
        }
        fxG.poly(pts).fill({ color: 0x10b981, alpha: 0.24 });
        fxG.poly(pts).stroke({ color: 0x34d399, width: 2.0, alpha: 0.62 });
      }
      addGlow(sm.x, sm.y, 34, 0x34d399, 0.44);
      entityG.ellipse(sm.x, sm.y + 10, 15, 7).fill({ color: 0x0b0812, alpha: 0.48 });
      if (atlas && drawSprite) {
        drawSprite(atlas.summons.brazier, sm.x, sm.y, sm.aimAngle, 0.46, 0.46, 1, overcharged ? 0xfff5c2 : 0xffffff);
      }
    } else if (sm.kind === 'gravityTurret') {
      // Hovering Gravity-Well Sentinel orb + dark gravitational field ring!
      const grLv = Math.max(1, state.skills.noctis_gravity);
      const pullR = (sm.evolved ? 185 : 138 + grLv * 8) * (1 + state.skills.titanReach * 0.16);
      const bob = Math.sin(time * 4 + sm.id) * 3;
      addGlow(sm.x, sm.y + bob, pullR * 0.75, 0x818cf8, 0.24);
      entityG
        .circle(sm.x, sm.y, pullR)
        .fill({ color: 0x1e1b4b, alpha: 0.12 })
        .stroke({ color: 0x818cf8, width: 1.8, alpha: 0.45 });
      if (atlas && drawSprite) {
        drawSprite(atlas.summons.gravityTurret, sm.x, sm.y + bob, time * 1.8, 0.48, 0.48, 1, overcharged ? 0xfff5c2 : 0xffffff);
      }
    } else if (sm.kind === 'emberMite') {
      // Hyper-fast Clockwork Volatile Ember-Mite spider-golem!
      addGlow(sm.x, sm.y, 20, 0xf97316, 0.46);
      if (atlas && drawSprite) {
        drawSprite(atlas.summons.emberMite, sm.x, sm.y, sm.aimAngle, 0.36, 0.36, 1, 0xffffff);
      } else {
        entityG.circle(sm.x, sm.y, 7).fill({ color: 0xf97316, alpha: 0.96 });
      }
    } else if (sm.kind === 'crystalGolem') {
      // Floating Soul-Crystal Golem helper & gem harvester!
      const bob = Math.sin(time * 5 + sm.id) * 3.5;
      addGlow(sm.x, sm.y + bob, 30, 0x38bdf8, 0.48);
      if (atlas && drawSprite) {
        drawSprite(atlas.summons.crystalGolem, sm.x, sm.y + bob, 0, 0.42, 0.42, 1, 0xffffff);
      }
      drawStarFlare(fxG, sm.x, sm.y + bob, 8, 0xbae6fd, 0.85, time * 4);
    } else if (sm.kind === 'mineLayer') {
      // Hovering Proximity Mine-Layer drum launcher trailing Noctis!
      addGlow(sm.x, sm.y, 24, 0xfb7185, 0.36);
      if (atlas && drawSprite) {
        drawSprite(atlas.summons.mineLayer, sm.x, sm.y, sm.aimAngle, 0.4, 0.4, 1, 0xffffff);
      }
    } else if (sm.kind === 'shadowMine') {
      // Armed Shadow-Mine blinking crimson detonator eye!
      const blink = 0.5 + 0.5 * Math.sin(time * 12 + sm.id);
      addGlow(sm.x, sm.y, 22, 0xfb7185, 0.25 + blink * 0.3);
      if (atlas && drawSprite) {
        drawSprite(atlas.summons.shadowMine, sm.x, sm.y, time * 0.5, 0.36, 0.36, 1, 0xffffff);
      }
      fxG.circle(sm.x, sm.y, 3.2).fill({ color: blink > 0.5 ? 0xffffff : 0xfb7185, alpha: 0.95 });
    } else if (sm.kind === 'fireWisp') {
      // Aurelia Volatile Fire-Wisp sentient swirling fireball!
      const col = sm.blueFire ? 0x38bdf8 : 0xfde047;
      addGlow(sm.x, sm.y, 26, col, 0.55);
      if (atlas && drawSprite) {
        drawSprite(atlas.summons.fireWisp, sm.x, sm.y, time * 5 + sm.id, 0.38, 0.38, 1, sm.blueFire ? 0x7dd3fc : 0xffffff);
      } else {
        entityG.circle(sm.x, sm.y, 8).fill({ color: col, alpha: 0.96 });
      }
      drawStarFlare(fxG, sm.x, sm.y, 9, col, 0.9, time * 7);
    } else if (sm.kind === 'hydra') {
      // Aurelia Cinder Hydra multi-headed fire elemental!
      const bob = Math.sin(time * 7 + sm.id) * 2.2;
      addGlow(sm.x, sm.y, 40, 0xf97316, 0.52);
      entityG.ellipse(sm.x, sm.y + 13, 18, 8).fill({ color: 0x0b0812, alpha: 0.5 });
      if (atlas && drawSprite) {
        drawSprite(atlas.summons.hydra, sm.x, sm.y + bob, 0, 0.54, 0.54, 1, 0xffffff);
      }
      drawStarFlare(fxG, sm.x, sm.y - 10 + bob, 11, 0xfde047, 0.85, time * 4);
    } else if (sm.kind === 'prism') {
      // Volt's Spinning Crystal Laser Prism Turret projecting live 360° cyan beams!
      const beams = sm.evolved ? 4 : 2;
      const len = (sm.evolved ? 190 : 145) * (1 + state.skills.titanReach * 0.16);
      addGlow(sm.x, sm.y, 38, 0x22d3ee, 0.52);
      entityG.ellipse(sm.x, sm.y + 11, 15, 7).fill({ color: 0x0b0812, alpha: 0.46 });
      for (let b = 0; b < beams; b++) {
        const a = sm.aimAngle + (Math.PI * 2 * b) / beams;
        const ex = sm.x + Math.cos(a) * len;
        const ey = sm.y + Math.sin(a) * len;
        fxG.moveTo(sm.x, sm.y).lineTo(ex, ey).stroke({ color: 0x22d3ee, width: 11, alpha: 0.3, cap: 'round' });
        fxG.moveTo(sm.x, sm.y).lineTo(ex, ey).stroke({ color: 0xffffff, width: 2.8, alpha: 0.95, cap: 'round' });
        fxG.circle(ex, ey, 4).fill({ color: 0x67e8f9, alpha: 0.9 });
      }
      if (atlas && drawSprite) {
        drawSprite(atlas.summons.prism, sm.x, sm.y, sm.aimAngle * 0.5, 0.46, 0.46, 1, 0xffffff);
      } else {
        entityG
          .poly([sm.x, sm.y - 13, sm.x + 11, sm.y, sm.x, sm.y + 13, sm.x - 11, sm.y])
          .fill({ color: 0x0f172a, alpha: 0.96 })
          .stroke({ color: 0x67e8f9, width: 2.4 });
      }
      drawStarFlare(fxG, sm.x, sm.y, 13, 0x22d3ee, 0.95, sm.aimAngle);
    } else if (sm.kind === 'arcMine') {
      // Riveted Brass Voltaic Proximity Mine
      const blink = 0.5 + 0.5 * Math.sin(time * 14 + sm.id);
      addGlow(sm.x, sm.y, 26, 0xe879f9, 0.3 + blink * 0.35);
      entityG.ellipse(sm.x, sm.y + 8, 12, 5.5).fill({ color: 0x0b0812, alpha: 0.46 });
      if (atlas && drawSprite) {
        drawSprite(atlas.summons.arcMine, sm.x, sm.y, time * 0.6, 0.44, 0.44, 1, 0xffffff);
      }
      fxG.circle(sm.x, sm.y, 4.5).fill({ color: blink > 0.5 ? 0xffffff : 0x22d3ee, alpha: 0.95 });
      entityG.circle(sm.x, sm.y, 36).stroke({ color: 0xe879f9, width: 1.1, alpha: 0.22 + blink * 0.2 });
    } else if (sm.kind === 'sigil') {
      // Aurelia's Painted Calligraphic Arcane Floor Trap Seal!
      const armed = sm.life < sm.maxLife - 0.55;
      const col = armed ? 0xfde047 : 0xf97316;
      addGlow(sm.x, sm.y, sm.r * 1.15, col, armed ? 0.38 : 0.2);
      if (atlas && drawSprite) {
        const sScale = (sm.r / 42) * 0.72;
        drawSprite(atlas.summons.sigil, sm.x, sm.y, time * (armed ? 1.4 : 0.45), sScale, sScale, armed ? 0.95 : 0.55, 0xffffff);
      }
      entityG
        .circle(sm.x, sm.y, sm.r * 0.72)
        .fill({ color: col, alpha: armed ? 0.14 : 0.06 })
        .stroke({ color: col, width: armed ? 2.4 : 1.5, alpha: armed ? 0.9 : 0.5 });
    } else if (sm.kind === 'banner') {
      // Sylva's Planted Paladin War-Banner Standard + Healing Aura Ring!
      const rad = sm.r * (1 + state.skills.titanReach * 0.16);
      addGlow(sm.x, sm.y, rad * 0.85, 0x34d399, 0.26);
      entityG
        .circle(sm.x, sm.y, rad)
        .fill({ color: 0x10b981, alpha: 0.1 })
        .stroke({ color: 0x34d399, width: 2, alpha: 0.6 });
      if (atlas && drawSprite) {
        drawSprite(atlas.summons.banner, sm.x, sm.y - 8, Math.sin(time * 5 + sm.id) * 0.06, 0.58, 0.58, 1, 0xffffff);
      } else {
        entityG.moveTo(sm.x, sm.y + 8).lineTo(sm.x, sm.y - 28).stroke({ color: 0xfde68a, width: 3, cap: 'round' });
      }
      fxG.circle(sm.x, sm.y - 31, 3.8).fill({ color: 0xfde047, alpha: 0.95 });
    }
  }

  // Volt Electromancer Live Systems: Prism Tripwires, Orbital Laser-Lens Array, Faraday Shield, Kinetic 100% & Overdrive!
  if (state.spiritId === 'volt') {
    const px = state.player.x;
    const py = state.player.y;
    const aoe = 1 + state.skills.titanReach * 0.16;
    const overdriveW = state.overdriveSec > 0 ? 1.8 : 1.0;

    // Refraction Prism Node 340px Laser Tripwires
    for (const link of state.conduitLinks) {
      if (link.kind === 'prismTripwire') {
        fxG
          .moveTo(link.x1, link.y1)
          .lineTo(link.x2, link.y2)
          .stroke({ color: 0x67e8f9, width: 5 * overdriveW, alpha: 0.36, cap: 'round' });
        fxG
          .moveTo(link.x1, link.y1)
          .lineTo(link.x2, link.y2)
          .stroke({ color: 0xffffff, width: 1.8 * overdriveW, alpha: 0.92, cap: 'round' });
      }
    }

    // Orbital Laser-Lens Array (2->5 triangular lenses + sweeping 60° outward beams + Lv.3+ laser star cross-beams!)
    const lensLv = state.skills.volt_lenses;
    if (lensLv > 0) {
      const evolved = state.evolvedSkills.includes('volt_lenses');
      const count = evolved ? 6 : Math.min(5, 1 + lensLv);
      const orbitR = 148 * aoe;
      const beamLen = 185 * aoe;
      const sweeping = state.voltLensSweepSec > 0;
      const sweepOff = (0.4 - state.voltLensSweepSec) * 1.3;
      const pts: Array<{ x: number; y: number; a: number }> = [];
      for (let k = 0; k < count; k++) {
        const a = state.voltLensAngle + (Math.PI * 2 * k) / count;
        const lx = px + Math.cos(a) * orbitR;
        const ly = py + Math.sin(a) * orbitR;
        pts.push({ x: lx, y: ly, a });
        addGlow(lx, ly, 20, 0x2dd4bf, 0.45);
        // Hovering triangular crystalline lens!
        const c = Math.cos(a);
        const s = Math.sin(a);
        entityG
          .poly([
            lx + c * 11, ly + s * 11,
            lx - c * 7 - s * 8, ly - s * 7 + c * 8,
            lx - c * 7 + s * 8, ly - s * 7 - c * 8,
          ])
          .fill({ color: 0x0f172a, alpha: 0.94 })
          .stroke({ color: 0x2dd4bf, width: 2.2 });
        if (sweeping) {
          const ba = a + sweepOff;
          const ex = lx + Math.cos(ba) * beamLen;
          const ey = ly + Math.sin(ba) * beamLen;
          fxG.moveTo(lx, ly).lineTo(ex, ey).stroke({ color: 0x2dd4bf, width: 7 * overdriveW, alpha: 0.45, cap: 'round' });
          fxG.moveTo(lx, ly).lineTo(ex, ey).stroke({ color: 0xffffff, width: 2.2 * overdriveW, alpha: 0.95, cap: 'round' });
        }
      }
      if (sweeping && (lensLv >= 3 || evolved) && pts.length >= 3) {
        const step = pts.length >= 5 ? 2 : 1;
        for (let k = 0; k < pts.length; k++) {
          const p1 = pts[k];
          const p2 = pts[(k + step) % pts.length];
          fxG.moveTo(p1.x, p1.y).lineTo(p2.x, p2.y).stroke({ color: 0x67e8f9, width: 4.2 * overdriveW, alpha: 0.55 });
          fxG.moveTo(p1.x, p1.y).lineTo(p2.x, p2.y).stroke({ color: 0xffffff, width: 1.6 * overdriveW, alpha: 0.92 });
        }
      }
    }

    // Faraday Cage Shield crackling hexagonal EMP barrier
    if (state.faradayReady) {
      const fr = 29 + Math.sin(time * 9) * 1.8;
      const pts: number[] = [];
      for (let v = 0; v < 6; v++) {
        const a = time * 1.2 + (Math.PI * 2 * v) / 6;
        pts.push(px + Math.cos(a) * fr, py + Math.sin(a) * fr);
      }
      fxG.poly(pts).fill({ color: 0x22d3ee, alpha: 0.08 }).stroke({ color: 0x67e8f9, width: 2.2, alpha: 0.82 });
    }

    // Kinetic Suit Capacitor 100% charged ring
    if (state.kineticCharge >= 99) {
      fxG.circle(px, py, 24 + Math.sin(time * 20) * 2.5).stroke({ color: 0xfde047, width: 2.4, alpha: 0.88 });
    }

    // Overclock Capacitor active Overdrive electric halo!
    if (state.overdriveSec > 0) {
      const or = 38 + Math.sin(time * 18) * 3.5;
      addGlow(px, py, or * 2.0, 0xfde047, 0.58);
      fxG.circle(px, py, or).stroke({ color: 0xfde047, width: 3.0, alpha: 0.85 });
      drawStarFlare(fxG, px, py, 24, 0x22d3ee, 0.85, time * 7);
    }
  }

  // Noctis Shadow-Engineer Live Networks: Architect Overclock Aura (220px), Arcane Shield, Conduit Tethers & Tesla Fences!
  if (state.spiritId === 'noctis') {
    const px = state.player.x;
    const py = state.player.y;
    const anyAuraBoosted = state.summons.some((s) => s.overclockedAura);
    if (anyAuraBoosted) {
      fxG.circle(px, py, 220).stroke({ color: 0xc4b5fd, width: 1.4, alpha: 0.2 });
    }
    if (state.arcaneShield > 1) {
      const shFrac = Math.min(1, state.arcaneShield / Math.max(1, state.player.maxHp * 0.5));
      const sr = 27 + Math.sin(time * 7) * 1.8;
      addGlow(px, py, sr * 1.4, 0xa855f7, 0.24 + shFrac * 0.24);
      fxG
        .circle(px, py, sr)
        .fill({ color: 0x9333ea, alpha: 0.1 + shFrac * 0.1 })
        .stroke({ color: 0xd8b4fe, width: 2.3, alpha: 0.72 + shFrac * 0.22 });
    }
    for (const link of state.conduitLinks) {
      if (link.kind === 'teslaFence') {
        drawJaggedLightning(fxG, link.x1, link.y1, link.x2, link.y2, 0xa78bfa, 2.6, 0.92, 6, 10, false);
      } else {
        fxG
          .moveTo(link.x1, link.y1)
          .lineTo(link.x2, link.y2)
          .stroke({ color: 0x9333ea, width: 6, alpha: 0.28, cap: 'round' });
        fxG
          .moveTo(link.x1, link.y1)
          .lineTo(link.x2, link.y2)
          .stroke({ color: 0xe879f9, width: 2.1, alpha: 0.85, cap: 'round' });
      }
    }
  }

  // Aurelia Pyromancer Live Auras: Solar Corona, 100% Heat Thermal Overload, Phoenix Rebirth Wings & Inferno Nova Rings!
  if (state.spiritId === 'aurelia') {
    const px = state.player.x;
    const py = state.player.y;
    const aoe = (1 + state.skills.titanReach * 0.16) * (1 + (state.heatGauge / 100) * 0.4);
    if (state.skills.aurelia_phoenix > 0) {
      const phEvo = state.evolvedSkills.includes('aurelia_phoenix');
      const coronaR = (phEvo ? 175 : 105 + state.skills.aurelia_phoenix * 14) * aoe;
      fxG
        .circle(px, py, coronaR)
        .fill({ color: 0xf97316, alpha: 0.06 })
        .stroke({ color: 0xfde047, width: 2.0, alpha: 0.36 + Math.sin(time * 6) * 0.12 });
    }
    if (state.heatGauge >= 99) {
      const hr = 32 + Math.sin(time * 16) * 3.5;
      addGlow(px, py, hr * 1.9, 0xf97316, 0.55);
      fxG.circle(px, py, hr).stroke({ color: 0xfef08a, width: 2.6, alpha: 0.85 });
    }
    if (state.phoenixFormSec > 0) {
      const pr = 44 + Math.sin(time * 20) * 5;
      addGlow(px, py, pr * 2.2, 0xfde047, 0.72);
      fxG.circle(px, py, pr).stroke({ color: 0xfde047, width: 3.4, alpha: 0.92 });
      drawStarFlare(fxG, px, py, 28, 0xf97316, 0.9, time * 5);
    }
  }

  // Mizu Cryomancer Live Auras: Winter's Embrace Aura, Cryo-Crystal Orbitals, Absolute Zero Stasis Tomb & Haste!
  if (state.spiritId === 'mizu') {
    const px = state.player.x;
    const py = state.player.y;
    const aoe = 1 + state.skills.titanReach * 0.16;

    const embLv = state.skills.mizu_embrace;
    if (embLv > 0) {
      const evolved = state.evolvedSkills.includes('mizu_embrace');
      const embR = (evolved ? 360 : Math.min(320, 180 + (embLv - 1) * 35)) * aoe;
      fxG
        .circle(px, py, embR)
        .fill({ color: 0x38bdf8, alpha: 0.045 })
        .stroke({ color: 0x67e8f9, width: 2.0, alpha: 0.34 + Math.sin(time * 5) * 0.1 });
      for (let f = 0; f < 6; f++) {
        const fa = time * 0.7 + (Math.PI * 2 * f) / 6;
        const fx = px + Math.cos(fa) * embR * 0.92;
        const fy = py + Math.sin(fa) * embR * 0.92;
        fxG.poly([fx, fy - 4, fx + 3, fy, fx, fy + 4, fx - 3, fy]).fill({ color: 0xe0f2fe, alpha: 0.65 });
      }
    }

    const orbPLv = state.skills.mizu_orbitals;
    if (orbPLv > 0) {
      const evolved = state.evolvedSkills.includes('mizu_orbitals');
      const count = evolved ? 7 : Math.min(6, 2 + orbPLv);
      const orbitR = (evolved ? 94 : 74 + orbPLv * 4) * aoe;
      for (let k = 0; k < count; k++) {
        const a = state.orbitAngle + (Math.PI * 2 * k) / count;
        const ox = px + Math.cos(a) * orbitR;
        const oy = py + Math.sin(a) * orbitR;
        addGlow(ox, oy, 22, 0x67e8f9, 0.42);
        const spin = time * 4 + k;
        const pts: number[] = [];
        for (let v = 0; v < 6; v++) {
          const va = spin + (Math.PI * 2 * v) / 6;
          const vr = v % 2 === 0 ? 11.5 : 7.5;
          pts.push(ox + Math.cos(va) * vr, oy + Math.sin(va) * vr);
        }
        entityG
          .poly(pts)
          .fill({ color: 0x0ea5e9, alpha: 0.84 })
          .stroke({ color: 0xe0f2fe, width: 2.0, alpha: 0.96 });
        fxG.circle(ox, oy, 3.2).fill({ color: 0xffffff, alpha: 0.95 });
      }
    }

    if (state.stasisHasteSec > 0) {
      fxG.circle(px, py, 28 + Math.sin(time * 16) * 3).stroke({ color: 0x67e8f9, width: 2.4, alpha: 0.78 });
    }

    if (state.stasisSec > 0) {
      // Absolute Zero Stasis: unbreakable translucent hexagonal ice crystal tomb!
      const tr = 34 + Math.sin(time * 14) * 2;
      addGlow(px, py, tr * 2.1, 0x67e8f9, 0.72);
      fxG
        .poly([
          px, py - tr * 1.25,
          px + tr * 0.95, py - tr * 0.4,
          px + tr * 0.85, py + tr * 0.85,
          px, py + tr * 1.15,
          px - tr * 0.85, py + tr * 0.85,
          px - tr * 0.95, py - tr * 0.4,
        ])
        .fill({ color: 0x67e8f9, alpha: 0.36 })
        .stroke({ color: 0xffffff, width: 3.2, alpha: 0.98 });
      drawStarFlare(fxG, px, py, 22, 0xe0f2fe, 0.95, time * 4);
    }
  }

  for (const nr of state.novaRings) {
    fxG.circle(nr.x, nr.y, nr.r).stroke({ color: nr.color, width: 9 * nr.alpha + 2, alpha: nr.alpha * 0.85 });
    fxG.circle(nr.x, nr.y, Math.max(4, nr.r - 4)).stroke({ color: 0xffffff, width: 2.4, alpha: nr.alpha });
  }
}

/**
 * 3. High-Impact Styled Projectiles with Motion Trails, Crescent Smears,
 * Orbiting Plasma Rings, and Distinct Hazard Silhouette for Enemy Orbs.
 */
export function drawAbilityProjectiles(
  entityG: Graphics,
  fxG: Graphics,
  state: RunState,
  time: number,
  addGlow: AddGlowFn,
): void {
  for (const p of state.projectiles) {
    const c = Math.cos(p.heading);
    const s = Math.sin(p.heading);
    const sp = (lx: number, ly: number): [number, number] => [p.x + lx * c - ly * s, p.y + lx * s + ly * c];

    if (p.style === 'slash') {
      // Sweeping Crescent Energy Wave with luminous outer wake + razor white edge!
      addGlow(p.x, p.y, p.r * 1.9, p.color, 0.46);
      // Outer glowing crescent arc
      fxG
        .poly([
          ...sp(p.r * 0.95, 0),
          ...sp(p.r * 0.2, -p.r * 0.95),
          ...sp(-p.r * 0.65, -p.r * 1.15),
          ...sp(p.r * 0.15, 0),
          ...sp(-p.r * 0.65, p.r * 1.15),
          ...sp(p.r * 0.2, p.r * 0.95),
        ])
        .fill({ color: p.color, alpha: 0.62 });
      // Razor pure-white leading blade crescent
      entityG
        .poly([
          ...sp(p.r * 0.85, 0),
          ...sp(p.r * 0.18, -p.r * 0.82),
          ...sp(-p.r * 0.3, -p.r * 0.92),
          ...sp(p.r * 0.38, 0),
          ...sp(-p.r * 0.3, p.r * 0.92),
          ...sp(p.r * 0.18, p.r * 0.82),
        ])
        .fill({ color: 0xffffff, alpha: 0.98 });
      // Trailing motion wind streaks
      for (const side of [-0.65, 0, 0.65]) {
        const [t0x, t0y] = sp(-p.r * 0.1, side * p.r);
        const [t1x, t1y] = sp(-p.r * 1.35, side * p.r * 1.15);
        fxG.moveTo(t0x, t0y).lineTo(t1x, t1y).stroke({ color: p.color, width: 2.2, alpha: 0.45, cap: 'round' });
      }
    } else if (p.style === 'feather') {
      // Razor Astral Moon-Feather with silver-violet contrail streak!
      const [tailX, tailY] = sp(-26, 0);
      fxG
        .moveTo(p.x, p.y)
        .lineTo(tailX, tailY)
        .stroke({ color: p.color, width: 4.2, alpha: 0.45, cap: 'round' });
      fxG
        .moveTo(p.x, p.y)
        .lineTo(tailX, tailY)
        .stroke({ color: 0xffffff, width: 1.5, alpha: 0.8, cap: 'round' });
      entityG
        .poly([...sp(15, 0), ...sp(2, -5.2), ...sp(-12, 0), ...sp(2, 5.2)])
        .fill({ color: 0xffffff, alpha: 0.98 })
        .stroke({ color: p.color, width: 1.8 });
    } else if (p.style === 'foxfire' || p.style === 'ember') {
      // Blazing Spirit Comet with sinuous twin flame wake & starburst core!
      const wag = Math.sin(time * 24 + p.id) * 4.5;
      const [m1x, m1y] = sp(-12, wag * 0.5);
      const [t1x, t1y] = sp(-26, -wag);
      addGlow(p.x, p.y, p.r * 3.2, p.color, 0.52);
      fxG
        .moveTo(p.x, p.y)
        .lineTo(m1x, m1y)
        .lineTo(t1x, t1y)
        .stroke({ color: p.color, width: p.r * 1.65, alpha: 0.48, cap: 'round', join: 'round' });
      fxG
        .moveTo(p.x, p.y)
        .lineTo(m1x, m1y)
        .stroke({ color: 0xfef08a, width: p.r * 0.8, alpha: 0.85, cap: 'round' });
      entityG
        .poly([...sp(p.r * 1.45, 0), ...sp(0, -p.r * 0.9), ...sp(-p.r * 1.3, 0), ...sp(0, p.r * 0.9)])
        .fill({ color: 0xffffff, alpha: 0.98 })
        .stroke({ color: p.color, width: 1.6 });
    } else if (p.frozenOrb) {
      // Mizu's Primordial Frozen Orb: gleaming crystalline sphere with orbiting ice blades!
      addGlow(p.x, p.y, p.r * 2.5, 0x38bdf8, 0.56);
      entityG
        .circle(p.x, p.y, p.r * 0.85)
        .fill({ color: 0x0ea5e9, alpha: 0.84 })
        .stroke({ color: 0xe0f2fe, width: 2.6 });
      for (let k = 0; k < 6; k++) {
        const a = p.heading + (Math.PI * 2 * k) / 6;
        const bx = p.x + Math.cos(a) * (p.r + 6);
        const by = p.y + Math.sin(a) * (p.r + 6);
        fxG
          .moveTo(p.x + Math.cos(a) * (p.r * 0.4), p.y + Math.sin(a) * (p.r * 0.4))
          .lineTo(bx, by)
          .stroke({ color: 0xbae6fd, width: 2.4, alpha: 0.92, cap: 'round' });
      }
      drawStarFlare(fxG, p.x, p.y, p.r * 0.9, 0xffffff, 0.95, p.heading);
    } else if (p.style === 'plasma') {
      // Volt's Unstable Ball Lightning with 2 Orbiting Electric Rings & Spark Flares!
      addGlow(p.x, p.y, p.r * 2.8, 0x22d3ee, 0.58);
      const rot1 = time * 5 + p.id;
      fxG.ellipse(p.x, p.y, p.r * 1.35, p.r * 0.55).stroke({ color: 0x38bdf8, width: 2.2, alpha: 0.8 });
      fxG.ellipse(p.x, p.y, p.r * 0.55, p.r * 1.35).stroke({ color: 0xe879f9, width: 2, alpha: 0.78 });
      entityG
        .circle(p.x, p.y, p.r * 0.88)
        .fill({ color: 0xe0f2fe, alpha: 0.88 })
        .stroke({ color: 0x38bdf8, width: 2.6 });
      // 3 Orbiting lightning sparks
      for (let k = 0; k < 3; k++) {
        const a = rot1 + (Math.PI * 2 * k) / 3;
        const sx = p.x + Math.cos(a) * (p.r + 5);
        const sy = p.y + Math.sin(a) * (p.r + 5);
        fxG.circle(sx, sy, 2.5).fill({ color: 0xffffff, alpha: 0.95 });
      }
      drawStarFlare(fxG, p.x, p.y, p.r * 0.95, 0x7dd3fc, 0.9, rot1);
    } else if (p.style === 'bossOrb') {
      // Distinct Hostile Cursed Orb: dark obsidian core + crimson hazard pulse + shadow tail!
      const [tx, ty] = sp(-15, 0);
      addGlow(p.x, p.y, p.r * 2.4, p.color, 0.45);
      fxG.moveTo(p.x, p.y).lineTo(tx, ty).stroke({ color: p.color, width: p.r * 1.1, alpha: 0.42, cap: 'round' });
      entityG
        .circle(p.x, p.y, p.r + 1.5)
        .fill({ color: 0x160a1e, alpha: 0.96 })
        .stroke({ color: p.color, width: 2.4 });
      entityG.circle(p.x, p.y, p.r * 0.45).fill({ color: 0xfef08a, alpha: 0.95 });
    } else if (p.style === 'chakram') {
      // Spinning Boomerang Star-Chakram (Kori / Aurelia)!
      addGlow(p.x, p.y, p.r * 2.2, p.color, 0.56);
      fxG.circle(p.x, p.y, p.r).stroke({ color: p.color, width: 4.5, alpha: 0.65 });
      entityG.circle(p.x, p.y, p.r * 0.88).stroke({ color: 0xffffff, width: 2.2, alpha: 0.95 });
      for (let b = 0; b < 4; b++) {
        const ba = p.heading + (Math.PI * 2 * b) / 4;
        const bx = p.x + Math.cos(ba) * (p.r + 5);
        const by = p.y + Math.sin(ba) * (p.r + 5);
        entityG
          .moveTo(p.x + Math.cos(ba) * (p.r * 0.45), p.y + Math.sin(ba) * (p.r * 0.45))
          .lineTo(bx, by)
          .stroke({ color: p.color, width: 2.6, cap: 'round' });
      }
      drawStarFlare(fxG, p.x, p.y, p.r * 0.75, 0xffffff, 0.85, p.heading);
    } else if (p.style === 'pearl') {
      // Mizu's Ricocheting Celestial Pearl!
      const [tx, ty] = sp(-22, 0);
      addGlow(p.x, p.y, p.r * 2.8, 0x2dd4bf, 0.55);
      fxG.moveTo(p.x, p.y).lineTo(tx, ty).stroke({ color: 0x5eead4, width: p.r * 1.15, alpha: 0.5, cap: 'round' });
      entityG
        .circle(p.x, p.y, p.r)
        .fill({ color: 0xfffbeb, alpha: 0.98 })
        .stroke({ color: p.color, width: 2 });
      fxG.circle(p.x - p.r * 0.25, p.y - p.r * 0.25, p.r * 0.35).fill({ color: 0xffffff, alpha: 0.95 });
    } else if (p.style === 'butterfly') {
      // Sylva's Fluttering Glowing Blossom Butterfly!
      const flap = 0.55 + 0.45 * Math.abs(Math.sin(time * 24 + p.id));
      addGlow(p.x, p.y, 20, p.color, 0.48);
      for (const side of [-1, 1]) {
        const [wx, wy] = sp(-1, side * p.r * 1.05 * flap);
        entityG.ellipse(wx, wy, p.r * 0.95, p.r * 0.65 * flap).fill({ color: p.color, alpha: 0.92 });
      }
      entityG.circle(p.x, p.y, 2.2).fill({ color: 0xfde047, alpha: 1 });
    } else if (p.style === 'needle') {
      // Mizu's Silver Monsoon Rain Needle!
      const [tx, ty] = sp(-20, 0);
      fxG.moveTo(p.x, p.y).lineTo(tx, ty).stroke({ color: p.color, width: 2.6, alpha: 0.75, cap: 'round' });
      entityG.moveTo(...sp(8, 0)).lineTo(...sp(-10, 0)).stroke({ color: 0xffffff, width: 1.8, cap: 'round' });
    } else if (p.style === 'bolt') {
      // Noctis's Heavy Armored Astral Ballista Siege Bolt!
      const [tx, ty] = sp(-30, 0);
      addGlow(p.x, p.y, 20, p.color, 0.45);
      fxG.moveTo(p.x, p.y).lineTo(tx, ty).stroke({ color: p.color, width: 4.5, alpha: 0.5, cap: 'round' });
      entityG
        .moveTo(...sp(-14, 0))
        .lineTo(...sp(14, 0))
        .stroke({ color: 0xfde68a, width: 3, cap: 'round' });
      // Sharp armored arrowhead + twin fletching feathers
      entityG.poly([...sp(19, 0), ...sp(9, -5), ...sp(11, 0), ...sp(9, 5)]).fill({ color: 0xffffff, alpha: 0.98 });
      entityG.moveTo(...sp(-12, 0)).lineTo(...sp(-17, -4.5)).stroke({ color: p.color, width: 1.8 });
      entityG.moveTo(...sp(-12, 0)).lineTo(...sp(-17, 4.5)).stroke({ color: p.color, width: 1.8 });
    } else if (p.style === 'icicle') {
      // Mizu's Sculpted Hexagonal Glacial Ice Spear!
      const [tx, ty] = sp(-28, 0);
      addGlow(p.x, p.y, p.r * 2.8, 0x67e8f9, 0.55);
      fxG.moveTo(p.x, p.y).lineTo(tx, ty).stroke({ color: 0x67e8f9, width: p.r * 1.1, alpha: 0.45, cap: 'round' });
      entityG
        .poly([...sp(p.r * 2.5, 0), ...sp(p.r * 0.4, -p.r * 0.85), ...sp(-p.r * 1.8, 0), ...sp(p.r * 0.4, p.r * 0.85)])
        .fill({ color: 0xe0f2fe, alpha: 0.94 })
        .stroke({ color: 0x38bdf8, width: 2 });
      fxG.moveTo(...sp(p.r * 2.1, 0)).lineTo(...sp(-p.r, 0)).stroke({ color: 0xffffff, width: 1.6, alpha: 0.95 });
    } else if (p.style === 'fireball' || p.style === 'mortarShell') {
      // Aurelia's Blazing Pyroblast Magma Orb / Noctis's Parabolic Celestial Mortar Shell!
      if (p.style === 'mortarShell') {
        // Real ground shadow beneath the lobbed mortar shell for 3D aerial arc readability!
        entityG.ellipse(p.x, p.y + 18, p.r * 1.1, p.r * 0.48).fill({ color: 0x0b0812, alpha: 0.45 });
      }
      const [tx, ty] = sp(-28, 0);
      addGlow(p.x, p.y, p.r * 3.4, p.color, 0.65);
      fxG.moveTo(p.x, p.y).lineTo(tx, ty).stroke({ color: p.color, width: p.r * 1.9, alpha: 0.5, cap: 'round' });
      fxG.circle(p.x, p.y, p.r * 1.35).fill({ color: p.color, alpha: 0.55 });
      entityG
        .circle(p.x, p.y, p.r)
        .fill({ color: 0xfef08a, alpha: 0.98 })
        .stroke({ color: p.color, width: 2.5 });
      drawStarFlare(fxG, p.x, p.y, p.r * 1.1, 0xffffff, 0.85, time * 8 + p.id);
    } else if (p.style === 'kunai') {
      // Kori's Razor Assassin Spirit Kunai with ring pommel!
      const [tx, ty] = sp(-22, 0);
      fxG.moveTo(p.x, p.y).lineTo(tx, ty).stroke({ color: p.color, width: 3.5, alpha: 0.55, cap: 'round' });
      entityG
        .poly([...sp(15, 0), ...sp(2, -4.2), ...sp(-7, 0), ...sp(2, 4.2)])
        .fill({ color: 0xffffff, alpha: 0.98 })
        .stroke({ color: p.color, width: 1.6 });
      entityG.circle(...sp(-10, 0), 2.5).stroke({ color: p.color, width: 1.4 });
    } else {
      const [tx, ty] = sp(-16, 0);
      fxG.moveTo(p.x, p.y).lineTo(tx, ty).stroke({ color: p.color, width: p.r * 1.4, alpha: 0.4, cap: 'round' });
      fxG.circle(p.x, p.y, p.r * 2.1).fill({ color: p.color, alpha: 0.32 });
      entityG.circle(p.x, p.y, p.r).fill({ color: 0xffffff, alpha: 0.95 });
    }
  }
}

/**
 * 4. Dramatic Additive Ability FX: Kori's 9-Tail Harmonic Aurora Beams,
 * Heaven-Piercing Sky-Bolts / Sunflare Pillars, and Multi-Segment Crackling Lightning Arcs.
 */
export function drawAdditiveAbilityFx(
  fxG: Graphics,
  state: RunState,
  time: number,
  addGlow: AddGlowFn,
): void {
  // Kori's Ultimate: 9 Spinning Harmonic Aurora Laser Beams + Central Muzzle Star!
  if (state.beams.length > 0) {
    drawStarFlare(fxG, state.player.x, state.player.y, 44, 0xfde047, 0.95, time * 5);
    for (const beam of state.beams) {
      const cos = Math.cos(beam.angle);
      const sin = Math.sin(beam.angle);
      const bx2 = state.player.x + cos * beam.length;
      const by2 = state.player.y + sin * beam.length;

      // Outer atmospheric bloom shaft
      fxG
        .moveTo(state.player.x, state.player.y)
        .lineTo(bx2, by2)
        .stroke({ color: beam.color, width: 20, alpha: 0.28, cap: 'round' });
      // Braided harmonic energy wave spiraling around the beam!
      const nx = -sin;
      const ny = cos;
      for (let s = 0; s <= 12; s++) {
        const frac = s / 12;
        const amp = Math.sin(frac * Math.PI * 5 - time * 26) * 7.5;
        const wx = state.player.x + cos * beam.length * frac + nx * amp;
        const wy = state.player.y + sin * beam.length * frac + ny * amp;
        if (s === 0) fxG.moveTo(wx, wy);
        else fxG.lineTo(wx, wy);
      }
      fxG.stroke({ color: 0xfde047, width: 2.2, alpha: 0.68, cap: 'round' });
      // Pure-white blazing laser core
      fxG
        .moveTo(state.player.x, state.player.y)
        .lineTo(bx2, by2)
        .stroke({ color: 0xffffff, width: 4.5, alpha: 0.95, cap: 'round' });
    }
  }

  // Dramatic Heaven-Piercing Sky-Bolts & Sunflare Pillars!
  for (const sb of state.skyBolts) {
    const topY = sb.y - 460;
    const wGlow = 32 * sb.life;
    addGlow(sb.x, sb.y, 74 * sb.life + 16, sb.color, sb.life * 0.72);

    // Wide atmospheric light pillar shaft
    fxG
      .moveTo(sb.x, topY)
      .lineTo(sb.x, sb.y)
      .stroke({ color: sb.color, width: wGlow, alpha: sb.life * 0.28, cap: 'round' });
    // Jagged crackling core bolt down the shaft
    drawJaggedLightning(fxG, sb.x, topY, sb.x, sb.y, sb.color, 3.6 * sb.life + 1.5, sb.life, 6, 16, true);
    // Concentric ground rune impact rings + blinding cross-flare!
    const ringR = 14 + (1 - sb.life) * 58;
    fxG
      .circle(sb.x, sb.y, ringR)
      .stroke({ color: sb.color, width: 3.2 * sb.life, alpha: sb.life * 0.88 });
    fxG
      .circle(sb.x, sb.y, ringR * 0.58)
      .stroke({ color: 0xffffff, width: 2 * sb.life, alpha: sb.life * 0.95 });
    drawStarFlare(fxG, sb.x, sb.y, 34 * sb.life + 8, sb.color, sb.life, time * 4);
  }

  // Multi-Segment Jagged Chain Lightning Arcs with Endpoint Spark Flares!
  for (const arc of state.arcs) {
    const wArc = arc.width ?? 2.4;
    drawJaggedLightning(fxG, arc.x1, arc.y1, arc.x2, arc.y2, arc.color, wArc, arc.life, 5, 13, true);
    drawStarFlare(fxG, arc.x2, arc.y2, 12 * arc.life, arc.color, arc.life, time * 7);
  }

  // ===================== BESPOKE ZERO-REUSE SPELL & HIT VFX =====================
  for (const sfx of state.spellFx) {
    const pct = Math.max(0, Math.min(1, sfx.life / Math.max(0.01, sfx.maxLife)));
    const prog = 1 - pct;

    if (sfx.kind === 'melee_arc') {
      // Bold Calligraphic Sumi-e Brush Crescent Smear + Flying Ink Droplets (Okami/Hades style!)
      const halfSpan = Math.PI * 0.58;
      const steps = 16;
      const outerPts: number[] = [];
      const innerPts: number[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const a = sfx.angle - halfSpan + t * halfSpan * 2;
        const edgeThick = Math.sin(t * Math.PI) * (sfx.r * 0.34);
        outerPts.push(sfx.x + Math.cos(a) * sfx.r, sfx.y + Math.sin(a) * sfx.r);
        innerPts.unshift(
          sfx.x + Math.cos(a) * Math.max(10, sfx.r - edgeThick),
          sfx.y + Math.sin(a) * Math.max(10, sfx.r - edgeThick),
        );
      }
      fxG.poly([...outerPts, ...innerPts]).fill({ color: sfx.color, alpha: pct * 0.68 });
      // Razor ivory-white calligraphy brush leading edge + flicked paint droplets!
      for (let i = 0; i <= steps; i++) {
        const a = sfx.angle - halfSpan + (i / steps) * halfSpan * 2;
        const bx = sfx.x + Math.cos(a) * sfx.r;
        const by = sfx.y + Math.sin(a) * sfx.r;
        if (i === 0) fxG.moveTo(bx, by);
        else fxG.lineTo(bx, by);
      }
      fxG.stroke({ color: 0xfffdf6, width: 5.2 * pct + 1.2, alpha: pct * 0.98, cap: 'round' });
      for (let d = 0; d < 5; d++) {
        const da = sfx.angle - halfSpan * 0.8 + (d / 4) * halfSpan * 1.6;
        const dr = sfx.r + 6 + prog * 18 + (d % 2) * 8;
        fxG.circle(sfx.x + Math.cos(da) * dr, sfx.y + Math.sin(da) * dr, 3.2 * pct).fill({
          color: d % 2 === 0 ? 0xfffdf6 : sfx.color,
          alpha: pct * 0.9,
        });
      }
    } else if (sfx.kind === 'x_slash') {
      // Crisp Anime Diagonal X-Cut right across the struck enemy!
      const len = sfx.r * (0.75 + prog * 0.5);
      for (const delta of [-0.68, 0.68]) {
        const a = sfx.angle + delta;
        const dx = Math.cos(a) * len;
        const dy = Math.sin(a) * len;
        fxG
          .moveTo(sfx.x - dx, sfx.y - dy)
          .lineTo(sfx.x + dx, sfx.y + dy)
          .stroke({ color: sfx.color, width: 7 * pct, alpha: pct * 0.6, cap: 'round' });
        fxG
          .moveTo(sfx.x - dx, sfx.y - dy)
          .lineTo(sfx.x + dx, sfx.y + dy)
          .stroke({ color: 0xffffff, width: 2.6 * pct, alpha: pct, cap: 'round' });
      }
    } else if (sfx.kind === 'earth_crater') {
      // Warden Warrior / Golem Cracked Seismic Ground Crater with 8 Jagged Tectonic Fissures!
      addGlow(sfx.x, sfx.y, sfx.r * 1.1, sfx.color, pct * 0.45);
      const expandR = sfx.r * (0.5 + prog * 0.55);
      fxG.circle(sfx.x, sfx.y, expandR).stroke({ color: sfx.color, width: 4 * pct, alpha: pct * 0.9 });
      for (let crack = 0; crack < 8; crack++) {
        const a = sfx.angle + (Math.PI * 2 * crack) / 8;
        const midR = sfx.r * 0.52;
        const bend = (crack % 2 === 0 ? 1 : -1) * 0.16;
        fxG
          .moveTo(sfx.x, sfx.y)
          .lineTo(sfx.x + Math.cos(a + bend) * midR, sfx.y + Math.sin(a + bend) * midR)
          .lineTo(sfx.x + Math.cos(a) * sfx.r * 0.95, sfx.y + Math.sin(a) * sfx.r * 0.95)
          .stroke({ color: sfx.color, width: 3 * pct, alpha: pct * 0.88, cap: 'round' });
        // Flying jagged rock shard triangles!
        const shardDist = sfx.r * (0.35 + prog * 0.72);
        const sx = sfx.x + Math.cos(a) * shardDist;
        const sy = sfx.y + Math.sin(a) * shardDist;
        fxG
          .poly([sx, sy - 5 * pct, sx + 4 * pct, sy + 3 * pct, sx - 4 * pct, sy + 3 * pct])
          .fill({ color: 0xfde68a, alpha: pct * 0.9 });
      }
    } else if (sfx.kind === 'ice_shatter') {
      // Mizu Cryomancer Hexagonal Frost Crystal Starburst + Flying Ice Triangles!
      addGlow(sfx.x, sfx.y, sfx.r * 1.15, 0x67e8f9, pct * 0.5);
      const hr = sfx.r * (0.4 + prog * 0.65);
      const pts: number[] = [];
      for (let k = 0; k < 6; k++) {
        const a = sfx.angle + (Math.PI * 2 * k) / 6;
        pts.push(sfx.x + Math.cos(a) * hr, sfx.y + Math.sin(a) * hr);
        // Flying sharp frost crystal shards
        const sx = sfx.x + Math.cos(a) * (hr * 1.15);
        const sy = sfx.y + Math.sin(a) * (hr * 1.15);
        fxG
          .poly([
            sx + Math.cos(a) * 9 * pct,
            sy + Math.sin(a) * 9 * pct,
            sx - Math.sin(a) * 4 * pct,
            sy + Math.cos(a) * 4 * pct,
            sx + Math.sin(a) * 4 * pct,
            sy - Math.cos(a) * 4 * pct,
          ])
          .fill({ color: 0xe0f2fe, alpha: pct * 0.95 });
      }
      fxG.poly(pts).fill({ color: 0x67e8f9, alpha: pct * 0.18 }).stroke({ color: 0xffffff, width: 2.5 * pct, alpha: pct * 0.95 });
    } else if (sfx.kind === 'meteor_drop') {
      // Aurelia Archmage Cataclysm Meteor: Arcane Summoning Circle -> Falling Blazing Meteor -> Molten Crater!
      addGlow(sfx.x, sfx.y, sfx.r * 1.35, 0xf97316, pct * 0.62);
      // Glowing runic floor circle
      fxG
        .circle(sfx.x, sfx.y, sfx.r)
        .fill({ color: 0xf97316, alpha: pct * 0.18 })
        .stroke({ color: 0xfbbf24, width: 3 * pct, alpha: pct * 0.92 });
      if (prog < 0.45) {
        // Descending blazing meteor rock crashing from sky!
        const t = prog / 0.45;
        const mx = sfx.x + (1 - t) * 120;
        const my = sfx.y - (1 - t) * 230;
        fxG
          .moveTo(mx + 30, my - 56)
          .lineTo(mx, my)
          .stroke({ color: 0xf97316, width: 16, alpha: 0.65, cap: 'round' });
        fxG.circle(mx, my, 16).fill({ color: 0xfde047, alpha: 0.98 });
        fxG.circle(mx, my, 9).fill({ color: 0xffffff, alpha: 1 });
      } else {
        // Post-impact molten crater cracks + fire ring!
        const blastPct = (1 - prog) / 0.55;
        fxG.circle(sfx.x, sfx.y, sfx.r * (0.4 + (1 - blastPct) * 0.75)).stroke({
          color: 0xfef08a,
          width: 4.5 * blastPct,
          alpha: blastPct,
        });
        drawStarFlare(fxG, sfx.x, sfx.y, sfx.r * 0.7 * blastPct, 0xfbbf24, blastPct, time * 5);
      }
    } else if (sfx.kind === 'rail_beam' && sfx.x2 !== undefined && sfx.y2 !== undefined) {
      // Volt Lock-On Railgun / Aurelia Disintegration Ray: Blazing Plasma Beam + 4 Barrel Shock Rings!
      const dx = sfx.x2 - sfx.x;
      const dy = sfx.y2 - sfx.y;
      fxG
        .moveTo(sfx.x, sfx.y)
        .lineTo(sfx.x2, sfx.y2)
        .stroke({ color: sfx.color, width: sfx.r * 2.1 * pct, alpha: pct * 0.42, cap: 'round' });
      fxG
        .moveTo(sfx.x, sfx.y)
        .lineTo(sfx.x2, sfx.y2)
        .stroke({ color: 0xffffff, width: Math.max(2, sfx.r * 0.65 * pct), alpha: pct, cap: 'round' });
      // 4 Concentric barrel shock-rings along the plasma shaft!
      for (let ring = 1; ring <= 4; ring++) {
        const frac = ring * 0.2;
        const rx = sfx.x + dx * frac;
        const ry = sfx.y + dy * frac;
        fxG.circle(rx, ry, (10 + prog * 24) * pct).stroke({ color: sfx.color, width: 2.2 * pct, alpha: pct * 0.85 });
      }
      drawStarFlare(fxG, sfx.x, sfx.y, 26 * pct, sfx.color, pct, sfx.angle);
    } else if (sfx.kind === 'emp_grid') {
      // Crisp Expanding Hexagonal Tech-EMP Grid with Glowing Corner Nodes!
      const hr = sfx.r * (0.3 + prog * 0.75);
      const pts: number[] = [];
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI * 2 * k) / 6;
        const vx = sfx.x + Math.cos(a) * hr;
        const vy = sfx.y + Math.sin(a) * hr;
        pts.push(vx, vy);
        fxG.circle(vx, vy, 4 * pct).fill({ color: 0xffffff, alpha: pct });
      }
      fxG.poly(pts).stroke({ color: sfx.color, width: 3.5 * pct, alpha: pct * 0.95 });
      const innerPts: number[] = [];
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI * 2 * k) / 6 + Math.PI / 6;
        innerPts.push(sfx.x + Math.cos(a) * hr * 0.65, sfx.y + Math.sin(a) * hr * 0.65);
      }
      fxG.poly(innerPts).stroke({ color: 0xffffff, width: 1.6 * pct, alpha: pct * 0.72 });
    } else if (sfx.kind === 'chain_hook' && sfx.x2 !== undefined && sfx.y2 !== undefined) {
      // Sylva's Thick Barbed Bramble Chain-Hook!
      fxG
        .moveTo(sfx.x, sfx.y)
        .lineTo(sfx.x2, sfx.y2)
        .stroke({ color: sfx.color, width: 6 * pct, alpha: pct * 0.85, cap: 'round' });
      fxG
        .moveTo(sfx.x, sfx.y)
        .lineTo(sfx.x2, sfx.y2)
        .stroke({ color: 0xfde68a, width: 2 * pct, alpha: pct, cap: 'round' });
      // Barbed hook claw at endpoint
      drawStarFlare(fxG, sfx.x2, sfx.y2, 16 * pct, sfx.color, pct, sfx.angle);
    } else if (sfx.kind === 'falling_sword') {
      // Kori's Giant Vertical Spectral Execution Greatsword plunging into elites/bosses!
      const dropY = sfx.y - Math.max(0, 1 - prog * 2.5) * 160;
      addGlow(sfx.x, sfx.y, sfx.r * 1.1, 0xfde047, pct * 0.58);
      // Giant sculpted spectral sword blade + golden crossguard + hilt
      fxG
        .poly([
          sfx.x, dropY + 12,
          sfx.x + 11, dropY - 18,
          sfx.x + 9, dropY - 110,
          sfx.x - 9, dropY - 110,
          sfx.x - 11, dropY - 18,
        ])
        .fill({ color: 0x38bdf8, alpha: pct * 0.72 })
        .stroke({ color: 0xffffff, width: 2.2, alpha: pct });
      // Crossguard & hilt
      fxG
        .moveTo(sfx.x - 24, dropY - 110)
        .lineTo(sfx.x + 24, dropY - 110)
        .stroke({ color: 0xfde047, width: 5, alpha: pct, cap: 'round' });
      fxG
        .moveTo(sfx.x, dropY - 110)
        .lineTo(sfx.x, dropY - 138)
        .stroke({ color: 0xfde047, width: 4.5, alpha: pct, cap: 'round' });
      // Ground vertical slash impact ring!
      fxG.ellipse(sfx.x, sfx.y, sfx.r * (0.4 + prog * 0.65), sfx.r * 0.32 * (0.4 + prog * 0.65)).stroke({
        color: 0xfde047,
        width: 3.5 * pct,
        alpha: pct * 0.9,
      });
    } else if (sfx.kind === 'fire_blast') {
      // Multi-layered Pyroblast / Arcane Rune Fire Explosion!
      addGlow(sfx.x, sfx.y, sfx.r * 1.25, sfx.color, pct * 0.58);
      const br = sfx.r * (0.35 + prog * 0.72);
      fxG
        .circle(sfx.x, sfx.y, br)
        .fill({ color: sfx.color, alpha: pct * 0.24 })
        .stroke({ color: 0xfde047, width: 4 * pct, alpha: pct * 0.95 });
      drawStarFlare(fxG, sfx.x, sfx.y, br * 0.75, 0xfef08a, pct, prog * 3);
    }
  }
}
