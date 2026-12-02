import { Texture } from 'pixi.js';
import type { EnemyEntity, MapId, SpiritId, SummonKind } from '../core/types';

export type DecalKind = 'crater' | 'scorch' | 'frost' | 'ink';
export type EnemySpriteKey =
  | EnemyEntity['kind']
  | 'boss_serpent'
  | 'boss_boar'
  | 'boss_mantis';

export interface PainterlyAtlas {
  floors: Record<MapId, Texture>;
  overlays: Record<MapId, Texture>;
  decals: Record<DecalKind, Texture>;
  spirits: Record<SpiritId, Texture>;
  enemies: Record<EnemySpriteKey, Texture>;
  summons: Record<SummonKind, Texture>;
  paperGrain: Texture;
  vignette: Texture;
  softGlow: Texture;
  destroy: () => void;
}

export interface PreviewArtCache {
  floors: Record<MapId, HTMLCanvasElement>;
  decals: Record<DecalKind, HTMLCanvasElement>;
  spirits: Record<SpiritId, HTMLCanvasElement>;
  enemies: Record<EnemySpriteKey, HTMLCanvasElement>;
  summons: Record<SummonKind, HTMLCanvasElement>;
}

let sharedPreviewCache: PreviewArtCache | null = null;

/** Deterministic PRNG so painted textures are rich, organic, and identical across reloads */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

/** Draw callback repeated across 3x3 wrap offsets so 512x512 tiles loop seamlessly with zero edges */
function drawWrapped(
  size: number,
  x: number,
  y: number,
  fn: (wx: number, wy: number) => void,
): void {
  for (let ox = -size; ox <= size; ox += size) {
    for (let oy = -size; oy <= size; oy += size) {
      const wx = x + ox;
      const wy = y + oy;
      if (wx >= -140 && wx <= size + 140 && wy >= -140 && wy <= size + 140) {
        fn(wx, wy);
      }
    }
  }
}

