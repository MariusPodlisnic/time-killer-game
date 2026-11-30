import type { Graphics } from 'pixi.js';
import type { MapId, MapObjectEntity, RunState } from '../core/types';
import type { AddGlowFn } from './enemyRenderer';

/**
 * Draws ground-level interactive terrain (Spirit Springs, Slipstream Currents)
 * and ground-projected Mini-Event visuals (Ritual Mandala, Meteor Telegraphs).
 */
export function drawMapTerrain(
  zoneG: Graphics,
  fxG: Graphics,
  state: RunState,
  time: number,
  addGlow: AddGlowFn,
): void {
  for (const obj of state.mapObjects) {
    if (obj.kind === 'spring') {
      drawSpiritSpring(zoneG, obj, time, addGlow);
    } else if (obj.kind === 'current') {
      drawSlipstreamCurrent(zoneG, obj, time, addGlow);
    }
  }

  const ev = state.activeEvent;
  if (!ev) return;

  if (ev.kind === 'ritual_circle') {
    const pct = Math.min(1, ev.progress / Math.max(0.01, ev.targetProgress));
    const pulse = 1 + Math.sin(time * 4.5) * 0.04;
    addGlow(ev.x, ev.y, ev.r * 1.45, ev.color, 0.25 + pct * 0.28);

    // Outer sacred ring + gentle aura fill
    zoneG
      .circle(ev.x, ev.y, ev.r * pulse)
      .fill({ color: ev.color, alpha: 0.08 + pct * 0.14 })
      .stroke({ color: ev.color, width: 2.4, alpha: 0.72 });

    // Rotating 6-point star mandala inside the circle
    for (let k = 0; k < 2; k++) {
      const base = time * (k === 0 ? 0.55 : -0.4) + (k * Math.PI) / 3;
      const pts: number[] = [];
      for (let v = 0; v < 3; v++) {
        const a = base + (Math.PI * 2 * v) / 3;
        pts.push(ev.x + Math.cos(a) * ev.r * 0.84, ev.y + Math.sin(a) * ev.r * 0.84);
      }
      zoneG.poly(pts).stroke({ color: ev.color, width: 1.4, alpha: 0.45 });
    }

    // Live radial completion arc (gold)
    if (pct > 0.01) {
      const steps = Math.max(4, Math.round(pct * 36));
      for (let s = 0; s <= steps; s++) {
        const a = -Math.PI / 2 + (Math.PI * 2 * pct * s) / steps;
        const px = ev.x + Math.cos(a) * (ev.r + 5);
        const py = ev.y + Math.sin(a) * (ev.r + 5);
        if (s === 0) fxG.moveTo(px, py);
        else fxG.lineTo(px, py);
      }
      fxG.stroke({ color: 0xfde047, width: 4.2, alpha: 0.95, cap: 'round' });
    }
  } else if (ev.kind === 'meteor_shower') {
    for (const m of ev.meteors) {
      const frac = Math.max(0, Math.min(1, 1 - m.delay / Math.max(0.01, m.maxDelay)));
      addGlow(m.x, m.y, m.r * 1.1, m.color, 0.18 + frac * 0.25);

      // Outer danger ring + filling inner circle as impact approaches
      zoneG
        .circle(m.x, m.y, m.r)
        .fill({ color: m.color, alpha: 0.08 + frac * 0.16 })
        .stroke({ color: m.color, width: 2, alpha: 0.55 + frac * 0.4 });
      zoneG
        .circle(m.x, m.y, Math.max(4, m.r * (1 - frac)))
        .stroke({ color: 0xfef08a, width: 2.2, alpha: 0.85 });

      // Incoming blazing meteor streak in the final 0.38s
      if (frac > 0.62) {
        const t = (frac - 0.62) / 0.38;
        const skyX = m.x + (1 - t) * 140;
        const skyY = m.y - (1 - t) * 260;
        fxG
          .moveTo(skyX + 26, skyY - 48)
          .lineTo(skyX, skyY)
          .stroke({ color: m.color, width: 8, alpha: 0.5, cap: 'round' });
        fxG
          .moveTo(skyX + 18, skyY - 34)
          .lineTo(skyX, skyY)
          .stroke({ color: 0xffffff, width: 3.5, alpha: 0.95, cap: 'round' });
        fxG.circle(skyX, skyY, 6).fill({ color: 0xfef08a, alpha: 0.95 });
      }
    }
  }
}

