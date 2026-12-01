import { Filter, GlProgram, UniformGroup } from 'pixi.js';
import type { MapId } from '../core/types';

const BIOME_SHADER_MODE: Record<MapId, number> = {
  whispering_grove: 0,
  astral_nebula: 1,
  sunken_sanctum: 2,
  sakura_shrine: 3,
  solar_citadel: 4,
};

const VERTEX_SHADER = `
in vec2 aPosition;
out vec2 vTextureCoord;
out vec2 vScreenUV;
out vec2 vMaxUV;
out vec2 vTexelSize;

uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;

void main(void) {
  vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
  position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
  position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
  gl_Position = vec4(position, 0.0, 1.0);

  vMaxUV = max(uOutputFrame.zw * uInputSize.zw, vec2(0.0001));
  vScreenUV = aPosition;
  vTextureCoord = aPosition * vMaxUV;
  vTexelSize = uInputSize.zw;
}
`;

const FRAGMENT_SHADER = `
in vec2 vTextureCoord;
in vec2 vScreenUV;
in vec2 vMaxUV;
in vec2 vTexelSize;

out vec4 finalColor;

uniform sampler2D uTexture;
uniform float uTime;
uniform float uBiomeMode;
uniform float uFever;
uniform float uLowHp;
uniform float uChromatic;
uniform float uReducedMotion;
uniform float uAspect;
uniform vec4 uShock1; // (cx, cy, radius, strength)
uniform vec4 uShock2; // (cx, cy, radius, strength)

vec2 applyShockwave(vec2 uv, vec4 shock, float aspect, out float rimGlow) {
  rimGlow = 0.0;
  if (shock.w <= 0.001) return uv;
  vec2 delta = uv - shock.xy;
  vec2 aspectDelta = vec2(delta.x * aspect, delta.y);
  float dist = length(aspectDelta);
  float band = dist - shock.z;
  float width = 0.075;
  float wave = exp(-(band * band) / (2.0 * width * width));
  float ripple = sin(band * 46.0) * wave * shock.w;
  vec2 dir = dist > 0.0001 ? (aspectDelta / dist) : vec2(0.0);
  vec2 disp = vec2(dir.x / max(aspect, 0.001), dir.y) * ripple * 0.022;
  rimGlow = wave * shock.w * 0.24;
  return uv + disp;
}

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

void main(void) {
  vec2 uv = vScreenUV;
  float shockGlow = 0.0;

  if (uReducedMotion < 0.5) {
    // 1. Biome atmospheric refraction
    if (abs(uBiomeMode - 2.0) < 0.35) {
      // Sunken Sanctum: gentle underwater optical wave refraction
      float wx = sin(uv.y * 16.0 + uTime * 2.1) * cos(uv.x * 9.0 - uTime * 1.3);
      float wy = cos(uv.x * 14.0 + uTime * 1.7) * sin(uv.y * 10.0 + uTime * 1.1);
      uv += vec2(wx, wy) * 0.0018;
    } else if (abs(uBiomeMode - 4.0) < 0.35) {
      // Solar Citadel: subtle rising desert heat shimmer near top/bottom horizons
      float edgeHeat = smoothstep(0.28, 0.0, uv.y) + smoothstep(0.72, 1.0, uv.y);
      float shimmer = sin(uv.y * 34.0 - uTime * 5.2 + uv.x * 12.0);
      uv.x += shimmer * edgeHeat * 0.0022;
    }

    // 2. Physical radial shockwave distortion ripples (up to 2 concurrent)
    float g1 = 0.0;
    float g2 = 0.0;
    uv = applyShockwave(uv, uShock1, uAspect, g1);
    uv = applyShockwave(uv, uShock2, uAspect, g2);
    shockGlow = min(0.32, g1 + g2);
  }

  vec2 clampedScreen = clamp(uv, vec2(0.001), vec2(0.999));
  vec2 texUV = clampedScreen * vMaxUV;
  vec2 safeMax = max(vMaxUV - vTexelSize * 0.5, vec2(0.0001));

  // 3. Base sample + optional kinetic chromatic aberration on heavy impacts
  vec4 base = texture(uTexture, clamp(texUV, vec2(0.0), safeMax));
  vec3 col = base.rgb;

  if (uChromatic > 0.002 && uReducedMotion < 0.5) {
    vec2 fromCenter = clampedScreen - vec2(0.5);
    float distEdge = length(fromCenter);
    vec2 caShift = fromCenter * (0.011 * uChromatic * (0.45 + distEdge)) * vMaxUV;
    float r = texture(uTexture, clamp(texUV + caShift, vec2(0.0), safeMax)).r;
    float b = texture(uTexture, clamp(texUV - caShift, vec2(0.0), safeMax)).b;
    col = vec3(r, col.g, b);
  }

  // 4. Single-pass 4-tap selective luminance bloom for glowing ribbons, spells & crits
  vec2 bloomStep = vTexelSize * 2.5;
  vec3 s1 = texture(uTexture, clamp(texUV + vec2(bloomStep.x, bloomStep.y), vec2(0.0), safeMax)).rgb;
  vec3 s2 = texture(uTexture, clamp(texUV + vec2(-bloomStep.x, bloomStep.y), vec2(0.0), safeMax)).rgb;
  vec3 s3 = texture(uTexture, clamp(texUV + vec2(bloomStep.x, -bloomStep.y), vec2(0.0), safeMax)).rgb;
  vec3 s4 = texture(uTexture, clamp(texUV + vec2(-bloomStep.x, -bloomStep.y), vec2(0.0), safeMax)).rgb;

  vec3 bloomSum =
    max(s1 - vec3(0.56), vec3(0.0)) +
    max(s2 - vec3(0.56), vec3(0.0)) +
    max(s3 - vec3(0.56), vec3(0.0)) +
    max(s4 - vec3(0.56), vec3(0.0));
  bloomSum *= 0.25;

  // Biome-authentic bloom tint
  vec3 bloomTint = vec3(1.06, 0.99, 0.88); // Whispering Grove: warm sunlit honey
  if (abs(uBiomeMode - 1.0) < 0.35) {
    bloomTint = vec3(0.95, 0.98, 1.16); // Astral Nebula: crisp starlight prism
  } else if (abs(uBiomeMode - 2.0) < 0.35) {
    bloomTint = vec3(0.84, 1.12, 1.16); // Sunken Sanctum: bioluminescent aqua
  } else if (abs(uBiomeMode - 3.0) < 0.35) {
    bloomTint = vec3(1.12, 0.94, 1.02); // Sakura Twilight: lantern rose-gold
  } else if (abs(uBiomeMode - 4.0) < 0.35) {
    bloomTint = vec3(1.16, 0.96, 0.78); // Solar Citadel: molten amber
  }

  float bloomGain = 0.42 + uFever * 0.28;
  col += bloomSum * bloomTint * bloomGain;

  // Subtle refractive specular highlight on shockwave crest
  if (shockGlow > 0.001) {
    col += vec3(1.0, 0.95, 0.82) * shockGlow * (0.35 + luma(col) * 0.65);
  }

  // 5. Biome-specific atmospheric shimmer accent (caustic glints in Sunken Sanctum)
  if (abs(uBiomeMode - 2.0) < 0.35 && uReducedMotion < 0.5) {
    float c1 = sin(uv.x * 20.0 + uTime * 1.4 + sin(uv.y * 12.0 - uTime));
    float c2 = sin(uv.y * 18.0 - uTime * 1.2 + cos(uv.x * 11.0 + uTime * 0.9));
    float caustic = pow(max(0.0, c1 * c2), 3.0);
    col += vec3(0.14, 0.42, 0.48) * caustic * 0.085;
  }

  // 6. Silk Fever molten-gold rim aura
  vec2 centered = vScreenUV - vec2(0.5);
  float edgeDist = length(centered * vec2(1.15, 1.0));
  float edgeRim = smoothstep(0.42, 0.78, edgeDist);
  if (uFever > 0.01) {
    float pulse = 0.75 + 0.25 * sin(uTime * 8.0);
    col = mix(col, col * vec3(1.07, 1.02, 0.93), uFever * 0.45);
    col += vec3(0.98, 0.72, 0.18) * edgeRim * uFever * 0.17 * pulse;
  }

  // 7. Low-HP adrenaline crimson vignette & slight moody desaturation
  if (uLowHp > 0.01) {
    float heartbeat = 0.6 + 0.4 * sin(uTime * 7.2);
    float gray = luma(col);
    col = mix(col, vec3(gray), uLowHp * 0.24 * edgeRim);
    col = mix(col, vec3(0.84, 0.16, 0.14), edgeRim * uLowHp * 0.32 * heartbeat);
  }

  finalColor = vec4(clamp(col, 0.0, 1.0), base.a);
}
`;

