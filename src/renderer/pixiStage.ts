import { Application, Container, Graphics, Sprite, Text, TextStyle, Texture, TilingSprite } from 'pixi.js';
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
import { LumenAtmosphereFilter } from './shaders';
import { buildPainterlyAtlas, type DecalKind, type PainterlyAtlas } from './textureAtlas';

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
  maxLife: number;
}

interface GroundDecalFx {
  sprite: Sprite;
  life: number;
  maxLife: number;
  baseAlpha: number;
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
  private atlas: PainterlyAtlas | null = null;
  private floorTile: TilingSprite | null = null;
  private overlayTile: TilingSprite | null = null;
  private grainTile: TilingSprite | null = null;
  private vignetteSprite: Sprite | null = null;
  private activeFloorMapId: MapId = 'whispering_grove';

  private sceneLayer = new Container();
  private atmosphereFilter: LumenAtmosphereFilter | null = null;
  private worldLayer = new Container();
  private decalLayer = new Container();
  private glowLayer = new Container();
  private spriteLayer = new Container();
  private bgGraphics = new Graphics();
  private gridGraphics = new Graphics();
  private ribbonInkGraphics = new Graphics();
  private ribbonGraphics = new Graphics();
  private zoneGraphics = new Graphics();
  private entityGraphics = new Graphics();
  private fxGraphics = new Graphics();
  private popupLayer = new Container();
  private stickGraphics = new Graphics();
  private beaconLabelLayer = new Container();
  private beaconLabels: Text[] = [];
  private beaconLabelsUsed = 0;

  private glowTexture: Texture | null = null;
  private glowPool: Sprite[] = [];
  private glowUsed = 0;
  private spritePool: Sprite[] = [];
  private spriteUsed = 0;
  private decals: GroundDecalFx[] = [];
  private stampedSpellFxIds = new Set<number>();
  private loopPreviewText: Text | null = null;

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

    this.atlas = buildPainterlyAtlas();
    this.glowTexture = this.atlas.softGlow;

    const sw = app.screen.width;
    const sh = app.screen.height;
    this.floorTile = new TilingSprite({
      texture: this.atlas.floors[this.activeFloorMapId],
      width: sw,
      height: sh,
    });
    this.overlayTile = new TilingSprite({
      texture: this.atlas.overlays[this.activeFloorMapId],
      width: sw,
      height: sh,
    });
    this.overlayTile.alpha = 0.78;

    this.grainTile = new TilingSprite({
      texture: this.atlas.paperGrain,
      width: sw,
      height: sh,
    });
    this.grainTile.alpha = 0.55;

    this.vignetteSprite = new Sprite(this.atlas.vignette);
    this.vignetteSprite.width = sw;
    this.vignetteSprite.height = sh;
    this.vignetteSprite.alpha = 0.82;

    // 1. Hand-painted seamless biome floor + subtle atmospheric sky/landmark detail inside sceneLayer
    this.sceneLayer.addChild(this.floorTile);
    this.sceneLayer.addChild(this.bgGraphics);
    this.sceneLayer.addChild(this.gridGraphics);

    // 2. World space: persistent combat decals -> zones -> ribbon ink/silk -> articulated entities -> painted sprites -> FX -> popups
    this.worldLayer.addChild(
      this.decalLayer,
      this.zoneGraphics,
      this.glowLayer,
      this.ribbonInkGraphics,
      this.ribbonGraphics,
      this.entityGraphics,
      this.spriteLayer,
      this.fxGraphics,
      this.popupLayer,
    );
    this.sceneLayer.addChild(this.worldLayer);
    this.sceneLayer.addChild(this.overlayTile);
    app.stage.addChild(this.sceneLayer);

    // Single-pass WebGL 2 GLSL Atmospheric Shader (shockwaves, selective bloom, biome refraction, chromatic impact)
    try {
      this.atmosphereFilter = new LumenAtmosphereFilter();
      this.sceneLayer.filterArea = app.screen;
      this.sceneLayer.filters = [this.atmosphereFilter];
    } catch {
      this.atmosphereFilter = null;
      this.sceneLayer.filters = [];
    }