/**
 * Draws solid/elevated interactive objects (Ancient Shrines, Resonance Crystals,
 * Biome Pillars) and Event Fireflies on top of terrain.
 */
export function drawMapObjects(
  entityG: Graphics,
  fxG: Graphics,
  state: RunState,
  time: number,
  addGlow: AddGlowFn,
): void {
  for (const obj of state.mapObjects) {
    if (obj.kind === 'pillar') {
      drawBiomePillar(entityG, obj, state.mapId, time, addGlow);
    } else if (obj.kind === 'crystal') {
      drawResonanceCrystal(entityG, obj, time, addGlow);
    } else if (obj.kind === 'shrine') {
      drawAncientShrine(entityG, fxG, obj, time, addGlow);
    } else if (obj.kind === 'blood_altar') {
      drawBloodAltar(entityG, fxG, obj, time, addGlow);
    } else if (obj.kind === 'greed_bell') {
      drawGreedBell(entityG, fxG, obj, time, addGlow);
    }
  }

  // Event Fireflies / Star-Wisps
  if (state.activeEvent?.kind === 'firefly_migration') {
    for (const ff of state.activeEvent.fireflies) {
      const flutter = Math.sin(time * 22 + ff.phase) * 4;
      addGlow(ff.x, ff.y, 26, ff.color, 0.5);
      // Glowing trail tail
      fxG
        .moveTo(ff.x, ff.y)
        .lineTo(ff.x - ff.vx * 0.14, ff.y - ff.vy * 0.14)
        .stroke({ color: ff.color, width: 3, alpha: 0.55, cap: 'round' });
      // Winged firefly body
      entityG
        .ellipse(ff.x - 3, ff.y - 3 + flutter * 0.35, 5, 2.2)
        .fill({ color: 0xffffff, alpha: 0.85 });
      entityG
        .ellipse(ff.x + 3, ff.y - 3 - flutter * 0.35, 5, 2.2)
        .fill({ color: 0xffffff, alpha: 0.85 });
      entityG.circle(ff.x, ff.y, 4.2).fill({ color: ff.color, alpha: 0.98 });
      entityG.circle(ff.x, ff.y, 2).fill({ color: 0xffffff, alpha: 1 });
    }
  }
}

function drawSpiritSpring(
  g: Graphics,
  obj: MapObjectEntity,
  time: number,
  addGlow: AddGlowFn,
): void {
  const chargeFrac = Math.max(0.18, obj.energy / Math.max(1, obj.maxEnergy));
  addGlow(obj.x, obj.y, obj.r * 1.2, obj.color, 0.24 * chargeFrac);

  // Soft outer rim + pool body
  g.circle(obj.x, obj.y, obj.r)
    .fill({ color: obj.color, alpha: 0.13 * chargeFrac })
    .stroke({ color: obj.color, width: 2, alpha: 0.5 * chargeFrac });

  // Two concentric animated ripples
  for (let k = 0; k < 2; k++) {
    const phase = (time * 0.45 + obj.animPhase + k * 0.5) % 1;
    g.circle(obj.x, obj.y, obj.r * (0.2 + phase * 0.78)).stroke({
      color: 0xffffff,
      width: 1.4,
      alpha: (1 - phase) * 0.45 * chargeFrac,
    });
  }

  // Decorative floating blossoms/runes around rim
  for (let p = 0; p < 5; p++) {
    const a = time * 0.35 + obj.animPhase + (Math.PI * 2 * p) / 5;
    const lx = obj.x + Math.cos(a) * (obj.r * 0.76);
    const ly = obj.y + Math.sin(a) * (obj.r * 0.76);
    g.circle(lx, ly, 3.8).fill({ color: obj.color, alpha: 0.75 * chargeFrac });
  }
  g.circle(obj.x, obj.y, 9).fill({ color: 0xffffff, alpha: 0.35 * chargeFrac });
}

