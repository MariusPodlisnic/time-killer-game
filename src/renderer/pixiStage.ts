import { Application, Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { GameEvent, GameEventBus, RunState, SpiritId, Vec2 } from '../core/types';
import { BIOMES } from '../data/biomes';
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
 * Renders procedural articulated Spirit Animals, glowing additive Aurora Silk Ribbons,
 * biome cross-fades, Corrupted Ink Spirits, and crisp GPU FX at 60-120fps.
 */
export class PixiStageRenderer {
  private app: Application | null = null;
  private worldLayer = new Container();
  private bgGraphics = new Graphics();
  private gridGraphics = new Graphics();
  private ribbonGraphics = new Graphics();
  private zoneGraphics = new Graphics();
  private entityGraphics = new Graphics();
  private fxGraphics = new Graphics();
  private popupLayer = new Container();
  private stickGraphics = new Graphics();

  private camX = 0;
  private camY = 0;
  private shake = 0;
  private hitStopSec = 0;
  private time = 0;
  private currentBgColor = BIOMES[0].bgEdge;
  private currentGridColor = BIOMES[0].gridColor;

  private stars: BgStar[] = [];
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

    app.stage.addChild(this.bgGraphics);
    app.stage.addChild(this.gridGraphics);
    this.worldLayer.addChild(
      this.zoneGraphics,
      this.ribbonGraphics,
      this.entityGraphics,
      this.fxGraphics,
      this.popupLayer,
    );
    app.stage.addChild(this.worldLayer);
    app.stage.addChild(this.stickGraphics);

    this.stars = Array.from({ length: 70 }, () => ({
      x: Math.random() * 600,
      y: Math.random() * 900,
      r: 0.7 + Math.random() * 1.6,
      twinkle: Math.random() * Math.PI * 2,
    }));

    this.detachEvents = events.onAny((ev) => this.handleEvent(ev));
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

  public consumeHitStop(dt: number): boolean {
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
        maxR: 96 + ev.hits * 9,
        color: 0xfde68a,
        life: 1,
      });
      this.spawnBurst(ev.x, ev.y, 0xfde68a, Math.min(26, 10 + ev.hits * 2));
      this.shake = Math.min(11, 4 + ev.hits * 0.7);
      if (ev.hits >= 4) this.hitStopSec = 0.04;
      const comboSuffix = ev.combo > 1 ? `  FLOW ×${ev.combo}` : '';
      this.spawnPopup(ev.x, ev.y - 16, `${ev.finisher.toUpperCase()} ×${ev.hits}${comboSuffix}`, '#fde68a', 15);
    } else if (ev.type === 'enemy_cleansed') {
      this.spawnBurst(ev.x, ev.y, ev.color, ev.isBoss ? 30 : 8);
      if (ev.isBoss) {
        this.shake = 13;
        this.hitStopSec = 0.055;
        this.shockwaves.push({ x: ev.x, y: ev.y, r: 16, maxR: 180, color: 0xfde68a, life: 1 });
        this.spawnPopup(ev.x, ev.y - 24, 'BOSS CLEANSED!', '#fde68a', 18);
      }
    } else if (ev.type === 'shockwave') {
      this.shockwaves.push({ x: ev.x, y: ev.y, r: 10, maxR: ev.maxR, color: ev.color, life: 1 });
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
      const spd = 45 + Math.random() * 135;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2 + Math.random() * 2.5,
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
      dropShadow: {
        color: fillHex,
        blur: 8,
        distance: 0,
        alpha: 0.7,
      },
    });
    const textObj = new Text({ text, style });
    textObj.anchor.set(0.5);
    textObj.position.set(wx, wy);
    this.popupLayer.addChild(textObj);
    this.popups.push({ textObj, wx, wy, life: 1.15 });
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

    // Smooth biome color cross-fade
    const biome = BIOMES[state.biomeIndex] ?? BIOMES[0];
    this.currentBgColor = lerpColor(this.currentBgColor, biome.bgEdge, Math.min(1, dt * 1.6));
    this.currentGridColor = lerpColor(this.currentGridColor, biome.gridColor, Math.min(1, dt * 1.6));
    this.app.renderer.background.color = this.currentBgColor;

    // Background nebula center glow + twinkling stars
    this.bgGraphics.clear();
    this.bgGraphics
      .circle(w * 0.5, h * 0.45, Math.max(w, h) * 0.45)
      .fill({ color: biome.bgCenter, alpha: 0.42 });

    for (const s of this.stars) {
      const a = 0.2 + 0.55 * Math.abs(Math.sin(this.time * 1.2 + s.twinkle));
      this.bgGraphics.circle(s.x % w, s.y % h, s.r).fill({ color: biome.ambientColor, alpha: a });
    }

    // Menu Showcase Mode: living animated Spirit Animal weaving figure-8 ribbon!
    if (state.phase === 'menu') {
      this.renderSanctuaryShowcase(w, h, state.spiritId);
      this.stickGraphics.clear();
      return;
    }

    // Camera follows Spirit smoothly
    this.camX += (state.player.x - this.camX) * Math.min(1, dt * 7.5);
    this.camY += (state.player.y - this.camY) * Math.min(1, dt * 7.5);
    this.shake = Math.max(0, this.shake - dt * 28);
    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    this.worldLayer.position.set(w / 2 - this.camX + sx, h / 2 - this.camY + sy);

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

    // 1. Active Finisher Zones (Mizu Whirlpool / Volt Thunder Cage) + Loop-Snap flashes
    this.zoneGraphics.clear();
    for (const z of state.zones) {
      const alpha = Math.min(1, z.life / z.maxLife);
      if (z.kind === 'vortex') {
        for (let ring = 0; ring < 3; ring++) {
          const r = z.r * (0.35 + ring * 0.28);
          this.zoneGraphics.circle(z.x, z.y, r).stroke({
            color: z.color,
            width: 2.2,
            alpha: alpha * (0.5 - ring * 0.12),
          });
        }
      } else if (z.poly.length >= 3) {
        const flat = z.poly.flatMap((p) => [p.x, p.y]);
        this.zoneGraphics
          .poly(flat)
          .fill({ color: z.color, alpha: alpha * 0.16 })
          .stroke({ color: z.color, width: 2.5, alpha: alpha * 0.85 });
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
          .fill({ color: 0xfde68a, alpha: f.life * 0.28 })
          .stroke({ color: 0xfde68a, width: 3, alpha: f.life * 0.9 });
      }
    }

    // 2. Multi-Layer Glowing Aurora Silk Ribbon (additive blend!)
    const spirit = SPIRIT_REGISTRY[state.spiritId];
    this.ribbonGraphics.clear();
    if (state.ribbon.length > 1) {
      for (let i = 1; i < state.ribbon.length; i++) {
        const frac = i / state.ribbon.length;
        const a = state.ribbon[i - 1];
        const b = state.ribbon[i];
        const col = lerpColor(spirit.secondaryColor, spirit.primaryColor, frac);

        // Wide luminous aura pass
        this.ribbonGraphics
          .moveTo(a.x, a.y)
          .lineTo(b.x, b.y)
          .stroke({ color: col, width: 6 + frac * 12, alpha: frac * 0.24, cap: 'round', join: 'round' });

        // Crisp silk core pass
        this.ribbonGraphics
          .moveTo(a.x, a.y)
          .lineTo(b.x, b.y)
          .stroke({ color: 0xffffff, width: 1.4 + frac * 3.2, alpha: frac * 0.78, cap: 'round', join: 'round' });
      }
    }

    // 3. Entities (XP/Essence Gems, Corrupted Ink Spirits, Orbiting Petals, Projectiles, Spirit Animal)
    this.entityGraphics.clear();

    // Gems
    for (const g of state.gems) {
      const r = g.kind === 'essence' ? 5.2 : 3.8;
      const col = g.kind === 'essence' ? 0xfde047 : 0x5eead4;
      this.entityGraphics
        .poly([g.x, g.y - r, g.x + r, g.y, g.x, g.y + r, g.x - r, g.y])
        .fill({ color: col, alpha: 0.92 });
    }

    // Enemies (Corrupted Ink Spirits)
    for (const en of state.enemies) {
      const fillCol = en.hitFlash > 0.2 ? 0xffffff : 0x161228;
      const rimCol = en.hitFlash > 0.2 ? 0xffffff : en.color;
      const cos = Math.cos(en.rot);
      const sin = Math.sin(en.rot);
      const tx = (lx: number, ly: number) => en.x + lx * cos - ly * sin;
      const ty = (lx: number, ly: number) => en.y + lx * sin + ly * cos;

      if (en.kind === 'moth') {
        const r = en.r;
        this.entityGraphics
          .poly([
            tx(r, 0),
            ty(r, 0),
            tx(-r * 0.85, -r * 0.95),
            ty(-r * 0.85, -r * 0.95),
            tx(-r * 0.35, 0),
            ty(-r * 0.35, 0),
            tx(-r * 0.85, r * 0.95),
            ty(-r * 0.85, r * 0.95),
          ])
          .fill({ color: fillCol, alpha: 0.85 })
          .stroke({ color: rimCol, width: 1.8, alpha: 0.95 });
      } else if (en.kind === 'crow') {
        const r = en.r;
        this.entityGraphics
          .poly([
            tx(r * 1.4, 0),
            ty(r * 1.4, 0),
            tx(-r * 0.8, -r * 0.72),
            ty(-r * 0.8, -r * 0.72),
            tx(-r * 0.4, 0),
            ty(-r * 0.4, 0),
            tx(-r * 0.8, r * 0.72),
            ty(-r * 0.8, r * 0.72),
          ])
          .fill({ color: fillCol, alpha: 0.9 })
          .stroke({ color: rimCol, width: 2, alpha: 1 });
      } else {
        const sides = en.kind === 'boss' ? 8 : 6;
        const pts: number[] = [];
        for (let k = 0; k < sides; k++) {
          const a = en.rot + (Math.PI * 2 * k) / sides;
          pts.push(en.x + Math.cos(a) * en.r, en.y + Math.sin(a) * en.r);
        }
        this.entityGraphics
          .poly(pts)
          .fill({ color: fillCol, alpha: 0.92 })
          .stroke({ color: rimCol, width: en.kind === 'boss' ? 3.2 : 2, alpha: 1 });

        if (en.kind === 'boss') {
          const bw = 60;
          const pct = Math.max(0, en.hp / en.maxHp);
          this.entityGraphics
            .rect(en.x - bw / 2, en.y - en.r - 14, bw, 5)
            .fill({ color: 0x0f172a, alpha: 0.8 });
          this.entityGraphics
            .rect(en.x - bw / 2, en.y - en.r - 14, bw * pct, 5)
            .fill({ color: 0xfb7185, alpha: 1 });
        }
      }
    }

    // Orbiting Origami Petals
    if (state.skills.petals > 0) {
      const evolved = state.evolvedSkills.includes('petals');
      const count = evolved ? 10 : state.skills.petals + 1;
      const orbitR = evolved ? 68 : 54 + state.skills.petals * 4;
      for (let b = 0; b < count; b++) {
        const a = state.bladeAngle + (Math.PI * 2 * b) / count;
        const bx = state.player.x + Math.cos(a) * orbitR;
        const by = state.player.y + Math.sin(a) * orbitR;
        const tAngle = a + Math.PI / 2;
        const c = Math.cos(tAngle);
        const s = Math.sin(tAngle);
        this.entityGraphics
          .poly([
            bx + c * 11,
            by + s * 11,
            bx - s * 4.5,
            by + c * 4.5,
            bx - c * 11,
            by - s * 11,
            bx + s * 4.5,
            by - c * 4.5,
          ])
          .fill({ color: evolved ? 0xf9a8d4 : 0xbae6fd, alpha: 0.92 })
          .stroke({ color: evolved ? 0xf472b6 : 0x38bdf8, width: 1.5 });
      }
    }

    // Projectiles
    for (const p of state.projectiles) {
      this.entityGraphics.circle(p.x, p.y, p.r * 1.9).fill({ color: p.color, alpha: 0.25 });
      this.entityGraphics.circle(p.x, p.y, p.r).fill({ color: 0xffffff, alpha: 0.95 });
    }

    // Procedural Articulated Spirit Animal!
    this.drawSpiritAnimal(
      this.entityGraphics,
      state.spiritId,
      state.player.x,
      state.player.y,
      state.player.heading,
      state.player.invulnSec > 0,
    );

    // 4. Additive FX Layer (Lightning Arcs, Shockwaves, Particles)
    this.fxGraphics.clear();
    for (const arc of state.arcs) {
      const mx = (arc.x1 + arc.x2) / 2 + (Math.random() - 0.5) * 14;
      const my = (arc.y1 + arc.y2) / 2 + (Math.random() - 0.5) * 14;
      this.fxGraphics
        .moveTo(arc.x1, arc.y1)
        .lineTo(mx, my)
        .lineTo(arc.x2, arc.y2)
        .stroke({ color: arc.color, width: 2.6, alpha: arc.life });
    }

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
        .stroke({ color: sw.color, width: 2.6 * sw.life, alpha: sw.life * 0.8 });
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

    // Popups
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

    // 5. Floating Virtual Joystick
    this.stickGraphics.clear();
    if (stick.active && state.phase === 'playing') {
      this.stickGraphics
        .circle(stick.originX, stick.originY, 40)
        .stroke({ color: 0xbae6fd, width: 1.8, alpha: 0.25 });
      this.stickGraphics
        .circle(stick.originX + stick.dx * 34, stick.originY + stick.dy * 34, 14)
        .fill({ color: 0xbae6fd, alpha: 0.42 });
    }
  }

  /**
   * Renders an animated living Sanctuary preview behind the Main Menu!
   */
  private renderSanctuaryShowcase(w: number, h: number, spiritId: SpiritId): void {
    const spirit = SPIRIT_REGISTRY[spiritId];
    this.worldLayer.position.set(0, 0);
    this.gridGraphics.clear();
    this.zoneGraphics.clear();
    this.fxGraphics.clear();
    this.ribbonGraphics.clear();
    this.entityGraphics.clear();

    const cx = w * 0.5;
    const cy = h * 0.28;
    const pts: Vec2[] = [];
    for (let i = 0; i < 42; i++) {
      const t = this.time * 0.9 - (41 - i) * 0.045;
      pts.push({
        x: cx + Math.sin(t) * (w * 0.26),
        y: cy + Math.sin(t * 2) * 34,
      });
    }

    for (let i = 1; i < pts.length; i++) {
      const frac = i / pts.length;
      const col = lerpColor(spirit.secondaryColor, spirit.primaryColor, frac);
      this.ribbonGraphics
        .moveTo(pts[i - 1].x, pts[i - 1].y)
        .lineTo(pts[i].x, pts[i].y)
        .stroke({ color: col, width: 4 + frac * 10, alpha: frac * 0.3, cap: 'round' });
      this.ribbonGraphics
        .moveTo(pts[i - 1].x, pts[i - 1].y)
        .lineTo(pts[i].x, pts[i].y)
        .stroke({ color: 0xffffff, width: 1 + frac * 2.5, alpha: frac * 0.75, cap: 'round' });
    }

    const head = pts[pts.length - 1];
    const prev = pts[pts.length - 2];
    const heading = Math.atan2(head.y - prev.y, head.x - prev.x);
    this.drawSpiritAnimal(this.entityGraphics, spiritId, head.x, head.y, heading, false);
  }

  /**
   * Procedural articulated Spirit Animals (Kori Aurora Fox, Mizu Celestial Koi, Volt Abyssal Manta)
   */
  private drawSpiritAnimal(
    g: Graphics,
    spiritId: SpiritId,
    x: number,
    y: number,
    heading: number,
    hurt: boolean,
  ): void {
    const spirit = SPIRIT_REGISTRY[spiritId];
    const cos = Math.cos(heading);
    const sin = Math.sin(heading);
    const pt = (lx: number, ly: number): [number, number] => [
      x + lx * cos - ly * sin,
      y + lx * sin + ly * cos,
    ];

    // Luminous aura halo
    g.circle(x, y, 30).fill({ color: hurt ? 0xfb7185 : spirit.primaryColor, alpha: 0.22 });

    const bodyCol = hurt ? 0xfda4af : 0xffffff;

    if (spiritId === 'kori') {
      // 3 Flowing Aurora Fox Tails swaying behind Kori
      for (const offset of [-1, 0, 1]) {
        const sway = Math.sin(this.time * 7 + offset * 1.2) * 5;
        const [bx, by] = pt(-6, offset * 3);
        const [mx, my] = pt(-18, offset * 9 + sway);
        const [tx, ty] = pt(-30, offset * 12 + sway * 1.4);
        g.moveTo(bx, by)
          .lineTo(mx, my)
          .lineTo(tx, ty)
          .stroke({
            color: offset === 0 ? spirit.primaryColor : spirit.secondaryColor,
            width: offset === 0 ? 5.5 : 4.2,
            alpha: 0.88,
            cap: 'round',
          });
      }
      // Pointed Kitsune Ears + Sleek Fox Head
      const earsL = [...pt(2, -7), ...pt(-9, -15), ...pt(-6, -4)];
      const earsR = [...pt(2, 7), ...pt(-9, 15), ...pt(-6, 4)];
      g.poly(earsL).fill({ color: spirit.primaryColor, alpha: 0.9 });
      g.poly(earsR).fill({ color: spirit.primaryColor, alpha: 0.9 });

      const head = [...pt(16, 0), ...pt(2, -10), ...pt(-10, -6), ...pt(-10, 6), ...pt(2, 10)];
      g.poly(head).fill({ color: bodyCol, alpha: 0.98 }).stroke({ color: spirit.primaryColor, width: 1.5 });
      const [ex1, ey1] = pt(5, -3.8);
      const [ex2, ey2] = pt(5, 3.8);
      g.circle(ex1, ey1, 1.8).fill({ color: 0x0f172a });
      g.circle(ex2, ey2, 1.8).fill({ color: 0x0f172a });
    } else if (spiritId === 'mizu') {
      // Celestial Koi with undulating fins & forked tail
      const wag = Math.sin(this.time * 8) * 6;
      const tail = [...pt(-10, 0), ...pt(-27, -9 + wag), ...pt(-21, wag * 0.5), ...pt(-27, 9 + wag)];
      g.poly(tail).fill({ color: spirit.secondaryColor, alpha: 0.85 });

      // Sweeping translucent pectoral fins
      const finL = [...pt(4, -7), ...pt(-7, -20 + wag * 0.3), ...pt(-8, -6)];
      const finR = [...pt(4, 7), ...pt(-7, 20 + wag * 0.3), ...pt(-8, 6)];
      g.poly(finL).fill({ color: spirit.primaryColor, alpha: 0.65 });
      g.poly(finR).fill({ color: spirit.primaryColor, alpha: 0.65 });

      const body = [...pt(18, 0), ...pt(6, -9), ...pt(-12, -5), ...pt(-12, 5), ...pt(6, 9)];
      g.poly(body).fill({ color: bodyCol, alpha: 0.96 }).stroke({ color: spirit.primaryColor, width: 1.8 });
      const [spotX, spotY] = pt(3, 0);
      g.circle(spotX, spotY, 3.5).fill({ color: spirit.secondaryColor, alpha: 0.95 });
    } else {
      // Volt — Abyssal Manta Ray with gently flapping wide wings + whip tendrils
      const flap = Math.sin(this.time * 6.5) * 4;
      for (const side of [-1, 1]) {
        const [bx, by] = pt(-10, side * 4);
        const [tx, ty] = pt(-30, side * 7 + Math.sin(this.time * 10 + side) * 4);
        g.moveTo(bx, by).lineTo(tx, ty).stroke({ color: spirit.primaryColor, width: 2.2, alpha: 0.85 });
      }
      const wings = [
        ...pt(15, 0),
        ...pt(2, -22 + flap),
        ...pt(-10, -8),
        ...pt(-14, 0),
        ...pt(-10, 8),
        ...pt(2, 22 - flap),
      ];
      g.poly(wings)
        .fill({ color: bodyCol, alpha: 0.95 })
        .stroke({ color: spirit.primaryColor, width: 2.2 });
      const [coreX, coreY] = pt(2, 0);
      g.circle(coreX, coreY, 4).fill({ color: spirit.secondaryColor, alpha: 0.95 });
    }
  }
}
