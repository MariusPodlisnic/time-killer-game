import { Application, Container, Graphics, Sprite, Text, TextStyle, Texture } from 'pixi.js';
import type { EnemyEntity, GameEvent, GameEventBus, RibbonSkinId, RunState, SpiritId, Vec2 } from '../core/types';
import { BIOMES } from '../data/biomes';
import { RIBBON_SKINS } from '../data/ribbons';
import { SPIRIT_REGISTRY } from '../data/spirits';

interface ShockwaveFx {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: number;
  life: number;
}

interface ParticleFx {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: number;
  life: number;
}

interface FlashPolyFx {
  poly: Vec2[];
  color: number;
  life: number;
}

interface PopupFx {
  textObj: Text;
  wx: number;
  wy: number;
  life: number;
}

interface BgStar {
  x: number;
  y: number;
  r: number;
  twinkle: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}

function createSoftGlowTexture(): Texture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.42)');
    grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.1)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  return Texture.from(c);
}

function hslToHex(h: number, s: number, l: number): number {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const rr = Math.round((r + m) * 255);
  const gg = Math.round((g + m) * 255);
  const bb = Math.round((b + m) * 255);
  return (rr << 16) | (gg << 8) | bb;
}

function sampleRibbonColor(
  skinId: RibbonSkinId,
  spiritId: SpiritId,
  frac: number,
  time: number,
): number {
  const skin = RIBBON_SKINS[skinId];
  if (skin.animatedRainbow) {
    const hue = (frac * 260 + time * 110) % 360;
    return hslToHex(hue, 0.9, 0.65);
  }
  if (skinId === 'default') {
    const sp = SPIRIT_REGISTRY[spiritId];
    return lerpColor(sp.secondaryColor, sp.primaryColor, frac);
  }
  return lerpColor(skin.secondaryColor, skin.primaryColor, frac);
}

function lerpColor(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 0xff;
  const ag = (a >> 8) & 0xff;
  const ab = a & 0xff;
  const br = (b >> 16) & 0xff;
  const bg = (b >> 8) & 0xff;
  const bb = b & 0xff;
  const rr = Math.round(ar + (br - ar) * t);
  const rg = Math.round(ag + (bg - ag) * t);
  const rb = Math.round(ab + (bb - ab) * t);
  return (rr << 16) | (rg << 8) | rb;
}

/**
 * PixiJS v8 WebGL Renderer for Lumen Weave.
 * Renders procedural articulated Spirit Animals, glowing Aurora Silk Ribbons,
 * Mirage Fox Clones, Swimming Sky Dragons, Tesla Electric Fences, Nine-Tail Beams,
 * Sky Thunderbolts, and GPU particle bursts at 60-120fps.
 */
export class PixiStageRenderer {
  private app: Application | null = null;
  private worldLayer = new Container();
  private glowLayer = new Container();
  private bgGraphics = new Graphics();
  private gridGraphics = new Graphics();
  private ribbonGraphics = new Graphics();
  private zoneGraphics = new Graphics();
  private entityGraphics = new Graphics();
  private fxGraphics = new Graphics();
  private popupLayer = new Container();
  private stickGraphics = new Graphics();

  private glowTexture: Texture | null = null;
  private glowPool: Sprite[] = [];
  private glowUsed = 0;

  private camX = 0;
  private camY = 0;
  private camZoom = 1;
  private shake = 0;
  private hitStopSec = 0;
  private reducedMotion = false;
  private time = 0;
  private moteCd = 0;
  private currentBgColor = BIOMES[0].bgEdge;
  private currentGridColor = BIOMES[0].gridColor;

  private stars: BgStar[] = [];
  private ambientMotes: AmbientMote[] = [];
  private shockwaves: ShockwaveFx[] = [];
  private particles: ParticleFx[] = [];
  private flashPolys: FlashPolyFx[] = [];
  private popups: PopupFx[] = [];
  private detachEvents: (() => void) | null = null;
  private destroyed = false;

  public async mount(container: HTMLElement, events: GameEventBus): Promise<void> {
    const app = new Application();
    await app.init({
      resizeTo: container,
      preference: 'webgl',
      backgroundColor: BIOMES[0].bgEdge,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });

    if (this.destroyed) {
      app.destroy(true, { children: true });
      return;
    }

    app.canvas.style.display = 'block';
    app.canvas.style.width = '100%';
    app.canvas.style.height = '100%';
    container.appendChild(app.canvas);
    this.app = app;

    this.ribbonGraphics.blendMode = 'add';
    this.fxGraphics.blendMode = 'add';
    this.glowLayer.blendMode = 'add';
    this.glowTexture = createSoftGlowTexture();

    app.stage.addChild(this.bgGraphics);
    app.stage.addChild(this.gridGraphics);
    this.worldLayer.addChild(
      this.zoneGraphics,
      this.glowLayer,
      this.ribbonGraphics,
      this.entityGraphics,
      this.fxGraphics,
      this.popupLayer,
    );
    app.stage.addChild(this.worldLayer);
    app.stage.addChild(this.stickGraphics);

    this.stars = Array.from({ length: 75 }, () => ({
      x: Math.random() * 600,
      y: Math.random() * 900,
      r: 0.7 + Math.random() * 1.6,
      twinkle: Math.random() * Math.PI * 2,
    }));

    this.ambientMotes = Array.from({ length: 24 }, () => ({
      x: Math.random() * 500,
      y: Math.random() * 850,
      vx: -10 - Math.random() * 14,
      vy: 14 + Math.random() * 18,
      size: 2.5 + Math.random() * 3,
      phase: Math.random() * Math.PI * 2,
    }));

    this.detachEvents = events.onAny((ev) => this.handleEvent(ev));
  }

  private beginGlowFrame(): void {
    this.glowUsed = 0;
  }

  private addGlow(x: number, y: number, radius: number, color: number, alpha = 0.5): void {
    if (!this.glowTexture || this.glowUsed >= 90) return;
    let sp = this.glowPool[this.glowUsed];
    if (!sp) {
      sp = new Sprite(this.glowTexture);
      sp.anchor.set(0.5);
      this.glowLayer.addChild(sp);
      this.glowPool.push(sp);
    }
    sp.visible = true;
    sp.position.set(x, y);
    sp.width = radius * 2;
    sp.height = radius * 2;
    sp.tint = color;
    sp.alpha = alpha;
    this.glowUsed += 1;
  }

  private endGlowFrame(): void {
    for (let i = this.glowUsed; i < this.glowPool.length; i++) {
      this.glowPool[i].visible = false;
    }
  }