function drawSlipstreamCurrent(
  g: Graphics,
  obj: MapObjectEntity,
  time: number,
  addGlow: AddGlowFn,
): void {
  const ang = Math.atan2(obj.dirY, obj.dirX);
  const cos = Math.cos(ang);
  const sin = Math.sin(ang);
  const pt = (lx: number, ly: number): [number, number] => [
    obj.x + lx * cos - ly * sin,
    obj.y + lx * sin + ly * cos,
  ];

  addGlow(obj.x, obj.y, obj.r * 1.15, obj.color, 0.22);

  // Sleek elongated slipstream boundary ribbons
  for (const side of [-1, 1]) {
    const [x1, y1] = pt(-obj.r * 0.9, side * obj.r * 0.52);
    const [x2, y2] = pt(obj.r * 0.9, side * obj.r * 0.52);
    g.moveTo(x1, y1).lineTo(x2, y2).stroke({ color: obj.color, width: 1.8, alpha: 0.32, cap: 'round' });
  }

  // 3 flowing animated directional chevrons
  for (let k = 0; k < 3; k++) {
    const phase = (time * 1.45 + obj.animPhase + k / 3) % 1;
    const lx = (phase - 0.5) * obj.r * 1.5;
    const fade = Math.sin(phase * Math.PI);
    const [tipX, tipY] = pt(lx + 14, 0);
    const [lX, lY] = pt(lx - 8, -18);
    const [rX, rY] = pt(lx - 8, 18);
    g.moveTo(lX, lY)
      .lineTo(tipX, tipY)
      .lineTo(rX, rY)
      .stroke({ color: obj.color, width: 3, alpha: fade * 0.85, cap: 'round', join: 'round' });
  }
}

function drawBiomePillar(
  g: Graphics,
  obj: MapObjectEntity,
  mapId: MapId,
  time: number,
  addGlow: AddGlowFn,
): void {
  const r = obj.r;
  // Ground shadow
  g.ellipse(obj.x + 3, obj.y + r * 0.65, r * 1.05, r * 0.52).fill({ color: 0x020208, alpha: 0.5 });

  if (mapId === 'astral_nebula') {
    // Faceted Cosmic Asteroid + Tilted Planetary Ring!
    addGlow(obj.x, obj.y, r * 1.5, 0xa78bfa, 0.24);
    g.ellipse(obj.x, obj.y, r * 1.55, r * 0.5).stroke({ color: 0x38bdf8, width: 1.8, alpha: 0.55 });
    const pts: number[] = [];
    for (let i = 0; i < 7; i++) {
      const a = (Math.PI * 2 * i) / 7 + obj.animPhase;
      const rad = r * (0.84 + ((i * 37) % 10) * 0.025);
      pts.push(obj.x + Math.cos(a) * rad, obj.y + Math.sin(a) * rad);
    }
    g.poly(pts)
      .fill({ color: 0x1e163d, alpha: 0.96 })
      .stroke({ color: 0xa78bfa, width: 2, alpha: 0.85 });
    g.circle(obj.x - r * 0.25, obj.y - r * 0.2, r * 0.24).fill({ color: 0x312361, alpha: 0.8 });
    g.circle(obj.x + r * 0.2, obj.y + r * 0.15, r * 0.18).fill({ color: 0xe879f9, alpha: 0.65 });
  } else if (mapId === 'sunken_sanctum') {
    // Bioluminescent Coral Spire
    addGlow(obj.x, obj.y, r * 1.45, 0x2dd4bf, 0.26);
    g.circle(obj.x, obj.y, r)
      .fill({ color: 0x0b2a38, alpha: 0.95 })
      .stroke({ color: 0x2dd4bf, width: 2.2, alpha: 0.85 });
    for (let i = 0; i < 5; i++) {
      const a = obj.animPhase + (Math.PI * 2 * i) / 5;
      const px = obj.x + Math.cos(a) * r * 0.58;
      const py = obj.y + Math.sin(a) * r * 0.58;
      g.circle(px, py, 5.5).fill({ color: 0x5eead4, alpha: 0.72 + Math.sin(time * 3 + i) * 0.2 });
    }
  } else if (mapId === 'sakura_shrine') {
    // Crimson-Gold Stone Torii Lantern Pillar
    addGlow(obj.x, obj.y, r * 1.5, 0xfde68a, 0.3);
    g.roundRect(obj.x - r * 0.78, obj.y - r * 0.78, r * 1.56, r * 1.56, 7)
      .fill({ color: 0x2c1328, alpha: 0.96 })
      .stroke({ color: 0xf472b6, width: 2.2, alpha: 0.9 });
    g.roundRect(obj.x - r * 0.36, obj.y - r * 0.36, r * 0.72, r * 0.72, 4).fill({
      color: 0xfde68a,
      alpha: 0.85 + Math.sin(time * 4 + obj.animPhase) * 0.12,
    });
  } else if (mapId === 'solar_citadel') {
    // Fractured Gilded Sun Obelisk
    addGlow(obj.x, obj.y, r * 1.45, 0xfbbf24, 0.26);
    g.poly([
      obj.x, obj.y - r * 1.08,
      obj.x + r * 0.95, obj.y,
      obj.x, obj.y + r * 1.08,
      obj.x - r * 0.95, obj.y,
    ])
      .fill({ color: 0x24160d, alpha: 0.97 })
      .stroke({ color: 0xfbbf24, width: 2.3, alpha: 0.92 });
    g.circle(obj.x, obj.y, r * 0.32).fill({ color: 0xf97316, alpha: 0.85 });
  } else {
    // Whispering Grove: Mossy Rune Stone Monolith
    addGlow(obj.x, obj.y, r * 1.4, 0x34d399, 0.22);
    const pts: number[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 + 0.3;
      pts.push(obj.x + Math.cos(a) * r, obj.y + Math.sin(a) * r);
    }
    g.poly(pts)
      .fill({ color: 0x132622, alpha: 0.96 })
      .stroke({ color: 0x34d399, width: 2, alpha: 0.8 });
    // Glowing emerald rune carving on top
    g.poly([
      obj.x, obj.y - r * 0.46,
      obj.x + r * 0.34, obj.y,
      obj.x, obj.y + r * 0.46,
      obj.x - r * 0.34, obj.y,
    ]).stroke({ color: 0xa7f3d0, width: 1.8, alpha: 0.85 });
  }
}

