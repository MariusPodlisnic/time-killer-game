import type { Graphics } from 'pixi.js';
import type { MapId } from '../core/types';
import { getMapDefinition } from '../data/biomes';

/** Fast deterministic 2D integer hash -> [0, 1) so infinite world tiles never pop or flicker */
function hash2(cx: number, cy: number, salt = 0): number {
  let n = Math.imul(cx, 374761393) + Math.imul(cy, 668265263) + Math.imul(salt, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/**
 * 1. Far Atmospheric Sky / Backdrop Layer (screen-space with gentle 0.14x camera parallax).
 * Gives every Realm an unforgettable handcrafted centerpiece & atmospheric depth
 * visible both during gameplay and behind the Main Menu Sanctuary Showcase!
 */
export function drawBiomeBackdrop(
  bgG: Graphics,
  w: number,
  h: number,
  mapId: MapId,
  camX: number,
  camY: number,
  time: number,
): void {
  const biome = getMapDefinition(mapId);
  const px = -((camX * 0.08) % (w * 0.6));
  const py = -((camY * 0.08) % (h * 0.6));

  // Subtle atmospheric lighting tint over the painted biome floor (preserves full terrain texture!)
  bgG.circle(w * 0.5, h * 0.42, Math.max(w, h) * 0.56).fill({ color: biome.bgCenter, alpha: 0.14 });

  if (mapId === 'whispering_grove') {
    // Moonlit enchanted forest mist pools + slanted silver-emerald moonbeams!
    bgG.ellipse(w * 0.22 + px * 0.2, h * 0.28 + py * 0.2, w * 0.48, h * 0.24).fill({
      color: 0x064e3b,
      alpha: 0.28,
    });
    bgG.ellipse(w * 0.78 - px * 0.18, h * 0.72 - py * 0.18, w * 0.46, h * 0.26).fill({
      color: 0x0f3b32,
      alpha: 0.24,
    });

    // 4 Slanted ethereal moonbeams drifting through canopy
    for (let i = 0; i < 4; i++) {
      const sway = Math.sin(time * 0.45 + i * 1.7) * 18;
      const topX = w * (0.18 + i * 0.26) + sway;
      bgG
        .poly([
          topX - 28, -10,
          topX + 36, -10,
          topX - 95, h + 10,
          topX - 185, h + 10,
        ])
        .fill({ color: 0xa7f3d0, alpha: 0.032 + (i % 2) * 0.014 });
    }

    // Soft pale full moon high in the mist
    const mx = w * 0.78 + px * 0.08;
    const my = h * 0.17 + py * 0.08;
    bgG.circle(mx, my, 52).fill({ color: 0x6ee7b7, alpha: 0.08 });
    bgG.circle(mx, my, 24).fill({ color: 0xd1fae5, alpha: 0.18 });
  } else if (mapId === 'astral_nebula') {
    // Rich swirling cosmic nebula clouds (violet, magenta, cyan)
    const nebulae = [
      { x: w * 0.24, y: h * 0.3, rx: w * 0.44, ry: h * 0.22, col: 0x6d28d9, a: 0.2 },
      { x: w * 0.74, y: h * 0.58, rx: w * 0.42, ry: h * 0.25, col: 0x0e7490, a: 0.17 },
      { x: w * 0.52, y: h * 0.22, rx: w * 0.34, ry: h * 0.18, col: 0xa21caf, a: 0.14 },
    ];
    for (let i = 0; i < nebulae.length; i++) {
      const n = nebulae[i];
      const drift = Math.sin(time * 0.3 + i * 2) * 14;
      bgG.ellipse(n.x + px * 0.22 + drift, n.y + py * 0.22, n.rx, n.ry).fill({
        color: n.col,
        alpha: n.a,
      });
    }

    // Iconic Distant Ringed Gas Giant Planet + Twin Moons!
    const planetX = w * 0.76 + px * 0.09;
    const planetY = h * 0.2 + py * 0.09;
    const pr = 34;
    // Back half of planetary ring
    bgG.ellipse(planetX, planetY, pr * 2.05, pr * 0.48).stroke({
      color: 0x67e8f9,
      width: 4.5,
      alpha: 0.18,
    });
    bgG.ellipse(planetX, planetY, pr * 1.65, pr * 0.36).stroke({
      color: 0xe879f9,
      width: 2.2,
      alpha: 0.2,
    });
    // Planet sphere + illuminated crescent rim
    bgG.circle(planetX, planetY, pr).fill({ color: 0x1e1342, alpha: 0.72 });
    bgG.circle(planetX - 6, planetY - 5, pr * 0.84).fill({ color: 0x4c1d95, alpha: 0.34 });
    bgG.circle(planetX, planetY, pr).stroke({ color: 0xa78bfa, width: 1.5, alpha: 0.35 });
    // Orbiting tiny moon
    const moonA = time * 0.25;
    bgG
      .circle(planetX + Math.cos(moonA) * (pr * 2.2), planetY + Math.sin(moonA) * (pr * 0.7), 4.2)
      .fill({ color: 0xe0e7ff, alpha: 0.45 });

    // Occasional sleek diagonal shooting star across deep space!
    const cycle = (time * 0.35) % 4;
    if (cycle < 0.45) {
      const t = cycle / 0.45;
      const sx = w * 0.85 - t * w * 0.55;
      const sy = h * 0.1 + t * h * 0.25;
      bgG
        .moveTo(sx, sy)
        .lineTo(sx + 58, sy - 26)
        .stroke({ color: 0xbae6fd, width: 1.8, alpha: Math.sin(t * Math.PI) * 0.55, cap: 'round' });
    }
  } else if (mapId === 'sunken_sanctum') {
    // Deep bioluminescent ocean abyss + swaying volumetric surface light shafts (god rays)!
    bgG.ellipse(w * 0.5, h * 0.08, w * 0.65, h * 0.25).fill({ color: 0x0e7490, alpha: 0.24 });
    for (let i = 0; i < 5; i++) {
      const sway = Math.sin(time * 0.7 + i * 1.4) * 24;
      const xTop = w * (0.1 + i * 0.2) + sway;
      bgG
        .poly([
          xTop - 16, -10,
          xTop + 26, -10,
          xTop + 90 + sway * 0.5, h * 0.92,
          xTop - 45 + sway * 0.5, h * 0.92,
        ])
        .fill({ color: 0x5eead4, alpha: 0.036 + (i % 2) * 0.015 });
    }
    // Distant deep-sea trench shadows
    bgG.ellipse(w * 0.2, h * 0.85, w * 0.45, h * 0.18).fill({ color: 0x02121c, alpha: 0.45 });
  } else if (mapId === 'sakura_shrine') {
    // Warm twilight plum-rose dusk clouds + luminous crescent moon!
    bgG.ellipse(w * 0.3 + px * 0.18, h * 0.26 + py * 0.18, w * 0.48, h * 0.2).fill({
      color: 0x831843,
      alpha: 0.22,
    });
    bgG.ellipse(w * 0.72 - px * 0.16, h * 0.68 - py * 0.16, w * 0.46, h * 0.22).fill({
      color: 0x581c87,
      alpha: 0.18,
    });
    // Sculpted pale-gold crescent twilight moon
    const mx = w * 0.22 + px * 0.08;
    const my = h * 0.17 + py * 0.08;
    bgG.circle(mx, my, 46).fill({ color: 0xf472b6, alpha: 0.1 });
    bgG.circle(mx, my, 24).fill({ color: 0xfef3c7, alpha: 0.26 });
    bgG.circle(mx + 9, my - 5, 21).fill({ color: biome.bgEdge, alpha: 0.92 });
  } else {
    // Solar Citadel: Dramatic Total Solar Eclipse hanging in deep obsidian-amber sky!
    bgG.ellipse(w * 0.5 + px * 0.15, h * 0.34 + py * 0.15, w * 0.52, h * 0.28).fill({
      color: 0x7c2d12,
      alpha: 0.24,
    });
    const ex = w * 0.76 + px * 0.08;
    const ey = h * 0.19 + py * 0.08;
    const pulse = 1 + Math.sin(time * 2.2) * 0.05;
    bgG.circle(ex, ey, 62 * pulse).fill({ color: 0xf97316, alpha: 0.1 });
    bgG.circle(ex, ey, 36 * pulse).fill({ color: 0xfde047, alpha: 0.18 });
    bgG.circle(ex, ey, 28).fill({ color: 0x0c0604, alpha: 0.95 }).stroke({
      color: 0xfbbf24,
      width: 2.2,
      alpha: 0.55,
    });
    // Diagonal corona flare streak through the eclipse
    bgG
      .moveTo(ex - 72 * pulse, ey - 18)
      .lineTo(ex + 72 * pulse, ey + 18)
      .stroke({ color: 0xfef08a, width: 2.2, alpha: 0.24, cap: 'round' });
  }
}

/**
 * 2. World-Space Procedural Terrain / Ground Layer (drawn inside `worldLayer` or camera-aligned
 * `gridGraphics` so it scrolls 1:1 with the player across an infinite handcrafted world!).
 * Replaces the generic square grid with bespoke biome architecture, flora, constellations,
 * underwater caustics, zen pavers, and fractured gilded temple tiles.
 */
export function drawBiomeGround(
  g: Graphics,
  w: number,
  h: number,
  mapId: MapId,
  camX: number,
  camY: number,
  camZoom: number,
  time: number,
): void {
  const tile = 160;
  const halfW = (w / 2) / camZoom + tile;
  const halfH = (h / 2) / camZoom + tile;
  const minCx = Math.floor((camX - halfW) / tile);
  const maxCx = Math.floor((camX + halfW) / tile);
  const minCy = Math.floor((camY - halfH) / tile);
  const maxCy = Math.floor((camY + halfH) / tile);

  // Convert world point to screen-space inside gridGraphics (which sits behind worldLayer)
  const toScreen = (wx: number, wy: number): [number, number] => [
    w / 2 + (wx - camX) * camZoom,
    h / 2 + (wy - camY) * camZoom,
  ];

  if (mapId === 'whispering_grove') {
    // Organic mossy clearings, stepping flagstones, glowing root veins & stylized ferns!
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const h1 = hash2(cx, cy, 1);
        const h2 = hash2(cx, cy, 2);
        const h3 = hash2(cx, cy, 3);
        const wx = cx * tile + 32 + h1 * (tile - 64);
        const wy = cy * tile + 32 + h2 * (tile - 64);
        const [sx, sy] = toScreen(wx, wy);

        // Soft mossy meadow ring
        if (h3 < 0.48) {
          const mr = (34 + h1 * 34) * camZoom;
          g.ellipse(sx, sy, mr, mr * 0.72).fill({ color: 0x10b981, alpha: 0.065 });
          g.ellipse(sx, sy, mr * 0.6, mr * 0.44).stroke({ color: 0x34d399, width: 1, alpha: 0.09 });
        }

        // Ancient stepping flagstones + faint glowing underground root filament
        if (h3 >= 0.48 && h3 < 0.8) {
          for (let s = 0; s < 3; s++) {
            const ox = (s - 1) * 24 * camZoom;
            const oy = Math.sin(s * 1.4 + h1 * 6) * 10 * camZoom;
            g.ellipse(sx + ox, sy + oy, 11 * camZoom, 7.5 * camZoom)
              .fill({ color: 0x132b26, alpha: 0.42 })
              .stroke({ color: 0x34d399, width: 1, alpha: 0.14 });
          }
        } else if (h3 >= 0.8) {
          // Stylized glowing moonlit fern rosette + tiny golden forest mushroom dots
          for (let leaf = 0; leaf < 5; leaf++) {
            const a = h1 * Math.PI * 2 + (Math.PI * 2 * leaf) / 5;
            const lx = sx + Math.cos(a) * 18 * camZoom;
            const ly = sy + Math.sin(a) * 18 * camZoom;
            g.moveTo(sx, sy).lineTo(lx, ly).stroke({ color: 0x34d399, width: 2.2 * camZoom, alpha: 0.18, cap: 'round' });
          }
          g.circle(sx, sy, 3.2 * camZoom).fill({ color: 0xfde047, alpha: 0.28 + Math.sin(time * 2.5 + h2 * 6) * 0.12 });
        }

        // Connect neighboring glowing root veins subtly
        if (hash2(cx, cy, 9) < 0.45) {
          const nwx = (cx + 1) * tile + 32 + hash2(cx + 1, cy, 1) * (tile - 64);
          const nwy = cy * tile + 32 + hash2(cx + 1, cy, 2) * (tile - 64);
          const [nx, ny] = toScreen(nwx, nwy);
          g.moveTo(sx, sy).lineTo(nx, ny).stroke({ color: 0x34d399, width: 1.2, alpha: 0.08 });
        }
      }
    }
  } else if (mapId === 'astral_nebula') {
    // Handcrafted Constellation Network + Subtle Celestial Astrolabe Rings!
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const h1 = hash2(cx, cy, 11);
        const h2 = hash2(cx, cy, 12);
        const h3 = hash2(cx, cy, 13);
        const wx = cx * tile + 24 + h1 * (tile - 48);
        const wy = cy * tile + 24 + h2 * (tile - 48);
        const [sx, sy] = toScreen(wx, wy);

        // Twinkling constellation anchor star
        const tw = 0.25 + 0.35 * Math.abs(Math.sin(time * 1.8 + h3 * 12));
        g.circle(sx, sy, (2.2 + h3 * 1.8) * camZoom).fill({ color: h3 > 0.65 ? 0xfde68a : 0xbae6fd, alpha: tw });

        // Connect stars into delicate geometric constellations!
        if (h3 < 0.62) {
          const rx = (cx + 1) * tile + 24 + hash2(cx + 1, cy, 11) * (tile - 48);
          const ry = cy * tile + 24 + hash2(cx + 1, cy, 12) * (tile - 48);
          const [srx, sry] = toScreen(rx, ry);
          g.moveTo(sx, sy).lineTo(srx, sry).stroke({ color: 0x818cf8, width: 1, alpha: 0.14 });
        }
        if (hash2(cx, cy, 14) < 0.45) {
          const dx = cx * tile + 24 + hash2(cx, cy + 1, 11) * (tile - 48);
          const dy = (cy + 1) * tile + 24 + hash2(cx, cy + 1, 12) * (tile - 48);
          const [sdx, sdy] = toScreen(dx, dy);
          g.moveTo(sx, sy).lineTo(sdx, sdy).stroke({ color: 0x38bdf8, width: 1, alpha: 0.12 });
        }

        // Occasional etched golden astrolabe compass circle in deep space
        if (h3 > 0.84) {
          const ar = (38 + h1 * 24) * camZoom;
          g.circle(sx, sy, ar).stroke({ color: 0xa78bfa, width: 1.1, alpha: 0.16 });
          g.circle(sx, sy, ar * 0.55).stroke({ color: 0xe879f9, width: 0.9, alpha: 0.13 });
        }
      }
    }
  } else if (mapId === 'sunken_sanctum') {
    // Undulating underwater caustic light webs + sunken temple medallions & coral fans!
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const h1 = hash2(cx, cy, 21);
        const h2 = hash2(cx, cy, 22);
        const h3 = hash2(cx, cy, 23);
        const swayX = Math.sin(time * 1.1 + cy * 1.3 + h1 * 6) * 14;
        const swayY = Math.cos(time * 0.9 + cx * 1.3 + h2 * 6) * 12;
        const wx = cx * tile + tile * 0.5 + (h1 - 0.5) * 60;
        const wy = cy * tile + tile * 0.5 + (h2 - 0.5) * 60;
        const [sx, sy] = toScreen(wx + swayX, wy + swayY);

        // Caustic underwater light ring cell
        const cr = (42 + h3 * 28) * camZoom;
        g.ellipse(sx, sy, cr, cr * 0.72).stroke({ color: 0x2dd4bf, width: 1.4, alpha: 0.12 });

        // Sunken circular shell-mosaic temple floor seal
        if (h3 > 0.68) {
          const [mx, my] = toScreen(wx, wy);
          g.circle(mx, my, 26 * camZoom)
            .fill({ color: 0x0b2c3b, alpha: 0.34 })
            .stroke({ color: 0x5eead4, width: 1.2, alpha: 0.18 });
          g.circle(mx, my, 13 * camZoom).stroke({ color: 0x67e8f9, width: 1, alpha: 0.15 });
        } else if (h3 < 0.25) {
          // Gentle swaying kelp frond silhouette
          const [kx, ky] = toScreen(wx, wy);
          const kw = Math.sin(time * 2.2 + h1 * 6) * 8 * camZoom;
          g.moveTo(kx, ky)
            .lineTo(kx + kw * 0.5, ky - 14 * camZoom)
            .lineTo(kx + kw, ky - 26 * camZoom)
            .stroke({ color: 0x2dd4bf, width: 2.6 * camZoom, alpha: 0.18, cap: 'round' });
        }
      }
    }
  } else if (mapId === 'sakura_shrine') {
    // Ancient shrine courtyard stone pavers, zen ripple circles & fallen blossom drifts!
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const h1 = hash2(cx, cy, 31);
        const h2 = hash2(cx, cy, 32);
        const h3 = hash2(cx, cy, 33);
        const wx = cx * tile + tile * 0.5;
        const wy = cy * tile + tile * 0.5;
        const [sx, sy] = toScreen(wx, wy);

        // Subtle diamond shrine courtyard tile outline
        const half = tile * 0.44 * camZoom;
        g.poly([sx, sy - half, sx + half, sy, sx, sy + half, sx - half, sy]).stroke({
          color: 0xf472b6,
          width: 1,
          alpha: 0.085,
        });

        // Zen raked concentric circle or fallen sakura petal cluster!
        if (h3 < 0.35) {
          const zr = (24 + h1 * 24) * camZoom;
          g.circle(sx, sy, zr).stroke({ color: 0xf9a8d4, width: 1.1, alpha: 0.13 });
          g.circle(sx, sy, zr * 0.55).stroke({ color: 0xfde68a, width: 0.9, alpha: 0.12 });
        } else if (h3 > 0.55) {
          const px = sx + (h1 - 0.5) * 70 * camZoom;
          const py = sy + (h2 - 0.5) * 70 * camZoom;
          for (let p = 0; p < 4; p++) {
            const pa = h2 * 6 + p * 1.6;
            g.ellipse(
              px + Math.cos(pa) * 10 * camZoom,
              py + Math.sin(pa) * 10 * camZoom,
              4.2 * camZoom,
              2.2 * camZoom,
            ).fill({ color: 0xf9a8d4, alpha: 0.22 });
          }
        }
      }
    }
  } else {
    // Solar Citadel: Fractured obsidian-and-gold temple tiles + glowing molten floor seals!
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const h1 = hash2(cx, cy, 41);
        const h2 = hash2(cx, cy, 42);
        const h3 = hash2(cx, cy, 43);
        const wx = cx * tile + tile * 0.5;
        const wy = cy * tile + tile * 0.5;
        const [sx, sy] = toScreen(wx, wy);

        // Octagonal gilded temple floor inlay
        const r = tile * 0.44 * camZoom;
        g.roundRect(sx - r, sy - r, r * 2, r * 2, 14 * camZoom).stroke({
          color: 0xf59e0b,
          width: 1.1,
          alpha: 0.1,
        });

        // Molten amber lava fissure crack glowing gently between fractured tiles
        if (h3 < 0.42) {
          const glow = 0.14 + Math.sin(time * 2.4 + h1 * 8) * 0.06;
          const ox = (h1 - 0.5) * 60 * camZoom;
          const oy = (h2 - 0.5) * 60 * camZoom;
          g.moveTo(sx + ox - 24 * camZoom, sy + oy - 12 * camZoom)
            .lineTo(sx + ox, sy + oy + 6 * camZoom)
            .lineTo(sx + ox + 28 * camZoom, sy + oy - 8 * camZoom)
            .stroke({ color: 0xf97316, width: 2.2 * camZoom, alpha: glow, cap: 'round' });
        } else if (h3 > 0.72) {
          // Etched geometric Sunburst Seal on ancient stone
          const sr = 24 * camZoom;
          g.circle(sx, sy, sr).stroke({ color: 0xfbbf24, width: 1.2, alpha: 0.16 });
          for (let ray = 0; ray < 8; ray++) {
            const a = (Math.PI * 2 * ray) / 8;
            g.moveTo(sx + Math.cos(a) * sr * 0.5, sy + Math.sin(a) * sr * 0.5)
              .lineTo(sx + Math.cos(a) * sr * 1.25, sy + Math.sin(a) * sr * 1.25)
              .stroke({ color: 0xfde68a, width: 1.1, alpha: 0.15 });
          }
        }
      }
    }
  }
}
