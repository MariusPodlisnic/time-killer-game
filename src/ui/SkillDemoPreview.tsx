import { useEffect, useRef } from 'react';
import type { MapId, SkillDefinition, SpiritId, SummonKind } from '../core/types';
import { SPIRIT_REGISTRY } from '../data/spirits';
import {
  getPreviewArtCache,
  type DecalKind,
  type EnemySpriteKey,
} from '../renderer/textureAtlas';

interface SkillDemoPreviewProps {
  skill: SkillDefinition;
  spiritId: SpiritId;
  isStarter: boolean;
}

const HERO_STAGE_BIOME: Record<SpiritId, MapId> = {
  kori: 'sakura_shrine',
  sylva: 'whispering_grove',
  noctis: 'astral_nebula',
  aurelia: 'solar_citadel',
  mizu: 'sunken_sanctum',
  volt: 'astral_nebula',
};

const HERO_MOB_PACK: Record<SpiritId, EnemySpriteKey[]> = {
  kori: ['oni_mask', 'crow', 'moth', 'beetle'],
  sylva: ['bramble', 'beetle', 'moth', 'crow'],
  noctis: ['pulsar', 'crow', 'beetle', 'moth'],
  aurelia: ['sun_golem', 'beetle', 'crow', 'moth'],
  mizu: ['nautilus', 'splitter', 'moth', 'crow'],
  volt: ['pulsar', 'beetle', 'crow', 'moth'],
};

type DemoArchetype =
  | 'melee'
  | 'spin'
  | 'volley'
  | 'blitz'
  | 'boomerang'
  | 'orbit'
  | 'slam'
  | 'hook'
  | 'banner'
  | 'ballista'
  | 'mortar'
  | 'golem'
  | 'dragon'
  | 'fireball'
  | 'icicle'
  | 'bounce'
  | 'beam'
  | 'zone'
  | 'trap'
  | 'fence'
  | 'chain'
  | 'loop';

function getDemoArchetype(skill: SkillDefinition): DemoArchetype {
  switch (skill.id) {
    case 'kori_pounce':
    case 'sylva_thorns':
      return 'melee';
    case 'kori_whirl':
    case 'sylva_whirl':
      return 'spin';
    case 'kori_foxfire':
    case 'kori_fan':
    case 'aurelia_feathers':
    case 'mizu_monsoon':
      return 'volley';
    case 'kori_blink':
    case 'kori_mirage':
    case 'kori_starfall':
      return 'blitz';
    case 'kori_chakram':
    case 'aurelia_flare':
      return 'boomerang';
    case 'sylva_petals':
    case 'sylva_pollen':
    case 'noctis_orbit':
    case 'volt_drones':
      return 'orbit';
    case 'sylva_roots':
    case 'sylva_shockwave':
    case 'mizu_geyser':
      return 'slam';
    case 'sylva_vines':
      return 'hook';
    case 'sylva_spores':
    case 'noctis_gale':
    case 'noctis_constellation':
      return 'banner';
    case 'noctis_totem':
    case 'noctis_feathers':
    case 'volt_prism':
      return 'ballista';
    case 'noctis_mortar':
    case 'aurelia_pillars':
      return 'mortar';
    case 'noctis_golem':
      return 'golem';
    case 'mizu_dragon':
      return 'dragon';
    case 'aurelia_embers':
      return 'fireball';
    case 'mizu_lance':
      return 'icicle';
    case 'mizu_pearls':
      return 'bounce';
    case 'aurelia_beam':
    case 'volt_railgun':
      return 'beam';
    case 'noctis_gravity':
    case 'aurelia_wings':
    case 'aurelia_corona':
    case 'mizu_blizzard':
    case 'mizu_tidal':
    case 'volt_plasma':
    case 'volt_nova':
      return 'zone';
    case 'aurelia_sigil':
    case 'mizu_lotus':
    case 'volt_mines':
      return 'trap';
    case 'volt_pylons':
      return 'fence';
    case 'volt_chain':
      return 'chain';
    default:
      return skill.tag === 'LOOP' ? 'loop' : 'volley';
  }
}

interface MobActor {
  key: EnemySpriteKey;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  kbX: number;
  kbY: number;
  hit: number;
  scale: number;
  dmgText: string;
  dmgAge: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  size: number;
}

function drawStarburst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
  rot: number,
) {
  if (alpha <= 0.02 || r <= 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.24;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawJaggedLightning(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width: number,
  seed: number,
) {
  const segs = 7;
  const nx = -(y2 - y1);
  const ny = x2 - x1;
  const len = Math.hypot(nx, ny) || 1;
  const pts: Array<[number, number]> = [[x1, y1]];
  for (let i = 1; i < segs; i++) {
    const f = i / segs;
    const jitter = Math.sin(seed * 17 + i * 8.1) * 10;
    pts.push([
      x1 + (x2 - x1) * f + (nx / len) * jitter,
      y1 + (y2 - y1) * f + (ny / len) * jitter,
    ]);
  }
  pts.push([x2, y2]);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = width * 2.4;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.stroke();

  ctx.globalAlpha = 1;
  ctx.lineWidth = width;
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1, width * 0.45);
  ctx.stroke();
  ctx.restore();
}

function drawPaintedSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  x: number,
  y: number,
  rot: number,
  drawSize: number,
  scaleX = 1,
  scaleY = 1,
  alpha = 1,
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scaleX, scaleY);
  ctx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
  ctx.restore();
}