function drawResonanceCrystal(
  g: Graphics,
  obj: MapObjectEntity,
  time: number,
  addGlow: AddGlowFn,
): void {
  const hit = obj.hitFlash > 0.2;
  const col = hit ? 0xffffff : obj.color;
  const shimmer = 0.78 + Math.sin(time * 5 + obj.animPhase) * 0.2;
  addGlow(obj.x, obj.y, obj.r * 1.9, col, 0.34 * shimmer);

  // Soft shadow
  g.ellipse(obj.x, obj.y + obj.r * 0.75, obj.r * 0.95, obj.r * 0.42).fill({ color: 0x020208, alpha: 0.42 });

  // 3 jagged faceted crystal prisms
  const shards = [
    { ang: -0.55, len: obj.r * 1.15, w: 6.5 },
    { ang: 0.05, len: obj.r * 1.38, w: 8 },
    { ang: 0.62, len: obj.r * 1.05, w: 6 },
  ];
  for (const s of shards) {
    const ca = Math.cos(s.ang - Math.PI / 2);
    const sa = Math.sin(s.ang - Math.PI / 2);
    const px = -sa;
    const py = ca;
    g.poly([
      obj.x + ca * s.len, obj.y + sa * s.len,
      obj.x + px * s.w, obj.y + py * s.w,
      obj.x - ca * 5, obj.y - sa * 5,
      obj.x - px * s.w, obj.y - py * s.w,
    ])
      .fill({ color: hit ? 0xffffff : 0x161b36, alpha: 0.92 })
      .stroke({ color: col, width: 2, alpha: 0.95 });
    // Inner bright facet highlight
    g.moveTo(obj.x + ca * s.len * 0.85, obj.y + sa * s.len * 0.85)
      .lineTo(obj.x, obj.y)
      .stroke({ color: 0xffffff, width: 1.4, alpha: 0.85 });
  }
}