  public destroy(): void {
    this.destroyed = true;
    this.detachEvents?.();
    this.detachEvents = null;
    for (const p of this.popups) p.textObj.destroy();
    this.popups = [];
    if (this.app) {
      try {
        this.app.destroy(true, { children: true });
      } catch {
        // Ignore cleanup errors during hot reload
      }
      this.app = null;
    }
  }

  public setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
    if (enabled) {
      this.shake = 0;
      this.hitStopSec = 0;
    }
  }

  public consumeHitStop(dt: number): boolean {
    if (this.reducedMotion) return false;
    if (this.hitStopSec > 0) {
      this.hitStopSec = Math.max(0, this.hitStopSec - dt);
      return true;
    }
    return false;
  }

  private handleEvent(ev: GameEvent): void {
    if (ev.type === 'loop_snap') {
      this.flashPolys.push({ poly: ev.poly, color: ev.color, life: 1 });
      this.shockwaves.push({
        x: ev.x,
        y: ev.y,
        r: 12,
        maxR: 100 + ev.hits * 10,
        color: 0xfde68a,
        life: 1,
      });
      this.spawnBurst(ev.x, ev.y, 0xfde68a, Math.min(28, 12 + ev.hits * 2));
      this.shake = Math.min(12, 4 + ev.hits * 0.75);
      if (ev.hits >= 4) this.hitStopSec = 0.04;
      const comboSuffix = ev.combo > 1 ? `  FLOW ×${ev.combo}` : '';
      this.spawnPopup(ev.x, ev.y - 16, `${ev.finisher.toUpperCase()} ×${ev.hits}${comboSuffix}`, '#fde68a', 15);
    } else if (ev.type === 'ultimate_cast') {
      this.shake = 14;
      this.hitStopSec = 0.06;
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 16, maxR: 220, color: ev.color, life: 1 });
      this.spawnBurst(ev.x, ev.y, 0xfde68a, 32);
      this.spawnPopup(ev.x, ev.y - 36, `★ ${ev.name.toUpperCase()} ★`, '#fde68a', 18);
    } else if (ev.type === 'enemy_cleansed') {
      this.spawnBurst(ev.x, ev.y, ev.color, ev.isBoss ? 32 : 8);
      if (ev.isBoss) {
        this.shake = 14;
        this.hitStopSec = 0.055;
        this.shockwaves.push({ x: ev.x, y: ev.y, r: 16, maxR: 190, color: 0xfde68a, life: 1 });
        this.spawnPopup(ev.x, ev.y - 24, 'BOSS CLEANSED!', '#fde68a', 18);
      }
    } else if (ev.type === 'shockwave') {
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 10, maxR: ev.maxR, color: ev.color, life: 1 });
    } else if (ev.type === 'burst') {
      this.spawnBurst(ev.x, ev.y, ev.color, ev.count);
    } else if (ev.type === 'crit_hit') {
      if (this.popups.length < 18) {
        this.spawnPopup(ev.x, ev.y - 14, `${ev.dmg}!`, '#fde047', 12);
      }
      this.spawnBurst(ev.x, ev.y, 0xfde047, 4);
    } else if (ev.type === 'player_hit') {
      this.shake = 7;
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 8, maxR: 62, color: 0xfb7185, life: 0.9 });
    } else if (ev.type === 'biome_shift') {
      this.spawnPopup(this.camX, this.camY - 90, `✦ ${ev.biomeName.toUpperCase()} ✦`, '#bae6fd', 16);
    } else if (ev.type === 'boss_spawn') {
      this.spawnPopup(this.camX, this.camY - 95, `ECLIPSE: ${ev.name.toUpperCase()}`, '#fb7185', 16);
    }
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = 45 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2 + Math.random() * 2.8,
        color,
        life: 1,
      });
    }
  }

  private spawnPopup(wx: number, wy: number, text: string, fillHex: string, fontSize: number): void {
    const style = new TextStyle({
      fontFamily: '-apple-system, BlinkMacSystemFont, Inter, sans-serif',
      fontSize,
      fontWeight: '800',
      fill: fillHex,
      dropShadow: { color: fillHex, blur: 10, distance: 0, alpha: 0.8 },
    });
    const textObj = new Text({ text, style });
    textObj.anchor.set(0.5);
    textObj.position.set(wx, wy);
    this.popupLayer.addChild(textObj);
    this.popups.push({ textObj, wx, wy, life: 1.2 });
  }

  public render(
    state: RunState,
    dt: number,
    stick: { active: boolean; originX: number; originY: number; dx: number; dy: number },
  ): void {
    if (!this.app) return;
    const w = this.app.screen.width;
    const h = this.app.screen.height;
    this.time += dt;

    const biome = BIOMES[state.biomeIndex] ?? BIOMES[0];
    this.currentBgColor = lerpColor(this.currentBgColor, biome.bgEdge, Math.min(1, dt * 1.6));
    this.currentGridColor = lerpColor(this.currentGridColor, biome.gridColor, Math.min(1, dt * 1.6));
    this.app.renderer.background.color = this.currentBgColor;

    this.bgGraphics.clear();
    this.bgGraphics
      .circle(w * 0.5, h * 0.45, Math.max(w, h) * 0.48)
      .fill({ color: biome.bgCenter, alpha: 0.44 });

    for (const s of this.stars) {
      const a = 0.2 + 0.55 * Math.abs(Math.sin(this.time * 1.2 + s.twinkle));
      this.bgGraphics.circle(s.x % w, s.y % h, s.r).fill({ color: biome.ambientColor, alpha: a });
    }

    // Floating Ambient Biome Life (Petals in Sakura, Spores in Deep, Embers in Eclipse!)
    for (const m of this.ambientMotes) {
      m.phase += dt * 2.2;
      const dirY = state.biomeIndex >= 2 ? -m.vy * 0.8 : m.vy;
      m.x = (m.x + (m.vx + Math.sin(m.phase) * 10) * dt + w) % w;
      m.y = (m.y + dirY * dt + h) % h;
      if (state.biomeIndex === 1) {
        // Tumbling Sakura Blossom Petals!
        this.bgGraphics
          .ellipse(m.x, m.y, m.size * 1.3, m.size * 0.65)
          .fill({ color: 0xf9a8d4, alpha: 0.45 });
      } else {
        this.bgGraphics
          .circle(m.x, m.y, m.size * 0.55)
          .fill({ color: biome.ambientColor, alpha: 0.32 });
      }
    }

    this.beginGlowFrame();

    if (state.phase === 'menu') {
      this.renderSanctuaryShowcase(w, h, state.spiritId, state.ribbonSkinId);
      this.endGlowFrame();
      this.stickGraphics.clear();
      return;
    }

    // Camera tracking + dynamic Boss/Ultimate zoom pull-out + shake
    const bossOnScreen = state.enemies.some((e) => e.kind === 'boss');
    const targetZoom =
      !this.reducedMotion && (state.ultimateActiveSec > 0 || bossOnScreen) ? 0.88 : 1;
    this.camZoom += (targetZoom - this.camZoom) * Math.min(1, dt * 3.2);

    this.camX += (state.player.x - this.camX) * Math.min(1, dt * 7.5);
    this.camY += (state.player.y - this.camY) * Math.min(1, dt * 7.5);
    this.shake = this.reducedMotion ? 0 : Math.max(0, this.shake - dt * 28);
    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    this.worldLayer.scale.set(this.camZoom);
    this.worldLayer.position.set(
      w / 2 - this.camX * this.camZoom + sx,
      h / 2 - this.camY * this.camZoom + sy,
    );

    // Subtle infinite scrolling constellation grid
    this.gridGraphics.clear();
    const gap = 64;
    const ox = -(((this.camX % gap) + gap) % gap);
    const oy = -(((this.camY % gap) + gap) % gap);
    for (let x = ox; x < w; x += gap) {
      this.gridGraphics.moveTo(x, 0).lineTo(x, h).stroke({ color: this.currentGridColor, width: 1, alpha: 0.1 });
    }
    for (let y = oy; y < h; y += gap) {
      this.gridGraphics.moveTo(0, y).lineTo(w, y).stroke({ color: this.currentGridColor, width: 1, alpha: 0.1 });
    }

    const spirit = SPIRIT_REGISTRY[state.spiritId];

    // Emit gentle stardust motes shedding off your moving Spirit Animal!
    this.moteCd -= dt;
    if (this.moteCd <= 0 && Math.hypot(state.player.vx, state.player.vy) > 35) {
      this.moteCd = 0.07;
      this.particles.push({
        x: state.player.x + (Math.random() - 0.5) * 14,
        y: state.player.y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 24,
        vy: (Math.random() - 0.5) * 24,
        r: 1.8 + Math.random() * 1.4,
        color: Math.random() < 0.5 ? spirit.primaryColor : spirit.secondaryColor,
        life: 0.85,
      });
    }

    // 1. Zones (Whirlpool Vortices, Thunder Cages, Loop-Snap Flash Polygons)
    this.zoneGraphics.clear();
    for (const z of state.zones) {
      const alpha = Math.min(1, z.life / z.maxLife);
      if (z.kind === 'vortex') {
        // Rotating spiral Whirlpool arcs!
        for (let arm = 0; arm < 3; arm++) {
          const baseA = this.time * 5 + (Math.PI * 2 * arm) / 3;
          let started = false;
          for (let step = 0; step <= 14; step++) {
            const frac = step / 14;
            const rad = z.r * (0.15 + frac * 0.85);
            const ang = baseA + frac * 2.2;
            const px = z.x + Math.cos(ang) * rad;
            const py = z.y + Math.sin(ang) * rad;
            if (!started) {
              this.zoneGraphics.moveTo(px, py);
              started = true;
            } else {
              this.zoneGraphics.lineTo(px, py);
            }
          }
          this.zoneGraphics.stroke({ color: z.color, width: 2.5, alpha: alpha * 0.65 });
        }
        this.zoneGraphics.circle(z.x, z.y, z.r).fill({ color: z.color, alpha: alpha * 0.08 });
      } else if (z.kind === 'garden') {
        // Sylva's Blooming Emerald & Sakura Healing Garden!
        this.addGlow(z.x, z.y, z.r * 1.15, 0x34d399, alpha * 0.25);
        this.zoneGraphics
          .circle(z.x, z.y, z.r)
          .fill({ color: 0x34d399, alpha: alpha * 0.14 })
          .stroke({ color: 0xf9a8d4, width: 2.2, alpha: alpha * 0.72 });
        for (let p = 0; p < 6; p++) {
          const a = this.time * 0.6 + (Math.PI * 2 * p) / 6;
          const bx = z.x + Math.cos(a) * z.r * 0.65;
          const by = z.y + Math.sin(a) * z.r * 0.65;
          this.zoneGraphics.circle(bx, by, 4.5).fill({ color: 0xf9a8d4, alpha: alpha * 0.8 });
        }
      } else if (z.poly.length >= 3) {
        const flat = z.poly.flatMap((p) => [p.x, p.y]);
        this.zoneGraphics
          .poly(flat)
          .fill({ color: z.color, alpha: alpha * 0.16 })
          .stroke({ color: 0xe879f9, width: 3, alpha: alpha * 0.9 });
      }
    }

    for (let i = this.flashPolys.length - 1; i >= 0; i--) {
      const f = this.flashPolys[i];
      f.life -= dt * 2.1;
      if (f.life <= 0) {
        this.flashPolys.splice(i, 1);
        continue;
      }
      if (f.poly.length >= 3) {
        const flat = f.poly.flatMap((p) => [p.x, p.y]);
        this.zoneGraphics
          .poly(flat)
          .fill({ color: 0xfde68a, alpha: f.life * 0.3 })
          .stroke({ color: 0xfde68a, width: 3.2, alpha: f.life * 0.95 });
      }
    }

    // 2. Multi-Layer Glowing Aurora Silk Ribbon (supports unlockable Ribbon Skins!)
    this.ribbonGraphics.clear();
    if (state.ribbon.length > 1) {
      for (let i = 1; i < state.ribbon.length; i++) {
        const frac = i / state.ribbon.length;
        const a = state.ribbon[i - 1];
        const b = state.ribbon[i];
        const col = sampleRibbonColor(state.ribbonSkinId, state.spiritId, frac, this.time);

        this.ribbonGraphics
          .moveTo(a.x, a.y)
          .lineTo(b.x, b.y)
          .stroke({ color: col, width: 7 + frac * 13, alpha: frac * 0.25, cap: 'round', join: 'round' });
        this.ribbonGraphics
          .moveTo(a.x, a.y)
          .lineTo(b.x, b.y)
          .stroke({ color: 0xffffff, width: 1.5 + frac * 3.2, alpha: frac * 0.82, cap: 'round', join: 'round' });
      }
    }

    // 3. Entities & Additive FX Layer (cleared together so ability glows persist!)
    this.entityGraphics.clear();
    this.fxGraphics.clear();

    // XP & Essence Gems
    for (const g of state.gems) {
      const r = g.kind === 'essence' ? 5.4 : 3.8;
      const col = g.kind === 'essence' ? 0xfde047 : 0x5eead4;
      if (g.kind === 'essence') this.addGlow(g.x, g.y, 18, col, 0.35);
      this.entityGraphics
        .poly([g.x, g.y - r, g.x + r, g.y, g.x, g.y + r, g.x - r, g.y])
        .fill({ color: col, alpha: 0.95 });
    }

    // Radiant Boss Relic Chests on the Battlefield!
    for (const ch of state.chests) {
      const bob = Math.sin(ch.pulse) * 3;
      const cy = ch.y + bob;
      this.addGlow(ch.x, cy, 48 + Math.sin(ch.pulse) * 6, 0xfde047, 0.58);
      this.entityGraphics
        .circle(ch.x, cy, 22 + Math.sin(ch.pulse) * 2)
        .stroke({ color: 0xfde68a, width: 1.8, alpha: 0.65 });
      this.entityGraphics
        .poly([ch.x, cy - 13, ch.x + 13, cy, ch.x, cy + 13, ch.x - 13, cy])
        .fill({ color: 0xfbbf24, alpha: 0.95 })
        .stroke({ color: 0xffffff, width: 2 });
      this.entityGraphics.circle(ch.x, cy, 4.5).fill({ color: 0xffffff, alpha: 1 });
    }

    // Mizu's Glowing Blooming Lotuses
    for (const l of state.lotuses) {
      const scale = 1 + Math.sin(l.pulse) * 0.12;
      const r = l.r * scale;
      this.addGlow(l.x, l.y, r * 2.5, l.color, 0.38);
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI * 2 * k) / 6 + this.time * 0.6;
        const px = l.x + Math.cos(a) * r * 0.75;
        const py = l.y + Math.sin(a) * r * 0.75;
        this.entityGraphics.circle(px, py, r * 0.45).fill({ color: l.color, alpha: 0.8 });
      }
      this.entityGraphics.circle(l.x, l.y, r * 0.36).fill({ color: 0xfde68a, alpha: 0.98 });
    }

    // Kori's Shimmering Mirage Fox Clones
    for (const c of state.clones) {
      const pct = c.life / c.maxLife;
      this.entityGraphics
        .circle(c.x, c.y, c.blastR * (1 - pct * 0.6))
        .stroke({ color: c.color, width: 1.6, alpha: 0.55 });
      this.drawSpiritAnimal(this.entityGraphics, 'kori', c.x, c.y, c.heading, false, 0.55);
    }

    // Noctis's Crystal Starlight Totems!
    for (const tot of state.totems) {
      this.addGlow(tot.x, tot.y, 34, tot.color, 0.42);
      const r = 11 + Math.sin(this.time * 6 + tot.id) * 1.8;
      this.entityGraphics
        .poly([tot.x, tot.y - r * 1.3, tot.x + r * 0.85, tot.y, tot.x, tot.y + r * 1.3, tot.x - r * 0.85, tot.y])
        .fill({ color: 0xfffbeb, alpha: 0.94 })
        .stroke({ color: 0xfde047, width: 2 });
    }

    // Volt's Tesla Pylons & Live Electric Fences!
    const pylonLinkDist = state.evolvedSkills.includes('volt_pylons') ? 270 : 210;
    for (let i = 0; i < state.pylons.length; i++) {
      const p = state.pylons[i];
      const rad = 10 + Math.sin(this.time * 8 + i) * 2;
      this.entityGraphics.circle(p.x, p.y, 24).fill({ color: p.color, alpha: 0.22 });
      this.entityGraphics
        .poly([p.x, p.y - rad, p.x + rad, p.y, p.x, p.y + rad, p.x - rad, p.y])
        .fill({ color: 0xffffff, alpha: 0.9 })
        .stroke({ color: 0x22d3ee, width: 2 });

      // Connect live crackling electric fences to nearby pylons!
      for (let j = i + 1; j < state.pylons.length; j++) {
        const b = state.pylons[j];
        if (Math.hypot(p.x - b.x, p.y - b.y) <= pylonLinkDist) {
          const midX = (p.x + b.x) / 2 + (Math.random() - 0.5) * 10;
          const midY = (p.y + b.y) / 2 + (Math.random() - 0.5) * 10;
          this.fxGraphics
            .moveTo(p.x, p.y)
            .lineTo(midX, midY)
            .lineTo(b.x, b.y)
            .stroke({ color: 0x22d3ee, width: 5.5, alpha: 0.32 });
          this.fxGraphics
            .moveTo(p.x, p.y)
            .lineTo(midX, midY)
            .lineTo(b.x, b.y)
            .stroke({ color: 0xffffff, width: 1.8, alpha: 0.9 });
        }
      }
    }

    // Enemies (Corrupted Ink Spirits & 3 Articulated Boss Archetypes!)
    for (const en of state.enemies) {
      const fillCol = en.hitFlash > 0.2 ? 0xffffff : 0x161228;
      const rimCol = en.hitFlash > 0.2 ? 0xffffff : en.soakedSec > 0 ? 0x5eead4 : en.color;
      const cos = Math.cos(en.rot);
      const sin = Math.sin(en.rot);
      const tx = (lx: number, ly: number) => en.x + lx * cos - ly * sin;
      const ty = (lx: number, ly: number) => en.y + lx * sin + ly * cos;

      if (en.burnSec > 0) {
        this.entityGraphics.circle(en.x, en.y, en.r + 5).stroke({ color: 0xfbbf24, width: 1.4, alpha: 0.65 });
      }

      if (en.kind === 'boss') {
        this.drawArticulatedBoss(en, fillCol, rimCol);
        continue;
      }

      if (en.kind === 'moth') {
        const r = en.r;
        this.entityGraphics
          .poly([
            tx(r, 0), ty(r, 0),
            tx(-r * 0.85, -r * 0.95), ty(-r * 0.85, -r * 0.95),
            tx(-r * 0.35, 0), ty(-r * 0.35, 0),
            tx(-r * 0.85, r * 0.95), ty(-r * 0.85, r * 0.95),
          ])
          .fill({ color: fillCol, alpha: 0.86 })
          .stroke({ color: rimCol, width: 1.8, alpha: 0.95 });
      } else if (en.kind === 'crow') {
        const r = en.r;
        this.entityGraphics
          .poly([
            tx(r * 1.4, 0), ty(r * 1.4, 0),
            tx(-r * 0.8, -r * 0.72), ty(-r * 0.8, -r * 0.72),
            tx(-r * 0.4, 0), ty(-r * 0.4, 0),
            tx(-r * 0.8, r * 0.72), ty(-r * 0.8, r * 0.72),
          ])
          .fill({ color: fillCol, alpha: 0.9 })
          .stroke({ color: rimCol, width: 2, alpha: 1 });
      } else {
        const pts: number[] = [];
        for (let k = 0; k < 6; k++) {
          const a = en.rot + (Math.PI * 2 * k) / 6;
          pts.push(en.x + Math.cos(a) * en.r, en.y + Math.sin(a) * en.r);
        }
        this.entityGraphics
          .poly(pts)
          .fill({ color: fillCol, alpha: 0.92 })
          .stroke({ color: rimCol, width: 2, alpha: 1 });
      }
    }

    // Mizu's Independent Swimming Golden Sky Dragons!
    for (const d of state.dragons) {
      if (d.tail.length > 1) {
        for (let i = 1; i < d.tail.length; i++) {
          const frac = i / d.tail.length;
          const col = lerpColor(d.secondaryColor, d.color, frac);
          this.ribbonGraphics
            .moveTo(d.tail[i - 1].x, d.tail[i - 1].y)
            .lineTo(d.tail[i].x, d.tail[i].y)
            .stroke({ color: col, width: 3 + frac * 11, alpha: frac * 0.65, cap: 'round' });
        }
      }
      const c = Math.cos(d.heading);
      const s = Math.sin(d.heading);
      const dp = (lx: number, ly: number): [number, number] => [d.x + lx * c - ly * s, d.y + lx * s + ly * c];
      this.entityGraphics.circle(d.x, d.y, 18).fill({ color: d.color, alpha: 0.25 });
      this.entityGraphics
        .poly([...dp(14, 0), ...dp(0, -8), ...dp(-10, -4), ...dp(-10, 4), ...dp(0, 8)])
        .fill({ color: 0xfffbeb, alpha: 0.98 })
        .stroke({ color: d.color, width: 2 });
    }

    // Kori's Orbiting Foxfire Wisps!
    if (state.spiritId === 'kori' && state.skills.kori_foxfire > 0) {
      const evolved = state.evolvedSkills.includes('kori_foxfire');
      const count = evolved ? 6 : state.skills.kori_foxfire + 1;
      const orbitR = evolved ? 66 : 52 + state.skills.kori_foxfire * 3;
      for (let i = 0; i < count; i++) {
        const a = state.orbitAngle + (Math.PI * 2 * i) / count;
        const ox = state.player.x + Math.cos(a) * orbitR;
        const oy = state.player.y + Math.sin(a) * orbitR;
        this.addGlow(ox, oy, evolved ? 22 : 16, evolved ? 0xfde047 : 0x38bdf8, 0.55);
        this.entityGraphics.circle(ox, oy, evolved ? 6.5 : 5).fill({ color: 0xffffff, alpha: 0.95 });
      }
    }

    // Sylva's Orbiting Sakura Blossom Ring!
    if (state.spiritId === 'sylva' && state.skills.sylva_petals > 0) {
      const evolved = state.evolvedSkills.includes('sylva_petals');
      const count = evolved ? 10 : state.skills.sylva_petals * 2 + 1;
      const orbitR = evolved ? 72 : 56 + state.skills.sylva_petals * 4;
      for (let i = 0; i < count; i++) {
        const a = state.orbitAngle + (Math.PI * 2 * i) / count;
        const bx = state.player.x + Math.cos(a) * orbitR;
        const by = state.player.y + Math.sin(a) * orbitR;
        const ta = a + Math.PI / 2;
        const c = Math.cos(ta);
        const s = Math.sin(ta);
        this.addGlow(bx, by, 16, 0xf9a8d4, 0.35);
        this.entityGraphics
          .poly([
            bx + c * 11, by + s * 11,
            bx - s * 5, by + c * 5,
            bx - c * 11, by - s * 11,
            bx + s * 5, by - c * 5,
          ])
          .fill({ color: evolved ? 0xfde68a : 0xf9a8d4, alpha: 0.95 })
          .stroke({ color: 0x34d399, width: 1.4 });
      }
    }

    // Projectiles (Crescent Slashes, Moon Feathers, Phoenix Embers, Foxfire, Ball Lightning)
    for (const p of state.projectiles) {
      if (p.style === 'slash') {
        const c = Math.cos(p.heading);
        const s = Math.sin(p.heading);
        const sp = (lx: number, ly: number): [number, number] => [p.x + lx * c - ly * s, p.y + lx * s + ly * c];
        this.fxGraphics
          .poly([...sp(p.r * 0.7, 0), ...sp(-p.r * 0.3, -p.r), ...sp(0, 0), ...sp(-p.r * 0.3, p.r)])
          .fill({ color: p.color, alpha: 0.75 });
        this.entityGraphics
          .poly([...sp(p.r * 0.6, 0), ...sp(-p.r * 0.25, -p.r * 0.85), ...sp(p.r * 0.1, 0), ...sp(-p.r * 0.25, p.r * 0.85)])
          .fill({ color: 0xffffff, alpha: 0.95 });
      } else if (p.style === 'feather') {
        // Sleek Silver Moon-Feather Dagger!
        const c = Math.cos(p.heading);
        const s = Math.sin(p.heading);
        const fp = (lx: number, ly: number): [number, number] => [p.x + lx * c - ly * s, p.y + lx * s + ly * c];
        this.entityGraphics
          .poly([...fp(14, 0), ...fp(0, -4.5), ...fp(-12, 0), ...fp(0, 4.5)])
          .fill({ color: 0xffffff, alpha: 0.96 })
          .stroke({ color: p.color, width: 1.8 });
      } else if (p.style === 'plasma') {
        this.addGlow(p.x, p.y, p.r * 2.2, 0x22d3ee, 0.45);
        this.entityGraphics
          .circle(p.x, p.y, p.r)
          .fill({ color: 0xe0f2fe, alpha: 0.82 })
          .stroke({ color: 0x38bdf8, width: 2.5 });
      } else {
        this.fxGraphics.circle(p.x, p.y, p.r * 2.1).fill({ color: p.color, alpha: 0.32 });
        this.entityGraphics.circle(p.x, p.y, p.r).fill({ color: 0xffffff, alpha: 0.95 });
      }
    }

    // Active Spirit Animal!
    this.drawSpiritAnimal(
      this.entityGraphics,
      state.spiritId,
      state.player.x,
      state.player.y,
      state.player.heading,
      state.player.invulnSec > 0,
      1,
    );

    // 4. Additive FX Layer (Nine-Tail Beams, Sky Bolts, Lightning Arcs, Shockwaves, Particles)

    // Kori's Ultimate: 9 Spinning Aurora Laser Beams!
    for (const beam of state.beams) {
      const bx2 = state.player.x + Math.cos(beam.angle) * beam.length;
      const by2 = state.player.y + Math.sin(beam.angle) * beam.length;
      this.fxGraphics
        .moveTo(state.player.x, state.player.y)
        .lineTo(bx2, by2)
        .stroke({ color: beam.color, width: 16, alpha: 0.32, cap: 'round' });
      this.fxGraphics
        .moveTo(state.player.x, state.player.y)
        .lineTo(bx2, by2)
        .stroke({ color: 0xffffff, width: 4, alpha: 0.92, cap: 'round' });
    }

    // Volt's Dramatic Vertical Sky-Bolts!
    for (const sb of state.skyBolts) {
      const topY = sb.y - 420;
      const zigX = sb.x + (Math.random() - 0.5) * 18;
      this.fxGraphics
        .moveTo(sb.x, topY)
        .lineTo(zigX, sb.y - 200)
        .lineTo(sb.x, sb.y)
        .stroke({ color: sb.color, width: 12 * sb.life, alpha: sb.life * 0.45 });
      this.fxGraphics
        .moveTo(sb.x, topY)
        .lineTo(zigX, sb.y - 200)
        .lineTo(sb.x, sb.y)
        .stroke({ color: 0xffffff, width: 3.5 * sb.life, alpha: sb.life });
      this.fxGraphics
        .circle(sb.x, sb.y, 38 * (1 - sb.life * 0.5))
        .stroke({ color: sb.color, width: 2.5 * sb.life, alpha: sb.life * 0.85 });
    }

    // Chain Lightning Arcs
    for (const arc of state.arcs) {
      const mx = (arc.x1 + arc.x2) / 2 + (Math.random() - 0.5) * 16;
      const my = (arc.y1 + arc.y2) / 2 + (Math.random() - 0.5) * 16;
      const wArc = arc.width ?? 2.6;
      this.fxGraphics
        .moveTo(arc.x1, arc.y1)
        .lineTo(mx, my)
        .lineTo(arc.x2, arc.y2)
        .stroke({ color: arc.color, width: wArc * 2.4, alpha: arc.life * 0.35 });
      this.fxGraphics
        .moveTo(arc.x1, arc.y1)
        .lineTo(mx, my)
        .lineTo(arc.x2, arc.y2)
        .stroke({ color: 0xffffff, width: wArc * 0.85, alpha: arc.life });
    }

    // Shockwaves & Particles
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 7);
      sw.life -= dt * 1.85;
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      this.fxGraphics
        .circle(sw.x, sw.y, sw.r)
        .stroke({ color: sw.color, width: 3 * sw.life, alpha: sw.life * 0.82 });
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.93;
      p.vy *= 0.93;
      p.life -= dt * 1.65;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      this.fxGraphics.circle(p.x, p.y, p.r * p.life).fill({ color: p.color, alpha: p.life });
    }

    // Floating Popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.wy -= dt * 34;
      p.life -= dt * 1.05;
      if (p.life <= 0) {
        p.textObj.destroy();
        this.popups.splice(i, 1);
        continue;
      }
      p.textObj.position.set(p.wx, p.wy);
      p.textObj.alpha = Math.min(1, p.life);
    }

    // 5. Floating Virtual Joystick + Off-Screen Golden Chest & Crimson Boss Beacons!
    this.stickGraphics.clear();
    const drawEdgeBeacon = (wx: number, wy: number, fillCol: number) => {
      const screenX = w / 2 + (wx - this.camX) * this.camZoom;
      const screenY = h / 2 + (wy - this.camY) * this.camZoom;
      if (screenX < 20 || screenX > w - 20 || screenY < 70 || screenY > h - 70) {
        const ang = Math.atan2(screenY - h / 2, screenX - w / 2);
        const bx = Math.max(24, Math.min(w - 24, w / 2 + Math.cos(ang) * (w * 0.44)));
        const by = Math.max(82, Math.min(h - 86, h / 2 + Math.sin(ang) * (h * 0.4)));
        const c = Math.cos(ang);
        const s = Math.sin(ang);
        this.stickGraphics
          .poly([
            bx + c * 11, by + s * 11,
            bx - c * 7 - s * 7, by - s * 7 + c * 7,
            bx - c * 7 + s * 7, by - s * 7 - c * 7,
          ])
          .fill({ color: fillCol, alpha: 0.92 })
          .stroke({ color: 0xffffff, width: 1.5 });
      }
    };

    for (const ch of state.chests) drawEdgeBeacon(ch.x, ch.y, 0xfde047);
    for (const en of state.enemies) {
      if (en.kind === 'boss') drawEdgeBeacon(en.x, en.y, 0xf43f5e);
    }

    if (stick.active && state.phase === 'playing') {
      this.stickGraphics
        .circle(stick.originX, stick.originY, 40)
        .stroke({ color: 0xbae6fd, width: 1.8, alpha: 0.25 });
      this.stickGraphics
        .circle(stick.originX + stick.dx * 34, stick.originY + stick.dy * 34, 14)
        .fill({ color: 0xbae6fd, alpha: 0.42 });
    }

    this.endGlowFrame();
  }

  private drawArticulatedBoss(en: EnemyEntity, fillCol: number, rimCol: number): void {
    this.addGlow(en.x, en.y, 68, rimCol, 0.45);
    const cos = Math.cos(en.rot);
    const sin = Math.sin(en.rot);
    const pt = (lx: number, ly: number): [number, number] => [
      en.x + lx * cos - ly * sin,
      en.y + lx * sin + ly * cos,
    ];

    if (en.bossVariant === 'serpent' && en.bossTail) {
      // 12-Segment Slithering Masked Serpent Body!
      for (let t = en.bossTail.length - 1; t >= 1; t--) {
        const seg = en.bossTail[t];
        const frac = 1 - t / en.bossTail.length;
        const rad = 7 + frac * 15;
        this.entityGraphics
          .circle(seg.x, seg.y, rad)
          .fill({ color: 0x160f24, alpha: 0.94 })
          .stroke({ color: rimCol, width: 2.2, alpha: 0.85 });
      }
      // Pale Spirit Mask Head + Crimson Glowing Eyes
      this.entityGraphics
        .poly([...pt(28, 0), ...pt(4, -22), ...pt(-18, -14), ...pt(-18, 14), ...pt(4, 22)])
        .fill({ color: en.hitFlash > 0.2 ? 0xffffff : 0xf1f5f9, alpha: 0.96 })
        .stroke({ color: rimCol, width: 3 });
      const [e1x, e1y] = pt(8, -7);
      const [e2x, e2y] = pt(8, 7);
      this.entityGraphics.circle(e1x, e1y, 3.6).fill({ color: 0xf43f5e });
      this.entityGraphics.circle(e2x, e2y, 3.6).fill({ color: 0xf43f5e });
    } else if (en.bossVariant === 'boar') {
      // Glowing Red Charge Telegraph Lane before lunging!
      if (en.chargePhase === 'telegraph') {
        const dx = en.chargeDirX ?? 1;
        const dy = en.chargeDirY ?? 0;
        const flash = 0.35 + 0.35 * Math.abs(Math.sin(this.time * 22));
        this.fxGraphics
          .moveTo(en.x, en.y)
          .lineTo(en.x + dx * 260, en.y + dy * 260)
          .stroke({ color: 0xf97316, width: 42, alpha: flash * 0.38 });
        this.fxGraphics
          .moveTo(en.x, en.y)
          .lineTo(en.x + dx * 260, en.y + dy * 260)
          .stroke({ color: 0xfde047, width: 3, alpha: flash });
      }
      // Heavy Horned Eclipse Boar Silhouette + Blazing Tusks
      this.entityGraphics
        .poly([...pt(30, -14), ...pt(42, -24), ...pt(18, -22)])
        .fill({ color: 0xfde047, alpha: 0.95 });
      this.entityGraphics
        .poly([...pt(30, 14), ...pt(42, 24), ...pt(18, 22)])
        .fill({ color: 0xfde047, alpha: 0.95 });
      this.entityGraphics
        .poly([...pt(32, 0), ...pt(12, -26), ...pt(-24, -20), ...pt(-30, 0), ...pt(-24, 20), ...pt(12, 26)])
        .fill({ color: fillCol, alpha: 0.95 })
        .stroke({ color: rimCol, width: 3.5 });
    } else {
      // Void Mantis with Sweeping Twin Scythe Blades!
      const swing = Math.sin(this.time * 7) * 5;
      this.entityGraphics
        .poly([...pt(10, -12), ...pt(34, -28 + swing), ...pt(22, -6)])
        .fill({ color: 0xe879f9, alpha: 0.88 });
      this.entityGraphics
        .poly([...pt(10, 12), ...pt(34, 28 - swing), ...pt(22, 6)])
        .fill({ color: 0xe879f9, alpha: 0.88 });
      this.entityGraphics
        .poly([...pt(26, 0), ...pt(0, -18), ...pt(-26, 0), ...pt(0, 18)])
        .fill({ color: fillCol, alpha: 0.95 })
        .stroke({ color: rimCol, width: 3 });
    }

    // Crisp Boss HP Bar above head
    const bw = 68;
    const pct = Math.max(0, en.hp / en.maxHp);
    this.entityGraphics.rect(en.x - bw / 2, en.y - en.r - 18, bw, 5.5).fill({ color: 0x0f172a, alpha: 0.88 });
    this.entityGraphics.rect(en.x - bw / 2, en.y - en.r - 18, bw * pct, 5.5).fill({ color: rimCol, alpha: 1 });
  }

  private renderSanctuaryShowcase(
    w: number,
    h: number,
    spiritId: SpiritId,
    ribbonSkinId: RibbonSkinId,
  ): void {
    this.worldLayer.scale.set(1);
    this.worldLayer.position.set(0, 0);
    this.gridGraphics.clear();
    this.zoneGraphics.clear();
    this.fxGraphics.clear();
    this.ribbonGraphics.clear();
    this.entityGraphics.clear();

    const cx = w * 0.5;
    const cy = h * 0.25;
    const pts: Vec2[] = [];
    for (let i = 0; i < 42; i++) {
      const t = this.time * 0.9 - (41 - i) * 0.045;
      pts.push({
        x: cx + Math.sin(t) * (w * 0.27),
        y: cy + Math.sin(t * 2) * 32,
      });
    }

    for (let i = 1; i < pts.length; i++) {
      const frac = i / pts.length;
      const col = sampleRibbonColor(ribbonSkinId, spiritId, frac, this.time);
      this.ribbonGraphics
        .moveTo(pts[i - 1].x, pts[i - 1].y)
        .lineTo(pts[i].x, pts[i].y)
        .stroke({ color: col, width: 4 + frac * 11, alpha: frac * 0.3, cap: 'round' });
      this.ribbonGraphics
        .moveTo(pts[i - 1].x, pts[i - 1].y)
        .lineTo(pts[i].x, pts[i].y)
        .stroke({ color: 0xffffff, width: 1.2 + frac * 2.6, alpha: frac * 0.78, cap: 'round' });
    }

    const head = pts[pts.length - 1];
    const prev = pts[pts.length - 2];
    const heading = Math.atan2(head.y - prev.y, head.x - prev.x);
    this.drawSpiritAnimal(this.entityGraphics, spiritId, head.x, head.y, heading, false, 1);
  }

  private drawSpiritAnimal(
    g: Graphics,
    spiritId: SpiritId,
    x: number,
    y: number,
    heading: number,
    hurt: boolean,
    alpha: number,
  ): void {
    const spirit = SPIRIT_REGISTRY[spiritId];
    const cos = Math.cos(heading);
    const sin = Math.sin(heading);
    const pt = (lx: number, ly: number): [number, number] => [
      x + lx * cos - ly * sin,
      y + lx * sin + ly * cos,
    ];

    this.addGlow(x, y, 56, hurt ? 0xfb7185 : spirit.primaryColor, 0.55 * alpha);
    const bodyCol = hurt ? 0xfda4af : 0xffffff;

    if (spiritId === 'kori') {
      for (const offset of [-1, 0, 1]) {
        const sway = Math.sin(this.time * 7 + offset * 1.2) * 5.5;
        const [bx, by] = pt(-6, offset * 3);
        const [mx, my] = pt(-19, offset * 9 + sway);
        const [tx, ty] = pt(-32, offset * 12 + sway * 1.4);
        g.moveTo(bx, by)
          .lineTo(mx, my)
          .lineTo(tx, ty)
          .stroke({
            color: offset === 0 ? spirit.primaryColor : spirit.secondaryColor,
            width: offset === 0 ? 5.8 : 4.2,
            alpha: 0.9 * alpha,
            cap: 'round',
          });
      }
      g.poly([...pt(2, -7), ...pt(-9, -15), ...pt(-6, -4)]).fill({ color: spirit.primaryColor, alpha: 0.92 * alpha });
      g.poly([...pt(2, 7), ...pt(-9, 15), ...pt(-6, 4)]).fill({ color: spirit.primaryColor, alpha: 0.92 * alpha });

      g.poly([...pt(16, 0), ...pt(2, -10), ...pt(-10, -6), ...pt(-10, 6), ...pt(2, 10)])
        .fill({ color: bodyCol, alpha: 0.98 * alpha })
        .stroke({ color: spirit.primaryColor, width: 1.6, alpha });
      const [ex1, ey1] = pt(5, -3.8);
      const [ex2, ey2] = pt(5, 3.8);
      g.circle(ex1, ey1, 1.8).fill({ color: 0x0f172a, alpha });
      g.circle(ex2, ey2, 1.8).fill({ color: 0x0f172a, alpha });
    } else if (spiritId === 'mizu') {
      const wag = Math.sin(this.time * 8) * 6;
      g.poly([...pt(-10, 0), ...pt(-28, -10 + wag), ...pt(-21, wag * 0.5), ...pt(-28, 10 + wag)]).fill({
        color: spirit.secondaryColor,
        alpha: 0.88 * alpha,
      });
      g.poly([...pt(4, -7), ...pt(-7, -21 + wag * 0.3), ...pt(-8, -6)]).fill({
        color: spirit.primaryColor,
        alpha: 0.68 * alpha,
      });
      g.poly([...pt(4, 7), ...pt(-7, 21 + wag * 0.3), ...pt(-8, 6)]).fill({
        color: spirit.primaryColor,
        alpha: 0.68 * alpha,
      });
      g.poly([...pt(18, 0), ...pt(6, -9), ...pt(-12, -5), ...pt(-12, 5), ...pt(6, 9)])
        .fill({ color: bodyCol, alpha: 0.96 * alpha })
        .stroke({ color: spirit.primaryColor, width: 1.8, alpha });
      const [spotX, spotY] = pt(3, 0);
      g.circle(spotX, spotY, 3.8).fill({ color: spirit.secondaryColor, alpha: 0.95 * alpha });
    } else if (spiritId === 'volt') {
      const flap = Math.sin(this.time * 6.5) * 4.5;
      for (const side of [-1, 1]) {
        const [bx, by] = pt(-10, side * 4);
        const [tx, ty] = pt(-32, side * 7 + Math.sin(this.time * 10 + side) * 4);
        g.moveTo(bx, by).lineTo(tx, ty).stroke({ color: spirit.primaryColor, width: 2.4, alpha: 0.88 * alpha });
      }
      g.poly([
        ...pt(16, 0),
        ...pt(2, -23 + flap),
        ...pt(-10, -8),
        ...pt(-15, 0),
        ...pt(-10, 8),
        ...pt(2, 23 - flap),
      ])
        .fill({ color: bodyCol, alpha: 0.95 * alpha })
        .stroke({ color: spirit.primaryColor, width: 2.2, alpha });
      const [coreX, coreY] = pt(2, 0);
      g.circle(coreX, coreY, 4.2).fill({ color: spirit.secondaryColor, alpha: 0.95 * alpha });
    } else if (spiritId === 'noctis') {
      // Astral Owl: sweeping silver-violet crescent wings + golden eyes!
      const flap = Math.sin(this.time * 7.5) * 6;
      g.poly([...pt(6, -5), ...pt(-6, -24 + flap), ...pt(-15, -14 + flap * 0.5), ...pt(-9, -4)]).fill({
        color: spirit.primaryColor,
        alpha: 0.9 * alpha,
      });
      g.poly([...pt(6, 5), ...pt(-6, 24 - flap), ...pt(-15, 14 - flap * 0.5), ...pt(-9, 4)]).fill({
        color: spirit.primaryColor,
        alpha: 0.9 * alpha,
      });
      // Owl body + ear tufts
      g.poly([...pt(14, 0), ...pt(6, -10), ...pt(-12, -6), ...pt(-16, 0), ...pt(-12, 6), ...pt(6, 10)])
        .fill({ color: bodyCol, alpha: 0.96 * alpha })
        .stroke({ color: spirit.primaryColor, width: 1.8, alpha });
      const [e1x, e1y] = pt(6, -4);
      const [e2x, e2y] = pt(6, 4);
      g.circle(e1x, e1y, 2.3).fill({ color: spirit.secondaryColor, alpha });
      g.circle(e2x, e2y, 2.3).fill({ color: spirit.secondaryColor, alpha });
    } else if (spiritId === 'sylva') {
      // Blossom Stag: glowing branching crystalline antlers + sakura crest!
      for (const side of [-1, 1]) {
        const [a0x, a0y] = pt(6, side * 6);
        const [a1x, a1y] = pt(12, side * 16);
        const [a2x, a2y] = pt(20, side * 22);
        const [b1x, b1y] = pt(17, side * 12);
        g.moveTo(a0x, a0y).lineTo(a1x, a1y).lineTo(a2x, a2y).stroke({
          color: spirit.secondaryColor,
          width: 2.6,
          alpha: 0.92 * alpha,
          cap: 'round',
        });
        g.moveTo(a1x, a1y).lineTo(b1x, b1y).stroke({
          color: 0xfde68a,
          width: 2.2,
          alpha: 0.9 * alpha,
          cap: 'round',
        });
      }
      g.poly([...pt(17, 0), ...pt(5, -9), ...pt(-14, -7), ...pt(-18, 0), ...pt(-14, 7), ...pt(5, 9)])
        .fill({ color: bodyCol, alpha: 0.96 * alpha })
        .stroke({ color: spirit.primaryColor, width: 2, alpha });
      const [cx, cy] = pt(2, 0);
      g.circle(cx, cy, 4).fill({ color: spirit.primaryColor, alpha: 0.95 * alpha });
    } else {
      // Aurelia — Eclipse Phoenix: blazing wide solar wings + orbiting golden halo!
      const flap = Math.sin(this.time * 8) * 7;
      g.circle(x, y, 22).stroke({ color: spirit.primaryColor, width: 1.5, alpha: 0.55 * alpha });
      // Flowing golden tail plumes
      for (const off of [-1, 0, 1]) {
        const wag = Math.sin(this.time * 9 + off) * 5;
        const [bx, by] = pt(-8, off * 3);
        const [tx, ty] = pt(-34, off * 9 + wag);
        g.moveTo(bx, by).lineTo(tx, ty).stroke({
          color: off === 0 ? 0xfef08a : spirit.secondaryColor,
          width: off === 0 ? 4.5 : 3.2,
          alpha: 0.9 * alpha,
          cap: 'round',
        });
      }
      // Blazing phoenix wings
      g.poly([...pt(8, -4), ...pt(0, -26 + flap), ...pt(-14, -18 + flap * 0.5), ...pt(-10, -4)]).fill({
        color: spirit.primaryColor,
        alpha: 0.92 * alpha,
      });
      g.poly([...pt(8, 4), ...pt(0, 26 - flap), ...pt(-14, 18 - flap * 0.5), ...pt(-10, 4)]).fill({
        color: spirit.primaryColor,
        alpha: 0.92 * alpha,
      });
      g.poly([...pt(18, 0), ...pt(4, -8), ...pt(-12, 0), ...pt(4, 8)])
        .fill({ color: bodyCol, alpha: 0.98 * alpha })
        .stroke({ color: spirit.secondaryColor, width: 2, alpha });
    }
  }
}