    // Reusable floating Live Loop-Snap Preview headcount text (zero allocations per frame!)
    this.loopPreviewText = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: "'Fraunces', 'Space Grotesk', Georgia, serif",
        fontSize: 18,
        fontWeight: '900',
        fill: '#fff6d6',
        stroke: { color: '#141019', width: 4, join: 'round' },
      }),
    });
    this.loopPreviewText.anchor.set(0.5);
    this.loopPreviewText.visible = false;
    this.popupLayer.addChild(this.loopPreviewText);

    // 3. Foreground UI-safe overlays: washi paper grain -> cinematic vignette -> joystick/beacons
    app.stage.addChild(this.grainTile);
    app.stage.addChild(this.vignetteSprite);
    app.stage.addChild(this.stickGraphics);
    app.stage.addChild(this.beaconLabelLayer);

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
    this.spriteUsed = 0;
  }

  private drawEntitySprite(
    texture: Texture,
    x: number,
    y: number,
    rotation: number,
    scaleX: number,
    scaleY: number,
    alpha = 1,
    tint = 0xffffff,
  ): void {
    if (this.spriteUsed >= 320) return;
    let sp = this.spritePool[this.spriteUsed];
    if (!sp) {
      sp = new Sprite(texture);
      sp.anchor.set(0.5);
      this.spriteLayer.addChild(sp);
      this.spritePool.push(sp);
    } else if (sp.texture !== texture) {
      sp.texture = texture;
    }
    sp.visible = true;
    sp.position.set(x, y);
    sp.rotation = rotation;
    sp.scale.set(scaleX, scaleY);
    sp.alpha = alpha;
    sp.tint = tint;
    this.spriteUsed += 1;
  }

  private stampGroundDecal(
    kind: DecalKind,
    x: number,
    y: number,
    radius: number,
    rot = Math.random() * Math.PI * 2,
    duration = 7.5,
  ): void {
    if (!this.atlas) return;
    if (this.decals.length >= 44) {
      const oldest = this.decals.shift();
      oldest?.sprite.destroy();
    }
    const sp = new Sprite(this.atlas.decals[kind]);
    sp.anchor.set(0.5);
    sp.position.set(x, y);
    sp.rotation = rot;
    const sc = Math.max(0.32, (radius * 2) / 140);
    sp.scale.set(sc);
    const baseAlpha = kind === 'frost' ? 0.68 : 0.78;
    sp.alpha = baseAlpha;
    this.decalLayer.addChild(sp);
    this.decals.push({ sprite: sp, life: duration, maxLife: duration, baseAlpha });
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
    for (let i = this.spriteUsed; i < this.spritePool.length; i++) {
      this.spritePool[i].visible = false;
    }
  }

  public destroy(): void {
    this.destroyed = true;
    this.detachEvents?.();
    this.detachEvents = null;
    for (const p of this.popups) p.textObj.destroy();
    this.popups = [];
    this.loopPreviewText?.destroy();
    this.loopPreviewText = null;
    for (const lbl of this.beaconLabels) lbl.destroy();
    this.beaconLabels = [];
    for (const d of this.decals) d.sprite.destroy();
    this.decals = [];
    this.sceneLayer.filters = [];
    this.atmosphereFilter?.destroy();
    this.atmosphereFilter = null;
    this.atlas?.destroy();
    this.atlas = null;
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
      this.stampGroundDecal('ink', ev.x, ev.y, 46 + Math.min(40, ev.hits * 4));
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
      this.triggerShaderShock(ev.x, ev.y, Math.min(1.05, 0.55 + ev.hits * 0.06), big ? 0.72 : 0.48, 1.45);
      if (big) {
        this.hitStopSec = 0.045;
        this.triggerScreenFlash(ev.color, 0.22);
        this.triggerShaderChromatic(0.55);
      }
      const comboSuffix = ev.combo > 1 ? `  FLOW ×${ev.combo}` : '';
      this.spawnPopup(ev.x, ev.y - 16, `${ev.finisher.toUpperCase()} ×${ev.hits}${comboSuffix}`, '#fde68a', 15);
    } else if (ev.type === 'ultimate_cast') {
      this.shake = 15;
      this.hitStopSec = 0.065;
      this.triggerScreenFlash(ev.color, 0.34);
      this.triggerShaderShock(ev.x, ev.y, 1.15, 0.86, 1.25);
      this.triggerShaderChromatic(0.85);
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 16, maxR: 250, color: ev.color, life: 1.05 });
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 8, maxR: 150, color: 0xfde047, life: 0.95 });
      this.starFlares.push({ x: ev.x, y: ev.y, maxR: 96, color: ev.color, life: 1.15, rot: 0 });
      this.spawnBurst(ev.x, ev.y, 0xfde68a, 34);
      this.spawnBurst(ev.x, ev.y, ev.color, 20);
      this.spawnPopup(ev.x, ev.y - 36, `${ev.name.toUpperCase()}`, '#fde68a', 18);
    } else if (ev.type === 'dash') {
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 8, maxR: 52, color: ev.color, life: 0.72 });
      this.spawnBurst(ev.x, ev.y, ev.color, 10);
      this.spawnBurst(ev.x, ev.y, 0xfffaf0, 5);
    } else if (ev.type === 'perfect_dodge') {
      this.hitStopSec = 0.11;
      this.shake = 10;
      this.triggerScreenFlash(0xfde047, 0.28);
      this.triggerShaderShock(ev.x, ev.y, 0.95, 0.68, 1.5);
      this.triggerShaderChromatic(0.75);
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 10, maxR: 135, color: 0xfde047, life: 1.0 });
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 6, maxR: 85, color: 0xe4503f, life: 0.9 });
      this.starFlares.push({ x: ev.x, y: ev.y, maxR: 58, color: 0xfde047, life: 1.05, rot: 0.3 });
      this.spawnBurst(ev.x, ev.y, 0xfde047, 22);
      this.spawnPopup(ev.x, ev.y - 26, 'PERFECT DODGE!', '#fef08a', 16);
    } else if (ev.type === 'fever_start') {
      this.hitStopSec = 0.06;
      this.shake = 13;
      this.triggerScreenFlash(0xfde047, 0.34);
      this.triggerShaderShock(ev.x, ev.y, 1.1, 0.88, 1.3);
      this.triggerShaderChromatic(0.7);
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 14, maxR: 260, color: 0xfde047, life: 1.1 });
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 8, maxR: 170, color: 0xe4503f, life: 0.95 });
      this.starFlares.push({ x: ev.x, y: ev.y, maxR: 88, color: 0xfde047, life: 1.15, rot: 0 });
      this.spawnBurst(ev.x, ev.y, 0xfde047, 30);
      this.spawnPopup(ev.x, ev.y - 34, 'SILK FEVER!', '#fef08a', 19);
    } else if (ev.type === 'setpiece') {
      this.shake = Math.max(this.shake, 7);
      this.spawnPopup(this.camX, this.camY - 96, ev.title, '#fef08a', 17);
    } else if (ev.type === 'boss_phase2') {
      this.hitStopSec = 0.085;
      this.shake = 15;
      this.triggerScreenFlash(0xe4503f, 0.36);
      this.triggerShaderShock(ev.x, ev.y, 1.18, 0.88, 1.2);
      this.triggerShaderChromatic(0.92);
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 16, maxR: 270, color: 0xe4503f, life: 1.1 });
      this.starFlares.push({ x: ev.x, y: ev.y, maxR: 92, color: 0xe4503f, life: 1.15, rot: 0.2 });
      this.spawnBurst(ev.x, ev.y, 0xe4503f, 32);
      this.spawnPopup(ev.x, ev.y - 36, 'PHASE II: ENRAGED!', '#ffb3a7', 18);
    } else if (ev.type === 'blood_pact') {
      this.shake = 11;
      this.triggerScreenFlash(0xe4503f, 0.28);
      this.triggerShaderShock(ev.x, ev.y, 0.9, 0.65, 1.35);
      this.triggerShaderChromatic(0.65);
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 12, maxR: 210, color: 0xe4503f, life: 1.0 });
      this.spawnBurst(ev.x, ev.y, 0xe4503f, 26);
      this.spawnPopup(ev.x, ev.y - 30, `BLOOD PACT ×${ev.stacks}!`, '#ffb3a7', 16);
    } else if (ev.type === 'greed_bell') {
      this.shake = 10;
      this.triggerScreenFlash(0xfde047, 0.24);
      this.triggerShaderShock(ev.x, ev.y, 0.85, 0.68, 1.3);
      this.triggerShaderChromatic(0.45);
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 12, maxR: 220, color: 0xfde047, life: 1.0 });
      this.spawnBurst(ev.x, ev.y, 0xfde047, 26);
      this.spawnPopup(
        ev.x,
        ev.y - 30,
        ev.active ? 'GREED FRENZY: SURVIVE 16s!' : 'GREED REWARDED!',
        '#fef08a',
        16,
      );
    } else if (ev.type === 'realm_conquered') {
      this.hitStopSec = 0.09;
      this.shake = 16;
      this.triggerScreenFlash(0xfde047, 0.38);
      this.triggerShaderShock(this.camX, this.camY, 1.2, 0.92, 1.15);
      this.triggerShaderChromatic(0.7);
      this.spawnPopup(this.camX, this.camY - 60, `${ev.realmName.toUpperCase()} CONQUERED!`, '#fef08a', 20);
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
        this.stampGroundDecal('crater', ev.x, ev.y, 92, 0, 12);
        this.shake = 15;
        this.hitStopSec = 0.06;
        this.triggerScreenFlash(0xfde047, 0.3);
        this.triggerShaderShock(ev.x, ev.y, 1.15, 0.85, 1.2);
        this.triggerShaderChromatic(0.85);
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
    } else if (ev.type === 'ward_block') {
      const col = ev.kind === 'smoke' ? 0x94a3b8 : 0x34d399;
      const label =
        ev.kind === 'smoke' ? 'SMOKE VEIL!' : ev.kind === 'substitute' ? 'SUBSTITUTION!' : 'EVADED!';
      this.triggerShaderShock(ev.x, ev.y, 0.65, 0.5, 1.55);
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 10, maxR: ev.kind === 'smoke' ? 140 : 120, color: col, life: 0.9 });
      this.spawnBurst(ev.x, ev.y, col, 16);
      this.spawnPopup(ev.x, ev.y - 24, label, ev.kind === 'smoke' ? '#e2e8f0' : '#a7f3d0', 14);
    } else if (ev.type === 'player_hit') {
      this.shake = 7;
      this.triggerScreenFlash(0xfb7185, 0.22);
      this.triggerShaderShock(ev.x, ev.y, 0.52, 0.36, 1.7);
      this.triggerShaderChromatic(0.68);
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 8, maxR: 62, color: 0xfb7185, life: 0.9 });
    } else if (ev.type === 'biome_shift') {
      this.spawnPopup(this.camX, this.camY - 90, `✦ ${ev.biomeName.toUpperCase()} ✦`, '#bae6fd', 16);
    } else if (ev.type === 'boss_spawn') {
      this.spawnPopup(this.camX, this.camY - 95, `ECLIPSE: ${ev.name.toUpperCase()}`, '#fb7185', 16);
    } else if (ev.type === 'shrine_activated') {
      this.shake = 11;
      this.triggerScreenFlash(ev.color, 0.24);
      this.triggerShaderShock(ev.x, ev.y, 0.85, 0.66, 1.35);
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
      this.triggerShaderShock(ev.x, ev.y, 0.75, 0.62, 1.3);
      this.spawnPopup(this.camX, this.camY - 108, `✧ WORLD EVENT: ${ev.title.toUpperCase()} ✧`, '#fde68a', 15);
    } else if (ev.type === 'chest_dropped') {
      this.triggerShaderShock(ev.x, ev.y, 0.8, 0.56, 1.45);
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 10, maxR: 165, color: 0xfde047, life: 1.0 });
      this.starFlares.push({ x: ev.x, y: ev.y, maxR: 62, color: 0xfde047, life: 1.05, rot: 0 });
      this.spawnBurst(ev.x, ev.y, 0xfde047, 24);
      this.spawnPopup(ev.x, ev.y - 34, 'RELIC CHEST DROPPED!', '#fef08a', 16);
    } else if (ev.type === 'level_up') {
      this.triggerScreenFlash(0xfde047, 0.34);
      this.triggerShaderShock(this.camX, this.camY, 0.95, 0.78, 1.35);
      this.shockwaves.push({ x: this.camX, y: this.camY, r: 16, maxR: 240, color: 0xfde047, life: 1.0 });
      this.starFlares.push({ x: this.camX, y: this.camY, maxR: 84, color: 0xfde047, life: 1.1, rot: 0 });
      this.spawnBurst(this.camX, this.camY, 0xfde047, 28);
    } else if (ev.type === 'map_event_complete') {
      this.shake = 13;
      this.hitStopSec = 0.05;
      this.triggerScreenFlash(0xfde047, 0.28);
      this.triggerShaderShock(ev.x, ev.y, 1.0, 0.78, 1.3);
      this.triggerShaderChromatic(0.55);
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 18, maxR: 310, color: 0xfde047, life: 1.1 });
      this.starFlares.push({ x: ev.x, y: ev.y, maxR: 94, color: 0xfde047, life: 1.2, rot: 0 });
      this.spawnBurst(ev.x, ev.y, 0xfde047, 36);
      this.spawnPopup(ev.x, ev.y - 34, `★ ${ev.title.toUpperCase()} ★`, '#fde047', 18);
    }
  }

  private triggerShaderShock(wx: number, wy: number, strength: number, maxRadius = 0.62, speed = 1.35): void {
    if (this.reducedMotion || !this.atmosphereFilter || !this.app) return;
    const w = Math.max(1, this.app.screen.width);
    const h = Math.max(1, this.app.screen.height);
    const sx = w / 2 + (wx - this.camX) * this.camZoom;
    const sy = h / 2 + (wy - this.camY) * this.camZoom;
    this.atmosphereFilter.triggerShockwave(sx / w, sy / h, strength, maxRadius, speed);
  }

  private triggerShaderChromatic(amount: number): void {
    if (this.reducedMotion || !this.atmosphereFilter) return;
    this.atmosphereFilter.triggerChromatic(amount);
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
      fontFamily: "'Fraunces', 'Space Grotesk', Georgia, serif",
      fontSize,
      fontWeight: '800',
      fill: fillHex,
      stroke: { color: '#141019', width: Math.max(3, Math.round(fontSize * 0.24)), join: 'round' },
      dropShadow: { color: '#0c0812', blur: 6, distance: 2, alpha: 0.72 },
    });
    const textObj = new Text({ text, style });
    textObj.anchor.set(0.5);
    textObj.position.set(wx, wy);
    textObj.scale.set(0.6);
    this.popupLayer.addChild(textObj);
    this.popups.push({ textObj, wx, wy, life: 1.15, maxLife: 1.15 });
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

    // Keep single-pass WebGL 2 Atmospheric GLSL Shader synced with live viewport & gameplay drama
    if (this.atmosphereFilter) {
      this.sceneLayer.filterArea = this.app.screen;
      const hpRatio = state.phase === 'menu' ? 1 : state.player.hp / Math.max(1, state.player.maxHp);
      this.atmosphereFilter.update({
        dt,
        time: this.time,
        mapId: state.mapId,
        aspect: w / Math.max(1, h),
        feverActive: state.phase !== 'menu' && state.feverSec > 0,
        hpRatio,
        reducedMotion: this.reducedMotion,
      });
    }

    // Keep full-screen painterly TilingSprites & vignette sized to live viewport + synced to biome!
    if (this.atlas && this.floorTile && this.overlayTile && this.grainTile && this.vignetteSprite) {
      if (this.activeFloorMapId !== state.mapId) {
        this.activeFloorMapId = state.mapId;
        this.floorTile.texture = this.atlas.floors[state.mapId];
        this.overlayTile.texture = this.atlas.overlays[state.mapId];
      }
      this.floorTile.width = w;
      this.floorTile.height = h;
      this.overlayTile.width = w;
      this.overlayTile.height = h;
      this.grainTile.width = w;
      this.grainTile.height = h;
      this.vignetteSprite.width = w;
      this.vignetteSprite.height = h;
    }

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
      for (const lbl of this.beaconLabels) lbl.visible = false;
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

    // Sync seamless painted biome floor 1:1 with camera + parallax canopy/caustic depth overlay!
    if (this.floorTile && this.overlayTile) {
      this.floorTile.tileScale.set(this.camZoom);
      this.floorTile.tilePosition.set(
        w / 2 - this.camX * this.camZoom + sx,
        h / 2 - this.camY * this.camZoom + sy,
      );
      this.overlayTile.tileScale.set(this.camZoom * 1.15);
      this.overlayTile.tilePosition.set(
        w / 2 - this.camX * this.camZoom * 1.2 + this.time * 14,
        h / 2 - this.camY * this.camZoom * 1.2 + Math.sin(this.time * 0.6) * 18,
      );
    }

    // Stamp persistent ground decals whenever new craters, scorches, frost shatters, or slashes appear!
    for (const sfx of state.spellFx) {
      if (this.stampedSpellFxIds.has(sfx.id)) continue;
      this.stampedSpellFxIds.add(sfx.id);
      if (this.stampedSpellFxIds.size > 200) this.stampedSpellFxIds.clear();
      if (sfx.kind === 'earth_crater') {
        this.stampGroundDecal('crater', sfx.x, sfx.y, sfx.r * 0.85, sfx.angle, 9);
      } else if (sfx.kind === 'meteor_drop' || sfx.kind === 'fire_blast') {
        this.stampGroundDecal('scorch', sfx.x, sfx.y, sfx.r * 0.82, sfx.angle, 8.5);
      } else if (sfx.kind === 'ice_shatter') {
        this.stampGroundDecal('frost', sfx.x, sfx.y, sfx.r * 0.88, sfx.angle, 7.5);
      } else if (sfx.kind === 'x_slash') {
        this.stampGroundDecal('ink', sfx.x, sfx.y, 26, sfx.angle, 5.5);
      }
    }
    for (let i = this.decals.length - 1; i >= 0; i--) {
      const dec = this.decals[i];
      dec.life -= dt;
      if (dec.life <= 0) {
        dec.sprite.destroy();
        this.decals.splice(i, 1);
        continue;
      }
      const fade = Math.min(1, dec.life / 2.2);
      dec.sprite.alpha = dec.baseAlpha * fade;
    }

    // Subtle organic landmark accents over the painted biome floor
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

    // 2. Calligraphic Satin Silk Ribbon (sumi-ink backing shadow for crisp pop + molten gold in Silk Fever!)
    this.ribbonInkGraphics.clear();
    this.ribbonGraphics.clear();
    if (state.ribbon.length > 1) {
      const feverActive = state.feverSec > 0;
      const surge =
        (state.ultimateActiveSec > 0 ? 1.45 : 1) *
        (feverActive ? 1.35 : 1) *
        (state.slipstreamSec > 0 ? 1.25 : 1) *
        (1 + (state.flowCombo - 1) * 0.12);
      for (let i = 1; i < state.ribbon.length; i++) {
        const frac = i / state.ribbon.length;
        const a = state.ribbon[i - 1];
        const b = state.ribbon[i];
        const col = feverActive
          ? lerpColor(0xe4503f, 0xfde047, frac)
          : sampleRibbonColor(state.ribbonSkinId, state.spiritId, frac, this.time);

        // Sumi-ink ribbon shadow + solid satin silk core in normal blend mode so ribbon pops on bright/painted floors!
        this.ribbonInkGraphics
          .moveTo(a.x, a.y + 4)
          .lineTo(b.x, b.y + 4)
          .stroke({
            color: 0x0d0912,
            width: (5.5 + frac * 9.5) * Math.min(1.3, surge),
            alpha: frac * 0.34,
            cap: 'round',
            join: 'round',
          });
        this.ribbonInkGraphics
          .moveTo(a.x, a.y)
          .lineTo(b.x, b.y)
          .stroke({
            color: col,
            width: (3.2 + frac * 6.8) * Math.min(1.35, surge),
            alpha: frac * 0.78,
            cap: 'round',
            join: 'round',
          });

        // Luminous additive silk aura + crisp ivory thread highlight
        this.ribbonGraphics
          .moveTo(a.x, a.y)
          .lineTo(b.x, b.y)
          .stroke({
            color: col,
            width: (7 + frac * 13) * surge,
            alpha: Math.min(0.46, frac * 0.25 * surge),
            cap: 'round',
            join: 'round',
          });
        this.ribbonGraphics
          .moveTo(a.x, a.y)
          .lineTo(b.x, b.y)
          .stroke({
            color: 0xfffdf6,
            width: (1.4 + frac * 3.1) * Math.min(1.35, surge),
            alpha: frac * 0.92,
            cap: 'round',
            join: 'round',
          });
        // Gold-leaf flecks traveling along charged/Fever ribbons!
        if ((feverActive || state.flowCombo >= 2 || state.slipstreamSec > 0 || state.ultimateActiveSec > 0) && i % 5 === Math.floor(this.time * 18) % 5) {
          this.fxGraphics.circle(b.x, b.y, 2.5 + frac * 2.5).fill({ color: 0xfef08a, alpha: frac * 0.92 });
        }
      }
    }

    // Live Loop-Snap Preview: dashed closing thread + target rings on trapped foes + live "×N" greed badge!
    const lp = state.loopPreview;
    if (lp && lp.count >= 2 && state.phase === 'playing') {
      const bigGreed = lp.count >= 8;
      const previewCol = bigGreed ? 0xe4503f : 0xfde047;
      const px = state.player.x;
      const py = state.player.y;
      const ax = lp.anchor.x;
      const ay = lp.anchor.y;
      const dashes = 8;
      for (let d = 0; d < dashes; d += 2) {
        const t0 = d / dashes;
        const t1 = Math.min(1, (d + 1.1) / dashes);
        this.fxGraphics
          .moveTo(px + (ax - px) * t0, py + (ay - py) * t0)
          .lineTo(px + (ax - px) * t1, py + (ay - py) * t1)
          .stroke({ color: previewCol, width: 2.6, alpha: 0.78, cap: 'round' });
      }
      this.fxGraphics.circle(ax, ay, 7 + Math.sin(this.time * 12) * 2).stroke({
        color: previewCol,
        width: 2.2,
        alpha: 0.9,
      });

      const trappedSet = new Set(lp.enemyIds);
      for (const en of state.enemies) {
        if (trappedSet.has(en.id)) {
          this.fxGraphics.circle(en.x, en.y, en.r + 5).stroke({
            color: previewCol,
            width: 2,
            alpha: 0.72,
          });
        }
      }

      if (this.loopPreviewText) {
        this.loopPreviewText.visible = true;
        this.loopPreviewText.text = `×${lp.count}`;
        this.loopPreviewText.style.fill = bigGreed ? '#ffb3a7' : '#fff4c4';
        const pulse = 1 + Math.sin(this.time * 10) * 0.08;
        this.loopPreviewText.scale.set(bigGreed ? pulse * 1.18 : pulse);
        this.loopPreviewText.position.set(lp.centroid.x, lp.centroid.y);
      }
    } else if (this.loopPreviewText) {
      this.loopPreviewText.visible = false;
    }

    // 3. Interactive Map Objects & Entities Layer (fxGraphics already cleared in section 1!)
    this.entityGraphics.clear();
    drawMapObjects(this.entityGraphics, this.fxGraphics, state, this.time, addGlowBound);

    // XP, Essence Gems, Kori Shadow Shards, Noctis Shadow Gears & Aurelia Cinder Motes!
    for (const g of state.gems) {
      if (g.kind === 'cinder') {
        this.addGlow(g.x, g.y, 18, 0xf97316, 0.58);
        this.entityGraphics.circle(g.x, g.y, 4.6).fill({ color: 0xf97316, alpha: 0.96 });
        this.fxGraphics.circle(g.x, g.y, 2.2).fill({ color: 0xfef08a, alpha: 0.95 });
        continue;
      }
      if (g.kind === 'gear') {
        this.addGlow(g.x, g.y, 20, 0xc4b5fd, 0.52);
        this.entityGraphics
          .circle(g.x, g.y, 5.5)
          .fill({ color: 0x3b0764, alpha: 0.96 })
          .stroke({ color: 0xfde68a, width: 2.0 });
        this.fxGraphics.circle(g.x, g.y, 2.2).fill({ color: 0xfde047, alpha: 0.95 });
        continue;
      }
      const r = g.kind === 'essence' ? 5.6 : g.kind === 'shard' ? 5.2 : 4.0;
      const col = g.kind === 'essence' ? 0xfde047 : g.kind === 'shard' ? 0xe879f9 : 0x5eead4;
      if (g.kind === 'essence' || g.kind === 'shard') this.addGlow(g.x, g.y, 20, col, 0.44);
      this.entityGraphics
        .poly([g.x, g.y - r, g.x + r, g.y, g.x, g.y + r, g.x - r, g.y])
        .fill({ color: col, alpha: 0.96 });
      if (g.kind === 'essence' || g.kind === 'shard') {
        this.fxGraphics.circle(g.x, g.y, 2.2).fill({ color: 0xffffff, alpha: 0.85 });
      }
    }

    // Radiant Boss Relic Chests on the Battlefield (vertical golden beam + pulsing overhead arrow!)
    for (const ch of state.chests) {
      const bob = Math.sin(ch.pulse) * 3;
      const cy = ch.y + bob;
      // Soft vertical golden shrine-pillar of light so you spot dropped chests immediately
      this.fxGraphics
        .rect(ch.x - 10, cy - 110, 20, 110)
        .fill({ color: 0xfde047, alpha: 0.14 + Math.sin(ch.pulse * 1.4) * 0.05 });
      this.fxGraphics
        .rect(ch.x - 3.5, cy - 115, 7, 115)
        .fill({ color: 0xfffbeb, alpha: 0.28 + Math.sin(ch.pulse * 1.4) * 0.08 });

      this.addGlow(ch.x, cy, 58 + Math.sin(ch.pulse) * 7, 0xfde047, 0.72);
      this.entityGraphics
        .circle(ch.x, cy, 24 + Math.sin(ch.pulse) * 2.5)
        .stroke({ color: 0xfde68a, width: 2.2, alpha: 0.85 });
      this.entityGraphics
        .poly([ch.x, cy - 13, ch.x + 13, cy, ch.x, cy + 13, ch.x - 13, cy])
        .fill({ color: 0xfbbf24, alpha: 0.98 })
        .stroke({ color: 0xffffff, width: 2.2 });
      drawStarFlare(this.fxGraphics, ch.x, cy, 19, 0xfde047, 0.92, this.time * 2);

      // Bouncing golden downward arrow directly above the Relic Chest!
      const ay = cy - 34 - Math.abs(Math.sin(this.time * 5.2)) * 8;
      this.fxGraphics
        .poly([ch.x, ay + 10, ch.x - 8, ay - 2, ch.x + 8, ay - 2])
        .fill({ color: 0xfde047, alpha: 0.96 })
        .stroke({ color: 0x1c161f, width: 2 });
    }

    const drawSpriteBound = (
      tex: Texture,
      x: number,
      y: number,
      rot: number,
      scX: number,
      scY: number,
      a?: number,
      tint?: number,
    ) => this.drawEntitySprite(tex, x, y, rot, scX, scY, a, tint);

    // Enemies (Articulated + High-DPI Shaded & Sumi-e Inked Creature Sprites!)
    for (const en of state.enemies) {
      drawEnemy(this.entityGraphics, this.fxGraphics, en, this.time, addGlowBound, this.atlas, drawSpriteBound);
    }

    // High-Impact Physical Summons, Orbitals & Styled Projectiles
    drawAbilitySummons(
      this.entityGraphics,
      this.ribbonGraphics,
      this.fxGraphics,
      state,
      this.time,
      addGlowBound,
      lerpColor,
      this.atlas,
      drawSpriteBound,
    );
    drawAbilityProjectiles(this.entityGraphics, this.fxGraphics, state, this.time, addGlowBound);

    // Silky translucent ghost afterimages while Active Silk Dash is blazing!
    if (state.dashActiveSec > 0 && this.atlas) {
      const heroTex = this.atlas.spirits[state.spiritId];
      for (let gIdx = 1; gIdx <= 2; gIdx++) {
        this.drawEntitySprite(
          heroTex,
          state.player.x - state.dashDirX * gIdx * 18,
          state.player.y - state.dashDirY * gIdx * 18,
          state.player.heading,
          0.46,
          0.41,
          0.38 - gIdx * 0.12,
          state.feverSec > 0 ? 0xfde047 : spirit.primaryColor,
        );
      }
    }

    // Active Spirit Animal (Articulated Tails/Wings + High-DPI Shaded & Class-Equipped Hero Sprite!)
    const speedRatio = Math.min(1.4, Math.hypot(state.player.vx, state.player.vy) / Math.max(1, spirit.baseSpeed));
    const leapLift = state.leapAirSec > 0 ? Math.sin((1 - Math.min(1, state.leapAirSec / 0.6)) * Math.PI) * 46 : 0;
    if (leapLift > 2) {
      // Ground shadow target marker directly beneath airborne Cataclysmic Leap!
      this.entityGraphics
        .ellipse(state.player.x, state.player.y + 12, 22, 10)
        .fill({ color: 0x0b0812, alpha: 0.55 })
        .stroke({ color: 0xf97316, width: 1.8, alpha: 0.72 });
    }
    const spiritScale = state.rampageSec > 0 ? 1.25 : state.phoenixFormSec > 0 ? 1.18 : 1;
    drawSpiritAnimal(
      this.entityGraphics,
      this.fxGraphics,
      {
        spiritId: state.spiritId,
        x: state.player.x,
        y: state.player.y - leapLift,
        heading: state.player.heading,
        time: this.time,
        hurt: state.player.invulnSec > 0 && state.dashActiveSec <= 0 && state.smokeCloakSec <= 0 && state.phoenixFormSec <= 0,
        alpha: state.smokeCloakSec > 0 ? 0.5 : 1,
        speedRatio,
        ultActive: state.ultimateActiveSec > 0 || state.feverSec > 0 || state.rampageSec > 0 || state.phoenixFormSec > 0,
        scale: spiritScale,
      },
      addGlowBound,
      this.atlas,
      drawSpriteBound,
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

    // Floating Kinetic Popups (elastic pop-in scale curve!)
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.wy -= dt * 36;
      p.life -= dt * 1.05;
      if (p.life <= 0) {
        p.textObj.destroy();
        this.popups.splice(i, 1);
        continue;
      }
      const age = p.maxLife - p.life;
      const popScale = age < 0.12 ? 0.65 + (age / 0.12) * 0.52 : Math.max(1, 1.17 - (age - 0.12) * 0.6);
      p.textObj.scale.set(popScale);
      p.textObj.position.set(p.wx, p.wy);
      p.textObj.alpha = Math.min(1, p.life * 1.4);
    }

    // 5. Screen Impact Flash + Floating Virtual Joystick + Prominent Labeled Directional Arrows!
    this.stickGraphics.clear();
    this.beaconLabelsUsed = 0;
    if (this.screenFlashAlpha > 0.005) {
      this.screenFlashAlpha = Math.max(0, this.screenFlashAlpha - dt * 2.8);
      this.stickGraphics
        .rect(0, 0, w, h)
        .fill({ color: this.screenFlashColor, alpha: this.screenFlashAlpha * 0.32 });
    }

    const placeBeaconLabel = (x: number, y: number, text: string, fillHex: string) => {
      if (this.beaconLabelsUsed >= 10) return;
      let lbl = this.beaconLabels[this.beaconLabelsUsed];
      if (!lbl) {
        lbl = new Text({
          text,
          style: new TextStyle({
            fontFamily: "'JetBrains Mono', 'Space Grotesk', monospace",
            fontSize: 9.5,
            fontWeight: '900',
            fill: fillHex,
            stroke: { color: '#141019', width: 3.5, join: 'round' },
          }),
        });
        lbl.anchor.set(0.5);
        this.beaconLabelLayer.addChild(lbl);
        this.beaconLabels.push(lbl);
      } else {
        lbl.text = text;
        lbl.style.fill = fillHex;
      }
      lbl.visible = true;
      lbl.position.set(x, y);
      this.beaconLabelsUsed += 1;
    };

    const drawDirectionalArrow = (
      wx: number,
      wy: number,
      fillCol: number,
      label?: string,
      labelHex = '#fef08a',
      alwaysShowWhenFar = false,
    ) => {
      const screenX = w / 2 + (wx - this.camX) * this.camZoom;
      const screenY = h / 2 + (wy - this.camY) * this.camZoom;
      const distWorld = Math.hypot(wx - state.player.x, wy - state.player.y);
      const offScreen = screenX < 28 || screenX > w - 28 || screenY < 86 || screenY > h - 86;
      if (!offScreen && !(alwaysShowWhenFar && distWorld > 165)) return;

      const ang = Math.atan2(screenY - h / 2, screenX - w / 2);
      const pulse = 1 + Math.sin(this.time * 7.5) * 0.14;
      const padX = Math.max(36, w * 0.41);
      const padY = Math.max(96, h * 0.37);
      const bx = Math.max(34, Math.min(w - 34, w / 2 + Math.cos(ang) * padX));
      const by = Math.max(104, Math.min(h - 104, h / 2 + Math.sin(ang) * padY));
      const c = Math.cos(ang);
      const s = Math.sin(ang);

      if (label) {
        // Prominent glowing pointer arrow + distance badge for Events, Boss Chests & Bosses
        const tip = 17 * pulse;
        const back = 10 * pulse;
        const wing = 11 * pulse;
        this.stickGraphics
          .circle(bx, by, 18 * pulse)
          .fill({ color: fillCol, alpha: 0.18 })
          .stroke({ color: fillCol, width: 1.6, alpha: 0.72 });
        this.stickGraphics
          .poly([
            bx + c * tip, by + s * tip,
            bx - c * back - s * wing, by - s * back + c * wing,
            bx - c * 4, by - s * 4,
            bx - c * back + s * wing, by - s * back - c * wing,
          ])
          .fill({ color: fillCol, alpha: 0.98 })
          .stroke({ color: 0x141019, width: 2.2 });
        const distMeters = Math.max(10, Math.round(distWorld));
        const labelX = Math.max(48, Math.min(w - 48, bx - c * 28));
        const labelY = Math.max(96, Math.min(h - 94, by - s * 24 + (Math.abs(s) < 0.35 ? 20 : 0)));
        placeBeaconLabel(labelX, labelY, `${label} · ${distMeters}m`, labelHex);
      } else {
        // Compact secondary pointer for nearby Shrines / Altars / Bells
        this.stickGraphics
          .poly([
            bx + c * 11, by + s * 11,
            bx - c * 7 - s * 7, by - s * 7 + c * 7,
            bx - c * 7 + s * 7, by - s * 7 - c * 7,
          ])
          .fill({ color: fillCol, alpha: 0.9 })
          .stroke({ color: 0xffffff, width: 1.4 });
      }
    };

    // Priority 1: Dropped Boss Relic Chests (Prominent golden CHEST arrow!)
    for (const ch of state.chests) {
      drawDirectionalArrow(ch.x, ch.y, 0xfde047, 'CHEST', '#fef08a', true);
    }
    // Priority 2: Rare Active World Event (Prominent EVENT arrow for ALL event types!)
    if (state.activeEvent) {
      const evCol = state.activeEvent.kind === 'meteor_shower' ? 0xf97316 : state.activeEvent.kind === 'firefly_migration' ? 0xfde047 : 0x38bdf8;
      const evHex = state.activeEvent.kind === 'meteor_shower' ? '#fed7aa' : state.activeEvent.kind === 'firefly_migration' ? '#fef08a' : '#bae6fd';
      drawDirectionalArrow(state.activeEvent.x, state.activeEvent.y, evCol, 'EVENT', evHex, true);
    }
    // Priority 3: Active Bosses & Golden Thief
    for (const en of state.enemies) {
      if (en.kind === 'boss') drawDirectionalArrow(en.x, en.y, 0xf43f5e, 'BOSS', '#fecdd3', false);
      else if (en.kind === 'thief') drawDirectionalArrow(en.x, en.y, 0xfde047, 'THIEF', '#fef08a', false);
    }
    // Secondary Landmarks
    for (const obj of state.mapObjects) {
      if (obj.kind === 'shrine' && !obj.activated && Math.hypot(obj.x - state.player.x, obj.y - state.player.y) < 760) {
        drawDirectionalArrow(obj.x, obj.y, 0x34d399);
      } else if (obj.kind === 'blood_altar' && !obj.activated && Math.hypot(obj.x - state.player.x, obj.y - state.player.y) < 760) {
        drawDirectionalArrow(obj.x, obj.y, 0xe4503f);
      } else if (obj.kind === 'greed_bell' && !obj.activated && Math.hypot(obj.x - state.player.x, obj.y - state.player.y) < 760) {
        drawDirectionalArrow(obj.x, obj.y, 0xfbbf24);
      }
    }

    for (let i = this.beaconLabelsUsed; i < this.beaconLabels.length; i++) {
      this.beaconLabels[i].visible = false;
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
    if (this.floorTile && this.overlayTile) {
      const panX = this.time * 20;
      const panY = Math.sin(this.time * 0.4) * 18;
      this.floorTile.tileScale.set(0.95);
      this.floorTile.tilePosition.set(-panX, -panY);
      this.overlayTile.tileScale.set(1.1);
      this.overlayTile.tilePosition.set(-panX * 1.25 + this.time * 10, -panY * 1.2);
    }
    this.gridGraphics.clear();
    drawBiomeGround(this.gridGraphics, w, h, mapId, this.time * 22, Math.sin(this.time * 0.4) * 18, 0.92, this.time);
    this.zoneGraphics.clear();
    this.fxGraphics.clear();
    this.ribbonInkGraphics.clear();
    this.ribbonGraphics.clear();
    this.entityGraphics.clear();
    if (this.loopPreviewText) this.loopPreviewText.visible = false;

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
      this.ribbonInkGraphics
        .moveTo(pts[i - 1].x, pts[i - 1].y + 4)
        .lineTo(pts[i].x, pts[i].y + 4)
        .stroke({ color: 0x0d0912, width: 4 + frac * 8, alpha: frac * 0.34, cap: 'round' });
      this.ribbonInkGraphics
        .moveTo(pts[i - 1].x, pts[i - 1].y)
        .lineTo(pts[i].x, pts[i].y)
        .stroke({ color: col, width: 2.8 + frac * 6.4, alpha: frac * 0.72, cap: 'round' });
      this.ribbonGraphics
        .moveTo(pts[i - 1].x, pts[i - 1].y)
        .lineTo(pts[i].x, pts[i].y)
        .stroke({ color: col, width: 4 + frac * 11, alpha: frac * 0.26, cap: 'round' });
      this.ribbonGraphics
        .moveTo(pts[i - 1].x, pts[i - 1].y)
        .lineTo(pts[i].x, pts[i].y)
        .stroke({ color: 0xfffdf6, width: 1.2 + frac * 2.6, alpha: frac * 0.85, cap: 'round' });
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
        scale: 1.38,
      },
      (gx, gy, gr, gcol, ga) => this.addGlow(gx, gy, gr, gcol, ga),
      this.atlas,
      (tex, x, y, rot, scX, scY, a, tint) => this.drawEntitySprite(tex, x, y, rot, scX, scY, a, tint),
    );
  }
}