function drawAncientShrine(
  g: Graphics,
  fxG: Graphics,
  obj: MapObjectEntity,
  time: number,
  addGlow: AddGlowFn,
): void {
  const pulse = 1 + Math.sin(time * 3.8 + obj.animPhase) * 0.08;
  const col = obj.activated ? 0x64748b : obj.color;
  if (!obj.activated) {
    addGlow(obj.x, obj.y, obj.r * 2.2 * pulse, col, 0.42);
  }

  // Outer carved dais + activation zone hint ring
  if (!obj.activated) {
    g.circle(obj.x, obj.y, obj.r + 32).stroke({
      color: col,
      width: 1.5,
      alpha: 0.28 + Math.sin(time * 3 + obj.animPhase) * 0.14,
    });
  }

  g.circle(obj.x, obj.y, obj.r)
    .fill({ color: 0x0f1328, alpha: 0.92 })
    .stroke({ color: col, width: 2.5, alpha: obj.activated ? 0.35 : 0.95 });

  // 4 Orbiting rune shards around unactivated shrines
  if (!obj.activated) {
    for (let k = 0; k < 4; k++) {
      const a = time * 1.5 + obj.animPhase + (Math.PI * 2 * k) / 4;
      const rx = obj.x + Math.cos(a) * (obj.r + 9);
      const ry = obj.y + Math.sin(a) * (obj.r + 9);
      g.poly([rx, ry - 4.5, rx + 3.5, ry, rx, ry + 4.5, rx - 3.5, ry]).fill({
        color: 0xfef08a,
        alpha: 0.9,
      });
    }
  }

  // Central floating relic crystal
  const coreR = obj.activated ? 7 : 12 * pulse;
  g.poly([
    obj.x, obj.y - coreR,
    obj.x + coreR * 0.72, obj.y,
    obj.x, obj.y + coreR,
    obj.x - coreR * 0.72, obj.y,
  ])
    .fill({ color: obj.activated ? 0x475569 : 0xffffff, alpha: obj.activated ? 0.5 : 0.95 })
    .stroke({ color: col, width: 2, alpha: obj.activated ? 0.4 : 1 });

  // Live attunement progress arc when player stands inside
  if (!obj.activated && obj.charge > 0.02) {
    const steps = Math.max(4, Math.round(obj.charge * 28));
    for (let s = 0; s <= steps; s++) {
      const a = -Math.PI / 2 + (Math.PI * 2 * obj.charge * s) / steps;
      const px = obj.x + Math.cos(a) * (obj.r + 5);
      const py = obj.y + Math.sin(a) * (obj.r + 5);
      if (s === 0) fxG.moveTo(px, py);
      else fxG.lineTo(px, py);
    }
    fxG.stroke({ color: 0xfde047, width: 3.5, alpha: 0.95, cap: 'round' });
  }
}

