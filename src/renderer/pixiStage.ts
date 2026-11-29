import { Application, Container, Graphics, Sprite, Text, TextStyle, Texture } from 'pixi.js';
import type { GameEvent, GameEventBus, MapId, RibbonSkinId, RunState, SpiritId, Vec2 } from '../core/types';
import { BIOMES, getMapDefinition } from '../data/biomes';
import { RIBBON_SKINS } from '../data/ribbons';
import { SPIRIT_REGISTRY } from '../data/spirits';
import {
  drawAbilityProjectiles,
  drawAbilitySummons,
  drawAbilityZones,
  drawAdditiveAbilityFx,
  drawStarFlare,
} from './abilityFxRenderer';
import { drawBiomeBackdrop, drawBiomeGround } from './biomeRenderer';
import { drawEnemy } from './enemyRenderer';
import { drawMapObjects, drawMapTerrain } from './mapFeatureRenderer';
import { drawSpiritAnimal } from './spiritRenderer';

interface StarFlareFx {
  x: number;
  y: number;
  maxR: number;
  color: number;
  life: number;
  rot: number;
}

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

  private stars: BgStar[] = [];
  private ambientMotes: AmbientMote[] = [];
  private shockwaves: ShockwaveFx[] = [];
  private particles: ParticleFx[] = [];
  private starFlares: StarFlareFx[] = [];
  private flashPolys: FlashPolyFx[] = [];
  private popups: PopupFx[] = [];
  private screenFlashAlpha = 0;
  private screenFlashColor = 0xfde047;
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
      const big = ev.hits >= 4;
      this.shockwaves.push({
        x: ev.x,
        y: ev.y,
        r: 14,
        maxR: 115 + ev.hits * 12,
        color: 0xfde68a,
        life: 1,
      });
      this.shockwaves.push({
        x: ev.x,
        y: ev.y,
        r: 8,
        maxR: 74 + ev.hits * 8,
        color: ev.color,
        life: 0.9,
      });
      this.starFlares.push({
        x: ev.x,
        y: ev.y,
        maxR: Math.min(82, 34 + ev.hits * 5),
        color: 0xfde047,
        life: 1,
        rot: Math.random() * Math.PI,
      });
      this.spawnBurst(ev.x, ev.y, 0xfde68a, Math.min(34, 14 + ev.hits * 2));
      this.spawnBurst(ev.x, ev.y, ev.color, Math.min(18, 6 + ev.hits));
      this.shake = Math.min(13, 4.5 + ev.hits * 0.85);
      if (big) {
        this.hitStopSec = 0.045;
        this.triggerScreenFlash(ev.color, 0.22);
      }
      const comboSuffix = ev.combo > 1 ? `  FLOW ×${ev.combo}` : '';
      this.spawnPopup(ev.x, ev.y - 16, `${ev.finisher.toUpperCase()} ×${ev.hits}${comboSuffix}`, '#fde68a', 15);
    } else if (ev.type === 'ultimate_cast') {
      this.shake = 15;
      this.hitStopSec = 0.065;
      this.triggerScreenFlash(ev.color, 0.34);
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 16, maxR: 250, color: ev.color, life: 1.05 });
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 8, maxR: 150, color: 0xfde047, life: 0.95 });
      this.starFlares.push({ x: ev.x, y: ev.y, maxR: 96, color: ev.color, life: 1.15, rot: 0 });
      this.spawnBurst(ev.x, ev.y, 0xfde68a, 34);
      this.spawnBurst(ev.x, ev.y, ev.color, 20);
      this.spawnPopup(ev.x, ev.y - 36, `★ ${ev.name.toUpperCase()} ★`, '#fde68a', 18);
    } else if (ev.type === 'enemy_cleansed') {
      this.spawnBurst(ev.x, ev.y, ev.color, ev.isBoss ? 36 : 11);
      this.shockwaves.push({
        x: ev.x,
        y: ev.y,
        r: ev.isBoss ? 18 : 6,
        maxR: ev.isBoss ? 220 : 38,
        color: ev.isBoss ? 0xfde68a : ev.color,
        life: ev.isBoss ? 1.05 : 0.65,
      });
      if (ev.isBoss) {
        this.shake = 15;
        this.hitStopSec = 0.06;
        this.triggerScreenFlash(0xfde047, 0.3);
        this.shockwaves.push({ x: ev.x, y: ev.y, r: 10, maxR: 135, color: 0xffffff, life: 0.9 });
        this.starFlares.push({ x: ev.x, y: ev.y, maxR: 92, color: 0xfde047, life: 1.2, rot: 0.4 });
        this.spawnPopup(ev.x, ev.y - 24, 'BOSS CLEANSED!', '#fde68a', 18);
      } else {
        this.starFlares.push({ x: ev.x, y: ev.y, maxR: 18, color: ev.color, life: 0.65, rot: Math.random() });
      }
    } else if (ev.type === 'shockwave') {
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 10, maxR: ev.maxR, color: ev.color, life: 1 });
    } else if (ev.type === 'burst') {
      this.spawnBurst(ev.x, ev.y, ev.color, ev.count);
    } else if (ev.type === 'crit_hit') {
      if (this.popups.length < 18) {
        this.spawnPopup(ev.x, ev.y - 14, `${ev.dmg}!`, '#fde047', 13);
      }
      this.starFlares.push({ x: ev.x, y: ev.y, maxR: 22, color: 0xfde047, life: 0.72, rot: Math.random() });
      this.spawnBurst(ev.x, ev.y, 0xfde047, 5);
    } else if (ev.type === 'player_hit') {
      this.shake = 7;
      this.triggerScreenFlash(0xfb7185, 0.22);
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 8, maxR: 62, color: 0xfb7185, life: 0.9 });
    } else if (ev.type === 'biome_shift') {
      this.spawnPopup(this.camX, this.camY - 90, `✦ ${ev.biomeName.toUpperCase()} ✦`, '#bae6fd', 16);
    } else if (ev.type === 'boss_spawn') {
      this.spawnPopup(this.camX, this.camY - 95, `ECLIPSE: ${ev.name.toUpperCase()}`, '#fb7185', 16);
    } else if (ev.type === 'shrine_activated') {
      this.shake = 11;
      this.triggerScreenFlash(ev.color, 0.24);
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 16, maxR: 240, color: ev.color, life: 1 });
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 10, maxR: 145, color: 0xfde047, life: 0.9 });
      this.starFlares.push({ x: ev.x, y: ev.y, maxR: 78, color: 0xfde047, life: 1.1, rot: 0.2 });
      this.spawnBurst(ev.x, ev.y, 0xfde047, 28);
      this.spawnPopup(ev.x, ev.y - 30, `✦ ${ev.buffLabel} ✦`, '#fde047', 16);
    } else if (ev.type === 'crystal_shattered') {
      this.shake = Math.max(this.shake, 5.5);
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 10, maxR: 130, color: ev.color, life: 0.9 });
      this.starFlares.push({ x: ev.x, y: ev.y, maxR: 38, color: ev.color, life: 0.85, rot: Math.random() });
      this.spawnBurst(ev.x, ev.y, ev.color, 20);
      this.spawnPopup(ev.x, ev.y - 20, 'SHATTERED! ✦', '#fef08a', 13);
    } else if (ev.type === 'map_event_start') {
      this.spawnPopup(this.camX, this.camY - 108, `✧ ${ev.title.toUpperCase()} ✧`, '#fde68a', 15);
    } else if (ev.type === 'map_event_complete') {
      this.shake = 13;
      this.hitStopSec = 0.05;
      this.triggerScreenFlash(0xfde047, 0.28);
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 18, maxR: 310, color: 0xfde047, life: 1.1 });
      this.starFlares.push({ x: ev.x, y: ev.y, maxR: 94, color: 0xfde047, life: 1.2, rot: 0 });
      this.spawnBurst(ev.x, ev.y, 0xfde047, 36);
      this.spawnPopup(ev.x, ev.y - 34, `★ ${ev.title.toUpperCase()} ★`, '#fde047', 18);
    }
  }

  private triggerScreenFlash(color: number, alpha: number): void {
    if (this.reducedMotion) return;
    this.screenFlashColor = color;
    this.screenFlashAlpha = Math.max(this.screenFlashAlpha, alpha);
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

    const biome = getMapDefinition(state.mapId);
    this.currentBgColor = lerpColor(this.currentBgColor, biome.bgEdge, Math.min(1, dt * 1.6));
    this.app.renderer.background.color = this.currentBgColor;

    // Far handcrafted atmospheric biome sky & parallax centerpiece (Nebula Planet, Solar Eclipse, Moonbeams, God Rays!)
    this.bgGraphics.clear();
    const bgCamX = state.phase === 'menu' ? this.time * 18 : this.camX;
    const bgCamY = state.phase === 'menu' ? Math.sin(this.time * 0.35) * 24 : this.camY;
    drawBiomeBackdrop(this.bgGraphics, w, h, state.mapId, bgCamX, bgCamY, this.time);

    for (const s of this.stars) {
      const a = 0.16 + 0.48 * Math.abs(Math.sin(this.time * 1.2 + s.twinkle));
      const sxStar = ((s.x - bgCamX * 0.12) % w + w) % w;
      const syStar = ((s.y - bgCamY * 0.12) % h + h) % h;
      this.bgGraphics.circle(sxStar, syStar, s.r).fill({ color: biome.ambientColor, alpha: a });
    }

    // Floating Ambient Biome Life (Fireflies in Grove, Stardust in Galactic, Bubbles in Abyss, Petals in Sakura, Embers in Solar)
    for (const m of this.ambientMotes) {
      m.phase += dt * 2.2;
      const rising = state.mapId === 'sunken_sanctum' || state.mapId === 'solar_citadel' || state.mapId === 'whispering_grove';
      const dirY = rising ? -m.vy * 0.72 : m.vy;
      m.x = (m.x + (m.vx + Math.sin(m.phase) * 12) * dt + w) % w;
      m.y = (m.y + dirY * dt + h) % h;
      if (state.mapId === 'sakura_shrine') {
        this.bgGraphics
          .ellipse(m.x, m.y, m.size * 1.35, m.size * 0.65)
          .fill({ color: 0xf9a8d4, alpha: 0.48 });
      } else if (state.mapId === 'sunken_sanctum') {
        this.bgGraphics
          .circle(m.x, m.y, m.size * 0.7)
          .stroke({ color: 0x67e8f9, width: 1, alpha: 0.36 });
      } else if (state.mapId === 'whispering_grove') {
        const pulse = 0.25 + 0.45 * Math.abs(Math.sin(m.phase * 1.4));
        this.bgGraphics
          .circle(m.x, m.y, m.size * 0.62)
          .fill({ color: 0xfde047, alpha: pulse });
      } else {
        this.bgGraphics
          .circle(m.x, m.y, m.size * 0.55)
          .fill({ color: biome.ambientColor, alpha: 0.34 });
      }
    }

    this.beginGlowFrame();

    if (state.phase === 'menu') {
      this.renderSanctuaryShowcase(w, h, state.spiritId, state.ribbonSkinId, state.mapId);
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

    // Handcrafted infinite scrolling biome ground (mossy paths, constellations, underwater caustics, zen courtyard, sun temple!)
    this.gridGraphics.clear();
    drawBiomeGround(this.gridGraphics, w, h, state.mapId, this.camX, this.camY, this.camZoom, this.time);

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

    // 1. Ground Terrain, Interactive Springs/Currents, Mini-Events & Ability Zones
    const addGlowBound = (gx: number, gy: number, gr: number, gcol: number, ga?: number) =>
      this.addGlow(gx, gy, gr, gcol, ga);
    this.zoneGraphics.clear();
    this.fxGraphics.clear();
    drawMapTerrain(this.zoneGraphics, this.fxGraphics, state, this.time, addGlowBound);
    drawAbilityZones(this.zoneGraphics, this.fxGraphics, state, this.time, addGlowBound);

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
          .fill({ color: 0xfde68a, alpha: f.life * 0.34 })
          .stroke({ color: 0xfde68a, width: 3.6, alpha: f.life * 0.98 });
      }
    }

    // 2. Multi-Layer Glowing Aurora Silk Ribbon (energizes with Flow Combo, Slipstream & Ult!)
    this.ribbonGraphics.clear();
    if (state.ribbon.length > 1) {
      const surge =
        (state.ultimateActiveSec > 0 ? 1.45 : 1) *
        (state.slipstreamSec > 0 ? 1.25 : 1) *
        (1 + (state.flowCombo - 1) * 0.12);
      for (let i = 1; i < state.ribbon.length; i++) {
        const frac = i / state.ribbon.length;
        const a = state.ribbon[i - 1];
        const b = state.ribbon[i];
        const col = sampleRibbonColor(state.ribbonSkinId, state.spiritId, frac, this.time);

        this.ribbonGraphics
          .moveTo(a.x, a.y)
          .lineTo(b.x, b.y)
          .stroke({
            color: col,
            width: (7 + frac * 14) * surge,
            alpha: Math.min(0.46, frac * 0.28 * surge),
            cap: 'round',
            join: 'round',
          });
        this.ribbonGraphics
          .moveTo(a.x, a.y)
          .lineTo(b.x, b.y)
          .stroke({
            color: 0xffffff,
            width: (1.5 + frac * 3.4) * Math.min(1.4, surge),
            alpha: frac * 0.88,
            cap: 'round',
            join: 'round',
          });
        // Luminous sparkle nodes traveling along charged ribbons!
        if ((state.flowCombo >= 2 || state.slipstreamSec > 0 || state.ultimateActiveSec > 0) && i % 6 === Math.floor(this.time * 18) % 6) {
          this.fxGraphics.circle(b.x, b.y, 2.5 + frac * 2.5).fill({ color: 0xfef08a, alpha: frac * 0.9 });
        }
      }
    }

    // 3. Interactive Map Objects & Entities Layer (fxGraphics already cleared in section 1!)
    this.entityGraphics.clear();
    drawMapObjects(this.entityGraphics, this.fxGraphics, state, this.time, addGlowBound);

    // XP & Essence Gems
    for (const g of state.gems) {
      const r = g.kind === 'essence' ? 5.6 : 4.0;
      const col = g.kind === 'essence' ? 0xfde047 : 0x5eead4;
      if (g.kind === 'essence') this.addGlow(g.x, g.y, 20, col, 0.4);
      this.entityGraphics
        .poly([g.x, g.y - r, g.x + r, g.y, g.x, g.y + r, g.x - r, g.y])
        .fill({ color: col, alpha: 0.96 });
      if (g.kind === 'essence') {
        this.fxGraphics.circle(g.x, g.y, 2.2).fill({ color: 0xffffff, alpha: 0.85 });
      }
    }

    // Radiant Boss Relic Chests on the Battlefield!
    for (const ch of state.chests) {
      const bob = Math.sin(ch.pulse) * 3;
      const cy = ch.y + bob;
      this.addGlow(ch.x, cy, 52 + Math.sin(ch.pulse) * 6, 0xfde047, 0.62);
      this.entityGraphics
        .circle(ch.x, cy, 23 + Math.sin(ch.pulse) * 2)
        .stroke({ color: 0xfde68a, width: 1.8, alpha: 0.7 });
      this.entityGraphics
        .poly([ch.x, cy - 13, ch.x + 13, cy, ch.x, cy + 13, ch.x - 13, cy])
        .fill({ color: 0xfbbf24, alpha: 0.96 })
        .stroke({ color: 0xffffff, width: 2 });
      drawStarFlare(this.fxGraphics, ch.x, cy, 18, 0xfde047, 0.9, this.time * 2);
    }

    // Enemies (6 Handcrafted Articulated Archetypes & 3 Bosses via enemyRenderer.ts)
    for (const en of state.enemies) {
      drawEnemy(this.entityGraphics, this.fxGraphics, en, this.time, addGlowBound);
    }

    // High-Impact Spirit Summons, Orbitals & Styled Projectiles (via abilityFxRenderer.ts)
    drawAbilitySummons(
      this.entityGraphics,
      this.ribbonGraphics,
      this.fxGraphics,
      state,
      this.time,
      addGlowBound,
      lerpColor,
    );
    drawAbilityProjectiles(this.entityGraphics, this.fxGraphics, state, this.time, addGlowBound);

    // Active Spirit Animal (articulated via spiritRenderer.ts with live velocity & Ult aura!)
    const speedRatio = Math.min(1.4, Math.hypot(state.player.vx, state.player.vy) / Math.max(1, spirit.baseSpeed));
    drawSpiritAnimal(
      this.entityGraphics,
      this.fxGraphics,
      {
        spiritId: state.spiritId,
        x: state.player.x,
        y: state.player.y,
        heading: state.player.heading,
        time: this.time,
        hurt: state.player.invulnSec > 0,
        alpha: 1,
        speedRatio,
        ultActive: state.ultimateActiveSec > 0,
      },
      addGlowBound,
    );

    // 4. Dramatic Additive Ability FX (Nine-Tail Beams, Sky Bolts, Multi-Segment Lightning)
    drawAdditiveAbilityFx(this.fxGraphics, state, this.time, addGlowBound);

    // Spinning Starburst Impact Flares!
    for (let i = this.starFlares.length - 1; i >= 0; i--) {
      const sf = this.starFlares[i];
      sf.life -= dt * 3.4;
      sf.rot += dt * 4.5;
      if (sf.life <= 0) {
        this.starFlares.splice(i, 1);
        continue;
      }
      const rad = sf.maxR * Math.sin(Math.min(1, sf.life) * Math.PI * 0.5);
      drawStarFlare(this.fxGraphics, sf.x, sf.y, rad, sf.color, Math.min(1, sf.life), sf.rot);
    }

    // Shockwaves & Kinetic Streaked Spark Particles!
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 7.5);
      sw.life -= dt * 1.9;
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      this.fxGraphics
        .circle(sw.x, sw.y, sw.r)
        .stroke({ color: sw.color, width: 3.4 * sw.life, alpha: sw.life * 0.85 });
      if (sw.maxR >= 90) {
        this.fxGraphics
          .circle(sw.x, sw.y, sw.r * 0.88)
          .stroke({ color: 0xffffff, width: 1.4 * sw.life, alpha: sw.life * 0.55 });
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
      p.life -= dt * 1.75;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      const spd = Math.hypot(p.vx, p.vy);
      if (spd > 28) {
        const tailX = p.x - p.vx * 0.04;
        const tailY = p.y - p.vy * 0.04;
        this.fxGraphics
          .moveTo(p.x, p.y)
          .lineTo(tailX, tailY)
          .stroke({ color: p.color, width: Math.max(1.2, p.r * 1.25 * p.life), alpha: p.life * 0.9, cap: 'round' });
        this.fxGraphics.circle(p.x, p.y, p.r * 0.55 * p.life).fill({ color: 0xffffff, alpha: p.life * 0.85 });
      } else {
        this.fxGraphics.circle(p.x, p.y, p.r * p.life).fill({ color: p.color, alpha: p.life });
      }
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

    // 5. Screen Impact Flash + Floating Virtual Joystick + Off-Screen Beacons!
    this.stickGraphics.clear();
    if (this.screenFlashAlpha > 0.005) {
      this.screenFlashAlpha = Math.max(0, this.screenFlashAlpha - dt * 2.8);
      this.stickGraphics
        .rect(0, 0, w, h)
        .fill({ color: this.screenFlashColor, alpha: this.screenFlashAlpha * 0.32 });
    }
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
    if (state.activeEvent?.kind === 'ritual_circle') {
      drawEdgeBeacon(state.activeEvent.x, state.activeEvent.y, 0x38bdf8);
    }
    for (const obj of state.mapObjects) {
      if (obj.kind === 'shrine' && !obj.activated && Math.hypot(obj.x - state.player.x, obj.y - state.player.y) < 760) {
        drawEdgeBeacon(obj.x, obj.y, 0x34d399);
      }
    }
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

  private renderSanctuaryShowcase(
    w: number,
    h: number,
    spiritId: SpiritId,
    ribbonSkinId: RibbonSkinId,
    mapId: MapId,
  ): void {
    this.worldLayer.scale.set(1);
    this.worldLayer.position.set(0, 0);
    this.gridGraphics.clear();
    drawBiomeGround(this.gridGraphics, w, h, mapId, this.time * 22, Math.sin(this.time * 0.4) * 18, 0.92, this.time);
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
    drawSpiritAnimal(
      this.entityGraphics,
      this.fxGraphics,
      {
        spiritId,
        x: head.x,
        y: head.y,
        heading,
        time: this.time,
        hurt: false,
        alpha: 1,
        speedRatio: 0.78,
        scale: 1.32,
      },
      (gx, gy, gr, gcol, ga) => this.addGlow(gx, gy, gr, gcol, ga),
    );
  }
}