interface ShockSlot {
  cx: number;
  cy: number;
  radius: number;
  maxRadius: number;
  speed: number;
  strength: number;
  maxStrength: number;
  active: boolean;
}

/**
 * Single-pass WebGL 2 GLSL Atmospheric Post-Processing & Impact Filter for Lumen Weave.
 * Combines radial shockwave refraction, chromatic aberration impact pulses,
 * biome refraction (underwater caustics / desert heat haze), selective luminance bloom,
 * Silk Fever gold rim glow, and Low-HP crimson pulse in ONE mobile-friendly pass.
 */
export class LumenAtmosphereFilter extends Filter {
  private readonly uniforms: Record<string, unknown>;
  private readonly shocks: [ShockSlot, ShockSlot];
  private chromatic = 0;
  private feverSmooth = 0;
  private lowHpSmooth = 0;

  constructor() {
    const glProgram = GlProgram.from({
      vertex: VERTEX_SHADER,
      fragment: FRAGMENT_SHADER,
      name: 'lumen-atmosphere-filter',
    });

    const lumenUniforms = new UniformGroup({
      uTime: { value: 0, type: 'f32' },
      uBiomeMode: { value: 0, type: 'f32' },
      uFever: { value: 0, type: 'f32' },
      uLowHp: { value: 0, type: 'f32' },
      uChromatic: { value: 0, type: 'f32' },
      uReducedMotion: { value: 0, type: 'f32' },
      uAspect: { value: 1, type: 'f32' },
      uShock1: { value: new Float32Array([0.5, 0.5, 0, 0]), type: 'vec4<f32>' },
      uShock2: { value: new Float32Array([0.5, 0.5, 0, 0]), type: 'vec4<f32>' },
    });

    super({
      glProgram,
      resources: { lumenUniforms },
      resolution: 'inherit',
      clipToViewport: true,
    });

    this.uniforms = lumenUniforms.uniforms;
    this.shocks = [
      { cx: 0.5, cy: 0.5, radius: 0, maxRadius: 0.5, speed: 1.2, strength: 0, maxStrength: 0, active: false },
      { cx: 0.5, cy: 0.5, radius: 0, maxRadius: 0.5, speed: 1.2, strength: 0, maxStrength: 0, active: false },
    ];
  }