/** Risk-Reward Blood Pact Altar: crimson sacrificial obelisk offering permanent Crit & Snap power for 30% HP! */
function drawBloodAltar(
  g: Graphics,
  fxG: Graphics,
  obj: MapObjectEntity,
  time: number,
  addGlow: AddGlowFn,
): void {
  const pulse = 1 + Math.sin(time * 4.5 + obj.animPhase) * 0.08;
  const col = obj.activated ? 0x57534e : 0xe4503f;
  if (!obj.activated) {
    addGlow(obj.x, obj.y, obj.r * 2.3 * pulse, 0xe4503f, 0.48);
    g.circle(obj.x, obj.y, obj.r + 28).stroke({
      color: 0xe4503f,
      width: 1.8,
      alpha: 0.32 + Math.sin(time * 4) * 0.14,
    });
  }

  g.ellipse(obj.x, obj.y + 16, obj.r * 0.95, obj.r * 0.42).fill({ color: 0x0b0812, alpha: 0.5 });
  // Carved dark obsidian hexagonal sacrificial pedestal
  const pts: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6;
    pts.push(obj.x + Math.cos(a) * obj.r * 0.85, obj.y + Math.sin(a) * obj.r * 0.85);
  }
  g.poly(pts)
    .fill({ color: 0x1c1218, alpha: 0.96 })
    .stroke({ color: col, width: 2.4, alpha: obj.activated ? 0.35 : 0.95 });

  // Floating crimson blood-drop ruby centerpiece
  const coreY = obj.y - 2 + Math.sin(time * 4) * 2.5;
  g.poly([
    obj.x, coreY - 12,
    obj.x + 8, coreY + 2,
    obj.x, coreY + 11,
    obj.x - 8, coreY + 2,
  ])
    .fill({ color: obj.activated ? 0x44403c : 0xe4503f, alpha: 0.96 })
    .stroke({ color: 0xfef2f2, width: 1.3, alpha: obj.activated ? 0.3 : 0.9 });

  if (!obj.activated && obj.charge > 0.02) {
    const steps = Math.max(4, Math.round(obj.charge * 28));
    for (let s = 0; s <= steps; s++) {
      const a = -Math.PI / 2 + (Math.PI * 2 * obj.charge * s) / steps;
      const px = obj.x + Math.cos(a) * (obj.r + 5);
      const py = obj.y + Math.sin(a) * (obj.r + 5);
      if (s === 0) fxG.moveTo(px, py);
      else fxG.lineTo(px, py);
    }
    fxG.stroke({ color: 0xe4503f, width: 3.6, alpha: 0.95, cap: 'round' });
  }
}

/** Risk-Reward Bell of Greed: swaying gilded shrine bell that doubles spawns for 16s for a guaranteed Relic Chest! */
function drawGreedBell(
  g: Graphics,
  fxG: Graphics,
  obj: MapObjectEntity,
  time: number,
  addGlow: AddGlowFn,
): void {
  const sway = obj.activated ? 0 : Math.sin(time * 4.2 + obj.animPhase) * 3.5;
  const col = obj.activated ? 0x57534e : 0xfbbf24;
  if (!obj.activated) {
    addGlow(obj.x, obj.y, obj.r * 2.2, 0xfbbf24, 0.45);
    g.circle(obj.x, obj.y, obj.r + 28).stroke({
      color: 0xfde047,
      width: 1.6,
      alpha: 0.28 + Math.sin(time * 3.5) * 0.14,
    });
  }

  g.ellipse(obj.x, obj.y + 16, obj.r * 0.9, obj.r * 0.4).fill({ color: 0x0b0812, alpha: 0.5 });
  // Carved cedar torii arch frame
  g.moveTo(obj.x - 18, obj.y + 14)
    .lineTo(obj.x - 16, obj.y - 18)
    .lineTo(obj.x + 16, obj.y - 18)
    .lineTo(obj.x + 18, obj.y + 14)
    .stroke({ color: 0x7c2d12, width: 4.5, cap: 'round', join: 'round' });
  g.moveTo(obj.x - 22, obj.y - 18)
    .lineTo(obj.x + 22, obj.y - 18)
    .stroke({ color: col, width: 3.2, cap: 'round' });

  // Swaying golden bronze shrine bell
  const bx = obj.x + sway;
  const by = obj.y - 2;
  g.poly([bx - 7, by - 12, bx + 7, by - 12, bx + 11, by + 6, bx - 11, by + 6])
    .fill({ color: col, alpha: obj.activated ? 0.45 : 0.96 })
    .stroke({ color: 0x16111d, width: 1.8 });
  g.circle(bx, by + 8, 3.2).fill({ color: 0xfffbeb, alpha: obj.activated ? 0.35 : 0.95 });

  if (!obj.activated && obj.charge > 0.02) {
    const steps = Math.max(4, Math.round(obj.charge * 28));
    for (let s = 0; s <= steps; s++) {
      const a = -Math.PI / 2 + (Math.PI * 2 * obj.charge * s) / steps;
      const px = obj.x + Math.cos(a) * (obj.r + 5);
      const py = obj.y + Math.sin(a) * (obj.r + 5);
      if (s === 0) fxG.moveTo(px, py);
      else fxG.lineTo(px, py);
    }
    fxG.stroke({ color: 0xfde047, width: 3.6, alpha: 0.95, cap: 'round' });
  }
}