/** Adds authentic warm gouache/washi tooth grain directly onto a painted tile canvas */
function addPainterlyTooth(ctx: CanvasRenderingContext2D, size: number, seed: number, strength = 14): void {
  const rand = mulberry32(seed);
  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (rand() - 0.5) * strength;
    data[i] = Math.max(0, Math.min(255, data[i] + n));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

// ============================================================================
// 1. FIVE SEAMLESS 512x512 HAND-PAINTED BIOME FLOOR TEXTURES
// ============================================================================

function paintWhisperingGroveFloor(): HTMLCanvasElement {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const rand = mulberry32(101);

  // Rich forest moss base — deep organic jade-teal (NOT flat black!)
  ctx.fillStyle = '#183028';
  ctx.fillRect(0, 0, S, S);

  // Broad painterly gouache moss & sunlit meadow washes
  const palette = ['#214536', '#152b23', '#295440', '#1d3b2f', '#315c42', '#10211b'];
  for (let i = 0; i < 110; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rx = 28 + rand() * 68;
    const ry = rx * (0.55 + rand() * 0.45);
    const rot = rand() * Math.PI;
    const col = palette[Math.floor(rand() * palette.length)];
    drawWrapped(S, x, y, (wx, wy) => {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(rot);
      const grad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
      grad.addColorStop(0, col);
      grad.addColorStop(1, 'rgba(24, 48, 40, 0)');
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // Worn cream-slate forest stepping stones tucked into the moss
  for (let i = 0; i < 16; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rx = 16 + rand() * 18;
    const ry = 11 + rand() * 13;
    const rot = rand() * Math.PI;
    drawWrapped(S, x, y, (wx, wy) => {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(rot);
      // Soft earth contact shadow
      ctx.fillStyle = 'rgba(7, 17, 13, 0.55)';
      ctx.beginPath();
      ctx.ellipse(2, 3.5, rx * 1.04, ry * 1.04, 0, 0, Math.PI * 2);
      ctx.fill();
      // Shaded weathered stone surface
      const sg = ctx.createLinearGradient(-rx, -ry, rx, ry);
      sg.addColorStop(0, '#5a6b5f');
      sg.addColorStop(0.55, '#3b4a42');
      sg.addColorStop(1, '#26332c');
      ctx.fillStyle = sg;
      ctx.strokeStyle = '#121d18';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Top-left rim highlight
      ctx.strokeStyle = 'rgba(220, 238, 218, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(rx, ry) * 0.72, Math.PI * 1.1, Math.PI * 1.75);
      ctx.stroke();
      ctx.restore();
    });
  }

  // Hand-painted grass blade clusters & fern fronds
  for (let i = 0; i < 220; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const blades = 3 + Math.floor(rand() * 3);
    const bright = rand() > 0.65;
    drawWrapped(S, x, y, (wx, wy) => {
      ctx.strokeStyle = bright ? 'rgba(134, 215, 166, 0.34)' : 'rgba(54, 114, 82, 0.42)';
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      for (let b = 0; b < blades; b++) {
        const a = -Math.PI * 0.8 + (b / Math.max(1, blades - 1)) * Math.PI * 0.65 + (rand() - 0.5) * 0.25;
        const len = 6 + rand() * 8;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(
          wx + Math.cos(a) * len * 0.5,
          wy + Math.sin(a) * len * 0.7 - 2,
          wx + Math.cos(a) * len,
          wy + Math.sin(a) * len,
        );
        ctx.stroke();
      }
    });
  }

  // Tiny warm cream & vermilion wildflower flecks for hand-illustrated charm
  for (let i = 0; i < 38; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const warm = rand() > 0.35;
    drawWrapped(S, x, y, (wx, wy) => {
      ctx.fillStyle = warm ? 'rgba(247, 224, 152, 0.52)' : 'rgba(235, 110, 92, 0.48)';
      ctx.beginPath();
      ctx.arc(wx, wy, 2.2 + rand() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  addPainterlyTooth(ctx, S, 102, 13);
  return c;
}

function paintSakuraShrineFloor(): HTMLCanvasElement {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const rand = mulberry32(202);

  // Dark plum-charcoal mortar base
  ctx.fillStyle = '#1b141f';
  ctx.fillRect(0, 0, S, S);

  // Hand-laid irregular stone temple courtyard pavers (4x4 masonry grid with organic wobble)
  const cols = 4;
  const rows = 4;
  const cellW = S / cols;
  const cellH = S / rows;
  const stoneTones = ['#322637', '#392b3f', '#2d2233', '#3f3044', '#342738'];

  for (let r = 0; r < rows; r++) {
    const rowOff = (r % 2) * (cellW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * cellW + rowOff;
      const by = r * cellH;
      const tone = stoneTones[Math.floor(rand() * stoneTones.length)];
      const pad = 4;

      const drawStone = (ox: number) => {
        const x0 = bx + ox + pad;
        const y0 = by + pad;
        const w = cellW - pad * 2;
        const h = cellH - pad * 2;
        const g = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
        g.addColorStop(0, '#49374f');
        g.addColorStop(0.25, tone);
        g.addColorStop(1, '#231a29');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(x0, y0, w, h, 8);
        ctx.fill();
        // Top-left bevel highlight + dark mortar rim
        ctx.strokeStyle = 'rgba(244, 214, 224, 0.14)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        // Subtle inner carved zen stone weathering line
        if (rand() > 0.5) {
          ctx.strokeStyle = 'rgba(18, 12, 24, 0.32)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x0 + 16, y0 + h * 0.45);
          ctx.lineTo(x0 + w * 0.55, y0 + h * 0.52);
          ctx.lineTo(x0 + w * 0.72, y0 + h * 0.36);
          ctx.stroke();
        }
      };
      drawStone(0);
      if (bx < 0) drawStone(S);
      if (bx + cellW > S) drawStone(-S);
    }
  }

  // Painted brass temple medallion inset in center of tile
  ctx.strokeStyle = 'rgba(217, 164, 65, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, 54, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(217, 164, 65, 0.16)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, 42, 0, Math.PI * 2);
  ctx.stroke();

  // Drifted painted cherry blossom petal carpets settled in corners & crevices
  for (let i = 0; i < 120; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const rot = rand() * Math.PI * 2;
    const col = rand() > 0.35 ? 'rgba(248, 180, 206, 0.44)' : 'rgba(255, 228, 236, 0.48)';
    drawWrapped(S, x, y, (wx, wy) => {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(rot);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.2, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  addPainterlyTooth(ctx, S, 203, 14);
  return c;
}

function paintSunkenSanctumFloor(): HTMLCanvasElement {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const rand = mulberry32(303);

  // Rich coastal turquoise-lagoon seabed
  ctx.fillStyle = '#0f303d';
  ctx.fillRect(0, 0, S, S);

  // Sweeping underwater sculpted sand-dune ripples (horizontally periodic for seamless tiling!)
  for (let row = 0; row < 12; row++) {
    const baseY = (row / 12) * S;
    ctx.beginPath();
    for (let x = 0; x <= S; x += 8) {
      const y = baseY + Math.sin((x / S) * Math.PI * 4 + row * 1.1) * 9;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = row % 2 === 0 ? 'rgba(56, 152, 168, 0.24)' : 'rgba(8, 28, 38, 0.42)';
    ctx.lineWidth = 11;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(134, 230, 228, 0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Painted sunken sandstone ruins & coral pebbles
  for (let i = 0; i < 42; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 4 + rand() * 11;
    const coral = rand() > 0.72;
    drawWrapped(S, x, y, (wx, wy) => {
      ctx.fillStyle = coral ? 'rgba(224, 122, 108, 0.34)' : 'rgba(26, 72, 86, 0.56)';
      ctx.strokeStyle = 'rgba(7, 25, 34, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(wx, wy, r, r * 0.72, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  // Weathered sunken sanctuary mosaic ring
  ctx.strokeStyle = 'rgba(124, 214, 210, 0.22)';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(S * 0.5, S * 0.5, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  addPainterlyTooth(ctx, S, 304, 12);
  return c;
}

function paintSolarCitadelFloor(): HTMLCanvasElement {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const rand = mulberry32(404);

  // Warm sun-baked terracotta & obsidian temple base
  ctx.fillStyle = '#261710';
  ctx.fillRect(0, 0, S, S);

  // Cut sandstone ashlar temple blocks
  const step = 128;
  const tones = ['#3d2619', '#472c1d', '#352116', '#4e3220'];
  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      const x = gx * step + 3.5;
      const y = gy * step + 3.5;
      const w = step - 7;
      const g = ctx.createLinearGradient(x, y, x + w, y + w);
      g.addColorStop(0, '#5a3a24');
      g.addColorStop(0.35, tones[(gx + gy * 3) % tones.length]);
      g.addColorStop(1, '#2b1911');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x, y, w, w, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 198, 126, 0.16)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  // Burnished bronze solar mosaic compass inlaid into tile center
  ctx.strokeStyle = 'rgba(229, 175, 76, 0.28)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, 74, 0, Math.PI * 2);
  ctx.stroke();
  for (let k = 0; k < 8; k++) {
    const a = (Math.PI * 2 * k) / 8;
    ctx.beginPath();
    ctx.moveTo(S / 2 + Math.cos(a) * 32, S / 2 + Math.sin(a) * 32);
    ctx.lineTo(S / 2 + Math.cos(a) * 74, S / 2 + Math.sin(a) * 74);
    ctx.stroke();
  }

  // Wind-swept golden desert sand streaks & warm molten cracks
  for (let i = 0; i < 45; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const len = 26 + rand() * 54;
    drawWrapped(S, x, y, (wx, wy) => {
      ctx.strokeStyle = 'rgba(232, 178, 112, 0.16)';
      ctx.lineWidth = 4 + rand() * 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + len, wy + len * 0.24);
      ctx.stroke();
    });
  }

  // Subtle glowing amber fissures along mortar lines
  for (let i = 0; i < 6; i++) {
    const fx = rand() * S;
    const fy = rand() * S;
    drawWrapped(S, fx, fy, (wx, wy) => {
      ctx.strokeStyle = 'rgba(249, 134, 42, 0.42)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx - 18, wy - 6);
      ctx.lineTo(wx, wy + 5);
      ctx.lineTo(wx + 22, wy - 4);
      ctx.stroke();
    });
  }

  addPainterlyTooth(ctx, S, 405, 16);
  return c;
}

function paintAstralNebulaFloor(): HTMLCanvasElement {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const rand = mulberry32(505);

  // Rich indigo celestial chart base (antique Prussian observatory pigment!)
  ctx.fillStyle = '#141730';
  ctx.fillRect(0, 0, S, S);

  // Soft watercolor cosmic cloud washes
  const washes = [
    'rgba(88, 66, 164, 0.30)',
    'rgba(36, 98, 146, 0.26)',
    'rgba(136, 58, 132, 0.22)',
    'rgba(32, 42, 92, 0.34)',
  ];
  for (let i = 0; i < 48; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 46 + rand() * 88;
    const col = washes[i % washes.length];
    drawWrapped(S, x, y, (wx, wy) => {
      const grad = ctx.createRadialGradient(wx, wy, 4, wx, wy, r);
      grad.addColorStop(0, col);
      grad.addColorStop(1, 'rgba(20, 23, 48, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(wx, wy, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Hand-etched brass celestial astrolabe arcs & cartography ticks
  ctx.strokeStyle = 'rgba(217, 178, 102, 0.17)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, 165, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(148, 184, 240, 0.14)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, 96, 0, Math.PI * 2);
  ctx.stroke();
  for (let t = 0; t < 24; t++) {
    const a = (Math.PI * 2 * t) / 24;
    ctx.beginPath();
    ctx.moveTo(S / 2 + Math.cos(a) * 158, S / 2 + Math.sin(a) * 158);
    ctx.lineTo(S / 2 + Math.cos(a) * 172, S / 2 + Math.sin(a) * 172);
    ctx.stroke();
  }

  // Crisp gold-leaf & ivory painted star chart flecks
  for (let i = 0; i < 85; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 0.8 + rand() * 1.9;
    ctx.fillStyle = rand() > 0.6 ? 'rgba(247, 224, 152, 0.65)' : 'rgba(214, 230, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  addPainterlyTooth(ctx, S, 506, 12);
  return c;
}

// ============================================================================
// 2. SEAMLESS ATMOSPHERIC PARALLAX OVERLAYS (CANOPY SHADOWS, CAUSTICS, CLOUDS)
// ============================================================================

function paintOverlay(mapId: MapId): Texture {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const rand = mulberry32(mapId.length * 913 + 77);

  if (mapId === 'whispering_grove') {
    // Dappled sunlit forest canopy shadows & warm sun-motes sliding across the ground!
    for (let i = 0; i < 22; i++) {
      const x = rand() * S;
      const y = rand() * S;
      const r = 42 + rand() * 76;
      const sunny = rand() > 0.55;
      drawWrapped(S, x, y, (wx, wy) => {
        const g = ctx.createRadialGradient(wx, wy, 6, wx, wy, r);
        if (sunny) {
          g.addColorStop(0, 'rgba(242, 234, 174, 0.16)');
          g.addColorStop(1, 'rgba(242, 234, 174, 0)');
        } else {
          g.addColorStop(0, 'rgba(5, 16, 12, 0.34)');
          g.addColorStop(1, 'rgba(5, 16, 12, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(wx, wy, r, r * 0.72, 0.4, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  } else if (mapId === 'sunken_sanctum') {
    // Real shimmering underwater caustic light web!
    for (let i = 0; i < 28; i++) {
      const x = rand() * S;
      const y = rand() * S;
      const r = 34 + rand() * 52;
      drawWrapped(S, x, y, (wx, wy) => {
        ctx.strokeStyle = 'rgba(148, 245, 240, 0.16)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(wx, wy, r, r * 0.68, rand() * Math.PI, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(218, 255, 252, 0.11)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });
    }
  } else if (mapId === 'sakura_shrine') {
    // Warm paper-lantern pools & soft drifting blossom haze
    for (let i = 0; i < 16; i++) {
      const x = rand() * S;
      const y = rand() * S;
      const r = 55 + rand() * 85;
      const lantern = rand() > 0.45;
      drawWrapped(S, x, y, (wx, wy) => {
        const g = ctx.createRadialGradient(wx, wy, 4, wx, wy, r);
        g.addColorStop(0, lantern ? 'rgba(255, 198, 148, 0.14)' : 'rgba(244, 152, 188, 0.11)');
        g.addColorStop(1, 'rgba(255, 198, 148, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(wx, wy, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  } else if (mapId === 'solar_citadel') {
    // Diagonal sunlit desert haze rays & amber shimmer
    for (let i = 0; i < 12; i++) {
      const x = rand() * S;
      const y = rand() * S;
      const r = 60 + rand() * 90;
      drawWrapped(S, x, y, (wx, wy) => {
        const g = ctx.createRadialGradient(wx, wy, 4, wx, wy, r);
        g.addColorStop(0, 'rgba(255, 212, 128, 0.14)');
        g.addColorStop(1, 'rgba(255, 212, 128, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(wx, wy, r * 1.4, r * 0.55, -0.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  } else {
    // Astral Nebula drifting cosmic silk veil
    for (let i = 0; i < 18; i++) {
      const x = rand() * S;
      const y = rand() * S;
      const r = 54 + rand() * 88;
      drawWrapped(S, x, y, (wx, wy) => {
        const g = ctx.createRadialGradient(wx, wy, 5, wx, wy, r);
        g.addColorStop(0, i % 2 === 0 ? 'rgba(154, 132, 245, 0.13)' : 'rgba(92, 208, 238, 0.10)');
        g.addColorStop(1, 'rgba(154, 132, 245, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(wx, wy, r * 1.3, r * 0.7, 0.35, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  return Texture.from(c);
}

// ============================================================================
// 3. PERSISTENT COMBAT GROUND DECALS (CRATERS, SCORCH MARKS, FROST, INK)
// ============================================================================

function paintDecal(kind: DecalKind): HTMLCanvasElement {
  const S = 160;
  const cx = S / 2;
  const cy = S / 2;
  const [c, ctx] = makeCanvas(S, S);
  const rand = mulberry32(kind.charCodeAt(0) * 199);

  if (kind === 'crater') {
    // Shadowed depression bowl
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 62);
    g.addColorStop(0, 'rgba(10, 9, 12, 0.72)');
    g.addColorStop(0.55, 'rgba(28, 24, 22, 0.42)');
    g.addColorStop(1, 'rgba(28, 24, 22, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.fill();

    // Jagged dark-ink tectonic cracks radiating outward
    ctx.strokeStyle = 'rgba(12, 10, 14, 0.85)';
    ctx.lineCap = 'round';
    for (let k = 0; k < 9; k++) {
      const a = (Math.PI * 2 * k) / 9 + (rand() - 0.5) * 0.35;
      const len = 34 + rand() * 34;
      ctx.lineWidth = 2.6 - rand() * 0.9;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6);
      ctx.lineTo(cx + Math.cos(a + 0.14) * len * 0.52, cy + Math.sin(a + 0.14) * len * 0.52);
      ctx.lineTo(cx + Math.cos(a - 0.08) * len, cy + Math.sin(a - 0.08) * len);
      ctx.stroke();
    }
    // Scattered chipped pebble highlight flecks around rim
    for (let p = 0; p < 16; p++) {
      const a = rand() * Math.PI * 2;
      const d = 24 + rand() * 34;
      ctx.fillStyle = 'rgba(220, 208, 188, 0.45)';
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 3.2, 2.1, a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'scorch') {
    const g = ctx.createRadialGradient(cx, cy, 5, cx, cy, 66);
    g.addColorStop(0, 'rgba(22, 10, 6, 0.82)');
    g.addColorStop(0.45, 'rgba(42, 16, 8, 0.55)');
    g.addColorStop(0.75, 'rgba(180, 62, 18, 0.22)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 66, 0, Math.PI * 2);
    ctx.fill();

    for (let k = 0; k < 18; k++) {
      const a = rand() * Math.PI * 2;
      const d = 8 + rand() * 36;
      ctx.fillStyle = rand() > 0.4 ? 'rgba(255, 168, 56, 0.72)' : 'rgba(244, 88, 36, 0.55)';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.5 + rand() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'frost') {
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 62);
    g.addColorStop(0, 'rgba(218, 250, 255, 0.52)');
    g.addColorStop(0.5, 'rgba(92, 212, 238, 0.28)');
    g.addColorStop(1, 'rgba(92, 212, 238, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(232, 252, 255, 0.65)';
    ctx.lineWidth = 1.8;
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * 2 * k) / 6;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 48, cy + Math.sin(a) * 48);
      ctx.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
      ctx.lineTo(cx + Math.cos(a + 0.45) * 39, cy + Math.sin(a + 0.45) * 39);
      ctx.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
      ctx.lineTo(cx + Math.cos(a - 0.45) * 39, cy + Math.sin(a - 0.45) * 39);
      ctx.stroke();
    }
  } else {
    // Expressive Sumi-e Crimson & Obsidian Ink Splash
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52);
    g.addColorStop(0, 'rgba(24, 14, 22, 0.65)');
    g.addColorStop(0.55, 'rgba(208, 64, 72, 0.34)');
    g.addColorStop(1, 'rgba(208, 64, 72, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.fill();

    for (let k = 0; k < 14; k++) {
      const a = rand() * Math.PI * 2;
      const d = 14 + rand() * 44;
      ctx.fillStyle = k % 3 === 0 ? 'rgba(228, 76, 84, 0.56)' : 'rgba(22, 16, 26, 0.58)';
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 5 + rand() * 6, 2 + rand() * 2.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return c;
}

// ============================================================================
// 4. HIGH-RES (192x192) SHADED & INKED SPIRIT ANIMAL HERO SPRITES (+ CLASS GEAR!)
// ============================================================================

function paintSpiritSprite(id: SpiritId): HTMLCanvasElement {
  const S = 192;
  const cx = S / 2;
  const cy = S / 2;
  const [c, ctx] = makeCanvas(S, S);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(2.55, 2.55); // Draw in clean local coords (-36..+36) baked at 2.55x retina crispness!

  const INK = '#16111d';

  if (id === 'kori') {
    // KORI — BLADE DANCER: Ivory Kitsune with scarlet haori sash & twin curved katanas!
    // Twin curved spirit katanas sheathed diagonally across flanks
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, side);
      // Curved steel blade gleaming out from back
      const bg = ctx.createLinearGradient(-22, 6, 6, 17);
      bg.addColorStop(0, '#f8fafc');
      bg.addColorStop(0.5, '#cbd5e1');
      bg.addColorStop(1, '#e11d48');
      ctx.fillStyle = bg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2, 8);
      ctx.quadraticCurveTo(-13, 15, -24, 15);
      ctx.quadraticCurveTo(-15, 11, -3, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gold tsuba guard + wrapped hilt
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-3, 5, 2.5, 5.5);
      ctx.restore();
    }

    // Sculpted shaded fox body
    const bodyG = ctx.createRadialGradient(4, -3, 2, -2, 0, 18);
    bodyG.addColorStop(0, '#fffdf9');
    bodyG.addColorStop(0.65, '#f2e8da');
    bodyG.addColorStop(1, '#cbbca8');
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.bezierCurveTo(10, -10.5, -5, -10.5, -15, 0);
    ctx.bezierCurveTo(-5, 10.5, 10, 10.5, 15, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vermilion silk assassin shoulder mantle with gilded trim
    const mantleG = ctx.createLinearGradient(-12, -8, 6, 8);
    mantleG.addColorStop(0, '#f43f5e');
    mantleG.addColorStop(0.55, '#be123c');
    mantleG.addColorStop(1, '#4c0519');
    ctx.fillStyle = mantleG;
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(6, -7.8);
    ctx.quadraticCurveTo(-4, -9.2, -11.5, 0);
    ctx.quadraticCurveTo(-4, 9.2, 6, 7.8);
    ctx.quadraticCurveTo(1, 0, 6, -7.8);
    ctx.fill();
    ctx.stroke();

    // Pointed painted Kitsune ears (outer ivory + vermilion inner + black tip)
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, side);
      ctx.fillStyle = '#fff9f0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(7, 5);
      ctx.quadraticCurveTo(1, 16, -8, 17.5);
      ctx.quadraticCurveTo(-6, 9.5, -3, 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e04f3e';
      ctx.beginPath();
      ctx.moveTo(4.2, 6.5);
      ctx.lineTo(-4.8, 14.2);
      ctx.lineTo(-2.5, 6.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Fox snout & sculpted cheeks
    const headG = ctx.createRadialGradient(11, -2, 1, 9, 0, 12);
    headG.addColorStop(0, '#ffffff');
    headG.addColorStop(0.75, '#f4ece0');
    headG.addColorStop(1, '#d6c7b4');
    ctx.fillStyle = headG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(21, 0);
    ctx.quadraticCurveTo(14, -7.5, 5, -8.5);
    ctx.quadraticCurveTo(3, 0, 5, 8.5);
    ctx.quadraticCurveTo(14, 7.5, 21, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vermilion kabuki forehead crest + glossy nose + expressive gold-rimmed almond eyes
    ctx.fillStyle = '#e04f3e';
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(7.5, -2.8);
    ctx.lineTo(5.2, 0);
    ctx.lineTo(7.5, 2.8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(19.6, 0, 1.9, 0, Math.PI * 2);
    ctx.fill();

    for (const side of [-1, 1]) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(10.8, side * 4.1, 2.9, 1.7, side * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(11.1, side * 4.0, 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(11.6, side * 3.6, 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'sylva') {
    // SYLVA — WARDEN WARRIOR: Ivory Woodland Stag with bronze-jade pauldrons, blossom antlers & greataxe!
    // Massive emerald-and-bronze War Axe head peeking from right shoulder
    ctx.save();
    const axeG = ctx.createLinearGradient(-8, 12, 8, 22);
    axeG.addColorStop(0, '#a7f3d0');
    axeG.addColorStop(0.5, '#10b981');
    axeG.addColorStop(1, '#064e3b');
    ctx.fillStyle = axeG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, 9);
    ctx.quadraticCurveTo(3, 19, 10, 15);
    ctx.quadraticCurveTo(3, 12, -2, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Muscular cervine body with warm painted shading
    const bodyG = ctx.createRadialGradient(4, -3, 2, -2, 0, 19);
    bodyG.addColorStop(0, '#fdfaf3');
    bodyG.addColorStop(0.6, '#e5ddcb');
    bodyG.addColorStop(1, '#b6aa94');
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.bezierCurveTo(10, -10.5, -8, -9.5, -17, 0);
    ctx.bezierCurveTo(-8, 9.5, 10, 10.5, 16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hammered moss-iron & gilded bronze Warden Warrior pauldrons!
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, side);
      const pG = ctx.createLinearGradient(-10, 2, 8, 10);
      pG.addColorStop(0, '#34d399');
      pG.addColorStop(0.45, '#0f513e');
      pG.addColorStop(1, '#082c22');
      ctx.fillStyle = pG;
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(8, 3);
      ctx.quadraticCurveTo(1, 11.5, -10, 7.5);
      ctx.quadraticCurveTo(-5, 2, 8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Branching sculptured wood-gold antlers tipped with painted cherry blossoms!
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, side);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(8, 4.5);
      ctx.lineTo(13, 14);
      ctx.lineTo(20, 22);
      ctx.lineTo(26, 18.5);
      ctx.moveTo(13, 14);
      ctx.lineTo(19, 11);
      ctx.moveTo(20, 22);
      ctx.lineTo(13, 25);
      ctx.stroke();

      ctx.strokeStyle = '#eab664';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Painted layered blossoms
      for (const [bx, by, br] of [[20, 22, 4], [13, 25, 3.2], [26, 18.5, 2.8]] as const) {
        ctx.fillStyle = '#f472b6';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(bx, by, br * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Sculpted noble stag head + emerald jewel + eyes
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(20.5, 0);
    ctx.quadraticCurveTo(14, -6, 6, -6);
    ctx.lineTo(6, 6);
    ctx.quadraticCurveTo(14, 6, 20.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(9.5, 0, 2.7, 0, Math.PI * 2);
    ctx.fill();
    for (const side of [-1, 1]) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(13, side * 3.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6ee7b7';
      ctx.beginPath();
      ctx.arc(13.2, side * 3.4, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'noctis') {
    // NOCTIS — GRAND SUMMONER: Regal Astral Owl with gilded brass collar & layered scalloped plumage!
    // Outer brass astrolabe halo etched around body
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.72)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(-1, 0, 19.5, 0, Math.PI * 2);
    ctx.stroke();

    // Velvet-indigo cloak & scalloped plumage torso
    const cloakG = ctx.createRadialGradient(4, -3, 2, -2, 0, 17);
    cloakG.addColorStop(0, '#5b54a8');
    cloakG.addColorStop(0.6, '#2d2763');
    cloakG.addColorStop(1, '#161336');
    ctx.fillStyle = cloakG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.bezierCurveTo(10, -12, -8, -11.5, -15, 0);
    ctx.bezierCurveTo(-8, 11.5, 10, 12, 15, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Painted scalloped feather rows across back
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.45)';
    ctx.lineWidth = 1.1;
    for (let row = 0; row < 3; row++) {
      const rx = 2 - row * 4.5;
      for (let fy = -5; fy <= 5; fy += 5) {
        ctx.beginPath();
        ctx.arc(rx, fy, 2.8, Math.PI * 0.55, Math.PI * 1.45);
        ctx.stroke();
      }
    }

    // Burnished gold Grand Summoner collar Mantle
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(6.5, 0, 9.2, Math.PI * 0.48, Math.PI * 1.52);
    ctx.stroke();

    // Sweeping horned ear tufts
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, side);
      ctx.fillStyle = '#4f46e5';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(11, 5);
      ctx.lineTo(2, 16);
      ctx.lineTo(4, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Cream owl facial disc + curved golden beak + luminous lantern eyes
    const faceG = ctx.createRadialGradient(11, -1, 1, 9.5, 0, 8);
    faceG.addColorStop(0, '#fffdf6');
    faceG.addColorStop(1, '#dfd5c3');
    ctx.fillStyle = faceG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(9.5, 0, 7.2, 7.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(12.8, -2.8);
    ctx.lineTo(12.8, 2.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (const side of [-1, 1]) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(10.6, side * 4.0, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(10.6, side * 4.0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(11.1, side * 4.0, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(10.1, side * 3.4, 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'aurelia') {
    // AURELIA — CELESTIAL ARCHMAGE: Sunlit Phoenix with obsidian eclipse mantle & solar crown!
    // Carved gilded eclipse ring behind torso
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(-1, 0, 18.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Sculpted gilded-ivory phoenix torso
    const bodyG = ctx.createRadialGradient(6, -3, 2, 0, 0, 18);
    bodyG.addColorStop(0, '#fffbeb');
    bodyG.addColorStop(0.55, '#fde68a');
    bodyG.addColorStop(1, '#d97706');
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.bezierCurveTo(11, -9.5, -7, -8.5, -15, 0);
    ctx.bezierCurveTo(-7, 8.5, 11, 9.5, 19, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crimson & plum Archmage solar sigil chestplate
    ctx.fillStyle = '#581c87';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(1, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(1, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Swept 3-plume flame crown crest
    for (const off of [-1, 0, 1]) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(11, off * 2);
      ctx.lineTo(1, off * 9.5);
      ctx.stroke();
      ctx.strokeStyle = off === 0 ? '#fef08a' : '#f97316';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Golden falcon beak + fierce amber eyes
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(23.5, 0);
    ctx.lineTo(16, -2.8);
    ctx.lineTo(16, 2.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (const side of [-1, 1]) {
      ctx.fillStyle = '#3b0764';
      ctx.beginPath();
      ctx.arc(12.5, side * 3.4, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(12.7, side * 3.3, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'mizu') {
    // MIZU — CRYOMANCER: Hand-painted porcelain & vermilion Nishikigoi with individual scales & frost crown!
    const bodyG = ctx.createRadialGradient(6, -3, 2, -2, 0, 20);
    bodyG.addColorStop(0, '#ffffff');
    bodyG.addColorStop(0.65, '#e0f7fa');
    bodyG.addColorStop(1, '#7dd3fc');
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.bezierCurveTo(14, -9.8, -4, -10.5, -16, -3.5);
    ctx.lineTo(-16, 3.5);
    ctx.bezierCurveTo(-4, 10.5, 14, 9.8, 20, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hand-painted vermilion & cobalt Koi calico patches
    ctx.fillStyle = '#e04f3e';
    ctx.beginPath();
    ctx.ellipse(6, -2.2, 5.8, 4.4, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.ellipse(-4, 2.5, 5.4, 3.8, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Delicate hand-inked Koi scale arcs across dorsal ridge!
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.lineWidth = 1.0;
    for (let sx = 4; sx >= -11; sx -= 4.5) {
      for (let sy = -4.5; sy <= 4.5; sy += 4.5) {
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5, Math.PI * 0.55, Math.PI * 1.45);
        ctx.stroke();
      }
    }

    // Faceted ice crown crystal on brow
    ctx.fillStyle = '#bae6fd';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(15.5, 0);
    ctx.lineTo(12.2, -3);
    ctx.lineTo(9.2, 0);
    ctx.lineTo(12.2, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glossy obsidian Koi eyes with crisp white catchlights
    for (const side of [-1, 1]) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(13.2, side * 5.2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(13.9, side * 4.6, 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // VOLT — STORM ARTIFICER: Deep cobalt sea manta with riveted brass Tesla coils & glass reactor!
    const hullG = ctx.createRadialGradient(3, -2, 2, -2, 0, 22);
    hullG.addColorStop(0, '#38bdf8');
    hullG.addColorStop(0.45, '#1e3a5f');
    hullG.addColorStop(1, '#0c182b');
    ctx.fillStyle = hullG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.quadraticCurveTo(9, -12, -2, -21);
    ctx.quadraticCurveTo(-11, -12, -16, 0);
    ctx.quadraticCurveTo(-11, 12, -2, 21);
    ctx.quadraticCurveTo(9, 12, 15, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twin riveted burnished-brass Artificer Tesla coils mounted on wing shoulders!
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, side);
      const coilG = ctx.createLinearGradient(-4, 7, 6, 15);
      coilG.addColorStop(0, '#fde68a');
      coilG.addColorStop(0.5, '#b47824');
      coilG.addColorStop(1, '#5c380d');
      ctx.fillStyle = coilG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-4, 8, 9, 5.5, 2.5);
      ctx.fill();
      ctx.stroke();
      // Copper induction rings
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(0.5, 10.7, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Pale porcelain dorsal plate + glowing glass reactor diamond
    ctx.fillStyle = '#e0f2fe';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(3, -8.5);
    ctx.lineTo(-11, -4.5);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-11, 4.5);
    ctx.lineTo(3, 8.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brass-rimmed cyan-magenta core reactor
    ctx.fillStyle = '#d9a441';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(7.5, 0);
    ctx.lineTo(1, -5.5);
    ctx.lineTo(-5.5, 0);
    ctx.lineTo(1, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e879f9';
    ctx.beginPath();
    ctx.arc(1, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(1.8, -0.7, 1.0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return c;
}

// ============================================================================
// 5. HIGH-RES SHADED & INKED ENEMY & BOSS SPRITES (NO MORE FLAT POLYGONS!)
// ============================================================================

function paintEnemySprite(key: EnemySpriteKey): HTMLCanvasElement {
  const isBoss = key.startsWith('boss_');
  const S = isBoss ? 192 : 112;
  const cx = S / 2;
  const cy = S / 2;
  const [c, ctx] = makeCanvas(S, S);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(isBoss ? 2.2 : 2.35, isBoss ? 2.2 : 2.35);

  const INK = '#120d18';

  if (key === 'moth') {
    // Velvet shaded dusk moth thorax + ornate eyespot wings
    const bodyG = ctx.createRadialGradient(2, -1, 1, 0, 0, 12);
    bodyG.addColorStop(0, '#6366f1');
    bodyG.addColorStop(0.6, '#312e81');
    bodyG.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(6.5, side * 2.2, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'crow') {
    // Sleek inked raven body with glossy slate plumage + ivory beak
    const bodyG = ctx.createLinearGradient(-10, -6, 12, 6);
    bodyG.addColorStop(0, '#475569');
    bodyG.addColorStop(0.5, '#1e1b2e');
    bodyG.addColorStop(1, '#0f0c18');
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.quadraticCurveTo(4, -7.5, -11, 0);
    ctx.quadraticCurveTo(4, 7.5, 13, 0);
    ctx.fill();
    ctx.stroke();
    // Ivory hooked beak
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(11, -3.2);
    ctx.lineTo(11, 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(7.5, side * 2.6, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'beetle') {
    // Glossy armored obsidian-amethyst scarab carapace with brass rivets & specular glint!
    const shellG = ctx.createRadialGradient(4, -4, 2, 0, 0, 16);
    shellG.addColorStop(0, '#7c3aed');
    shellG.addColorStop(0.5, '#2e1065');
    shellG.addColorStop(1, '#0f0720');
    ctx.fillStyle = shellG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14.5, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Specular armor shine
    ctx.fillStyle = 'rgba(233, 213, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(3, -5, 6.5, 2.8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Split carapace gold rune line
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-11, 0);
    ctx.stroke();
    // Twin curved golden mandibles
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#eab308';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(11, side * 4.5);
      ctx.quadraticCurveTo(18, side * 8.5, 16.5, side * 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (key === 'splitter') {
    // Translucent watercolor abyssal jellyfish bell with glowing bioluminescent ribs!
    const bellG = ctx.createRadialGradient(4, -3, 2, 0, 0, 16);
    bellG.addColorStop(0, 'rgba(167, 243, 208, 0.92)');
    bellG.addColorStop(0.55, 'rgba(20, 184, 166, 0.82)');
    bellG.addColorStop(1, 'rgba(15, 58, 72, 0.95)');
    ctx.fillStyle = bellG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.bezierCurveTo(12, -13, -7, -14, -10, -10);
    ctx.quadraticCurveTo(-5, 0, -10, 10);
    ctx.bezierCurveTo(-7, 14, 12, 13, 15, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glossy inner nucleus
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(3, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'caster') {
    // Tattered hooded ink-wash Lantern Wraith with carved porcelain spirit mask!
    const cloakG = ctx.createLinearGradient(-16, 0, 12, 0);
    cloakG.addColorStop(0, '#1c1926');
    cloakG.addColorStop(0.6, '#43284f');
    cloakG.addColorStop(1, '#7c2d12');
    ctx.fillStyle = cloakG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.quadraticCurveTo(4, -13.5, -16, -9);
    ctx.lineTo(-11, 0);
    ctx.lineTo(-16, 9);
    ctx.quadraticCurveTo(4, 13.5, 13, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Porcelain Noh Mask
    ctx.fillStyle = '#f5efe6';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(5, 0, 6.2, 7.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(6.5, side * 2.8, 1.8, 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'bramble') {
    // Carved ancient moss-bark forest golem with amber eyes!
    const barkG = ctx.createRadialGradient(3, -3, 2, 0, 0, 16);
    barkG.addColorStop(0, '#3f6212');
    barkG.addColorStop(0.6, '#1a3826');
    barkG.addColorStop(1, '#0c1c13');
    ctx.fillStyle = barkG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(7, -13);
    ctx.lineTo(-12, -10);
    ctx.lineTo(-15, 0);
    ctx.lineTo(-12, 10);
    ctx.lineTo(7, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(6.5, side * 4.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'pulsar') {
    // Burnished celestial brass-and-obsidian gazing orb
    const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 15);
    g.addColorStop(0, '#6d28d9');
    g.addColorStop(0.6, '#1e1342');
    g.addColorStop(1, '#090418');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'nautilus') {
    // Painted spiral coral-and-teal chambered nautilus shell!
    const g = ctx.createRadialGradient(4, -4, 2, 0, 0, 16);
    g.addColorStop(0, '#5eead4');
    g.addColorStop(0.55, '#0f766e');
    g.addColorStop(1, '#082f49');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Painted Fibonacci shell chambers
    ctx.strokeStyle = '#ccfbf1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-2, -2, 8.5, 0, Math.PI * 1.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-3, -2, 4.2, 0, Math.PI * 1.8);
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(8.5, side * 5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'oni_mask') {
    // Lacquered Crimson & Ivory Japanese Oni Noh Mask with curved gold horns!
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#eab308';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(5, side * 7);
      ctx.quadraticCurveTo(18, side * 16, 17, side * 9);
      ctx.lineTo(2, side * 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    const maskG = ctx.createRadialGradient(4, -2, 2, 0, 0, 16);
    maskG.addColorStop(0, '#fff5f5');
    maskG.addColorStop(0.55, '#fda4af');
    maskG.addColorStop(1, '#881337');
    ctx.fillStyle = maskG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.quadraticCurveTo(8, -14, -12, -10.5);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-12, 10.5);
    ctx.quadraticCurveTo(8, 14, 15, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Fierce gilded slit eyes + crimson forehead kumadori markings
    ctx.strokeStyle = '#9f1239';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(1, 0);
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(5, side * 3.2);
      ctx.lineTo(1, side * 8.2);
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  } else if (key === 'sun_golem') {
    // Burnished bronze & obsidian Sun Sentinel monolith
    const g = ctx.createLinearGradient(-14, -14, 14, 14);
    g.addColorStop(0, '#f59e0b');
    g.addColorStop(0.5, '#7c2d12');
    g.addColorStop(1, '#1c0f08');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      if (i === 0) ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15);
      else ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'boss_serpent') {
    // Ornate Painted Porcelain Dragon-Serpent Boss Head with Crimson Horns!
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#e04f3e';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, side * 14);
      ctx.quadraticCurveTo(-24, side * 30, -32, side * 18);
      ctx.quadraticCurveTo(-20, side * 16, -12, side * 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(8, -6, 4, 0, 0, 32);
    g.addColorStop(0, '#fffdf8');
    g.addColorStop(0.65, '#e8dfd1');
    g.addColorStop(1, '#9f8f7c');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(32, 0);
    ctx.quadraticCurveTo(14, -24, -18, -16);
    ctx.lineTo(-22, 0);
    ctx.lineTo(-18, 16);
    ctx.quadraticCurveTo(14, 24, 32, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#e04f3e';
      ctx.beginPath();
      ctx.ellipse(9, side * 8.5, 4.8, 3, side * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(10, side * 8.3, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'boss_boar') {
    // Iron-clad Eclipse Boar Juggernaut with curved ivory tusks & war-paint!
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(22, side * 12);
      ctx.quadraticCurveTo(40, side * 26, 32, side * 28);
      ctx.quadraticCurveTo(22, side * 22, 12, side * 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(6, -8, 4, 0, 0, 34);
    g.addColorStop(0, '#7c2d12');
    g.addColorStop(0.55, '#3b150e');
    g.addColorStop(1, '#140807');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(32, 0);
    ctx.quadraticCurveTo(16, -28, -24, -22);
    ctx.lineTo(-32, 0);
    ctx.lineTo(-24, 22);
    ctx.quadraticCurveTo(16, 28, 32, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(15, side * 9, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'boss_mantis') {
    // Regal Amethyst & Gold Void Mantis Boss Carapace
    const g = ctx.createRadialGradient(6, -6, 3, 0, 0, 30);
    g.addColorStop(0, '#c084fc');
    g.addColorStop(0.55, '#4c1d95');
    g.addColorStop(1, '#190a36');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(2, -20);
    ctx.lineTo(-28, 0);
    ctx.lineTo(2, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(12, side * 6, 3.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'thief') {
    // Gleaming Golden Silk Thief — ornate gilded satchel spirit with fluttering wings!
    const g = ctx.createRadialGradient(2, -3, 2, 0, 0, 15);
    g.addColorStop(0, '#fffbeb');
    g.addColorStop(0.55, '#fbbf24');
    g.addColorStop(1, '#b45309');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-2, 0, 13, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#cf3a2b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(8, -6);
    ctx.lineTo(8, 6);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(3, -3.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Void Mite
    const g = ctx.createRadialGradient(2, -2, 1, 0, 0, 10);
    g.addColorStop(0, '#5eead4');
    g.addColorStop(0.6, '#134e4a');
    g.addColorStop(1, '#042f2e');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(0, -8);
    ctx.lineTo(-10, 0);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
  return c;
}

// ============================================================================
// 6. HIGH-RES SHADED & INKED BATTLEFIELD SUMMON SPRITES (BALLISTA, MORTAR, GOLEM...)
// ============================================================================

function paintSummonSprite(kind: SummonKind): HTMLCanvasElement {
  const S = 128;
  const cx = S / 2;
  const cy = S / 2;
  const [c, ctx] = makeCanvas(S, S);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(2.15, 2.15);
  const INK = '#16111d';

  if (kind === 'ballista') {
    // Hand-painted carved oak & burnished brass siege ballista chassis!
    // Carved wood-and-iron central stock facing +X
    const woodG = ctx.createLinearGradient(-16, -6, 16, 6);
    woodG.addColorStop(0, '#78350f');
    woodG.addColorStop(0.5, '#b45309');
    woodG.addColorStop(1, '#451a03');
    ctx.fillStyle = woodG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-16, -4.5, 34, 9, 3);
    ctx.fill();
    ctx.stroke();

    // Swept laminate-and-brass crossbow prod arms
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, -19);
    ctx.quadraticCurveTo(14, 0, 6, 19);
    ctx.stroke();

    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3.6;
    ctx.stroke();

    // Bronze tripod ring mount
    ctx.fillStyle = '#d9a441';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-2, 0, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c4b5fd';
    ctx.beginPath();
    ctx.arc(-2, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'mortar') {
    // Cast bronze & gilded obsidian siege mortar cauldron!
    const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 17);
    g.addColorStop(0, '#f59e0b');
    g.addColorStop(0.55, '#78350f');
    g.addColorStop(1, '#271206');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing molten firing bore
    ctx.fillStyle = '#180c08';
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'golem') {
    // Sculpted mossy-slate Rune Guardian Golem bust with glowing inlaid gold glyphs!
    const stoneG = ctx.createRadialGradient(-4, -5, 2, 0, 0, 19);
    stoneG.addColorStop(0, '#94a3b8');
    stoneG.addColorStop(0.55, '#475569');
    stoneG.addColorStop(1, '#1e293b');
    ctx.fillStyle = stoneG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(15, -9);
    ctx.lineTo(17, 7);
    ctx.lineTo(7, 17);
    ctx.lineTo(-7, 17);
    ctx.lineTo(-17, 7);
    ctx.lineTo(-15, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing inlaid astral chest glyph + golden slit visor
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 2);
    ctx.lineTo(0, 11);
    ctx.lineTo(-6, 2);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-4.5, -5, 2.1, 0, Math.PI * 2);
    ctx.arc(4.5, -5, 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'gatling') {
    // Clockwork multi-barrel brass & obsidian rotary Gatling repeater!
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(-4, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 3 parallel rotary barrels facing +X
    for (const yOff of [-5, 0, 5]) {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.roundRect(1, yOff - 2, 18, 4, 1.5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(-4, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'tesla') {
    // Floating Obsidian Arcane Tesla Pylon with glowing violet coil rings!
    const obG = ctx.createLinearGradient(-8, -19, 8, 19);
    obG.addColorStop(0, '#c4b5fd');
    obG.addColorStop(0.5, '#3b0764');
    obG.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = obG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(10, -4);
    ctx.lineTo(7, 16);
    ctx.lineTo(-7, 16);
    ctx.lineTo(-10, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-9, -6);
    ctx.lineTo(9, -6);
    ctx.moveTo(-8, 2);
    ctx.lineTo(8, 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -14, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'brazier') {
    // Rotating iron Hellfire Brazier furnace with emerald-fire vents!
    const brG = ctx.createRadialGradient(-3, -3, 2, 0, 0, 15);
    brG.addColorStop(0, '#34d399');
    brG.addColorStop(0.45, '#065f46');
    brG.addColorStop(1, '#1c1917');
    ctx.fillStyle = brG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Dual iron nozzles
    ctx.fillStyle = '#57534e';
    ctx.beginPath();
    ctx.roundRect(7, -4.5, 11, 9, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a7f3d0';
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'gravityTurret') {
    // Hovering runic Gravity-Well Sentinel orb with orbiting brass rings!
    ctx.strokeStyle = '#c4b5fd';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 9, 0.4, 0, Math.PI * 2);
    ctx.stroke();
    const grG = ctx.createRadialGradient(-3, -3, 1, 0, 0, 11);
    grG.addColorStop(0, '#e0e7ff');
    grG.addColorStop(0.45, '#4338ca');
    grG.addColorStop(1, '#09071a');
    ctx.fillStyle = grG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'emberMite') {
    // Hyper-fast spider-like clockwork Volatile Ember-Mite bomber!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    for (const side of [-1, 1]) {
      for (const leg of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.moveTo(leg * 0.5, side * 4);
        ctx.lineTo(leg * 1.4, side * 12);
        ctx.stroke();
      }
    }
    const emG = ctx.createRadialGradient(-2, -2, 1, 0, 0, 9);
    emG.addColorStop(0, '#fef08a');
    emG.addColorStop(0.55, '#f97316');
    emG.addColorStop(1, '#431407');
    ctx.fillStyle = emG;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'crystalGolem') {
    // Floating crystalline Soul-Crystal Golem helper & gem harvester!
    const crG = ctx.createLinearGradient(-10, -16, 10, 16);
    crG.addColorStop(0, '#e0f2fe');
    crG.addColorStop(0.5, '#38bdf8');
    crG.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = crG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(12, -3);
    ctx.lineTo(8, 15);
    ctx.lineTo(-8, 15);
    ctx.lineTo(-12, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -3, 3.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'mineLayer') {
    // Hovering automated Proximity Mine-Layer drum chassis!
    const mlG = ctx.createRadialGradient(-3, -3, 1, 0, 0, 12);
    mlG.addColorStop(0, '#fda4af');
    mlG.addColorStop(0.5, '#881337');
    mlG.addColorStop(1, '#1f0b14');
    ctx.fillStyle = mlG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-12, -10, 24, 20, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'shadowMine') {
    // Armed spiked Shadow-Mine with glowing magenta-red detonator eye!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * 2 * k) / 6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
      ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
      ctx.stroke();
    }
    ctx.fillStyle = '#2e1065';
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'fireWisp') {
    // Sentient swirling golden-white Volatile Fire-Wisp orb!
    const fwG = ctx.createRadialGradient(-2, -2, 1, 0, 0, 12);
    fwG.addColorStop(0, '#ffffff');
    fwG.addColorStop(0.42, '#fde047');
    fwG.addColorStop(0.78, '#f97316');
    fwG.addColorStop(1, '#7c2d12');
    ctx.fillStyle = fwG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Swirling flame crest
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, -1.8, 0.8);
    ctx.stroke();
  } else if (kind === 'hydra') {
    // Coiled 3-headed serpentine ruby-gold Cinder Hydra elemental!
    ctx.fillStyle = '#7c2d12';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 9, 14, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Three serpentine fiery necks + dragon heads
    const heads: Array<[number, number]> = [
      [-10, -10],
      [0, -16],
      [10, -10],
    ];
    for (const [hx, hy] of heads) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx * 0.25, 6);
      ctx.quadraticCurveTo(hx * 1.15, -2, hx, hy);
      ctx.stroke();
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(hx, hy, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(hx, hy - 1, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'prism') {
    // Brass-mounted faceted crystal Laser Prism turret!
    ctx.fillStyle = '#b47824';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const cryG = ctx.createLinearGradient(-10, -12, 10, 12);
    cryG.addColorStop(0, '#ffffff');
    cryG.addColorStop(0.5, '#38bdf8');
    cryG.addColorStop(1, '#0369a1');
    ctx.fillStyle = cryG;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(12, 0);
    ctx.lineTo(0, 16);
    ctx.lineTo(-12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'arcMine') {
    // Riveted brass naval-style induction Arc Mine
    const g = ctx.createRadialGradient(-3, -3, 1, 0, 0, 12);
    g.addColorStop(0, '#fde68a');
    g.addColorStop(0.5, '#92400e');
    g.addColorStop(1, '#291509');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * 2 * k) / 6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
      ctx.lineTo(Math.cos(a) * 14.5, Math.sin(a) * 14.5);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'sigil') {
    // Painted calligraphic crimson-gold arcane seal
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      for (let v = 0; v < 3; v++) {
        const a = (Math.PI * 2 * v) / 3 + (k * Math.PI) / 3;
        if (v === 0) ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15);
        else ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
      }
      ctx.closePath();
      ctx.stroke();
    }
  } else {
    // Paladin War-Banner: bronze plinth + flowing painted jade-gold tapestry!
    ctx.fillStyle = '#b47824';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 10, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pennant cloth
    const banG = ctx.createLinearGradient(0, -22, 16, 4);
    banG.addColorStop(0, '#34d399');
    banG.addColorStop(0.6, '#047857');
    banG.addColorStop(1, '#064e3b');
    ctx.fillStyle = banG;
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(18, -16);
    ctx.lineTo(13, -7);
    ctx.lineTo(18, 1);
    ctx.lineTo(0, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Spear shaft
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 11);
    ctx.lineTo(0, -24);
    ctx.stroke();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.restore();
  return c;
}

// ============================================================================
// 7. CINEMATIC WASHI PAPER GRAIN, VIGNETTE & SOFT BLOOM TEXTURES
// ============================================================================

function paintPaperGrain(): Texture {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  const rand = mulberry32(909);
  const img = ctx.createImageData(S, S);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 160 + Math.floor((rand() - 0.5) * 95);
    d[i] = v;
    d[i + 1] = v - 4;
    d[i + 2] = v - 12;
    d[i + 3] = 22;
  }
  ctx.putImageData(img, 0, 0);
  // Subtle organic horizontal paper fibers
  ctx.strokeStyle = 'rgba(245, 236, 218, 0.08)';
  ctx.lineWidth = 0.8;
  for (let f = 0; f < 40; f++) {
    const x = rand() * S;
    const y = rand() * S;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 12 + rand() * 24, y + (rand() - 0.5) * 4);
    ctx.stroke();
  }
  return Texture.from(c);
}

function paintVignette(): Texture {
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, S * 0.28, S / 2, S / 2, S * 0.68);
  g.addColorStop(0, 'rgba(12, 10, 16, 0)');
  g.addColorStop(0.65, 'rgba(12, 10, 16, 0.16)');
  g.addColorStop(1, 'rgba(10, 8, 14, 0.72)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return Texture.from(c);
}

function paintSoftGlow(): Texture {
  const size = 128;
  const [c, ctx] = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.38)');
  grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.08)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return Texture.from(c);
}

/**
 * Returns the cached pure Canvas2D painted sprites, biome floors, decals & summons.
 * Shared zero-cost between the PixiJS WebGL atlas and the live Classes Skill Demo Player!
 */
export function getPreviewArtCache(): PreviewArtCache {
  if (sharedPreviewCache) return sharedPreviewCache;

  const floors: Record<MapId, HTMLCanvasElement> = {
    whispering_grove: paintWhisperingGroveFloor(),
    sakura_shrine: paintSakuraShrineFloor(),
    sunken_sanctum: paintSunkenSanctumFloor(),
    solar_citadel: paintSolarCitadelFloor(),
    astral_nebula: paintAstralNebulaFloor(),
  };

  const decals: Record<DecalKind, HTMLCanvasElement> = {
    crater: paintDecal('crater'),
    scorch: paintDecal('scorch'),
    frost: paintDecal('frost'),
    ink: paintDecal('ink'),
  };

  const spirits: Record<SpiritId, HTMLCanvasElement> = {
    kori: paintSpiritSprite('kori'),
    mizu: paintSpiritSprite('mizu'),
    volt: paintSpiritSprite('volt'),
    noctis: paintSpiritSprite('noctis'),
    sylva: paintSpiritSprite('sylva'),
    aurelia: paintSpiritSprite('aurelia'),
  };

  const enemyKeys: EnemySpriteKey[] = [
    'moth',
    'crow',
    'beetle',
    'splitter',
    'caster',
    'mite',
    'bramble',
    'pulsar',
    'nautilus',
    'oni_mask',
    'sun_golem',
    'thief',
    'boss',
    'boss_serpent',
    'boss_boar',
    'boss_mantis',
  ];
  const enemies = {} as Record<EnemySpriteKey, HTMLCanvasElement>;
  for (const k of enemyKeys) {
    enemies[k] = paintEnemySprite(k);
  }

  const summonKeys: SummonKind[] = [
    'ballista',
    'gatling',
    'tesla',
    'brazier',
    'gravityTurret',
    'mortar',
    'golem',
    'emberMite',
    'crystalGolem',
    'mineLayer',
    'shadowMine',
    'fireWisp',
    'hydra',
    'prism',
    'arcMine',
    'sigil',
    'banner',
  ];
  const summons = {} as Record<SummonKind, HTMLCanvasElement>;
  for (const k of summonKeys) {
    summons[k] = paintSummonSprite(k);
  }

  sharedPreviewCache = { floors, decals, spirits, enemies, summons };
  return sharedPreviewCache;
}

/**
 * Bakes all seamless painted biome floors, parallax overlays, persistent ground decals,
 * and high-DPI shaded/inked character, enemy, boss & summon sprites once on mount.
 */
export function buildPainterlyAtlas(): PainterlyAtlas {
  const cache = getPreviewArtCache();

  const floors: Record<MapId, Texture> = {
    whispering_grove: Texture.from(cache.floors.whispering_grove),
    sakura_shrine: Texture.from(cache.floors.sakura_shrine),
    sunken_sanctum: Texture.from(cache.floors.sunken_sanctum),
    solar_citadel: Texture.from(cache.floors.solar_citadel),
    astral_nebula: Texture.from(cache.floors.astral_nebula),
  };

  const overlays: Record<MapId, Texture> = {
    whispering_grove: paintOverlay('whispering_grove'),
    sakura_shrine: paintOverlay('sakura_shrine'),
    sunken_sanctum: paintOverlay('sunken_sanctum'),
    solar_citadel: paintOverlay('solar_citadel'),
    astral_nebula: paintOverlay('astral_nebula'),
  };

  const decals: Record<DecalKind, Texture> = {
    crater: Texture.from(cache.decals.crater),
    scorch: Texture.from(cache.decals.scorch),
    frost: Texture.from(cache.decals.frost),
    ink: Texture.from(cache.decals.ink),
  };

  const spirits: Record<SpiritId, Texture> = {
    kori: Texture.from(cache.spirits.kori),
    mizu: Texture.from(cache.spirits.mizu),
    volt: Texture.from(cache.spirits.volt),
    noctis: Texture.from(cache.spirits.noctis),
    sylva: Texture.from(cache.spirits.sylva),
    aurelia: Texture.from(cache.spirits.aurelia),
  };

  const enemies = {} as Record<EnemySpriteKey, Texture>;
  for (const k of Object.keys(cache.enemies) as EnemySpriteKey[]) {
    enemies[k] = Texture.from(cache.enemies[k]);
  }

  const summons = {} as Record<SummonKind, Texture>;
  for (const k of Object.keys(cache.summons) as SummonKind[]) {
    summons[k] = Texture.from(cache.summons[k]);
  }

  const paperGrain = paintPaperGrain();
  const vignette = paintVignette();
  const softGlow = paintSoftGlow();

  const destroy = () => {
    for (const t of Object.values(floors)) t.destroy(true);
    for (const t of Object.values(overlays)) t.destroy(true);
    for (const t of Object.values(decals)) t.destroy(true);
    for (const t of Object.values(spirits)) t.destroy(true);
    for (const t of Object.values(enemies)) t.destroy(true);
    for (const t of Object.values(summons)) t.destroy(true);
    paperGrain.destroy(true);
    vignette.destroy(true);
    softGlow.destroy(true);
  };

  return {
    floors,
    overlays,
    decals,
    spirits,
    enemies,
    summons,
    paperGrain,
    vignette,
    softGlow,
    destroy,
  };
}