/**
 * Cinema-grade Live Ability Demo Showcase using the game's actual hand-painted
 * biome floors, shaded/inked Spirit Hero sprites, Enemy mob sprites, Summons & ground decals.
 */
export function SkillDemoPreview({ skill, spiritId, isStarter }: SkillDemoPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spirit = SPIRIT_REGISTRY[spiritId];
  const archetype = getDemoArchetype(skill);
  const stageBiome = HERO_STAGE_BIOME[spiritId];
  const mobPack = HERO_MOB_PACK[spiritId];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const art = getPreviewArtCache();
    const floorImg = art.floors[stageBiome];
    const heroImg = art.spirits[spiritId];

    let raf = 0;
    let lastNow = performance.now();
    const loopSec = 2.6;
    let loopTime = 0;
    let totalTime = 0;
    let shake = 0;
    let decalAlpha = 0;
    let decalKind: DecalKind = 'ink';
    let decalX = 0;
    let decalY = 0;
    const sparks: Spark[] = [];

    const spawnSparks = (x: number, y: number, color: string, count: number) => {
      for (let i = 0; i < count; i++) {
        if (sparks.length > 70) sparks.shift();
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 110;
        sparks.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          color: i % 3 === 0 ? '#fffbeb' : color,
          life: 0.42 + Math.random() * 0.25,
          size: 1.8 + Math.random() * 1.8,
        });
      }
    };

    const initMobs = (w: number, h: number): MobActor[] => {
      const cy = h * 0.52;
      const sideCast =
        archetype === 'melee' ||
        archetype === 'volley' ||
        archetype === 'beam' ||
        archetype === 'fireball' ||
        archetype === 'icicle' ||
        archetype === 'hook' ||
        archetype === 'ballista' ||
        archetype === 'mortar' ||
        archetype === 'chain';

      const coords = sideCast
        ? [
            { x: w * 0.62, y: cy - 30 },
            { x: w * 0.72, y: cy - 2 },
            { x: w * 0.63, y: cy + 30 },
            { x: w * 0.83, y: cy - 16 },
            { x: w * 0.81, y: cy + 20 },
          ]
        : [
            { x: w * 0.24, y: cy - 28 },
            { x: w * 0.76, y: cy - 26 },
            { x: w * 0.26, y: cy + 28 },
            { x: w * 0.74, y: cy + 28 },
          ];

      return coords.map((pt, i) => ({
        key: mobPack[i % mobPack.length],
        baseX: pt.x,
        baseY: pt.y,
        x: pt.x,
        y: pt.y,
        kbX: 0,
        kbY: 0,
        hit: 0,
        scale: i === 0 ? 1.12 : 0.96,
        dmgText: '',
        dmgAge: 99,
      }));
    };

    let mobs: MobActor[] = [];
    let lastCycleIdx = -1;
    let lastTriggerStep = -1;

    const triggerHit = (
      mob: MobActor,
      fromX: number,
      fromY: number,
      dmg: number,
      color: string,
      kbForce = 18,
    ) => {
      const dx = mob.x - fromX;
      const dy = mob.y - fromY;
      const d = Math.hypot(dx, dy) || 1;
      mob.kbX = (dx / d) * kbForce;
      mob.kbY = (dy / d) * kbForce;
      mob.hit = 1;
      mob.dmgText = dmg >= 90 ? `${dmg}!` : `${dmg}`;
      mob.dmgAge = 0;
      spawnSparks(mob.x, mob.y, color, 7);
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      totalTime += dt;
      loopTime = (loopTime + dt) % loopSec;
      const p = loopTime / loopSec;
      const cycleIdx = Math.floor(totalTime / loopSec);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth || 340;
      const cssH = canvas.clientHeight || 168;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
        mobs = initMobs(cssW, cssH);
      }
      if (mobs.length === 0) mobs = initMobs(cssW, cssH);

      if (cycleIdx !== lastCycleIdx) {
        lastCycleIdx = cycleIdx;
        lastTriggerStep = -1;
        decalAlpha *= 0.45;
      }

      shake = Math.max(0, shake - dt * 20);
      decalAlpha = Math.max(0, decalAlpha - dt * 0.42);
      const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
      const sy = shake > 0 ? (Math.random() - 0.5) * shake : 0;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.translate(sx, sy);

      // 1. Real Hand-Painted Biome Diorama Floor (tiled cleanly with gentle parallax pan!)
      const panX = (totalTime * 10) % 512;
      const panY = Math.sin(totalTime * 0.4) * 10;
      ctx.save();
      ctx.scale(0.86, 0.86);
      const drawW = cssW / 0.86;
      const drawH = cssH / 0.86;
      for (let tx = -panX - 512; tx < drawW + 512; tx += 512) {
        for (let ty = -512 + panY; ty < drawH + 512; ty += 512) {
          ctx.drawImage(floorImg, tx, ty);
        }
      }
      ctx.restore();

      // Persistent combat ground decal (crater / scorch / frost / sumi-e ink)
      if (decalAlpha > 0.02) {
        const decImg = art.decals[decalKind];
        drawPaintedSprite(ctx, decImg, decalX, decalY, 0.4, 94, 1, 1, decalAlpha * 0.85);
      }

      const cx = cssW * 0.5;
      const cy = cssH * 0.52;
      const sideCast =
        archetype === 'melee' ||
        archetype === 'volley' ||
        archetype === 'beam' ||
        archetype === 'fireball' ||
        archetype === 'icicle' ||
        archetype === 'hook' ||
        archetype === 'ballista' ||
        archetype === 'mortar' ||
        archetype === 'chain';

      let heroX = sideCast ? cssW * 0.22 : cx;
      let heroY = cy + Math.sin(totalTime * 3.2) * 2.5;
      let heroRot = sideCast ? 0 : Math.sin(totalTime * 1.6) * 0.25;
      let heroScaleX = 1;
      let heroScaleY = 1;

      // Update mob idle bob, knockback decay & hit flash
      for (let i = 0; i < mobs.length; i++) {
        const m = mobs[i];
        m.hit = Math.max(0, m.hit - dt * 3.8);
        m.dmgAge += dt;
        m.kbX *= Math.pow(0.015, dt);
        m.kbY *= Math.pow(0.015, dt);
        const bobX = Math.cos(totalTime * 2.1 + i * 1.4) * 3.5;
        const bobY = Math.sin(totalTime * 2.8 + i * 1.9) * 3.5;
        m.x = m.baseX + bobX + m.kbX;
        m.y = m.baseY + bobY + m.kbY;
      }

      const col = skill.color;

      // Helper to draw a real painted summon sprite with shadow & glow
      const drawSummon = (kind: SummonKind, x: number, y: number, rot = 0, scale = 1) => {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(x, y + 15 * scale, 16 * scale, 7 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        const glow = ctx.createRadialGradient(x, y, 2, x, y, 28 * scale);
        glow.addColorStop(0, `${col}55`);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, 28 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        drawPaintedSprite(ctx, art.summons[kind], x, y, rot, 48 * scale);
      };

      // 2. Skill-Specific Ground / Under-Layer FX & Trigger Logic
      if (archetype === 'melee') {
        // Position mobs right inside blade/axe reach for dramatic crisp cleave!
        mobs.forEach((m, i) => {
          m.baseX = cssW * 0.44 + (i % 2) * 28;
          m.baseY = cy + (i - 2) * 18;
        });
        const swingIdx = p < 0.5 ? 0 : 1;
        const local = (p * 2) % 1;
        if (local < 0.14) {
          heroScaleX = 0.88;
          heroScaleY = 1.12;
        } else if (local < 0.36) {
          heroX += 10 * (1 - (local - 0.14) / 0.22);
          heroScaleX = 1.18;
          heroScaleY = 0.86;
          if (lastTriggerStep !== swingIdx) {
            lastTriggerStep = swingIdx;
            shake = 3.2;
            decalKind = spiritId === 'sylva' ? 'crater' : 'ink';
            decalX = heroX + 54;
            decalY = heroY;
            decalAlpha = 0.85;
            mobs.forEach((m, i) => triggerHit(m, heroX, heroY, 44 + i * 9 + swingIdx * 18, col, 22));
          }
        }
      } else if (archetype === 'spin') {
        const spinStep = Math.floor(p * 4);
        heroRot = p * Math.PI * 10;
        if (spinStep !== lastTriggerStep) {
          lastTriggerStep = spinStep;
          shake = 2.4;
          const m = mobs[spinStep % mobs.length];
          triggerHit(m, cx, cy, 52 + spinStep * 8, col, 16);
        }
      } else if (archetype === 'volley') {
        const volStep = p < 0.5 ? 0 : 1;
        const local = (p * 2) % 1;
        if (local > 0.38 && lastTriggerStep !== volStep) {
          lastTriggerStep = volStep;
          mobs.forEach((m, i) => {
            if ((i + volStep) % 2 === 0 || i < 3) triggerHit(m, heroX, heroY, 36 + i * 7, col, 14);
          });
        }
      } else if (archetype === 'blitz') {
        const step = Math.min(mobs.length - 1, Math.floor(p * mobs.length));
        const tgt = mobs[step];
        heroX = tgt.x - 24;
        heroY = tgt.y;
        heroRot = 0;
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          shake = 3.5;
          decalKind = 'ink';
          decalX = tgt.x;
          decalY = tgt.y;
          decalAlpha = 0.78;
          triggerHit(tgt, heroX, heroY, 96 + step * 14, '#fde047', 22);
        }
      } else if (archetype === 'boomerang') {
        const hitStep = p > 0.24 && p < 0.34 ? 1 : p > 0.72 && p < 0.82 ? 2 : -1;
        if (hitStep > 0 && lastTriggerStep !== hitStep) {
          lastTriggerStep = hitStep;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 48 + i * 6, col, 15));
        }
      } else if (archetype === 'orbit') {
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          triggerHit(mobs[step % mobs.length], cx, cy, 42 + step * 5, col, 14);
        }
      } else if (archetype === 'slam') {
        const slamIdx = p < 0.5 ? 0 : 1;
        const local = (p * 2) % 1;
        // Hero leaps up then slams down!
        if (local < 0.28) {
          heroY -= Math.sin((local / 0.28) * Math.PI) * 28;
          heroScaleX = 0.9;
          heroScaleY = 1.14;
        } else if (local < 0.45) {
          heroScaleX = 1.24;
          heroScaleY = 0.78;
          if (lastTriggerStep !== slamIdx) {
            lastTriggerStep = slamIdx;
            shake = 5.5;
            decalKind = skill.id === 'mizu_geyser' ? 'frost' : 'crater';
            decalX = cx;
            decalY = cy;
            decalAlpha = 1;
            mobs.forEach((m, i) => triggerHit(m, cx, cy, 78 + i * 11, col, 28));
          }
        }
      } else if (archetype === 'hook') {
        const pull = p < 0.42 ? 0 : p < 0.78 ? (p - 0.42) / 0.36 : 1 - (p - 0.78) / 0.22;
        mobs.forEach((m, i) => {
          const targetX = heroX + 46 + (i % 2) * 14;
          const targetY = heroY + (i - 2) * 14;
          m.x = m.baseX + (targetX - m.baseX) * pull + m.kbX;
          m.y = m.baseY + (targetY - m.baseY) * pull + m.kbY;
        });
        if (p > 0.44 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 3;
          mobs.forEach((m, i) => triggerHit(m, m.x + 10, m.y, 46 + i * 8, col, 10));
        }
      } else if (archetype === 'banner') {
        const step = Math.floor(p * 3);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          triggerHit(mobs[step % mobs.length], cx - 32, cy, 38 + step * 9, col, 12);
        }
      } else if (archetype === 'ballista') {
        const step = Math.floor(p * 3);
        const local = (p * 3) % 1;
        const tgt = mobs[step % mobs.length];
        if (local > 0.52 && lastTriggerStep !== step) {
          lastTriggerStep = step;
          shake = 2;
          triggerHit(tgt, heroX + 46, heroY, 62 + step * 12, col, 18);
        }
      } else if (archetype === 'mortar') {
        const step = p < 0.5 ? 0 : 1;
        const local = (p * 2) % 1;
        if (local > 0.62 && lastTriggerStep !== step) {
          lastTriggerStep = step;
          shake = 5.5;
          decalKind = 'scorch';
          decalX = cssW * 0.71;
          decalY = cy;
          decalAlpha = 1;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.71, cy, 94 + i * 12, '#fbbf24', 26));
        }
      } else if (archetype === 'golem') {
        const step = p < 0.5 ? 0 : 1;
        const local = (p * 2) % 1;
        if (local > 0.5 && lastTriggerStep !== step) {
          lastTriggerStep = step;
          shake = 4.2;
          decalKind = 'crater';
          decalX = cx + 28;
          decalY = cy;
          decalAlpha = 0.9;
          mobs.forEach((m, i) => triggerHit(m, cx + 28, cy, 66 + i * 8, col, 22));
        }
      } else if (archetype === 'dragon') {
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          triggerHit(mobs[step % mobs.length], cx, cy, 58 + step * 10, '#fde047', 16);
        }
      } else if (archetype === 'fireball' || archetype === 'icicle') {
        const step = p < 0.5 ? 0 : 1;
        const local = (p * 2) % 1;
        if (local > 0.52 && lastTriggerStep !== step) {
          lastTriggerStep = step;
          shake = 4.2;
          decalKind = archetype === 'icicle' ? 'frost' : 'scorch';
          decalX = cssW * 0.7;
          decalY = cy;
          decalAlpha = 0.95;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.7, cy, 86 + i * 10, col, 22));
        }
      } else if (archetype === 'bounce') {
        const step = Math.min(mobs.length - 1, Math.floor(p * mobs.length));
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          triggerHit(mobs[step], heroX, heroY, 48 + step * 14, col, 14);
        }
      } else if (archetype === 'beam') {
        if (p > 0.36 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 5;
          decalKind = 'scorch';
          decalX = cssW * 0.72;
          decalY = cy;
          decalAlpha = 0.85;
          mobs.forEach((m, i) => triggerHit(m, heroX, heroY, 112 + i * 14, '#fef08a', 24));
        }
      } else if (archetype === 'zone') {
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          decalKind = skill.id.startsWith('mizu') ? 'frost' : 'scorch';
          decalX = cx;
          decalY = cy;
          decalAlpha = 0.7;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 34 + i * 6, col, 10));
        }
      } else if (archetype === 'trap') {
        const step = p < 0.5 ? 0 : 1;
        const local = (p * 2) % 1;
        if (local > 0.56 && lastTriggerStep !== step) {
          lastTriggerStep = step;
          shake = 4;
          decalKind = skill.id === 'mizu_lotus' ? 'frost' : 'scorch';
          decalX = mobs[1]?.x ?? cx;
          decalY = cy;
          decalAlpha = 0.85;
          mobs.forEach((m, i) => triggerHit(m, m.x, m.y + 8, 72 + i * 9, col, 20));
        }
      } else if (archetype === 'fence' || archetype === 'chain') {
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          mobs.forEach((m, i) => {
            if ((i + step) % 2 === 0) triggerHit(m, cx, cy, 46 + i * 8, col, 12);
          });
        }
      } else if (archetype === 'loop') {
        mobs.forEach((m, i) => {
          m.baseX = cx + (i % 2 === 0 ? -18 : 18);
          m.baseY = cy + (i < 2 ? -15 : 15);
        });
        if (p < 0.64) {
          const a = (p / 0.64) * Math.PI * 2;
          heroX = cx + Math.cos(a) * 58;
          heroY = cy + Math.sin(a) * 44;
          heroRot = a + Math.PI / 2;
        } else if (lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 6;
          decalKind = 'ink';
          decalX = cx;
          decalY = cy;
          decalAlpha = 1;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 128 + i * 16, '#fde047', 26));
        }
      }

      // 3. Draw Flowing Satin Silk Ribbon Behind Hero (Matches Live Game!)
      if (archetype === 'loop') {
        const f = Math.min(1, p / 0.64);
        const endA = f * Math.PI * 2;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(13, 9, 18, 0.45)';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 3, 58, 44, 0, 0, endA);
        ctx.stroke();

        ctx.strokeStyle = spirit.hexPrimary;
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 58, 44, 0, 0, endA);
        ctx.stroke();

        ctx.strokeStyle = '#fffdf6';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 58, 44, 0, 0, endA);
        ctx.stroke();
        ctx.restore();
      } else {
        // Organic fluttering silk ribbon trail behind the Spirit Hero
        ctx.save();
        ctx.lineCap = 'round';
        const drawRibbon = (width: number, style: string, yOff = 0) => {
          ctx.strokeStyle = style;
          ctx.lineWidth = width;
          ctx.beginPath();
          for (let s = 0; s <= 12; s++) {
            const frac = s / 12;
            const rx = heroX - Math.cos(heroRot) * frac * 54 + Math.sin(totalTime * 6 - frac * 4) * 5 * frac;
            const ry = heroY - Math.sin(heroRot) * frac * 54 + Math.cos(totalTime * 5 - frac * 3.5) * 6 * frac + yOff;
            if (s === 0) ctx.moveTo(rx, ry);
            else ctx.lineTo(rx, ry);
          }
          ctx.stroke();
        };
        drawRibbon(8, 'rgba(13, 9, 18, 0.38)', 3);
        drawRibbon(5.2, spirit.hexPrimary);
        drawRibbon(1.9, '#fffdf6');
        ctx.restore();
      }

      // 4. Draw Ground Zones & Summons Beneath Mobs
      if (archetype === 'zone') {
        const spin = totalTime * 3.5;
        ctx.save();
        ctx.translate(cx, cy);
        const zg = ctx.createRadialGradient(0, 0, 6, 0, 0, 66);
        zg.addColorStop(0, `${col}50`);
        zg.addColorStop(1, `${col}00`);
        ctx.fillStyle = zg;
        ctx.beginPath();
        ctx.arc(0, 0, 66, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(0, 0, 22 + k * 18, spin + k * 1.4, spin + k * 1.4 + 2.3);
          ctx.stroke();
        }
        ctx.restore();
      } else if (archetype === 'banner') {
        const bx = cx - 44;
        const by = cy + 6;
        const pulse = (p * 2) % 1;
        ctx.save();
        ctx.strokeStyle = col;
        ctx.globalAlpha = (1 - pulse) * 0.85;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bx, by, 18 + pulse * 78, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        drawSummon('banner', bx, by, 0, 1.05);
      } else if (archetype === 'ballista') {
        const tx = heroX + 46;
        const ty = heroY + 4;
        const tgt = mobs[Math.floor(p * 3) % mobs.length];
        const aim = Math.atan2(tgt.y - ty, tgt.x - tx);
        const shot = (p * 3) % 1;
        const recoil = shot < 0.2 ? (1 - shot / 0.2) * 5 : 0;
        drawSummon(
          skill.id === 'volt_prism' ? 'prism' : 'ballista',
          tx - Math.cos(aim) * recoil,
          ty - Math.sin(aim) * recoil,
          skill.id === 'volt_prism' ? 0 : aim,
          1.05,
        );
      } else if (archetype === 'mortar' && skill.id === 'noctis_mortar') {
        const local = (p * 2) % 1;
        const recoil = local < 0.16 ? 1 + (1 - local / 0.16) * 0.15 : 1;
        drawSummon('mortar', heroX + 44, heroY + 4, 0, recoil);
      } else if (archetype === 'golem') {
        const gx = cx + 22 + Math.sin(p * Math.PI * 2) * 14;
        const gy = cy + 2;
        drawSummon('golem', gx, gy, 0, 1.15);
      } else if (archetype === 'trap') {
        const local = (p * 2) % 1;
        const trapKind: SummonKind = skill.id === 'volt_mines' ? 'arcMine' : 'sigil';
        if (local < 0.56) {
          mobs.slice(0, 3).forEach((m) => drawSummon(trapKind, m.baseX, m.baseY + 8, totalTime, 0.82));
        }
      }

      // 5. Draw Painted Mob Sprites (With Shadows, Wings, White Hit-Flash & Squash-Stretch!)
      for (let i = 0; i < mobs.length; i++) {
        const m = mobs[i];
        const mobImg = art.enemies[m.key];
        const faceAng = Math.atan2(heroY - m.y, heroX - m.x);
        const sX = m.hit > 0.1 ? 1.22 * m.scale : m.scale;
        const sY = m.hit > 0.1 ? 0.82 * m.scale : m.scale;

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
        ctx.beginPath();
        ctx.ellipse(m.x, m.y + 13 * m.scale, 13 * m.scale, 5.5 * m.scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Fluttering moth/crow wings behind body
        if (m.key === 'moth' || m.key === 'crow') {
          const flap = Math.sin(totalTime * 15 + i * 2) * 0.45;
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(faceAng);
          ctx.fillStyle = m.key === 'crow' ? 'rgba(30, 27, 46, 0.88)' : 'rgba(129, 140, 248, 0.72)';
          ctx.strokeStyle = '#120d18';
          ctx.lineWidth = 1.4;
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(-2, side * (9 + flap * 5), 6.5, 11, side * (0.4 + flap), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }

        // Actual high-DPI painted mob sprite!
        drawPaintedSprite(ctx, mobImg, m.x, m.y, faceAng, 38, sX, sY, 1);

        // Crisp white hit-flash ring + burst on impact
        if (m.hit > 0.08) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = `rgba(255, 255, 255, ${m.hit * 0.55})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, 14 * m.scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(253, 224, 71, ${m.hit * 0.9})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(m.x, m.y, 12 + (1 - m.hit) * 18, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 6. Draw Painted Spirit Animal Hero Sprite (Real Class-Equipped Art!)
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
      ctx.beginPath();
      ctx.ellipse(heroX, heroY + 16, 17, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      const heroGlow = ctx.createRadialGradient(heroX, heroY, 4, heroX, heroY, 34);
      heroGlow.addColorStop(0, `${spirit.hexPrimary}55`);
      heroGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = heroGlow;
      ctx.beginPath();
      ctx.arc(heroX, heroY, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawPaintedSprite(ctx, heroImg, heroX, heroY, heroRot, 56, heroScaleX, heroScaleY, 1);

      // 7. Dramatic Foreground Additive Spell VFX Layer!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      if (archetype === 'melee') {
        const local = (p * 2) % 1;
        if (local > 0.12 && local < 0.52) {
          const alpha = 1 - (local - 0.12) / 0.4;
          const r = 68;
          ctx.save();
          ctx.translate(heroX + 8, heroY);
          ctx.strokeStyle = col;
          ctx.lineWidth = 14 * alpha;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, r, -1.15, 1.15);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4.5 * alpha;
          ctx.beginPath();
          ctx.arc(0, 0, r, -1.0, 1.0);
          ctx.stroke();
          ctx.restore();
        }
      } else if (archetype === 'spin') {
        const ang = totalTime * 14;
        ctx.save();
        ctx.translate(cx, cy);
        for (let b = 0; b < 3; b++) {
          const a = ang + (b * Math.PI * 2) / 3;
          ctx.strokeStyle = col;
          ctx.lineWidth = 9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, 68, a, a + 1.25);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, 68, a + 0.1, a + 1.15);
          ctx.stroke();
        }
        ctx.restore();
      } else if (archetype === 'volley') {
        const local = (p * 2) % 1;
        const count = 5;
        for (let k = 0; k < count; k++) {
          const spread = (k - 2) * 0.2;
          const dist = 16 + local * 235;
          const px = heroX + Math.cos(spread) * dist;
          const py = heroY + Math.sin(spread) * dist;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(spread);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(13, 0);
          ctx.lineTo(-8, -4.5);
          ctx.lineTo(-4, 0);
          ctx.lineTo(-8, 4.5);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-3, -1.2, 11, 2.4);
          ctx.restore();
        }
      } else if (archetype === 'blitz') {
        const step = Math.min(mobs.length - 1, Math.floor(p * mobs.length));
        const tgt = mobs[step];
        ctx.strokeStyle = col;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(tgt.x - 22, tgt.y - 20);
        ctx.lineTo(tgt.x + 22, tgt.y + 20);
        ctx.moveTo(tgt.x + 22, tgt.y - 20);
        ctx.lineTo(tgt.x - 22, tgt.y + 20);
        ctx.stroke();
        drawStarburst(ctx, tgt.x, tgt.y, 24, '#fde047', 0.9, totalTime * 5);
      } else if (archetype === 'boomerang') {
        for (let k = 0; k < 2; k++) {
          const dir = k === 0 ? 1 : -1;
          const out = Math.sin(p * Math.PI);
          const bx = cx + dir * out * 104;
          const by = cy + Math.sin(p * Math.PI * 2) * 28 * dir;
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(totalTime * 18);
          ctx.strokeStyle = col;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-15, -2, 30, 4);
          ctx.fillRect(-2, -15, 4, 30);
          ctx.restore();
        }
      } else if (archetype === 'orbit') {
        for (let k = 0; k < 4; k++) {
          const a = totalTime * 5 + (k * Math.PI * 2) / 4;
          const ox = cx + Math.cos(a) * 74;
          const oy = cy + Math.sin(a) * 44;
          drawStarburst(ctx, ox, oy, 13, col, 0.95, a);
        }
      } else if (archetype === 'slam') {
        const local = (p * 2) % 1;
        if (local > 0.28) {
          const f = (local - 0.28) / 0.72;
          const r = 18 + f * 92;
          ctx.strokeStyle = col;
          ctx.lineWidth = 6 * (1 - f);
          ctx.globalAlpha = 1 - f;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5 * (1 - f);
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (archetype === 'hook') {
        const reach = p < 0.42 ? p / 0.42 : 1;
        mobs.forEach((m) => {
          const tx = heroX + (m.x - heroX) * reach;
          const ty = heroY + (m.y - heroY) * reach;
          ctx.strokeStyle = col;
          ctx.lineWidth = 3;
          ctx.setLineDash([7, 4]);
          ctx.beginPath();
          ctx.moveTo(heroX + 10, heroY);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.setLineDash([]);
        });
      } else if (archetype === 'ballista') {
        const step = Math.floor(p * 3);
        const local = (p * 3) % 1;
        const tgt = mobs[step % mobs.length];
        const tx = heroX + 46;
        const ty = heroY + 4;
        if (skill.id === 'volt_prism') {
          ctx.strokeStyle = col;
          ctx.lineWidth = 8 * (1 - local * 0.5);
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(tgt.x, tgt.y);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        } else {
          const ang = Math.atan2(tgt.y - ty, tgt.x - tx);
          const dist = local * 200;
          const bx = tx + Math.cos(ang) * dist;
          const by = ty + Math.sin(ang) * dist;
          ctx.strokeStyle = col;
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(bx - Math.cos(ang) * 24, by - Math.sin(ang) * 24);
          ctx.lineTo(bx, by);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      } else if (archetype === 'mortar') {
        const local = (p * 2) % 1;
        const tx = cssW * 0.71;
        const ty = cy;
        if (local < 0.62) {
          const f = local / 0.62;
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(tx, ty, 44 * f, 0, Math.PI * 2);
          ctx.stroke();
          const mx = skill.id === 'aurelia_pillars' ? tx + (1 - f) * 55 : heroX + 44 + (tx - heroX - 44) * f;
          const my = skill.id === 'aurelia_pillars' ? ty - (1 - f) * 140 : heroY + (ty - heroY) * f - Math.sin(f * Math.PI) * 68;
          drawStarburst(ctx, mx, my, 18, '#fbbf24', 1, totalTime * 7);
        } else {
          const b = (local - 0.62) / 0.38;
          const bg = ctx.createRadialGradient(tx, ty, 4, tx, ty, 24 + b * 54);
          bg.addColorStop(0, `rgba(255, 251, 235, ${1 - b})`);
          bg.addColorStop(0.5, `rgba(249, 115, 22, ${0.85 * (1 - b)})`);
          bg.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(tx, ty, 24 + b * 54, 0, Math.PI * 2);
          ctx.fill();
          drawStarburst(ctx, tx, ty, 42 * (1 - b), '#fde047', 1 - b, b * 2);
        }
      } else if (archetype === 'golem') {
        const local = (p * 2) % 1;
        if (local > 0.5) {
          const b = (local - 0.5) / 0.5;
          ctx.strokeStyle = col;
          ctx.lineWidth = 5 * (1 - b);
          ctx.beginPath();
          ctx.arc(cx + 28, cy, 18 + b * 66, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (archetype === 'dragon') {
        ctx.strokeStyle = col;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        let headX = cx;
        let headY = cy;
        for (let s = 0; s < 16; s++) {
          const t = totalTime * 2.8 - s * 0.14;
          const dx = cx + Math.cos(t) * 102;
          const dy = cy + Math.sin(t * 2) * 38;
          if (s === 0) {
            ctx.moveTo(dx, dy);
            headX = dx;
            headY = dy;
          } else ctx.lineTo(dx, dy);
        }
        ctx.stroke();
        ctx.strokeStyle = '#fffbeb';
        ctx.lineWidth = 3.5;
        ctx.stroke();
        drawStarburst(ctx, headX, headY, 15, '#fde047', 1, totalTime * 4);
      } else if (archetype === 'fireball' || archetype === 'icicle') {
        const local = (p * 2) % 1;
        const tx = cssW * 0.7;
        const ty = cy;
        if (local < 0.52) {
          const f = local / 0.52;
          const fx = heroX + 18 + (tx - heroX - 18) * f;
          const fy = heroY;
          drawStarburst(ctx, fx, fy, archetype === 'fireball' ? 16 : 13, col, 1, totalTime * 9);
        } else {
          const b = (local - 0.52) / 0.48;
          if (archetype === 'fireball') {
            const bg = ctx.createRadialGradient(tx, ty, 4, tx, ty, 18 + b * 54);
            bg.addColorStop(0, `rgba(255, 251, 235, ${1 - b})`);
            bg.addColorStop(0.55, `rgba(251, 113, 133, ${0.8 * (1 - b)})`);
            bg.addColorStop(1, 'rgba(251, 113, 133, 0)');
            ctx.fillStyle = bg;
            ctx.beginPath();
            ctx.arc(tx, ty, 18 + b * 54, 0, Math.PI * 2);
            ctx.fill();
          } else {
            for (let k = 0; k < 6; k++) {
              const a = (k * Math.PI * 2) / 6;
              ctx.strokeStyle = col;
              ctx.lineWidth = 4 * (1 - b);
              ctx.beginPath();
              ctx.moveTo(tx + Math.cos(a) * b * 24, ty + Math.sin(a) * b * 24);
              ctx.lineTo(tx + Math.cos(a) * b * 64, ty + Math.sin(a) * b * 64);
              ctx.stroke();
            }
          }
        }
      } else if (archetype === 'bounce') {
        const pts = [{ x: heroX, y: heroY }, ...mobs];
        const seg = Math.min(pts.length - 2, Math.floor(p * (pts.length - 1)));
        const local = p * (pts.length - 1) - seg;
        const from = pts[seg];
        const to = pts[seg + 1];
        const bx = from.x + (to.x - from.x) * local;
        const by = from.y + (to.y - from.y) * local;
        ctx.strokeStyle = `${col}88`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i <= seg; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.lineTo(bx, by);
        ctx.stroke();
        drawStarburst(ctx, bx, by, 13, '#fde68a', 1, totalTime * 8);
      } else if (archetype === 'beam') {
        if (p < 0.36) {
          ctx.strokeStyle = `${col}99`;
          ctx.setLineDash([8, 5]);
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(heroX + 16, heroY);
          ctx.lineTo(cssW - 10, heroY);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          const alpha = Math.max(0, 1 - (p - 0.36) / 0.64);
          ctx.strokeStyle = col;
          ctx.lineWidth = 32 * alpha;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(heroX + 16, heroY);
          ctx.lineTo(cssW - 8, heroY);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 10 * alpha;
          ctx.stroke();
        }
      } else if (archetype === 'trap') {
        const local = (p * 2) % 1;
        if (local >= 0.56) {
          const b = (local - 0.56) / 0.44;
          mobs.slice(0, 3).forEach((m) => {
            ctx.strokeStyle = col;
            ctx.lineWidth = 5 * (1 - b);
            ctx.beginPath();
            ctx.arc(m.baseX, m.baseY, 12 + b * 36, 0, Math.PI * 2);
            ctx.stroke();
          });
        }
      } else if (archetype === 'fence') {
        const pts = [
          { x: cx - 88, y: cy - 36 },
          { x: cx + 88, y: cy - 36 },
          { x: cx + 88, y: cy + 36 },
          { x: cx - 88, y: cy + 36 },
        ];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          drawJaggedLightning(ctx, a.x, a.y, b.x, b.y, col, 2.5, totalTime * 8 + i);
        }
      } else if (archetype === 'chain') {
        let prevX = heroX + 14;
        let prevY = heroY;
        const count = Math.min(mobs.length, Math.floor(p * 6) + 1);
        for (let i = 0; i < count; i++) {
          drawJaggedLightning(ctx, prevX, prevY, mobs[i].x, mobs[i].y, col, 2.8, totalTime * 11 + i);
          prevX = mobs[i].x;
          prevY = mobs[i].y;
        }
      } else if (archetype === 'loop' && p >= 0.64) {
        const b = (p - 0.64) / 0.36;
        ctx.fillStyle = `rgba(253, 224, 71, ${0.42 * (1 - b)})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 62 + b * 24, 48 + b * 20, 0, 0, Math.PI * 2);
        ctx.fill();
        drawStarburst(ctx, cx, cy, 48 * (1 - b), '#fde047', 1 - b, b * 3);
      }

      // Streaked glowing impact sparks!
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.pow(0.08, dt);
        sp.vy *= Math.pow(0.08, dt);
        sp.life -= dt;
        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = sp.color;
        ctx.globalAlpha = Math.min(1, sp.life * 2.5);
        ctx.lineWidth = sp.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x - sp.vx * 0.045, sp.y - sp.vy * 0.045);
        ctx.stroke();
      }
      ctx.restore();

      // 8. Floating Crisp Combat Damage Numbers!
      for (const m of mobs) {
        if (m.dmgAge < 0.72 && m.dmgText) {
          const alpha = Math.max(0, 1 - m.dmgAge / 0.72);
          const rise = m.dmgAge * 32;
          const isCrit = m.dmgText.endsWith('!');
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = `900 ${isCrit ? 13 : 11}px 'JetBrains Mono', monospace`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#141019';
          ctx.strokeText(m.dmgText, m.x, m.y - 16 - rise);
          ctx.fillStyle = isCrit ? '#fde047' : '#fffaf0';
          ctx.fillText(m.dmgText, m.x, m.y - 16 - rise);
          ctx.restore();
        }
      }

      // 9. Cinema Vignette & Top/Bottom Letterbox Polish
      const vig = ctx.createRadialGradient(cx, cy, cssW * 0.25, cx, cy, cssW * 0.65);
      vig.addColorStop(0, 'rgba(12, 8, 16, 0)');
      vig.addColorStop(1, 'rgba(12, 8, 16, 0.58)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, cssW, cssH);

      // Subtle bottom playback progress bar
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(0, cssH - 3, cssW, 3);
      ctx.fillStyle = col;
      ctx.fillRect(0, cssH - 3, cssW * p, 3);

      ctx.restore();
      raf = requestAnimationFrame(renderFrame);
    };

    raf = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(raf);
  }, [archetype, mobPack, skill.color, skill.id, spirit.hexPrimary, spiritId, stageBiome]);

  return (
    <div className="relative overflow-hidden rounded-lg border-2 border-[#261e29]/50 bg-[#141019] shadow-[0_6px_18px_rgba(12,8,16,0.45)]">
      {/* Top Cinema Overlay Header */}
      <div className="pointer-events-none absolute top-0 right-0 left-0 z-10 flex items-center justify-between gap-2 bg-gradient-to-b from-[#141019]/82 to-transparent px-2.5 pt-2 pb-4">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#e4503f]" />
          <span className="font-display text-[12px] font-black text-[#faf3e6] drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
            {skill.name}
          </span>
        </div>
        <span className="rounded-[4px] border border-[#c9963a]/50 bg-[#141019]/85 px-1.5 py-0.5 font-mono text-[8.5px] font-black tracking-wider text-[#ebd08c] uppercase">
          {isStarter ? 'STARTER · ' : ''}
          {skill.tag}
        </span>
      </div>

      {/* Live Real-Art 60fps Ability Showcase Canvas */}
      <canvas ref={canvasRef} className="block h-[168px] w-full" />
    </div>
  );
}
