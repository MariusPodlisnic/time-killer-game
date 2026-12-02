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
  | 'loop'
  | 'guillotine'
  | 'yoyo'
  | 'caltrops'
  | 'curse'
  | 'detonate'
  | 'mimic'
  | 'tether'
  | 'siphon'
  | 'smoke'
  | 'ward'
  | 'exec_chop'
  | 'spiral_axes'
  | 'rend_x'
  | 'tectonic'
  | 'fissure'
  | 'leap'
  | 'stride'
  | 'upheaval'
  | 'haymaker'
  | 'bulwark'
  | 'rampage'
  | 'bellow'
  | 'gatling'
  | 'tesla_fence'
  | 'brazier'
  | 'gravity_turret'
  | 'ember_mites'
  | 'crystal_golem'
  | 'shadow_mines'
  | 'starfall'
  | 'recall'
  | 'conduit'
  | 'salvage'
  | 'magma_bounce'
  | 'living_bomb'
  | 'dragon_breath'
  | 'fire_wisps'
  | 'meteor_drop'
  | 'rolling_meteor'
  | 'solar_beam'
  | 'comet_x'
  | 'inferno_nova'
  | 'flame_wall'
  | 'hydra'
  | 'phoenix'
  | 'ice_volley'
  | 'frozen_orb'
  | 'ice_impale'
  | 'hail_stream'
  | 'frost_nova'
  | 'blizzard_tempest'
  | 'prism_wall'
  | 'hoarfrost_crevasse'
  | 'winters_embrace'
  | 'cryo_orbitals'
  | 'zero_stasis'
  | 'avalanche_comet'
  | 'ball_lightning'
  | 'storm_cloud'
  | 'spark_surge'
  | 'prism_node'
  | 'orbital_lenses'
  | 'tri_beam'
  | 'solaris_mirror'
  | 'rail_refract'
  | 'gauss_barrage'
  | 'magnetar'
  | 'faraday'
  | 'arc_blink'
  | 'overclock';