  /** Trigger a physical screen-space radial shockwave distortion wave at normalized UV (0..1) */
  public triggerShockwave(cx: number, cy: number, strength = 0.85, maxRadius = 0.62, speed = 1.35): void {
    const clampedX = Math.max(0.05, Math.min(0.95, cx));
    const clampedY = Math.max(0.05, Math.min(0.95, cy));
    // Pick inactive slot or overwrite the weaker/older one
    const slot = !this.shocks[0].active
      ? this.shocks[0]
      : !this.shocks[1].active
        ? this.shocks[1]
        : this.shocks[0].strength <= this.shocks[1].strength
          ? this.shocks[0]
          : this.shocks[1];

    slot.cx = clampedX;
    slot.cy = clampedY;
    slot.radius = 0.02;
    slot.maxRadius = maxRadius;
    slot.speed = speed;
    slot.strength = strength;
    slot.maxStrength = strength;
    slot.active = true;
  }

  /** Trigger a decaying kinetic RGB chromatic aberration impact punch (0..1) */
  public triggerChromatic(amount: number): void {
    this.chromatic = Math.max(this.chromatic, Math.min(1, amount));
  }

  /** Advance shader uniforms cleanly each render frame */
  public update(params: {
    dt: number;
    time: number;
    mapId: MapId;
    aspect: number;
    feverActive: boolean;
    hpRatio: number;
    reducedMotion: boolean;
  }): void {
    const { dt, time, mapId, aspect, feverActive, hpRatio, reducedMotion } = params;

    this.chromatic = reducedMotion ? 0 : Math.max(0, this.chromatic - dt * 3.8);
    const targetFever = feverActive ? 1 : 0;
    this.feverSmooth += (targetFever - this.feverSmooth) * Math.min(1, dt * 4.5);

    const targetLowHp = hpRatio < 0.34 ? Math.min(1, (0.34 - hpRatio) / 0.24) : 0;
    this.lowHpSmooth += (targetLowHp - this.lowHpSmooth) * Math.min(1, dt * 4.0);

    for (let i = 0; i < 2; i++) {
      const s = this.shocks[i];
      if (reducedMotion) {
        s.active = false;
        s.strength = 0;
      } else if (s.active) {
        s.radius += dt * s.speed;
        const progress = s.radius / Math.max(0.01, s.maxRadius);
        if (progress >= 1) {
          s.active = false;
          s.strength = 0;
        } else {
          s.strength = s.maxStrength * (1 - progress) * (1 - progress);
        }
      }
      const arr = this.uniforms[i === 0 ? 'uShock1' : 'uShock2'] as Float32Array;
      arr[0] = s.cx;
      arr[1] = s.cy;
      arr[2] = s.radius;
      arr[3] = s.active ? s.strength : 0;
    }

    this.uniforms.uTime = time;
    this.uniforms.uBiomeMode = BIOME_SHADER_MODE[mapId] ?? 0;
    this.uniforms.uFever = this.feverSmooth;
    this.uniforms.uLowHp = this.lowHpSmooth;
    this.uniforms.uChromatic = this.chromatic;
    this.uniforms.uReducedMotion = reducedMotion ? 1 : 0;
    this.uniforms.uAspect = Math.max(0.4, aspect);
  }
}