function getDemoArchetype(skill: SkillDefinition): DemoArchetype {
  switch (skill.id) {
    case 'kori_twinfang':
    case 'sylva_cleave':
      return 'melee';
    case 'kori_vortex':
    case 'sylva_helix':
      return 'spin';
    case 'sylva_guillotine':
      return 'exec_chop';
    case 'sylva_maelstrom':
      return 'spiral_axes';
    case 'sylva_rend':
      return 'rend_x';
    case 'sylva_tectonic':
      return 'tectonic';
    case 'sylva_fissure':
      return 'fissure';
    case 'sylva_leap':
      return 'leap';
    case 'sylva_stride':
      return 'stride';
    case 'sylva_upheaval':
      return 'upheaval';
    case 'sylva_haymaker':
      return 'haymaker';
    case 'sylva_bulwark':
      return 'bulwark';
    case 'sylva_juggernaut':
      return 'rampage';
    case 'sylva_bellow':
      return 'bellow';
    case 'kori_kunai':
      return 'volley';
    case 'kori_flicker':
      return 'blitz';
    case 'kori_guillotine':
      return 'guillotine';
    case 'kori_ricochet':
      return 'bounce';
    case 'kori_yoyo':
      return 'yoyo';
    case 'kori_caltrops':
      return 'caltrops';
    case 'kori_unseen':
      return 'curse';
    case 'kori_detonation':
      return 'detonate';
    case 'kori_mimic':
      return 'mimic';
    case 'kori_chains':
      return 'tether';
    case 'kori_smoke':
      return 'smoke';
    case 'kori_ward':
      return 'ward';
    case 'kori_siphon':
      return 'siphon';
    case 'noctis_ballista':
      return 'ballista';
    case 'noctis_gatling':
      return 'gatling';
    case 'noctis_tesla':
      return 'tesla_fence';
    case 'noctis_brazier':
      return 'brazier';
    case 'noctis_gravity':
      return 'gravity_turret';
    case 'noctis_golem':
      return 'golem';
    case 'noctis_mites':
      return 'ember_mites';
    case 'noctis_crystal':
      return 'crystal_golem';
    case 'noctis_mortar':
      return 'mortar';
    case 'noctis_mines':
      return 'shadow_mines';
    case 'noctis_starfall':
      return 'starfall';
    case 'noctis_recall':
      return 'recall';
    case 'noctis_conduit':
      return 'conduit';
    case 'noctis_salvage':
      return 'salvage';
    case 'aurelia_pyroblast':
      return 'fireball';
    case 'aurelia_magma':
      return 'magma_bounce';
    case 'aurelia_living_bomb':
      return 'living_bomb';
    case 'aurelia_breath':
      return 'dragon_breath';
    case 'aurelia_wisps':
      return 'fire_wisps';
    case 'aurelia_meteor':
      return 'meteor_drop';
    case 'aurelia_shower':
      return 'rolling_meteor';
    case 'aurelia_beam':
      return 'solar_beam';
    case 'aurelia_comet':
      return 'comet_x';
    case 'aurelia_nova':
      return 'inferno_nova';
    case 'aurelia_wall':
      return 'flame_wall';
    case 'aurelia_hydra':
      return 'hydra';
    case 'aurelia_phoenix':
      return 'phoenix';
    case 'mizu_lance':
      return 'icicle';
    case 'mizu_volley':
      return 'ice_volley';
    case 'mizu_orb':
      return 'frozen_orb';
    case 'mizu_impale':
      return 'ice_impale';
    case 'mizu_hail':
      return 'hail_stream';
    case 'mizu_nova':
      return 'frost_nova';
    case 'mizu_blizzard':
      return 'blizzard_tempest';
    case 'mizu_wall':
      return 'prism_wall';
    case 'mizu_crevasse':
      return 'hoarfrost_crevasse';
    case 'mizu_embrace':
      return 'winters_embrace';
    case 'mizu_orbitals':
      return 'cryo_orbitals';
    case 'mizu_stasis':
      return 'zero_stasis';
    case 'mizu_avalanche':
      return 'avalanche_comet';
    case 'volt_chain':
      return 'chain';
    case 'volt_plasma':
      return 'ball_lightning';
    case 'volt_storm':
      return 'storm_cloud';
    case 'volt_spark':
      return 'spark_surge';
    case 'volt_prism':
      return 'prism_node';
    case 'volt_lenses':
      return 'orbital_lenses';
    case 'volt_tribeam':
      return 'tri_beam';
    case 'volt_mirror':
      return 'solaris_mirror';
    case 'volt_railgun':
      return 'rail_refract';
    case 'volt_gauss':
      return 'gauss_barrage';
    case 'volt_magnetar':
      return 'magnetar';
    case 'volt_faraday':
      return 'faraday';
    case 'volt_blink':
      return 'arc_blink';
    case 'volt_overclock':
      return 'overclock';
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
        archetype === 'chain' ||
        archetype === 'guillotine' ||
        archetype === 'mimic' ||
        archetype === 'siphon' ||
        archetype === 'exec_chop' ||
        archetype === 'rend_x' ||
        archetype === 'fissure' ||
        archetype === 'haymaker' ||
        archetype === 'gatling' ||
        archetype === 'ember_mites' ||
        archetype === 'shadow_mines' ||
        archetype === 'starfall' ||
        archetype === 'magma_bounce' ||
        archetype === 'dragon_breath' ||
        archetype === 'meteor_drop' ||
        archetype === 'solar_beam' ||
        archetype === 'comet_x' ||
        archetype === 'hydra' ||
        archetype === 'ice_volley' ||
        archetype === 'frozen_orb' ||
        archetype === 'ice_impale' ||
        archetype === 'hail_stream' ||
        archetype === 'prism_wall' ||
        archetype === 'hoarfrost_crevasse' ||
        archetype === 'avalanche_comet' ||
        archetype === 'ball_lightning' ||
        archetype === 'spark_surge' ||
        archetype === 'prism_node' ||
        archetype === 'tri_beam' ||
        archetype === 'solaris_mirror' ||
        archetype === 'rail_refract' ||
        archetype === 'gauss_barrage' ||
        archetype === 'magnetar';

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
        archetype === 'chain' ||
        archetype === 'guillotine' ||
        archetype === 'mimic' ||
        archetype === 'siphon' ||
        archetype === 'exec_chop' ||
        archetype === 'rend_x' ||
        archetype === 'fissure' ||
        archetype === 'haymaker' ||
        archetype === 'gatling' ||
        archetype === 'ember_mites' ||
        archetype === 'shadow_mines' ||
        archetype === 'starfall' ||
        archetype === 'magma_bounce' ||
        archetype === 'dragon_breath' ||
        archetype === 'meteor_drop' ||
        archetype === 'solar_beam' ||
        archetype === 'comet_x' ||
        archetype === 'hydra' ||
        archetype === 'ice_volley' ||
        archetype === 'frozen_orb' ||
        archetype === 'ice_impale' ||
        archetype === 'hail_stream' ||
        archetype === 'prism_wall' ||
        archetype === 'hoarfrost_crevasse' ||
        archetype === 'avalanche_comet' ||
        archetype === 'ball_lightning' ||
        archetype === 'spark_surge' ||
        archetype === 'prism_node' ||
        archetype === 'tri_beam' ||
        archetype === 'solaris_mirror' ||
        archetype === 'rail_refract' ||
        archetype === 'gauss_barrage' ||
        archetype === 'magnetar';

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
            decalKind = spiritId === 'mizu' ? 'frost' : 'crater';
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
          decalKind = spiritId === 'mizu' ? 'frost' : 'scorch';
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
      } else if (archetype === 'guillotine') {
        const local = (p * 1.5) % 1;
        if (local > 0.35 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 5.5;
          decalKind = 'ink';
          decalX = cssW * 0.7;
          decalY = cy;
          decalAlpha = 0.95;
          mobs.forEach((m, i) => triggerHit(m, heroX, heroY, 134 + i * 18, '#c084fc', 26));
        }
      } else if (archetype === 'yoyo') {
        const hitStep = p > 0.24 && p < 0.38 ? 1 : p > 0.68 && p < 0.85 ? 2 : -1;
        if (hitStep > 0 && lastTriggerStep !== hitStep) {
          lastTriggerStep = hitStep;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 46 + hitStep * 18 + i * 4, '#a5f3fc', hitStep === 2 ? -14 : 14));
        }
      } else if (archetype === 'caltrops') {
        // Hero dashes left->right dropping caltrop clusters while mobs step on them
        heroX = cssW * 0.2 + p * cssW * 0.6;
        heroRot = 0;
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          mobs.forEach((m, i) => {
            if (Math.abs(m.x - cx) < 110) triggerHit(m, m.x, m.y + 8, 32 + i * 5, '#f472b6', 8);
          });
        }
      } else if (archetype === 'curse' || archetype === 'detonate' || archetype === 'tether' || archetype === 'siphon') {
        const step = Math.floor(p * 3);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          if (archetype === 'detonate' && step === 2) {
            shake = 5;
            decalKind = 'scorch';
            decalX = cx;
            decalY = cy;
            decalAlpha = 0.9;
            mobs.forEach((m, i) => triggerHit(m, cx, cy, 118 + i * 14, '#e4503f', 24));
          } else {
            mobs.forEach((m, i) => {
              if (archetype === 'tether' || i % 2 === step % 2) {
                triggerHit(m, cx, cy, 48 + i * 8, col, 12);
              }
            });
          }
        }
      } else if (archetype === 'mimic') {
        const step = p < 0.5 ? 0 : 1;
        const local = (p * 2) % 1;
        if (local > 0.25 && lastTriggerStep !== step) {
          lastTriggerStep = step;
          shake = 3.2;
          mobs.forEach((m, i) => triggerHit(m, heroX + 44, heroY, 56 + i * 9, '#d946ef', 18));
        }
      } else if (archetype === 'smoke') {
        // Mobs crowd Kori -> Smoke Bomb pops at p=0.22, wiping bullets, blinding mobs & phase-cloaking Kori!
        if (p > 0.22 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 3.2;
          spawnSparks(cx, cy, '#94a3b8', 16);
          mobs.forEach((m) => {
            m.kbX = (m.x - cx) * 0.25;
            m.kbY = (m.y - cy) * 0.25;
          });
        }
        if (p > 0.25) {
          heroX = cx + ((p - 0.25) / 0.75) * 65;
          heroRot = 0;
        }
      } else if (archetype === 'ward') {
        // Incoming hostile crimson projectile hits Kori's orbiting emerald Substitute Shield -> BLOCKED!
        if (p > 0.44 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 4.2;
          spawnSparks(cx, cy, '#34d399', 18);
          mobs.forEach((m) => triggerHit(m, cx, cy, 0, '#34d399', 30));
        }
      } else if (archetype === 'exec_chop') {
        // Executioner's Guillotine: overhead crimson chop onto lead mob -> huge crit + fear shockwave!
        const tgt = mobs[0];
        if (p > 0.36 && lastTriggerStep !== 1 && tgt) {
          lastTriggerStep = 1;
          shake = 6;
          decalKind = 'crater';
          decalX = tgt.x;
          decalY = tgt.y;
          decalAlpha = 0.95;
          triggerHit(tgt, heroX, heroY, 248, '#ef4444', 28);
          mobs.slice(1).forEach((m) => {
            m.kbX = 28;
            m.kbY = (m.y - tgt.y) * 0.4;
          });
        }
      } else if (archetype === 'spiral_axes') {
        // Twin-Axe Maelstrom: spinning golden waraxes spiral outward & snap back slicing mobs twice!
        const step = p > 0.25 && p < 0.4 ? 1 : p > 0.68 && p < 0.85 ? 2 : -1;
        if (step > 0 && lastTriggerStep !== step) {
          lastTriggerStep = step;
          shake = 2.6;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 62 + step * 14 + i * 5, '#fde68a', 14));
        }
      } else if (archetype === 'rend_x') {
        // Bloodthirster's Rend: rapid X-slash + piercing crimson wave!
        const step = p < 0.5 ? 0 : 1;
        const local = (p * 2) % 1;
        if (local > 0.22 && lastTriggerStep !== step) {
          lastTriggerStep = step;
          shake = 3.2;
          mobs.forEach((m, i) => triggerHit(m, heroX, heroY, 58 + i * 9, '#e4503f', 18));
        }
      } else if (archetype === 'tectonic') {
        // Tectonic Slam + 1.0s concentric Aftershock eruption!
        if (p > 0.2 && p < 0.4 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 5;
          decalKind = 'crater';
          decalX = cx;
          decalY = cy;
          decalAlpha = 0.95;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 74 + i * 8, '#34d399', 22));
        } else if (p > 0.6 && lastTriggerStep !== 2) {
          lastTriggerStep = 2;
          shake = 6.5;
          decalKind = 'scorch';
          decalX = cx;
          decalY = cy;
          decalAlpha = 1;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 138 + i * 12, '#f97316', 28));
        }
      } else if (archetype === 'fissure') {
        // Sunder Fissure: jagged traveling line of stone spikes + shrapnel!
        const step = Math.floor(p * 4);
        if (step >= 1 && step <= 3 && lastTriggerStep !== step) {
          lastTriggerStep = step;
          shake = 3.5;
          decalKind = 'crater';
          decalX = heroX + step * 52;
          decalY = cy;
          decalAlpha = 0.85;
          mobs.forEach((m, i) => {
            if (Math.abs(m.x - (heroX + step * 52)) < 75) {
              triggerHit(m, heroX, cy, 68 + i * 9, '#d97706', 20);
            }
          });
        }
      } else if (archetype === 'leap') {
        // Cataclysmic Leap: Sylva leaps airborne from left -> crashes into mob pack on right into Molten Crater!
        const startX = cssW * 0.24;
        const landX = cssW * 0.66;
        if (p < 0.42) {
          const f = p / 0.42;
          heroX = startX + (landX - startX) * f;
          heroY = cy - Math.sin(f * Math.PI) * 52;
          heroScaleX = 0.92;
          heroScaleY = 1.12;
        } else {
          heroX = landX;
          if (lastTriggerStep !== 1) {
            lastTriggerStep = 1;
            shake = 6.5;
            decalKind = 'crater';
            decalX = landX;
            decalY = cy;
            decalAlpha = 1;
            mobs.forEach((m, i) => triggerHit(m, landX, cy, 118 + i * 14, '#f97316', 26));
          }
        }
      } else if (archetype === 'stride') {
        // Seismic Stride: Sylva stomps left -> right firing rhythmic seismic tremors at every step!
        heroX = cssW * 0.16 + p * cssW * 0.68;
        heroRot = 0;
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          shake = 3.0;
          decalKind = 'crater';
          decalX = heroX;
          decalY = cy;
          decalAlpha = 0.7;
          mobs.forEach((m, i) => {
            if (Math.hypot(m.x - heroX, m.y - cy) < 110) {
              triggerHit(m, heroX, cy, 48 + i * 7, '#a3e635', 22);
            }
          });
        }
      } else if (archetype === 'upheaval') {
        // Volcanic Upheaval: 0.5s magma warnings beneath every mob -> violent fiery pillars erupting upward!
        if (p > 0.52 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 5.5;
          mobs.forEach((m, i) => triggerHit(m, m.x, m.y + 8, 96 + i * 11, '#ef4444', 20));
        }
      } else if (archetype === 'haymaker') {
        // Haymaker Grit: incoming hit fills Grit -> Sylva throws colossal golden True-Damage cone punch + Stone Shield!
        if (p > 0.44 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 6.5;
          decalKind = 'scorch';
          decalX = heroX + 76;
          decalY = cy;
          decalAlpha = 0.95;
          mobs.forEach((m, i) => triggerHit(m, heroX, cy, 185 + i * 15, '#fde047', 34));
        }
      } else if (archetype === 'bulwark') {
        // Bulwark of Thorns: incoming strike shatters on armor -> obsidian spike burst + flying razor stone shards!
        if (p > 0.36 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 4.8;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 88 + i * 10, '#10b981', 28));
        }
      } else if (archetype === 'rampage') {
        // Unstoppable Juggernaut: Sylva grows 25% larger in fiery Rampage aura & bulldozes through mobs!
        heroX = cssW * 0.16 + p * cssW * 0.68;
        heroRot = 0;
        heroScaleX = 1.28;
        heroScaleY = 1.28;
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          shake = 4.2;
          mobs.forEach((m, i) => {
            if (Math.abs(m.x - heroX) < 62) {
              triggerHit(m, heroX - 18, cy, 92 + i * 8, '#f97316', 32);
            }
          });
        }
      } else if (archetype === 'bellow') {
        // Warlord's Bellow: massive sky-blue warcry pulls all mobs 25% closer -> immediate emerald axe cleave!
        const pull = p < 0.25 ? 0 : p < 0.55 ? (p - 0.25) / 0.3 : 1 - (p - 0.55) / 0.45;
        mobs.forEach((m) => {
          m.x = m.baseX + (cx - m.baseX) * (pull * 0.45) + m.kbX;
          m.y = m.baseY + (cy - m.baseY) * (pull * 0.45) + m.kbY;
        });
        if (p > 0.52 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 5.0;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 108 + i * 12, '#34d399', 26));
        }
      } else if (archetype === 'gatling') {
        // Clockwork Gatling rapid bolts + every 12th shot heavy rail-round!
        const step = Math.floor(p * 8);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          const isRail = step === 7;
          if (isRail) shake = 4.2;
          triggerHit(mobs[step % mobs.length], heroX + 46, cy, isRail ? 124 : 24 + (step % 3) * 4, isRail ? '#fde047' : '#fbbf24', isRail ? 24 : 10);
        }
      } else if (archetype === 'tesla_fence') {
        // Twin Tesla Pylons connected by high-voltage laser fence zapping crossing mobs!
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          mobs.forEach((m, i) => {
            if ((i + step) % 2 === 0) triggerHit(m, cx, cy, 52 + i * 9, '#a78bfa', 10);
          });
        }
      } else if (archetype === 'brazier') {
        // Rotating Hellfire Brazier sweeping dark-emerald fire cones!
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 44 + i * 6, '#34d399', 8));
        }
      } else if (archetype === 'gravity_turret') {
        // Gravity-Well Sentinel pulls mobs tightly inward -> frost nova shatter!
        const pull = p < 0.72 ? p / 0.72 : 1 - (p - 0.72) / 0.28;
        mobs.forEach((m) => {
          m.x = m.baseX + (cx - m.baseX) * (pull * 0.52) + m.kbX;
          m.y = m.baseY + (cy - m.baseY) * (pull * 0.52) + m.kbY;
        });
        if (p > 0.72 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 4.6;
          decalKind = 'frost';
          decalX = cx;
          decalY = cy;
          decalAlpha = 0.9;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 98 + i * 11, '#67e8f9', 26));
        }
      } else if (archetype === 'ember_mites') {
        // 3 Volatile Ember-Mites sprint across & self-detonate on impact!
        if (p > 0.58 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 4.8;
          decalKind = 'scorch';
          decalX = cssW * 0.7;
          decalY = cy;
          decalAlpha = 0.9;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.7, cy, 82 + i * 9, '#f97316', 24));
        }
      } else if (archetype === 'crystal_golem') {
        // Orbiting Soul-Crystal Golem fires 3 homing shards & vacuums XP!
        const step = Math.floor(p * 3);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          mobs.forEach((m, i) => {
            if (i < 3) triggerHit(m, cx, cy, 42 + i * 7, '#38bdf8', 10);
          });
        }
      } else if (archetype === 'shadow_mines') {
        // Homing shadow-mines spring & chain-detonate in crimson shrapnel!
        if (p > 0.52 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 5.4;
          decalKind = 'scorch';
          decalX = cssW * 0.68;
          decalY = cy;
          decalAlpha = 0.95;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.68, cy, 114 + i * 12, '#fb7185', 26));
        }
      } else if (archetype === 'starfall') {
        // 0.9s target-painter lock -> colossal vertical orbital rail beam!
        if (p > 0.48 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 6.5;
          decalKind = 'scorch';
          decalX = cssW * 0.7;
          decalY = cy;
          decalAlpha = 1;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.7, cy, 220 + i * 18, '#e879f9', 28));
        }
      } else if (archetype === 'recall') {
        // Turrets snap-teleport in tight formation around Noctis with shockwaves!
        if (p > 0.42 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 4.2;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 68 + i * 8, '#c4b5fd', 26));
        }
      } else if (archetype === 'conduit') {
        // Violet shadow-tether beams link Noctis to turrets & Golem frying mobs!
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          mobs.forEach((m, i) => {
            if (i % 2 === step % 2) triggerHit(m, cx, cy, 48 + i * 6, '#a855f7', 8);
          });
        }
      } else if (archetype === 'salvage') {
        // Expiring turret pops Shadow Gears -> fly to Noctis -> triggers Orbital Starfall!
        if (p > 0.66 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 5.2;
          mobs.forEach((m, i) => triggerHit(m, cx + 60, cy, 148 + i * 14, '#fde68a', 24));
        }
      } else if (archetype === 'magma_bounce') {
        // Rolling Magma Orb bouncing 3x growing larger per hop & splitting on final bounce!
        const hop = Math.min(2, Math.floor(p * 3));
        const local = (p * 3) % 1;
        if (local > 0.68 && lastTriggerStep !== hop) {
          lastTriggerStep = hop;
          shake = 3.2 + hop * 1.4;
          decalKind = 'scorch';
          decalX = heroX + 60 + hop * 52;
          decalY = cy;
          decalAlpha = 0.85;
          mobs.forEach((m, i) => triggerHit(m, decalX, cy, 56 + hop * 28 + i * 6, '#f97316', 18 + hop * 5));
        }
      } else if (archetype === 'living_bomb') {
        // Living Bomb ticks -> explodes spreading chain bombs to adjacent mobs!
        if (p > 0.5 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 5.5;
          decalKind = 'scorch';
          decalX = cx;
          decalY = cy;
          decalAlpha = 0.9;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 128 + i * 14, '#e4503f', 24));
        }
      } else if (archetype === 'dragon_breath') {
        // Sudden roaring 180° flame cone stunning & Combusting mobs!
        if (p > 0.3 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 5.0;
          mobs.forEach((m, i) => triggerHit(m, heroX, cy, 112 + i * 12, '#fb923c', 30));
        }
      } else if (archetype === 'fire_wisps') {
        // Orbiting painted Fire-Wisps break orbit & explode on mobs!
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          shake = 2.6;
          triggerHit(mobs[step % mobs.length], cx, cy, 74 + step * 9, '#fde047', 16);
        }
      } else if (archetype === 'meteor_drop') {
        // Solar rune -> colossal Cataclysmic Meteor crashing into boiling lava!
        if (p > 0.46 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 7.0;
          decalKind = 'crater';
          decalX = cssW * 0.7;
          decalY = cy;
          decalAlpha = 1;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.7, cy, 195 + i * 16, '#fbbf24', 28));
        }
      } else if (archetype === 'rolling_meteor') {
        // Burning meteors crash & roll across mobs leaving fiery trails!
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          shake = 4.0;
          mobs.forEach((m, i) => {
            if ((i + step) % 2 === 0) triggerHit(m, cx, cy, 76 + i * 9, '#f59e0b', 26);
          });
        }
      } else if (archetype === 'solar_beam') {
        // Tracking vertical sun-laser ticks -> collapses into blinding Solar Flare Supernova!
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          const isNova = step === 3;
          if (isNova) shake = 6.5;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.7, cy, isNova ? 198 + i * 14 : 42 + i * 6, '#fef08a', isNova ? 28 : 8));
        }
      } else if (archetype === 'comet_x') {
        // Intersecting blue-white X-comets streaking diagonally across the arena!
        if (p > 0.34 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 5.5;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.65, cy, 146 + i * 12, '#38bdf8', 24));
        }
      } else if (archetype === 'inferno_nova') {
        // Double expanding crimson Inferno Nova rings pushing all mobs back!
        const wave = p > 0.22 && p < 0.5 ? 1 : p > 0.5 && p < 0.78 ? 2 : -1;
        if (wave > 0 && lastTriggerStep !== wave) {
          lastTriggerStep = wave;
          shake = 4.2;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 66 + wave * 16 + i * 6, '#ef4444', 24));
        }
      } else if (archetype === 'flame_wall') {
        // Aurelia runs leaving roaring Flame Wall; fireball crossing turns Blue Fire & splits into 2!
        heroX = cssW * 0.18 + p * cssW * 0.34;
        heroRot = 0;
        if (p > 0.55 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 4.2;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 118 + i * 11, '#38bdf8', 20));
        }
      } else if (archetype === 'hydra') {
        // Painted 3-headed Cinder Hydra spitting firebolts & close flame beams!
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          triggerHit(mobs[step % mobs.length], heroX + 46, cy, 58 + step * 8, '#fb923c', 14);
        }
      } else if (archetype === 'phoenix') {
        // Solar Corona burns mobs -> Phoenix Rebirth Supernova + homing golden feathers!
        if (p > 0.52 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 6.5;
          heroScaleX = 1.24;
          heroScaleY = 1.24;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 184 + i * 16, '#fde68a', 30));
        }
      } else if (archetype === 'ice_volley') {
        // Rime-Shard Volley: 75° fan of jagged icicles bouncing & freezing mobs solid!
        if (p > 0.34 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 3.2;
          decalKind = 'frost';
          decalX = cssW * 0.68;
          decalY = cy;
          decalAlpha = 0.85;
          mobs.forEach((m, i) => triggerHit(m, heroX, cy, 62 + i * 9, '#bae6fd', 22));
        }
      } else if (archetype === 'frozen_orb') {
        // Frozen Orb drifts forward spraying 360° spirals before popping a freezing shatter nova!
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep && p < 0.78) {
          lastTriggerStep = step;
          triggerHit(mobs[step % mobs.length], cssW * 0.28 + p * cssW * 0.45, cy, 38 + step * 7, '#38bdf8', 10);
        } else if (p > 0.78 && lastTriggerStep !== 9) {
          lastTriggerStep = 9;
          shake = 5.2;
          decalKind = 'frost';
          decalX = cssW * 0.72;
          decalY = cy;
          decalAlpha = 0.95;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.72, cy, 128 + i * 14, '#67e8f9', 26));
        }
      } else if (archetype === 'ice_impale') {
        // Permafrost Impale: black-ice spikes erupt under frozen pack shattering into 12 radial splinters!
        if (p > 0.38 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 5.8;
          decalKind = 'frost';
          decalX = cssW * 0.7;
          decalY = cy;
          decalAlpha = 0.95;
          mobs.forEach((m, i) => triggerHit(m, m.x, m.y + 8, 164 + i * 15, '#2dd4bf', 24));
        }
      } else if (archetype === 'hail_stream') {
        // Hailstone Stream: rapid 12-shot micro-splinter gatling ricocheting between chilled mobs!
        const step = Math.floor(p * 10);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          triggerHit(mobs[step % mobs.length], heroX, cy, 22 + (step % 4) * 5, '#a5f3fc', 8);
        }
      } else if (archetype === 'frost_nova') {
        // Frost Nova: expanding Freeze ring -> 0.4s delayed Shatter ring exploding all frozen mobs!
        if (p > 0.22 && p < 0.52 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 3.8;
          decalKind = 'frost';
          decalX = cx;
          decalY = cy;
          decalAlpha = 0.9;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 56 + i * 7, '#67e8f9', 14));
        } else if (p > 0.56 && lastTriggerStep !== 2) {
          lastTriggerStep = 2;
          shake = 5.6;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 148 + i * 12, '#e0f2fe', 26));
        }
      } else if (archetype === 'blizzard_tempest') {
        // Blizzard Tempest: swirling hailstorm vortex pulling mobs inward & dropping shattering boulders!
        const pull = Math.sin(p * Math.PI) * 0.35;
        mobs.forEach((m) => {
          m.x = m.baseX + (cx - m.baseX) * pull + m.kbX;
          m.y = m.baseY + (cy - m.baseY) * pull + m.kbY;
        });
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          if (step === 2) shake = 4.5;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, step === 2 ? 124 : 36 + i * 6, '#93c5fd', 12));
        }
      } else if (archetype === 'prism_wall') {
        // Glacial Prism Wall: Glacial Lance crosses mirror barrier & splits 3x into cyan spears -> wall shatters!
        if (p > 0.48 && p < 0.8 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 4.0;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.46, cy, 112 + i * 11, '#e0f2fe', 22));
        } else if (p > 0.82 && lastTriggerStep !== 2) {
          lastTriggerStep = 2;
          shake = 5.0;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.46, cy, 88 + i * 9, '#67e8f9', 26));
        }
      } else if (archetype === 'hoarfrost_crevasse') {
        // Hoarfrost Crevasse: 3 diverging teal fissures crack -> erupt freezing & amplifying dmg +40%!
        if (p > 0.42 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 5.4;
          decalKind = 'frost';
          decalX = cssW * 0.68;
          decalY = cy;
          decalAlpha = 0.92;
          mobs.forEach((m, i) => triggerHit(m, heroX, cy, 142 + i * 13, '#5eead4', 22));
        }
      } else if (archetype === 'winters_embrace') {
        // Winter's Embrace: permanent pale-cyan freezing aura ticks & freezes surrounding mobs!
        const step = Math.floor(p * 3);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 34 + step * 14 + i * 4, '#67e8f9', 8));
        }
      } else if (archetype === 'cryo_orbitals') {
        // Cryo-Crystal Orbitals: rotating hexagonal ice prisms fire synchronized refracted shatter beams!
        if (p > 0.5 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 4.2;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 116 + i * 11, '#67e8f9', 18));
        }
      } else if (archetype === 'zero_stasis') {
        // Absolute Zero Stasis: incoming burst triggers crystal tomb -> screen-wide freeze & triple shatter wave!
        if (p > 0.48 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 6.4;
          decalKind = 'frost';
          decalX = cx;
          decalY = cy;
          decalAlpha = 0.95;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 196 + i * 16, '#e0f2fe', 30));
        }
      } else if (archetype === 'avalanche_comet') {
        // Avalanche Resonance: frozen shatter triggers colossal cyan Glacial Comet + 16 radial Ice Splinters!
        if (p > 0.48 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 6.8;
          decalKind = 'frost';
          decalX = cssW * 0.7;
          decalY = cy;
          decalAlpha = 1;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.7, cy, 232 + i * 18, '#38bdf8', 30));
        }
      } else if (archetype === 'ball_lightning') {
        // Ball Lightning Singularity: drifting plasma orb pulling mobs inward, zapping & bursting into 8 sparks!
        const ox = heroX + 26 + p * cssW * 0.5;
        mobs.forEach((m) => {
          const dx = ox - m.x;
          const dy = cy - m.y;
          m.x = m.baseX + dx * 0.14 + m.kbX;
          m.y = m.baseY + dy * 0.14 + m.kbY;
        });
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep && p < 0.8) {
          lastTriggerStep = step;
          triggerHit(mobs[step % mobs.length], ox, cy, 46 + step * 7, '#7dd3fc', 10);
        } else if (p > 0.8 && lastTriggerStep !== 9) {
          lastTriggerStep = 9;
          shake = 4.6;
          mobs.forEach((m, i) => triggerHit(m, ox, cy, 118 + i * 11, '#38bdf8', 24));
        }
      } else if (archetype === 'storm_cloud') {
        // Thunderhead Storm-Cloud: dark supercell overhead raining vertical lightning bolts!
        const step = Math.floor(p * 5);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          shake = 3.2;
          const tgt = mobs[step % mobs.length];
          triggerHit(tgt, tgt.x, tgt.y - 40, 84 + step * 9, '#a78bfa', 14);
        }
      } else if (archetype === 'spark_surge') {
        // Spark Surge: erratic ground sparks crossing Laser Prism & duplicating into supercharged golden sparks!
        if (p > 0.5 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 3.2;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.46, cy, 74 + i * 9, '#fde047', 16));
        }
      } else if (archetype === 'prism_node') {
        // Refraction Prism Nodes linked by glowing cyan laser tripwire + splitting railgun 3x!
        if (p > 0.45 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 4.8;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.46, cy, 136 + i * 14, '#67e8f9', 24));
        }
      } else if (archetype === 'orbital_lenses') {
        // Orbital Laser-Lens Array: 4 rotating triangular lenses sweeping 60° beams & interlocking laser star!
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 64 + i * 8, '#2dd4bf', 12));
        }
      } else if (archetype === 'tri_beam') {
        // Tri-Beam Convergence: twin flank lasers intersect at focal point -> 300% crit & shock blast!
        if (p > 0.36 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 5.8;
          decalKind = 'scorch';
          decalX = cssW * 0.66;
          decalY = cy;
          decalAlpha = 0.95;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.66, cy, 224 + i * 16, '#e879f9', 26));
        }
      } else if (archetype === 'solaris_mirror') {
        // Solaris Orbital Mirror: vertical golden hyper-laser + 4 sweeping ground beams + prismatic nova!
        const step = Math.floor(p * 4);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          if (step === 3) shake = 5.4;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.7, cy, step === 3 ? 176 : 58 + i * 7, '#fde047', 16));
        }
      } else if (archetype === 'rail_refract') {
        // Hyper-Velocity Railgun: 0.35s targeting sightline -> supersonic blast refracting 3x through Prism Node!
        if (p > 0.38 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 6.6;
          mobs.forEach((m, i) => triggerHit(m, cssW * 0.46, cy, 248 + i * 18, '#38bdf8', 30));
        }
      } else if (archetype === 'gauss_barrage') {
        // Gauss Coil-Barrage: magnetized tungsten needles ricochet homing off Laser Prism + explosive rounds!
        const step = Math.floor(p * 6);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          const isExp = step % 3 === 2;
          if (isExp) shake = 3.4;
          triggerHit(mobs[step % mobs.length], cssW * 0.46, cy, isExp ? 112 : 42 + step * 5, isExp ? '#fde047' : '#60a5fa', isExp ? 22 : 10);
        }
      } else if (archetype === 'magnetar') {
        // Magnetar Lance: violet harpoon yanks entire pack into tight ball -> guaranteed-crit mega-railgun!
        const pull = p < 0.56 ? p / 0.56 : 1 - (p - 0.56) / 0.44;
        const pxT = cssW * 0.7;
        mobs.forEach((m) => {
          m.x = m.baseX + (pxT - m.baseX) * (pull * 0.75) + m.kbX;
          m.y = m.baseY + (cy - m.baseY) * (pull * 0.75) + m.kbY;
        });
        if (p > 0.56 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 7.0;
          mobs.forEach((m, i) => triggerHit(m, heroX, cy, 265 + i * 16, '#c084fc', 32));
        }
      } else if (archetype === 'faraday') {
        // Faraday Cage Shield: absorbs/reflects bullet as chain lightning + 360° stunning EMP shockwave!
        if (p > 0.44 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 5.2;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 108 + i * 11, '#22d3ee', 28));
        }
      } else if (archetype === 'arc_blink') {
        // Arc-Blink Surge: Volt blinks left -> right invulnerably dropping a Prism Node & high-voltage fence!
        heroX = p < 0.36 ? cssW * 0.24 : cssW * 0.78;
        heroRot = 0;
        if (p > 0.36 && lastTriggerStep !== 1) {
          lastTriggerStep = 1;
          shake = 4.5;
          mobs.forEach((m, i) => triggerHit(m, cx, cy, 122 + i * 12, '#a78bfa', 22));
        }
      } else if (archetype === 'overclock') {
        // Overclock Capacitor: blazing golden Overdrive halo emits rapid auto-targeting chain lightning!
        heroScaleX = 1.12;
        heroScaleY = 1.12;
        const step = Math.floor(p * 6);
        if (step !== lastTriggerStep) {
          lastTriggerStep = step;
          triggerHit(mobs[step % mobs.length], cx, cy, 94 + step * 8, '#fde047', 16);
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
        const trapKind: SummonKind = spiritId === 'volt' ? 'arcMine' : 'sigil';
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
      drawPaintedSprite(
        ctx,
        heroImg,
        heroX,
        heroY,
        heroRot,
        56,
        heroScaleX,
        heroScaleY,
        archetype === 'smoke' && p > 0.22 ? 0.45 : 1,
      );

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
          const mx = heroX + 44 + (tx - heroX - 44) * f;
          const my = heroY + (ty - heroY) * f - Math.sin(f * Math.PI) * 68;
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
      } else if (archetype === 'guillotine') {
        // Giant vertical crescent shadow wave slicing straight across all mobs!
        const local = (p * 1.5) % 1;
        const wx = heroX + 20 + local * (cssW * 0.78);
        ctx.save();
        ctx.translate(wx, cy);
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-28, 0, 56, -0.95, 0.95);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(-24, 0, 54, -0.82, 0.82);
        ctx.stroke();
        ctx.restore();
      } else if (archetype === 'yoyo') {
        // 10 radial kunai fly out, pause briefly, then snap directly back into Kori!
        const dist = p < 0.36 ? (p / 0.36) * 86 : p < 0.56 ? 86 : 86 * (1 - (p - 0.56) / 0.44);
        for (let k = 0; k < 10; k++) {
          const a = (Math.PI * 2 * k) / 10 + 0.25;
          const kx = cx + Math.cos(a) * dist;
          const ky = cy + Math.sin(a) * dist * 0.72;
          ctx.save();
          ctx.translate(kx, ky);
          ctx.rotate(totalTime * 16 + k);
          ctx.strokeStyle = '#a5f3fc';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 7, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-9, -1.5, 18, 3);
          ctx.restore();
        }
      } else if (archetype === 'caltrops') {
        // Three spiked shadow caltrop hazard zones laid across the floor!
        for (let z = 0; z < 3; z++) {
          const zx = cssW * (0.28 + z * 0.22);
          ctx.strokeStyle = 'rgba(244, 114, 182, 0.65)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(zx, cy + 6, 30, 0, Math.PI * 2);
          ctx.stroke();
          for (let s = 0; s < 6; s++) {
            const sa = (Math.PI * 2 * s) / 6 + z;
            const sx2 = zx + Math.cos(sa) * 16;
            const sy2 = cy + 6 + Math.sin(sa) * 13;
            ctx.fillStyle = '#f472b6';
            ctx.beginPath();
            ctx.moveTo(sx2, sy2 - 5);
            ctx.lineTo(sx2 + 4, sy2 + 3);
            ctx.lineTo(sx2 - 4, sy2 + 3);
            ctx.closePath();
            ctx.fill();
          }
        }
      } else if (archetype === 'curse' || archetype === 'detonate') {
        // Dark violet curse beams branding crisp crimson Shadow Marks above every mob + chain blast!
        mobs.forEach((m) => {
          if (archetype === 'curse') {
            ctx.strokeStyle = 'rgba(168, 85, 247, 0.75)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
          // Glowing Shadow Mark icon hovering over mob
          const my = m.y - 24;
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.moveTo(m.x, my - 7);
          ctx.lineTo(m.x + 6, my);
          ctx.lineTo(m.x, my + 7);
          ctx.lineTo(m.x - 6, my);
          ctx.closePath();
          ctx.fill();
        });
        if (archetype === 'detonate' && p > 0.64) {
          const b = (p - 0.64) / 0.36;
          mobs.forEach((m) => {
            ctx.strokeStyle = '#e4503f';
            ctx.lineWidth = 4.5 * (1 - b);
            ctx.beginPath();
            ctx.arc(m.x, m.y, 12 + b * 44, 0, Math.PI * 2);
            ctx.stroke();
            drawStarburst(ctx, m.x, m.y, 26 * (1 - b), '#f472b6', 1 - b, b * 3);
          });
        }
      } else if (archetype === 'mimic') {
        // Real translucent Shadow Mimic Kori clone mirroring crescent slashes right alongside Kori!
        const cloneX = heroX + 46;
        const cloneY = heroY - 22;
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        drawPaintedSprite(ctx, heroImg, cloneX, cloneY, 0, 52, 1, 1, 0.58);
        ctx.restore();
        const local = (p * 2) % 1;
        if (local > 0.16 && local < 0.56) {
          const alpha = 1 - (local - 0.16) / 0.4;
          for (const [ox, oy, cHex] of [
            [heroX + 8, heroY, '#38bdf8'],
            [cloneX + 8, cloneY, '#d946ef'],
          ] as const) {
            ctx.save();
            ctx.translate(ox, oy);
            ctx.strokeStyle = cHex;
            ctx.lineWidth = 10 * alpha;
            ctx.beginPath();
            ctx.arc(0, 0, 56, -0.95, 0.95);
            ctx.stroke();
            ctx.restore();
          }
        }
      } else if (archetype === 'tether') {
        // Chain of Shadows: pulsing violet energy web linking all Marked mobs!
        for (let i = 0; i < mobs.length; i++) {
          const a = mobs[i];
          const b = mobs[(i + 1) % mobs.length];
          ctx.strokeStyle = '#818cf8';
          ctx.lineWidth = 5;
          ctx.globalAlpha = 0.42;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 2.2;
          ctx.globalAlpha = 0.95;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else if (archetype === 'siphon') {
        // Soul Siphon Brand: glowing violet Shadow Shards pop from marked mobs & fly into Kori!
        const f = (p * 2) % 1;
        mobs.slice(0, 3).forEach((m, idx) => {
          const sx2 = m.x + (heroX - m.x) * f;
          const sy2 = m.y + (heroY - m.y) * f - Math.sin(f * Math.PI) * (16 + idx * 6);
          drawStarburst(ctx, sx2, sy2, 9, '#e879f9', 0.95, totalTime * 8 + idx);
        });
      } else if (archetype === 'smoke') {
        // Billowing dark-indigo Smoke Bomb Veil blinding mobs & wiping incoming crimson orbs!
        if (p > 0.2) {
          const fade = p < 0.85 ? 1 : (1 - p) / 0.15;
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          for (let s = 0; s < 8; s++) {
            const a = (Math.PI * 2 * s) / 8 + totalTime * 0.4;
            const px2 = cx + Math.cos(a) * (24 + (s % 3) * 14);
            const py2 = cy + Math.sin(a) * (18 + (s % 2) * 12);
            ctx.fillStyle = s % 2 === 0 ? `rgba(30, 41, 59, ${0.58 * fade})` : `rgba(71, 85, 105, ${0.46 * fade})`;
            ctx.beginPath();
            ctx.arc(px2, py2, 26 + Math.sin(totalTime * 3 + s) * 4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          ctx.strokeStyle = `rgba(203, 213, 225, ${0.7 * fade})`;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(cx, cy, 56 + (p - 0.2) * 24, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (archetype === 'ward') {
        // Orbiting Emerald Phantom Substitution Shields blocking an incoming red bullet with a shockwave!
        const charges = p < 0.44 ? 3 : 2;
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < charges; k++) {
          const a = totalTime * 3.5 + (Math.PI * 2 * k) / charges;
          const sx2 = cx + Math.cos(a) * 34;
          const sy2 = cy + Math.sin(a) * 34;
          drawStarburst(ctx, sx2, sy2, 10, '#34d399', 1, a);
        }
        if (p < 0.44) {
          // Incoming crimson hostile orb racing toward Kori
          const f = p / 0.44;
          const ox = cssW * 0.85 - (cssW * 0.85 - (cx + 28)) * f;
          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.arc(ox, cy, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ox, cy, 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Dramatic emerald Substitution Block shockwave + "BLOCKED!" text!
          const b = (p - 0.44) / 0.56;
          ctx.strokeStyle = `rgba(52, 211, 153, ${1 - b})`;
          ctx.lineWidth = 5 * (1 - b);
          ctx.beginPath();
          ctx.arc(cx, cy, 24 + b * 68, 0, Math.PI * 2);
          ctx.stroke();
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = Math.max(0, 1 - b * 1.15);
          ctx.font = "900 12px 'JetBrains Mono', monospace";
          ctx.textAlign = 'center';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#141019';
          ctx.strokeText('BLOCKED!', cx, cy - 30 - b * 18);
          ctx.fillStyle = '#a7f3d0';
          ctx.fillText('BLOCKED!', cx, cy - 30 - b * 18);
          ctx.restore();
        }
      } else if (archetype === 'exec_chop') {
        // Executioner's Guillotine vertical crimson axe drop + blood-fear shockwave!
        const tgt = mobs[0];
        if (tgt) {
          if (p < 0.36) {
            const f = p / 0.36;
            const ay = tgt.y - 68 + f * 64;
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(tgt.x, ay - 26);
            ctx.lineTo(tgt.x, ay + 12);
            ctx.stroke();
            drawStarburst(ctx, tgt.x, ay + 10, 14, '#fca5a5', 0.9, totalTime * 8);
          } else {
            const b = (p - 0.36) / 0.64;
            ctx.strokeStyle = `rgba(239, 68, 68, ${1 - b})`;
            ctx.lineWidth = 6 * (1 - b);
            ctx.beginPath();
            ctx.arc(tgt.x, tgt.y, 16 + b * 74, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = `rgba(192, 132, 252, ${0.85 * (1 - b)})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(tgt.x, tgt.y, 26 + b * 86, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      } else if (archetype === 'spiral_axes') {
        // 4 Spiraling golden spectral waraxes expanding outward & snapping back!
        const rad = Math.sin(p * Math.PI) * 86;
        for (let k = 0; k < 4; k++) {
          const a = p * Math.PI * 5 + (Math.PI * 2 * k) / 4;
          const ax = cx + Math.cos(a) * rad;
          const ay = cy + Math.sin(a) * rad * 0.68;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(totalTime * 16 + k);
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, 11, -1.1, 1.1);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, 11, Math.PI - 1.1, Math.PI + 1.1);
          ctx.stroke();
          ctx.restore();
        }
      } else if (archetype === 'rend_x') {
        // Crimson X-pattern slash + flying crimson energy crescent wave!
        const local = (p * 2) % 1;
        const sx2 = heroX + 46;
        if (local > 0.16 && local < 0.62) {
          const a = 1 - (local - 0.16) / 0.46;
          ctx.strokeStyle = `rgba(228, 80, 63, ${a})`;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(sx2 - 26, cy - 26);
          ctx.lineTo(sx2 + 26, cy + 26);
          ctx.moveTo(sx2 + 26, cy - 26);
          ctx.lineTo(sx2 - 26, cy + 26);
          ctx.stroke();
        }
        if (local > 0.22) {
          const f = (local - 0.22) / 0.78;
          const wx = heroX + 26 + f * (cssW * 0.64);
          ctx.strokeStyle = `rgba(248, 113, 113, ${1 - f})`;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(wx, cy, 24, -0.9, 0.9);
          ctx.stroke();
        }
      } else if (archetype === 'tectonic') {
        // Initial emerald seismic slam -> 1s later concentric golden-orange Aftershock rings!
        if (p > 0.2 && p < 0.65) {
          const f = (p - 0.2) / 0.45;
          ctx.strokeStyle = `rgba(52, 211, 153, ${1 - f})`;
          ctx.lineWidth = 6 * (1 - f);
          ctx.beginPath();
          ctx.arc(cx, cy, 18 + f * 68, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (p > 0.58) {
          const f = (p - 0.58) / 0.42;
          for (let r = 0; r < 2; r++) {
            const rf = Math.max(0, f - r * 0.18);
            ctx.strokeStyle = r === 0 ? `rgba(245, 158, 11, ${1 - rf})` : `rgba(249, 115, 22, ${1 - rf})`;
            ctx.lineWidth = 7 * (1 - rf);
            ctx.beginPath();
            ctx.arc(cx, cy, 24 + rf * 96, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      } else if (archetype === 'fissure') {
        // Jagged erupting stone spikes tearing right + jagged rock wall spires!
        const reach = Math.min(3, Math.floor(p * 4));
        for (let s = 1; s <= reach; s++) {
          const fx = heroX + s * 52;
          ctx.fillStyle = '#44403c';
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(fx, cy - 22);
          ctx.lineTo(fx + 14, cy + 10);
          ctx.lineTo(fx - 14, cy + 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          drawStarburst(ctx, fx, cy - 8, 10, '#fbbf24', 0.85, s);
        }
      } else if (archetype === 'leap') {
        // Airborne landing marker -> glowing bubbling Molten Crater!
        const landX = cssW * 0.66;
        if (p < 0.42) {
          ctx.strokeStyle = 'rgba(249, 115, 22, 0.75)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(landX, cy + 10, 42, 20, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const f = (p - 0.42) / 0.58;
          ctx.fillStyle = `rgba(249, 115, 22, ${0.32 * (1 - f * 0.5)})`;
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(landX, cy + 6, 54, 28, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = `rgba(254, 240, 138, ${1 - f})`;
          ctx.lineWidth = 5 * (1 - f);
          ctx.beginPath();
          ctx.arc(landX, cy, 20 + f * 78, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (archetype === 'stride') {
        // Walking tremor rings & stone shards behind Sylva's footsteps!
        const stepFrac = (p * 4) % 1;
        ctx.strokeStyle = `rgba(163, 230, 53, ${1 - stepFrac})`;
        ctx.lineWidth = 4 * (1 - stepFrac);
        ctx.beginPath();
        ctx.arc(heroX, cy + 8, 14 + stepFrac * 54, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 4; k++) {
          const a = (Math.PI * 2 * k) / 4 + totalTime;
          const rx = heroX + Math.cos(a) * (12 + stepFrac * 44);
          const ry = cy + Math.sin(a) * (10 + stepFrac * 32);
          ctx.fillStyle = '#bef264';
          ctx.fillRect(rx - 3, ry - 3, 6, 6);
        }
      } else if (archetype === 'upheaval') {
        // 0.5s warning circles beneath mobs -> erupting magma pillars!
        mobs.forEach((m) => {
          if (p < 0.52) {
            const f = p / 0.52;
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(m.x, m.y + 6, 22, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(m.x, m.y + 6, 4 + f * 18, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            const f = (p - 0.52) / 0.48;
            ctx.fillStyle = `rgba(239, 68, 68, ${0.72 * (1 - f)})`;
            ctx.fillRect(m.x - 10, m.y - 54 * (1 - f * 0.4), 20, 62);
            drawStarburst(ctx, m.x, m.y - 12, 16 * (1 - f * 0.5), '#fde047', 1 - f, totalTime * 6);
          }
        });
      } else if (archetype === 'haymaker') {
        // Incoming hit charges golden Grit -> True-Damage golden shockwave cone punch + Stone Shield!
        if (p < 0.44) {
          const f = p / 0.44;
          const ox = cssW * 0.72 - (cssW * 0.72 - (heroX + 20)) * f;
          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.arc(ox, cy, 7, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const b = (p - 0.44) / 0.56;
          ctx.fillStyle = `rgba(253, 224, 71, ${0.42 * (1 - b)})`;
          ctx.beginPath();
          ctx.moveTo(heroX, cy);
          ctx.arc(heroX, cy, 35 + b * 165, -0.45, 0.45);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = `rgba(254, 240, 138, ${1 - b})`;
          ctx.lineWidth = 5;
          ctx.stroke();
          // Golden hexagonal Stone Shield around Sylva!
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI * 2 * k) / 6;
            const hx = heroX + Math.cos(a) * 28;
            const hy = cy + Math.sin(a) * 28;
            if (k === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
          }
          ctx.closePath();
          ctx.stroke();
        }
      } else if (archetype === 'bulwark') {
        // Obsidian thorn eruption + 8 razor stone shards flying outward!
        if (p < 0.36) {
          const f = p / 0.36;
          const ox = cssW * 0.82 - (cssW * 0.82 - (cx + 22)) * f;
          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.arc(ox, cy, 6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const b = (p - 0.36) / 0.64;
          ctx.strokeStyle = `rgba(16, 185, 129, ${1 - b})`;
          ctx.lineWidth = 5 * (1 - b);
          ctx.beginPath();
          ctx.arc(cx, cy, 18 + b * 74, 0, Math.PI * 2);
          ctx.stroke();
          for (let k = 0; k < 8; k++) {
            const a = (Math.PI * 2 * k) / 8;
            const sx2 = cx + Math.cos(a) * (18 + b * 95);
            const sy2 = cy + Math.sin(a) * (18 + b * 72);
            drawStarburst(ctx, sx2, sy2, 7, '#6ee7b7', 1 - b, a);
          }
        }
      } else if (archetype === 'rampage') {
        // Fiery orange bulldozer Rampage aura blazing around giant Sylva!
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(heroX, cy, 34 + Math.sin(totalTime * 18) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(heroX, cy, 26, 0, Math.PI * 2);
        ctx.stroke();
      } else if (archetype === 'bellow') {
        // Sky-blue warcry shockwave pulling mobs inward -> emerald greataxe cleave!
        if (p < 0.52) {
          const f = p / 0.52;
          ctx.strokeStyle = `rgba(56, 189, 248, ${1 - f * 0.6})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(cx, cy, 95 - f * 62, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const b = (p - 0.52) / 0.48;
          ctx.strokeStyle = `rgba(52, 211, 153, ${1 - b})`;
          ctx.lineWidth = 9 * (1 - b);
          ctx.beginPath();
          ctx.arc(cx, cy, 62, -1.3, 1.3);
          ctx.stroke();
        }
      } else if (archetype === 'gatling') {
        // Painted Clockwork Gatling turret spraying rapid bolts + bright yellow rail-round!
        const tx = heroX + 44;
        drawSummon('gatling', tx, cy, 0, 0.92);
        if (p > 0.84) {
          const b = (p - 0.84) / 0.16;
          ctx.strokeStyle = `rgba(253, 224, 71, ${1 - b * 0.5})`;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(tx + 14, cy);
          ctx.lineTo(cssW * 0.9, cy);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        } else {
          for (let k = 0; k < 4; k++) {
            const f = (p * 4 + k * 0.25) % 1;
            const bx = tx + 14 + f * (cssW * 0.62);
            const by = cy + ((k % 3) - 1) * 9;
            ctx.strokeStyle = k === 3 ? '#fef08a' : '#fbbf24';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(bx - 12, by);
            ctx.lineTo(bx + 6, by);
            ctx.stroke();
          }
        }
      } else if (archetype === 'tesla_fence') {
        // Twin Painted Tesla Pylons connected by crackling high-voltage violet laser fence!
        const p1x = cx - 64;
        const p2x = cx + 64;
        drawSummon('tesla', p1x, cy - 26, 0, 0.88);
        drawSummon('tesla', p2x, cy + 26, 0, 0.88);
        drawJaggedLightning(ctx, p1x, cy - 26, p2x, cy + 26, '#a78bfa', 1, 3);
        mobs.slice(0, 2).forEach((m) => {
          drawJaggedLightning(ctx, p1x, cy - 26, m.x, m.y, '#e879f9', 0.85, 2);
        });
      } else if (archetype === 'brazier') {
        // Rotating Painted Hellfire Brazier with dual 180° dark-emerald flame cones!
        const rot = totalTime * 2.2;
        for (const a of [rot, rot + Math.PI]) {
          ctx.fillStyle = 'rgba(16, 185, 129, 0.34)';
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, 88, a - 0.45, a + 0.45);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        drawSummon('brazier', cx, cy, rot, 0.92);
      } else if (archetype === 'gravity_turret') {
        // Painted Gravity-Well Sentinel pulsing dark gravity -> cyan freezing nova!
        ctx.strokeStyle = p > 0.72 ? '#67e8f9' : '#818cf8';
        ctx.lineWidth = p > 0.72 ? 5 : 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, p > 0.72 ? 26 + ((p - 0.72) / 0.28) * 78 : 74 - (p % 0.36) * 110, 0, Math.PI * 2);
        ctx.stroke();
        drawSummon('gravityTurret', cx, cy, totalTime * 2.5, 0.95);
      } else if (archetype === 'ember_mites') {
        // 3 Painted Volatile Ember-Mites sprinting right & exploding into fire/tar!
        if (p < 0.58) {
          const f = p / 0.58;
          for (let k = 0; k < 3; k++) {
            const mx = heroX + 18 + f * (cssW * 0.48);
            const my = cy + (k - 1) * 24 + Math.sin(totalTime * 16 + k) * 4;
            drawSummon('emberMite', mx, my, 0, 0.74);
          }
        } else {
          const b = (p - 0.58) / 0.42;
          ctx.fillStyle = `rgba(249, 115, 22, ${0.42 * (1 - b * 0.6)})`;
          ctx.beginPath();
          ctx.arc(cssW * 0.7, cy, 24 + b * 48, 0, Math.PI * 2);
          ctx.fill();
          drawStarburst(ctx, cssW * 0.7, cy, 28 * (1 - b * 0.5), '#fef08a', 1 - b, totalTime * 6);
        }
      } else if (archetype === 'crystal_golem') {
        // Orbiting Painted Soul-Crystal Golem vacuuming cyan XP gems & firing 3 homing shards!
        const a = totalTime * 2.2;
        const gx = cx + Math.cos(a) * 52;
        const gy = cy + Math.sin(a) * 34;
        drawSummon('crystalGolem', gx, gy, 0, 0.86);
        mobs.slice(0, 3).forEach((m, k) => {
          const f = (p * 3 + k * 0.2) % 1;
          const sx2 = gx + (m.x - gx) * f;
          const sy2 = gy + (m.y - gy) * f;
          drawStarburst(ctx, sx2, sy2, 7, '#38bdf8', 0.95, totalTime * 8);
        });
      } else if (archetype === 'shadow_mines') {
        // Painted Mine-Layer trailing Noctis + 4 homing Shadow-Mines chain-detonating!
        drawSummon('mineLayer', heroX - 24, cy + 16, 0, 0.8);
        if (p < 0.52) {
          const hop = Math.max(0, (p - 0.22) / 0.3);
          for (let k = 0; k < 4; k++) {
            const mx = cssW * 0.54 + (k % 2) * 28 + hop * 22;
            const my = cy + (k < 2 ? -22 : 22) * (1 - hop * 0.35);
            drawSummon('shadowMine', mx, my, totalTime, 0.72);
          }
        } else {
          const b = (p - 0.52) / 0.48;
          ctx.strokeStyle = `rgba(251, 113, 133, ${1 - b})`;
          ctx.lineWidth = 6 * (1 - b);
          ctx.beginPath();
          ctx.arc(cssW * 0.68, cy, 18 + b * 66, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (archetype === 'starfall') {
        // Target-Painter beacon crosshairs -> colossal vertical dark-violet Orbital Rail Beam!
        const tx = cssW * 0.7;
        if (p < 0.48) {
          const f = p / 0.48;
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(tx, cy, 34, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(tx, cy, Math.max(6, 34 * (1 - f * 0.78)), 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const b = (p - 0.48) / 0.52;
          ctx.fillStyle = `rgba(232, 121, 249, ${0.46 * (1 - b * 0.4)})`;
          ctx.fillRect(tx - 18, 0, 36, cy + 16);
          ctx.fillStyle = `rgba(255, 255, 255, ${0.95 * (1 - b * 0.5)})`;
          ctx.fillRect(tx - 6, 0, 12, cy + 16);
          ctx.strokeStyle = `rgba(192, 132, 252, ${1 - b})`;
          ctx.lineWidth = 5 * (1 - b);
          ctx.beginPath();
          ctx.arc(tx, cy, 20 + b * 68, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (archetype === 'recall') {
        // Turrets snap-teleport from edges into a tight glowing ring around Noctis!
        const snapped = p > 0.42;
        const kinds: SummonKind[] = ['ballista', 'mortar', 'tesla'];
        kinds.forEach((k, idx) => {
          const a = (Math.PI * 2 * idx) / 3 + 0.4;
          const dist = snapped ? 42 : 95;
          const tx = cx + Math.cos(a) * dist;
          const ty = cy + Math.sin(a) * dist * 0.72;
          drawSummon(k, tx, ty, a, 0.8);
          if (snapped) {
            const b = (p - 0.42) / 0.58;
            ctx.strokeStyle = `rgba(196, 181, 253, ${1 - b})`;
            ctx.lineWidth = 3 * (1 - b);
            ctx.beginPath();
            ctx.arc(tx, ty, 14 + b * 36, 0, Math.PI * 2);
            ctx.stroke();
          }
        });
      } else if (archetype === 'conduit') {
        // Glowing violet Arcane Conduit tethers connecting Noctis to Ballista + Golem + Overshield!
        const pts = [
          { x: cx - 72, y: cy - 26, k: 'ballista' as SummonKind },
          { x: cx + 74, y: cy + 20, k: 'golem' as SummonKind },
        ];
        pts.forEach((pt) => {
          ctx.strokeStyle = 'rgba(147, 51, 234, 0.45)';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(pt.x, pt.y);
          ctx.stroke();
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          drawSummon(pt.k, pt.x, pt.y, 0, 0.85);
        });
        ctx.strokeStyle = '#d8b4fe';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 28, 0, Math.PI * 2);
        ctx.stroke();
      } else if (archetype === 'salvage') {
        // Shadow Gears fly into Noctis -> 10th gear triggers golden-violet Orbital Starfall!
        const gx = cx - 54;
        if (p < 0.66) {
          const f = p / 0.66;
          for (let k = 0; k < 3; k++) {
            const px2 = gx + (cx - gx) * f;
            const py2 = cy + (k - 1) * 18 * (1 - f);
            ctx.fillStyle = '#3b0764';
            ctx.strokeStyle = '#fde68a';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(px2, py2, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else {
          const b = (p - 0.66) / 0.34;
          const sx2 = cx + 62;
          ctx.fillStyle = `rgba(232, 121, 249, ${0.5 * (1 - b * 0.4)})`;
          ctx.fillRect(sx2 - 14, 0, 28, cy + 14);
          ctx.fillStyle = `rgba(255, 255, 255, ${0.95 * (1 - b * 0.4)})`;
          ctx.fillRect(sx2 - 5, 0, 10, cy + 14);
        }
      } else if (archetype === 'magma_bounce') {
        // Bouncing Rolling Magma Orb growing larger on each bounce + 3-way split!
        const hop = Math.min(2, Math.floor(p * 3));
        const local = (p * 3) % 1;
        const bx = heroX + 35 + (hop + local) * 56;
        const by = cy - Math.sin(local * Math.PI) * 34;
        drawStarburst(ctx, bx, by, 14 + hop * 4, '#f97316', 1, totalTime * 8);
        if (local > 0.65) {
          const b = (local - 0.65) / 0.35;
          ctx.strokeStyle = `rgba(249, 115, 22, ${1 - b})`;
          ctx.lineWidth = 5 * (1 - b);
          ctx.beginPath();
          ctx.arc(bx, cy, 16 + (hop + 1) * 20 * b, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (archetype === 'living_bomb') {
        // Pulsing crimson curse circles -> explosive chain spread!
        mobs.forEach((m, idx) => {
          if (p < 0.5) {
            if (idx < 2) {
              ctx.strokeStyle = '#e4503f';
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.arc(m.x, m.y, 18 + Math.sin(totalTime * 16) * 3, 0, Math.PI * 2);
              ctx.stroke();
            }
          } else {
            const b = (p - 0.5) / 0.5;
            ctx.strokeStyle = `rgba(228, 80, 63, ${1 - b})`;
            ctx.lineWidth = 5 * (1 - b);
            ctx.beginPath();
            ctx.arc(m.x, m.y, 16 + b * 44, 0, Math.PI * 2);
            ctx.stroke();
          }
        });
      } else if (archetype === 'dragon_breath') {
        // Roaring wide 180° golden-orange Dragon's Breath flame cone!
        if (p > 0.25 && p < 0.8) {
          const f = (p - 0.25) / 0.55;
          ctx.fillStyle = `rgba(251, 146, 60, ${0.44 * (1 - f * 0.5)})`;
          ctx.beginPath();
          ctx.moveTo(heroX, cy);
          ctx.arc(heroX, cy, 45 + f * 135, -1.1, 1.1);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = `rgba(254, 240, 138, ${1 - f * 0.6})`;
          ctx.lineWidth = 3.5;
          ctx.stroke();
        }
      } else if (archetype === 'fire_wisps') {
        // Painted orbiting Fire-Wisps breaking orbit to home & explode!
        for (let k = 0; k < 4; k++) {
          const a = totalTime * 3.5 + (Math.PI * 2 * k) / 4;
          const isDashing = k === Math.floor(p * 4);
          const f = (p * 4) % 1;
          const tgt = mobs[k % mobs.length];
          const wx = isDashing && tgt ? cx + (tgt.x - cx) * f : cx + Math.cos(a) * 42;
          const wy = isDashing && tgt ? cy + (tgt.y - cy) * f : cy + Math.sin(a) * 32;
          drawSummon('fireWisp', wx, wy, totalTime * 4, 0.72);
        }
      } else if (archetype === 'meteor_drop') {
        // Glowing solar rune -> colossal falling meteor -> boiling lava pool!
        const tx = cssW * 0.7;
        if (p < 0.46) {
          const f = p / 0.46;
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(tx, cy, 40, 0, Math.PI * 2);
          ctx.stroke();
          const mx = tx + (1 - f) * 58;
          const my = cy - (1 - f) * 125;
          drawStarburst(ctx, mx, my, 20, '#fbbf24', 1, totalTime * 8);
        } else {
          const b = (p - 0.46) / 0.54;
          ctx.fillStyle = `rgba(249, 115, 22, ${0.38 * (1 - b * 0.4)})`;
          ctx.beginPath();
          ctx.ellipse(tx, cy + 6, 48, 24, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(253, 224, 71, ${1 - b})`;
          ctx.lineWidth = 6 * (1 - b);
          ctx.beginPath();
          ctx.arc(tx, cy, 22 + b * 74, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (archetype === 'rolling_meteor') {
        // Twin Chaos Meteors rolling across screen leaving burning fire trail!
        for (let k = 0; k < 2; k++) {
          const rx = cssW * 0.14 + p * cssW * 0.76;
          const ry = cy + (k === 0 ? -24 : 24);
          ctx.strokeStyle = 'rgba(249, 115, 22, 0.55)';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(Math.max(cssW * 0.14, rx - 75), ry);
          ctx.lineTo(rx, ry);
          ctx.stroke();
          drawStarburst(ctx, rx, ry, 16, '#f59e0b', 1, totalTime * 10);
        }
      } else if (archetype === 'solar_beam') {
        // Concentrated vertical sun-laser scorching lead mob -> blinding Supernova!
        const tx = cssW * 0.7;
        if (p < 0.74) {
          ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
          ctx.fillRect(tx - 16, 0, 32, cy + 12);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.fillRect(tx - 5, 0, 10, cy + 12);
          drawStarburst(ctx, tx, cy, 18, '#fef08a', 1, totalTime * 10);
        } else {
          const b = (p - 0.74) / 0.26;
          ctx.strokeStyle = `rgba(254, 240, 138, ${1 - b})`;
          ctx.lineWidth = 8 * (1 - b);
          ctx.beginPath();
          ctx.arc(tx, cy, 24 + b * 78, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (archetype === 'comet_x') {
        // Twin blue-white intersecting X-pattern comets streaking across mobs!
        const tx = cssW * 0.65;
        if (p > 0.28) {
          const b = Math.min(1, (p - 0.28) / 0.72);
          ctx.strokeStyle = `rgba(56, 189, 248, ${1 - b * 0.7})`;
          ctx.lineWidth = 9 * (1 - b * 0.5);
          ctx.beginPath();
          ctx.moveTo(tx - 88, cy - 58);
          ctx.lineTo(tx + 88, cy + 58);
          ctx.moveTo(tx - 88, cy + 58);
          ctx.lineTo(tx + 88, cy - 58);
          ctx.stroke();
          ctx.strokeStyle = `rgba(255, 255, 255, ${1 - b * 0.6})`;
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }
      } else if (archetype === 'inferno_nova') {
        // Double expanding crimson-gold Inferno Nova rings!
        for (const startP of [0.2, 0.48]) {
          if (p > startP) {
            const f = Math.min(1, (p - startP) / 0.48);
            ctx.strokeStyle = `rgba(239, 68, 68, ${1 - f})`;
            ctx.lineWidth = 7 * (1 - f) + 1.5;
            ctx.beginPath();
            ctx.arc(cx, cy, 16 + f * 125, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      } else if (archetype === 'flame_wall') {
        // Roaring Flame Wall behind Aurelia + fireball crossing turns Blue Fire & splits into 2!
        for (let k = 0; k < 5; k++) {
          const wx = cssW * 0.18 + k * 24;
          if (wx < heroX) {
            ctx.fillStyle = 'rgba(249, 115, 22, 0.5)';
            ctx.beginPath();
            ctx.arc(wx, cy, 16 + Math.sin(totalTime * 14 + k) * 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        const f = p;
        const bx = cssW * 0.2 + f * cssW * 0.65;
        if (bx < cssW * 0.42) {
          drawStarburst(ctx, bx, cy, 12, '#f97316', 1, totalTime * 8);
        } else {
          // Split into 2 blazing cyan Blue-Fire fireballs!
          const spread = (bx - cssW * 0.42) * 0.24;
          drawStarburst(ctx, bx, cy - spread, 13, '#38bdf8', 1, totalTime * 10);
          drawStarburst(ctx, bx, cy + spread, 13, '#38bdf8', 1, -totalTime * 10);
        }
      } else if (archetype === 'hydra') {
        // Painted 3-headed Cinder Hydra spitting explosive firebolts & flame beams!
        const hx = heroX + 46;
        drawSummon('hydra', hx, cy, 0, 0.94);
        mobs.slice(0, 3).forEach((m, k) => {
          const f = (p * 3 + k * 0.25) % 1;
          const fx2 = hx + (m.x - hx) * f;
          const fy2 = cy - 8 + (m.y - cy + 8) * f;
          drawStarburst(ctx, fx2, fy2, 9, '#fb923c', 1, totalTime * 9);
        });
      } else if (archetype === 'phoenix') {
        // Golden Solar Corona + Phoenix Rebirth Supernova + flying golden feathers!
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(cx, cy, 56 + Math.sin(totalTime * 8) * 4, 0, Math.PI * 2);
        ctx.stroke();
        if (p > 0.52) {
          const b = (p - 0.52) / 0.48;
          ctx.strokeStyle = `rgba(253, 224, 71, ${1 - b})`;
          ctx.lineWidth = 7 * (1 - b);
          ctx.beginPath();
          ctx.arc(cx, cy, 24 + b * 95, 0, Math.PI * 2);
          ctx.stroke();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI * 2 * k) / 6;
            drawStarburst(ctx, cx + Math.cos(a) * (20 + b * 85), cy + Math.sin(a) * (18 + b * 65), 8, '#fde68a', 1 - b, a);
          }
        }
      } else if (archetype === 'ice_volley') {
        // Wide 75° fan of 7 jagged icicles streaking into the pack & encasing them in solid ice!
        for (let k = 0; k < 7; k++) {
          const a = ((k / 6) - 0.5) * 1.15;
          const dist = Math.min(cssW * 0.65, p * cssW * 1.1);
          const ix = heroX + 12 + Math.cos(a) * dist;
          const iy = cy + Math.sin(a) * dist;
          ctx.save();
          ctx.translate(ix, iy);
          ctx.rotate(a);
          ctx.fillStyle = '#e0f2fe';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(11, 0);
          ctx.lineTo(-7, -3.5);
          ctx.lineTo(-4, 0);
          ctx.lineTo(-7, 3.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        if (p > 0.36) {
          mobs.forEach((m) => {
            ctx.fillStyle = 'rgba(103, 232, 249, 0.34)';
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.rect(m.x - 14, m.y - 16, 28, 32);
            ctx.fill();
            ctx.stroke();
          });
        }
      } else if (archetype === 'frozen_orb') {
        // Primordial spinning Frozen Orb drifting forward, spraying 360° spirals & popping a freezing nova!
        if (p < 0.78) {
          const f = p / 0.78;
          const ox = heroX + 24 + f * (cssW * 0.52);
          ctx.fillStyle = 'rgba(14, 165, 233, 0.78)';
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(ox, cy, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          for (let k = 0; k < 6; k++) {
            const a = totalTime * 5 + (Math.PI * 2 * k) / 6;
            const r = 16 + ((totalTime * 120 + k * 14) % 52);
            drawStarburst(ctx, ox + Math.cos(a) * r, cy + Math.sin(a) * r, 5, '#bae6fd', 0.9, a);
          }
        } else {
          const b = (p - 0.78) / 0.22;
          const ox = cssW * 0.72;
          ctx.strokeStyle = `rgba(103, 232, 249, ${1 - b})`;
          ctx.lineWidth = 7 * (1 - b);
          ctx.beginPath();
          ctx.arc(ox, cy, 18 + b * 74, 0, Math.PI * 2);
          ctx.stroke();
          for (let k = 0; k < 8; k++) {
            const a = (Math.PI * 2 * k) / 8;
            drawStarburst(ctx, ox + Math.cos(a) * (16 + b * 68), cy + Math.sin(a) * (16 + b * 55), 7, '#e0f2fe', 1 - b, a);
          }
        }
      } else if (archetype === 'ice_impale') {
        // Jagged black-ice crystal spikes erupting beneath frozen mobs & launching 12 radial Ice Splinters!
        const tx = cssW * 0.7;
        if (p < 0.38) {
          mobs.forEach((m) => {
            ctx.fillStyle = 'rgba(103, 232, 249, 0.35)';
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 1.8;
            ctx.strokeRect(m.x - 13, m.y - 15, 26, 30);
          });
        } else {
          const b = (p - 0.38) / 0.62;
          for (let s = 0; s < 5; s++) {
            const sx2 = tx + (s - 2) * 24;
            const sy2 = cy + (s % 2 === 0 ? -12 : 14);
            ctx.fillStyle = `rgba(22, 78, 99, ${0.95 * (1 - b * 0.5)})`;
            ctx.strokeStyle = '#67e8f9';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(sx2, sy2 - 28 * Math.min(1, b * 3));
            ctx.lineTo(sx2 + 10, sy2 + 10);
            ctx.lineTo(sx2 - 10, sy2 + 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          for (let k = 0; k < 12; k++) {
            const a = (Math.PI * 2 * k) / 12;
            const spx = tx + Math.cos(a) * (14 + b * 82);
            const spy = cy + Math.sin(a) * (12 + b * 62);
            drawStarburst(ctx, spx, spy, 6, '#bae6fd', 1 - b, a);
          }
        }
      } else if (archetype === 'hail_stream') {
        // High-rate gatling stream of cyan micro-splinters ricocheting between mobs!
        for (let k = 0; k < 8; k++) {
          const f = (p * 3 + k * 0.14) % 1;
          const tgt = mobs[k % mobs.length];
          const hx = heroX + 14 + (tgt.x - heroX - 14) * f;
          const hy = cy + (tgt.y - cy) * f;
          ctx.strokeStyle = '#a5f3fc';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(hx - 10, hy);
          ctx.lineTo(hx + 6, hy);
          ctx.stroke();
        }
      } else if (archetype === 'frost_nova') {
        // Expanding cyan Freeze ring -> 0.4s delayed Shatter ring exploding all frozen mobs into splinters!
        if (p > 0.18 && p < 0.65) {
          const f = (p - 0.18) / 0.47;
          ctx.strokeStyle = `rgba(103, 232, 249, ${1 - f})`;
          ctx.lineWidth = 6 * (1 - f) + 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, 16 + f * 115, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (p > 0.24 && p < 0.6) {
          mobs.forEach((m) => {
            ctx.fillStyle = 'rgba(103, 232, 249, 0.36)';
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 2;
            ctx.fillRect(m.x - 13, m.y - 15, 26, 30);
            ctx.strokeRect(m.x - 13, m.y - 15, 26, 30);
          });
        }
        if (p > 0.56) {
          const b = (p - 0.56) / 0.44;
          ctx.strokeStyle = `rgba(224, 242, 254, ${1 - b})`;
          ctx.lineWidth = 5 * (1 - b);
          ctx.beginPath();
          ctx.arc(cx, cy, 20 + b * 120, 0, Math.PI * 2);
          ctx.stroke();
          mobs.forEach((m) => {
            for (let k = 0; k < 4; k++) {
              const a = (Math.PI * 2 * k) / 4 + 0.3;
              drawStarburst(ctx, m.x + Math.cos(a) * b * 40, m.y + Math.sin(a) * b * 32, 6, '#bae6fd', 1 - b, a);
            }
          });
        }
      } else if (archetype === 'blizzard_tempest') {
        // Swirling hailstorm vortex with rotating 6-arm snowflake + falling shattering icicle boulder!
        ctx.fillStyle = 'rgba(14, 165, 233, 0.18)';
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, 68, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const a = totalTime * 2.2 + (Math.PI * 2 * k) / 6;
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58);
          ctx.stroke();
        }
        if (p > 0.42 && p < 0.72) {
          const f = (p - 0.42) / 0.3;
          drawStarburst(ctx, cx + 18, cy - 42 + f * 44, 14, '#e0f2fe', 1, totalTime * 8);
        }
      } else if (archetype === 'prism_wall') {
        // Shimmering crystal mirror barrier ahead of Mizu: 1 Glacial Lance crosses -> refracts into 3x cyan spears!
        const wx = cssW * 0.46;
        if (p < 0.82) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
          ctx.lineWidth = 12;
          ctx.beginPath();
          ctx.moveTo(wx, cy - 48);
          ctx.lineTo(wx, cy + 48);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.stroke();
          // Single Glacial Lance approaching wall -> 3 refracted spears emerging!
          const lx = heroX + 18 + (p / 0.82) * (cssW * 0.66);
          if (lx < wx) {
            ctx.strokeStyle = '#67e8f9';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(lx - 18, cy);
            ctx.lineTo(lx + 10, cy);
            ctx.stroke();
          } else {
            const after = lx - wx;
            for (const slope of [-0.32, 0, 0.32]) {
              const ry = cy + after * slope;
              ctx.strokeStyle = '#e0f2fe';
              ctx.lineWidth = 3.6;
              ctx.beginPath();
              ctx.moveTo(lx - 16, ry - slope * 16);
              ctx.lineTo(lx + 10, ry + slope * 10);
              ctx.stroke();
            }
          }
        } else {
          // Wall shatters into 16 outward Ice Splinters!
          const b = (p - 0.82) / 0.18;
          for (let k = 0; k < 12; k++) {
            const a = (Math.PI * 2 * k) / 12;
            drawStarburst(ctx, wx + Math.cos(a) * b * 85, cy + Math.sin(a) * b * 65, 6, '#bae6fd', 1 - b, a);
          }
        }
      } else if (archetype === 'hoarfrost_crevasse') {
        // 3 diverging teal ice fissures crack across the floor -> erupt in crystal pillars!
        const rays = [-0.28, 0, 0.28];
        rays.forEach((off) => {
          const ex = heroX + Math.cos(off) * (cssW * 0.68);
          const ey = cy + Math.sin(off) * (cssW * 0.68);
          ctx.strokeStyle = p < 0.42 ? 'rgba(94, 234, 212, 0.55)' : `rgba(103, 232, 249, ${1 - (p - 0.42) / 0.58})`;
          ctx.lineWidth = p < 0.42 ? 4 : 11;
          ctx.beginPath();
          ctx.moveTo(heroX + 16, cy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        });
      } else if (archetype === 'winters_embrace') {
        // Permanent pale-cyan freezing aura encasing surrounding mobs + slowing a crimson bullet!
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(cx, cy, 74 + Math.sin(totalTime * 6) * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Slowed crimson bullet drifting slowly inside aura
        const bx = cx + 68 - p * 44;
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(bx, cy - 12, 6, 0, Math.PI * 2);
        ctx.fill();
        mobs.forEach((m) => {
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
          ctx.lineWidth = 2;
          ctx.strokeRect(m.x - 13, m.y - 15, 26, 30);
        });
      } else if (archetype === 'cryo_orbitals') {
        // 4 Rotating hexagonal ice prisms around Mizu firing synchronized cyan shatter beams into frozen mobs!
        for (let k = 0; k < 4; k++) {
          const a = totalTime * 3.2 + (Math.PI * 2 * k) / 4;
          const ox = cx + Math.cos(a) * 44;
          const oy = cy + Math.sin(a) * 38;
          ctx.fillStyle = '#0ea5e9';
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let v = 0; v < 6; v++) {
            const va = a + (Math.PI * 2 * v) / 6;
            const px2 = ox + Math.cos(va) * 8;
            const py2 = oy + Math.sin(va) * 8;
            if (v === 0) ctx.moveTo(px2, py2);
            else ctx.lineTo(px2, py2);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          if (p > 0.5 && p < 0.78 && mobs[k]) {
            ctx.strokeStyle = '#67e8f9';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(ox, oy);
            ctx.lineTo(mobs[k].x, mobs[k].y);
            ctx.stroke();
          }
        }
      } else if (archetype === 'zero_stasis') {
        // Incoming strike -> glowing hexagonal crystal tomb encasing Mizu -> screen-wide Absolute Zero shatter wave!
        if (p < 0.36) {
          const f = p / 0.36;
          const bx = cssW * 0.86 - (cssW * 0.86 - (cx + 24)) * f;
          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.arc(bx, cy, 7, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Unbreakable diamond-faceted crystal tomb!
          ctx.fillStyle = 'rgba(103, 232, 249, 0.42)';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 32);
          ctx.lineTo(cx + 24, cy - 10);
          ctx.lineTo(cx + 20, cy + 24);
          ctx.lineTo(cx, cy + 32);
          ctx.lineTo(cx - 20, cy + 24);
          ctx.lineTo(cx - 24, cy - 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          if (p > 0.46) {
            const b = (p - 0.46) / 0.54;
            ctx.strokeStyle = `rgba(103, 232, 249, ${1 - b})`;
            ctx.lineWidth = 8 * (1 - b);
            ctx.beginPath();
            ctx.arc(cx, cy, 22 + b * 130, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      } else if (archetype === 'avalanche_comet') {
        // Colossal Glacial Comet slamming from sky onto frozen mob pack unleashing 16 radial Ice Splinters!
        const tx = cssW * 0.7;
        if (p < 0.48) {
          const f = p / 0.48;
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(tx, cy, 42, 0, Math.PI * 2);
          ctx.stroke();
          const mx = tx + (1 - f) * 58;
          const my = cy - (1 - f) * 125;
          drawStarburst(ctx, mx, my, 22, '#67e8f9', 1, totalTime * 8);
        } else {
          const b = (p - 0.48) / 0.52;
          ctx.strokeStyle = `rgba(103, 232, 249, ${1 - b})`;
          ctx.lineWidth = 7 * (1 - b);
          ctx.beginPath();
          ctx.arc(tx, cy, 20 + b * 82, 0, Math.PI * 2);
          ctx.stroke();
          for (let k = 0; k < 16; k++) {
            const a = (Math.PI * 2 * k) / 16;
            drawStarburst(ctx, tx + Math.cos(a) * (14 + b * 88), cy + Math.sin(a) * (12 + b * 68), 6, '#bae6fd', 1 - b, a);
          }
        }
      } else if (archetype === 'ball_lightning') {
        // Drifting plasma orb zapping nearby mobs with arcs & detonating into 8 sparks!
        const ox = heroX + 26 + p * cssW * 0.5;
        if (p < 0.8) {
          ctx.fillStyle = 'rgba(125, 211, 252, 0.75)';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(ox, cy, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          mobs.slice(0, 3).forEach((m) => {
            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(ox, cy);
            ctx.lineTo((ox + m.x) * 0.5, (cy + m.y) * 0.5 - 6);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          });
        } else {
          const b = (p - 0.8) / 0.2;
          for (let k = 0; k < 8; k++) {
            const a = (Math.PI * 2 * k) / 8;
            drawStarburst(ctx, ox + Math.cos(a) * b * 75, cy + Math.sin(a) * b * 55, 7, '#38bdf8', 1 - b, a);
          }
        }
      } else if (archetype === 'storm_cloud') {
        // Dark violet supercell storm cloud overhead raining vertical lightning bolts!
        ctx.fillStyle = 'rgba(30, 27, 75, 0.75)';
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy - 38, 72, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        const tgt = mobs[Math.floor(p * 5) % mobs.length];
        if (tgt) {
          ctx.strokeStyle = '#c4b5fd';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(tgt.x, cy - 34);
          ctx.lineTo(tgt.x - 6, cy - 10);
          ctx.lineTo(tgt.x + 5, tgt.y);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      } else if (archetype === 'spark_surge') {
        // Erratic skittering sparks crossing painted Prism Node & duplicating into blazing gold sparks!
        const pxNode = cssW * 0.46;
        drawSummon('prism', pxNode, cy, 0, 0.86);
        for (let k = 0; k < 5; k++) {
          const sx2 = heroX + 14 + p * (cssW * 0.72);
          const zig = Math.sin(totalTime * 22 + k * 2) * 14;
          if (sx2 < pxNode) {
            drawStarburst(ctx, sx2, cy + (k - 2) * 10 + zig * 0.5, 7, '#38bdf8', 1, totalTime * 10);
          } else {
            const after = sx2 - pxNode;
            drawStarburst(ctx, sx2, cy - after * 0.25 + zig * 0.4, 8, '#fde047', 1, totalTime * 12);
            drawStarburst(ctx, sx2, cy + after * 0.25 - zig * 0.4, 8, '#fde047', 1, -totalTime * 12);
          }
        }
      } else if (archetype === 'prism_node') {
        // Twin painted Laser Prisms linked by glowing cyan laser tripwire + 3x refracted railgun beam!
        const p1x = cssW * 0.46;
        const p1y = cy - 28;
        const p2x = cssW * 0.46;
        const p2y = cy + 28;
        drawSummon('prism', p1x, p1y, 0, 0.82);
        drawSummon('prism', p2x, p2y, 0, 0.82);
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(p1x, p1y);
        ctx.lineTo(p2x, p2y);
        ctx.stroke();
        if (p > 0.42) {
          const b = 1 - Math.min(1, (p - 0.42) / 0.52);
          ctx.strokeStyle = `rgba(103, 232, 249, ${b})`;
          ctx.lineWidth = 6 * b;
          ctx.beginPath();
          ctx.moveTo(heroX + 12, p1y);
          ctx.lineTo(p1x, p1y);
          for (const off of [-0.45, 0, 0.45]) {
            ctx.moveTo(p1x, p1y);
            ctx.lineTo(p1x + Math.cos(off) * 165, p1y + Math.sin(off) * 165);
          }
          ctx.stroke();
        }
      } else if (archetype === 'orbital_lenses') {
        // 4 Rotating triangular teal lenses sweeping 60° outward lasers + cross-beam geometric laser star!
        const pts: Array<{ x: number; y: number; a: number }> = [];
        for (let k = 0; k < 4; k++) {
          const a = totalTime * 2.5 + (Math.PI * 2 * k) / 4;
          const lx = cx + Math.cos(a) * 44;
          const ly = cy + Math.sin(a) * 38;
          pts.push({ x: lx, y: ly, a });
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#2dd4bf';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(lx + Math.cos(a) * 9, ly + Math.sin(a) * 9);
          ctx.lineTo(lx - Math.cos(a) * 6 - Math.sin(a) * 6, ly - Math.sin(a) * 6 + Math.cos(a) * 6);
          ctx.lineTo(lx - Math.cos(a) * 6 + Math.sin(a) * 6, ly - Math.sin(a) * 6 - Math.cos(a) * 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Outward laser sweep
          ctx.strokeStyle = '#2dd4bf';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx + Math.cos(a) * 72, ly + Math.sin(a) * 58);
          ctx.stroke();
        }
        // Geometric star cross-beams connecting lenses
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k < pts.length; k++) {
          const nxt = pts[(k + 1) % pts.length];
          ctx.moveTo(pts[k].x, pts[k].y);
          ctx.lineTo(nxt.x, nxt.y);
        }
        ctx.stroke();
      } else if (archetype === 'tri_beam') {
        // Twin wide magenta flank lasers converging at focal point ahead -> 300% shock blast!
        const fx = cssW * 0.66;
        if (p > 0.25) {
          const b = 1 - Math.min(1, (p - 0.25) / 0.72);
          ctx.strokeStyle = `rgba(232, 121, 249, ${b})`;
          ctx.lineWidth = 8 * b + 1.5;
          ctx.beginPath();
          ctx.moveTo(heroX, cy - 36);
          ctx.lineTo(fx + 54, cy + 28);
          ctx.moveTo(heroX, cy + 36);
          ctx.lineTo(fx + 54, cy - 28);
          ctx.stroke();
          ctx.strokeStyle = `rgba(255, 255, 255, ${b})`;
          ctx.lineWidth = 2.4;
          ctx.stroke();
          drawStarburst(ctx, fx, cy, 24 * b, '#fde047', b, totalTime * 8);
        }
      } else if (archetype === 'solaris_mirror') {
        // Golden vertical orbital hyper-laser + 4 rotating cyan ground-sweeping beams!
        const tx = cssW * 0.7;
        ctx.fillStyle = 'rgba(253, 224, 71, 0.38)';
        ctx.fillRect(tx - 14, 0, 28, cy + 10);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fillRect(tx - 4, 0, 8, cy + 10);
        for (let k = 0; k < 4; k++) {
          const a = totalTime * 2.4 + (Math.PI * 2 * k) / 4;
          ctx.strokeStyle = '#67e8f9';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(tx, cy);
          ctx.lineTo(tx + Math.cos(a) * 78, cy + Math.sin(a) * 52);
          ctx.stroke();
        }
        drawStarburst(ctx, tx, cy, 18, '#fde047', 1, totalTime * 7);
      } else if (archetype === 'rail_refract') {
        // 0.35s targeting sightline -> supersonic cyan railgun refracting 3x through painted Prism Node!
        const pxNode = cssW * 0.46;
        drawSummon('prism', pxNode, cy, 0, 0.88);
        if (p < 0.38) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(heroX + 12, cy);
          ctx.lineTo(cssW * 0.92, cy);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          const b = 1 - (p - 0.38) / 0.62;
          ctx.strokeStyle = `rgba(56, 189, 248, ${b})`;
          ctx.lineWidth = 11 * b + 2;
          ctx.beginPath();
          ctx.moveTo(heroX + 12, cy);
          ctx.lineTo(pxNode, cy);
          for (const off of [-0.46, 0, 0.46]) {
            ctx.moveTo(pxNode, cy);
            ctx.lineTo(pxNode + Math.cos(off) * 185, cy + Math.sin(off) * 185);
          }
          ctx.stroke();
          ctx.strokeStyle = `rgba(255, 255, 255, ${b})`;
          ctx.lineWidth = 3 * b;
          ctx.stroke();
          drawStarburst(ctx, pxNode, cy, 20 * b, '#e0f2fe', b, totalTime * 10);
        }
      } else if (archetype === 'gauss_barrage') {
        // Rapid magnetized tungsten needles ricocheting homing off painted Prism Node into mobs!
        const pxNode = cssW * 0.46;
        drawSummon('prism', pxNode, cy, 0, 0.84);
        for (let k = 0; k < 6; k++) {
          const f = (p * 2.5 + k * 0.18) % 1;
          const tgt = mobs[k % mobs.length];
          const isExp = k % 3 === 2;
          if (f < 0.42) {
            const t = f / 0.42;
            const nx = heroX + 14 + (pxNode - heroX - 14) * t;
            ctx.strokeStyle = isExp ? '#fde047' : '#60a5fa';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(nx - 12, cy);
            ctx.lineTo(nx + 4, cy);
            ctx.stroke();
          } else {
            const t = (f - 0.42) / 0.58;
            const nx = pxNode + (tgt.x - pxNode) * t;
            const ny = cy + (tgt.y - cy) * t;
            ctx.strokeStyle = isExp ? '#fde047' : '#67e8f9';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(nx - (tgt.x - pxNode) * 0.12, ny - (tgt.y - cy) * 0.12);
            ctx.lineTo(nx, ny);
            ctx.stroke();
          }
        }
      } else if (archetype === 'magnetar') {
        // Magnetic harpoon collapses mobs tightly -> colossal violet-cyan mega-railgun obliterates center!
        const tx = cssW * 0.7;
        if (p < 0.56) {
          const f = p / 0.56;
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(tx, cy, Math.max(12, 62 * (1 - f * 0.72)), 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(heroX + 12, cy);
          ctx.lineTo(tx, cy);
          ctx.stroke();
        } else {
          const b = 1 - (p - 0.56) / 0.44;
          ctx.strokeStyle = `rgba(192, 132, 252, ${b})`;
          ctx.lineWidth = 14 * b + 2;
          ctx.beginPath();
          ctx.moveTo(heroX + 12, cy);
          ctx.lineTo(cssW * 0.94, cy);
          ctx.stroke();
          ctx.strokeStyle = `rgba(255, 255, 255, ${b})`;
          ctx.lineWidth = 4 * b;
          ctx.stroke();
        }
      } else if (archetype === 'faraday') {
        // Crackling cyan hex Faraday shield absorbs/reflects bullet & unleashes 360° EMP shockwave!
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = totalTime * 1.4 + (Math.PI * 2 * k) / 6;
          const hx = cx + Math.cos(a) * 32;
          const hy = cy + Math.sin(a) * 32;
          if (k === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();
        if (p < 0.44) {
          const bx = cssW * 0.85 - (cssW * 0.85 - (cx + 28)) * (p / 0.44);
          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.arc(bx, cy, 7, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const b = (p - 0.44) / 0.56;
          ctx.strokeStyle = `rgba(34, 211, 238, ${1 - b})`;
          ctx.lineWidth = 7 * (1 - b);
          ctx.beginPath();
          ctx.arc(cx, cy, 24 + b * 95, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (archetype === 'arc_blink') {
        // Volt blinks left -> right dropping painted Prism Node & crackling violet high-voltage lightning fence!
        if (p >= 0.36) {
          drawSummon('prism', cssW * 0.24, cy, 0, 0.82);
          ctx.strokeStyle = '#a78bfa';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(cssW * 0.24, cy);
          ctx.lineTo(cssW * 0.42, cy - 8);
          ctx.lineTo(cssW * 0.6, cy + 7);
          ctx.lineTo(cssW * 0.78, cy);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      } else if (archetype === 'overclock') {
        // Golden Overdrive halo around Volt emitting nonstop auto-targeting chain lightning!
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 38 + Math.sin(totalTime * 18) * 3, 0, Math.PI * 2);
        ctx.stroke();
        const tgt = mobs[Math.floor(p * 6) % mobs.length];
        if (tgt) {
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo((cx + tgt.x) * 0.5, (cy + tgt.y) * 0.5 - 9);
          ctx.lineTo(tgt.x, tgt.y);
          ctx.stroke();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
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
