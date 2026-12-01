import type { CombatSfxKind, GameEventBus, MapId, UserSettings } from '../core/types';

interface BiomeMusicPalette {
  scale: number[];
  chords: number[][];
  arpType: OscillatorType;
  padType: OscillatorType;
  baseCutoff: number;
}

const DEFAULT_SCALE_HZ = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0, 987.77];

const BIOME_MUSIC: Record<MapId, BiomeMusicPalette> = {
  // Warm D-major lo-fi pentatonic sanctuary (Dmaj9 -> Bm9 -> Gmaj7 -> A13sus4)
  whispering_grove: {
    scale: DEFAULT_SCALE_HZ,
    chords: [
      [146.83, 220.0, 277.18, 329.63],
      [123.47, 185.0, 246.94, 293.66],
      [98.0, 196.0, 246.94, 369.99],
      [110.0, 220.0, 293.66, 329.63],
    ],
    arpType: 'sine',
    padType: 'triangle',
    baseCutoff: 1350,
  },
  // Japanese Yo / Sakura koto pentatonic (D E G A B D E G A B)
  sakura_shrine: {
    scale: [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77],
    chords: [
      [146.83, 220.0, 293.66, 329.63],
      [130.81, 196.0, 293.66, 392.0],
      [110.0, 164.81, 246.94, 329.63],
      [123.47, 196.0, 293.66, 392.0],
    ],
    arpType: 'triangle',
    padType: 'sine',
    baseCutoff: 1550,
  },
  // Dreamy F-Lydian submerged bioluminescent Rhodes
  sunken_sanctum: {
    scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0],
    chords: [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 329.63],
      [130.81, 196.0, 246.94, 329.63],
      [164.81, 220.0, 293.66, 392.0],
    ],
    arpType: 'sine',
    padType: 'sine',
    baseCutoff: 1120,
  },
  // Dramatic D-Phrygian desert bronze pulse
  solar_citadel: {
    scale: [293.66, 311.13, 369.99, 440.0, 466.16, 587.33, 622.25, 739.99, 880.0, 932.33],
    chords: [
      [146.83, 220.0, 293.66, 369.99],
      [155.56, 220.0, 293.66, 369.99],
      [130.81, 196.0, 261.63, 311.13],
      [110.0, 164.81, 220.0, 293.66],
    ],
    arpType: 'triangle',
    padType: 'triangle',
    baseCutoff: 1480,
  },
  // Ethereal E-Lydian astral starlight chimes
  astral_nebula: {
    scale: [329.63, 369.99, 415.3, 493.88, 554.37, 659.25, 739.99, 830.61, 987.77, 1108.73],
    chords: [
      [164.81, 246.94, 311.13, 369.99],
      [138.59, 207.65, 246.94, 329.63],
      [123.47, 185.0, 246.94, 369.99],
      [146.83, 220.0, 277.18, 369.99],
    ],
    arpType: 'sine',
    padType: 'triangle',
    baseCutoff: 1620,
  },
};

export interface MusicContext {
  playing: boolean;
  flowCombo: number;
  bossActive: boolean;
  feverActive?: boolean;
  bossPhase2?: boolean;
  mapId?: MapId;
}

/**
 * Studio-Grade Procedural Web Audio Foley & Biome-Adaptive Music Engine.
 * Zero MP3 bloat: Dynamics Compressor + Procedural Shrine-Hall Convolution Reverb +
 * cached stereo noise foley (katana slashes, ballista twangs, explosions, ice shatter,
 * lightning crackles, earth slams, bronze temple gongs) + 5 Realm music palettes.
 */
export class SynthEngine {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private musicVolume = 0.55;
  private sfxVolume = 0.85;
  private muted = false;
  private lastNoteAt = 0;
  private step = 0;
  private gemCombo = 0;
  private lastGemAt = 0;
  private lastSfxAt: Record<string, number> = {};

  private musicTimer: number | null = null;
  private beatCount = 0;
  private musicCtx: MusicContext = {
    playing: false,
    flowCombo: 1,
    bossActive: false,
    feverActive: false,
    bossPhase2: false,
    mapId: 'whispering_grove',
  };

  public applySettings(settings: UserSettings): void {
    this.musicVolume = settings.musicVolume;
    this.sfxVolume = settings.sfxVolume;
    this.syncGains();
  }

  public unlock(): void {
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        this.ctx = new Ctx();

        // Master limiter/compressor so dense swarms & huge chords sound warm and punchy without clipping
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.knee.value = 18;
        compressor.ratio.value = 4.2;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.16;
        compressor.connect(this.ctx.destination);

        this.musicBus = this.ctx.createGain();
        this.sfxBus = this.ctx.createGain();

        // Dynamic lo-fi music lowpass filter (opens smoothly during Flow Combo, Fever & Boss Phase II!)
        this.musicFilter = this.ctx.createBiquadFilter();
        this.musicFilter.type = 'lowpass';
        this.musicFilter.frequency.value = 1350;
        this.musicFilter.Q.value = 0.72;

        this.musicBus.connect(this.musicFilter);
        this.musicFilter.connect(compressor);
        this.sfxBus.connect(compressor);

        // Procedural stereo wooden shrine-hall convolution reverb (~1.0s warm damped tail)
        this.reverbSend = this.ctx.createGain();
        this.reverbSend.gain.value = 0.24;
        try {
          const convolver = this.ctx.createConvolver();
          convolver.buffer = this.buildShrineReverbIR(this.ctx, 1.05);
          const wetFilter = this.ctx.createBiquadFilter();
          wetFilter.type = 'lowpass';
          wetFilter.frequency.value = 3100;
          this.reverbSend.connect(convolver);
          convolver.connect(wetFilter);
          wetFilter.connect(compressor);
        } catch {
          // Graceful dry fallback if ConvolverNode is unavailable
          this.reverbSend.connect(compressor);
        }

        // Send a touch of music & sfx into the shared shrine hall space
        const musicVerbTap = this.ctx.createGain();
        musicVerbTap.gain.value = 0.22;
        this.musicFilter.connect(musicVerbTap);
        musicVerbTap.connect(this.reverbSend);

        this.noiseBuffer = this.buildNoiseBuffer(this.ctx, 2.0);
        this.syncGains();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.ensureMusicLoop();
  }

  private buildNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        // Blend white + soft pink shaping for rich organic foley
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, white * 0.65 + (b0 + b1 + b2) * 0.35));
      }
    }
    return buf;
  }

  private buildShrineReverbIR(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const ir = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, 2.75);
        // Subtle low-pass damping so high frequencies decay faster like warm cedar wood
        const raw = (Math.random() * 2 - 1) * env;
        prev = prev * 0.42 + raw * 0.58;
        data[i] = prev * 0.65;
      }
    }
    return ir;
  }

  private getActiveScale(): number[] {
    return (BIOME_MUSIC[this.musicCtx.mapId ?? 'whispering_grove'] ?? BIOME_MUSIC.whispering_grove).scale;
  }

  private canPlaySfx(key: string, minGapSec: number): boolean {
    if (!this.ctx) return false;
    const now = this.ctx.currentTime;
    const prev = this.lastSfxAt[key] ?? -10;
    if (now - prev < minGapSec) return false;
    this.lastSfxAt[key] = now;
    return true;
  }

  private connectSfx(node: AudioNode, reverbAmount = 0): void {
    if (!this.ctx || !this.sfxBus) return;
    node.connect(this.sfxBus);
    if (reverbAmount > 0 && this.reverbSend) {
      const send = this.ctx.createGain();
      send.gain.value = reverbAmount * (this.muted ? 0 : this.sfxVolume);
      node.connect(send);
      send.connect(this.reverbSend);
    }
  }

  public setMusicContext(next: MusicContext): void {
    this.musicCtx = next;
    if (this.ctx && this.musicFilter) {
      const palette = BIOME_MUSIC[next.mapId ?? 'whispering_grove'] ?? BIOME_MUSIC.whispering_grove;
      const feverBoost = next.feverActive ? 1250 : 0;
      const bossBoost = next.bossPhase2 ? 1100 : next.bossActive ? 520 : 0;
      const flowBoost = Math.min(600, Math.max(0, next.flowCombo - 1) * 140);
      const targetHz = Math.min(4200, palette.baseCutoff + feverBoost + bossBoost + flowBoost);
      this.musicFilter.frequency.setTargetAtTime(targetHz, this.ctx.currentTime, 0.25);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.syncGains();
    return this.muted;
  }

  public destroy(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private syncGains(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.musicBus) {
      this.musicBus.gain.setTargetAtTime(this.muted ? 0 : this.musicVolume, now, 0.05);
    }
    if (this.sfxBus) {
      this.sfxBus.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume, now, 0.03);
    }
  }

  private ensureMusicLoop(): void {
    if (this.musicTimer !== null || typeof window === 'undefined') return;
    // Mellow 86 BPM eighth-note step (~348ms)
    this.musicTimer = window.setInterval(() => this.tickMusicBeat(), 348);
  }

  private tickMusicBeat(): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus || this.muted || this.musicVolume <= 0.01) return;
    if (!this.musicCtx.playing) return;

    const palette = BIOME_MUSIC[this.musicCtx.mapId ?? 'whispering_grove'] ?? BIOME_MUSIC.whispering_grove;
    const now = ctx.currentTime;
    const stepInBar = this.beatCount % 8;
    const chordIdx = Math.floor(this.beatCount / 8) % palette.chords.length;
    const chord = palette.chords[chordIdx];
    const fever = Boolean(this.musicCtx.feverActive);
    const boss = Boolean(this.musicCtx.bossActive);
    const bossP2 = Boolean(this.musicCtx.bossPhase2);

    // Layer 1: Warm Biome Pad on beat 0 of every bar (slightly detuned stereo warmth!)
    if (stepInBar === 0) {
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = palette.padType;
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * 4.5, now);

        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.038, now + 0.2);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.65);

        osc.connect(g);
        g.connect(bus);
        osc.start(now);
        osc.stop(now + 2.75);
      });
    }

    // Layer 2 (Flow Combo >= 2, Fever, or Boss): Biome-authentic koto/kalimba/chime arpeggio
    if ((fever || bossP2 || this.musicCtx.flowCombo >= 2) && (fever || bossP2 || stepInBar % 2 === 0 || stepInBar === 5)) {
      const noteFreq = palette.scale[(this.beatCount + chordIdx * 2) % palette.scale.length] * (fever ? 1.5 : 1);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = fever ? 'triangle' : palette.arpType;
      osc.frequency.setValueAtTime(noteFreq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(fever ? 0.052 : 0.042, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (fever ? 0.38 : 0.52));
      osc.connect(g);
      g.connect(bus);
      osc.start(now);
      osc.stop(now + 0.58);
    }

    // Layer 3 (Brushed lo-fi wood-shaker / hi-hat texture on off-beats!)
    if (this.noiseBuffer && (fever || boss || this.musicCtx.flowCombo >= 2) && (stepInBar % 2 === 1 || bossP2)) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = stepInBar === 3 || stepInBar === 7 ? 5200 : 7200;
      const g = ctx.createGain();
      const accent = stepInBar === 3 || stepInBar === 7 ? 0.022 : 0.012;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(accent * (fever || bossP2 ? 1.35 : 1), now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      src.connect(hp);
      hp.connect(g);
      g.connect(bus);
      src.start(now, Math.random() * 1.4, 0.07);
    }

    // Layer 4 (Flow Combo >= 3, Fever, or Boss Active): Driving Taiko/heartbeat kick + sub pulse!
    const heavyKickBeat =
      stepInBar === 0 ||
      stepInBar === 4 ||
      ((boss || fever) && (stepInBar === 2 || stepInBar === 6)) ||
      (bossP2 && stepInBar === 7);
    if ((fever || this.musicCtx.flowCombo >= 3 || boss) && heavyKickBeat) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const startFreq = bossP2 ? 136 : boss || fever ? 120 : 96;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.14);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(bossP2 ? 0.16 : boss || fever ? 0.14 : 0.09, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      osc.connect(g);
      g.connect(bus);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    this.beatCount += 1;
  }

  public attachToEngine(events: GameEventBus): () => void {
    return events.onAny((ev) => {
      if (ev.type === 'sfx') {
        this.playCombatSfx(ev.kind);
      } else if (ev.type === 'loop_snap') {
        this.playLoopSnap(ev.hits, ev.combo);
      } else if (ev.type === 'ultimate_cast') {
        this.playBossGong(0.14, 165);
        this.chord([0, 2, 4, 5, 7, 9], 0.13);
      } else if (ev.type === 'dash') {
        this.silkWhoosh(0.1);
      } else if (ev.type === 'perfect_dodge') {
        this.templeBell(0.15);
      } else if (ev.type === 'fever_start') {
        this.ripple(0.13);
        this.templeBell(0.11);
        this.chord([0, 2, 4, 7, 9], 0.14);
      } else if (ev.type === 'setpiece') {
        this.playBossGong(0.11, 130);
      } else if (ev.type === 'boss_phase2') {
        this.playBossGong(0.17, 98);
        this.playExplosion(0.12);
      } else if (ev.type === 'blood_pact') {
        this.playBossGong(0.15, 110);
      } else if (ev.type === 'greed_bell') {
        this.templeBell(0.17);
      } else if (ev.type === 'realm_conquered') {
        this.templeBell(0.15);
        this.chord([0, 2, 4, 5, 7, 9], 0.15);
      } else if (ev.type === 'crit_hit') {
        this.glass(8 + (this.step++ % 2), 0.055);
      } else if (ev.type === 'chest_dropped') {
        this.templeBell(0.13);
        this.ripple(0.1);
      } else if (ev.type === 'chest_opened') {
        this.templeBell(0.15);
        this.chord([0, 2, 4, 6, 8, 9], 0.14);
      } else if (ev.type === 'enemy_cleansed') {
        if (ev.isBoss) {
          this.playBossGong(0.15, 146.83);
          this.chord([0, 2, 4, 6, 8], 0.13);
        } else {
          this.glass(this.step++, 0.05);
        }
      } else if (ev.type === 'shockwave') {
        this.ripple(0.075);
      } else if (ev.type === 'level_up') {
        this.templeBell(0.14);
        this.chord([0, 2, 4, 6, 8, 9], 0.14);
      } else if (ev.type === 'gem_pickup') {
        this.gemCascade(ev.kind === 'essence' || ev.kind === 'shard');
      } else if (ev.type === 'ward_block') {
        if (ev.kind === 'smoke') {
          this.silkWhoosh(0.13);
        } else {
          this.templeBell(0.14);
        }
      } else if (ev.type === 'player_hit') {
        this.playPlayerHit();
      } else if (ev.type === 'boss_spawn') {
        this.playBossGong(0.15, 110);
      } else if (ev.type === 'shrine_activated') {
        this.templeBell(0.11);
        this.chord([1, 3, 5, 8], 0.12);
      } else if (ev.type === 'crystal_shattered') {
        this.playIceShatter(0.1);
      } else if (ev.type === 'map_event_start') {
        this.playBossGong(0.12, 165);
        this.ripple(0.11);
      } else if (ev.type === 'map_event_complete') {
        this.templeBell(0.12);
        this.chord([0, 2, 4, 6, 9], 0.13);
      }
    });
  }

  /** Route bespoke class weapon & spell foley cues with clean per-category rate limiting */
  public playCombatSfx(kind: CombatSfxKind): void {
    if (kind === 'slash') this.playSlash();
    else if (kind === 'ballista') this.playBallista();
    else if (kind === 'explosion') this.playExplosion();
    else if (kind === 'ice') this.playIceShatter();
    else if (kind === 'electric') this.playElectric();
    else if (kind === 'slam') this.playEarthSlam();
  }

  /** Metallic katana / war-axe slice: bandpass wind cut + resonant steel ring */
  public playSlash(volume = 0.085): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    if (!this.canPlaySfx('slash', 0.065)) return;
    const now = ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 2.6;
      bp.frequency.setValueAtTime(1650 * jitter, now);
      bp.frequency.exponentialRampToValueAtTime(4600 * jitter, now + 0.085);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(volume, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      src.connect(bp);
      bp.connect(g);
      this.connectSfx(g, 0.12);
      src.start(now, Math.random() * 1.5, 0.13);
    }

    // Subtle forged-steel ring overtone
    const ring = ctx.createOscillator();
    const rg = ctx.createGain();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(1520 * jitter, now);
    ring.frequency.exponentialRampToValueAtTime(980 * jitter, now + 0.09);
    rg.gain.setValueAtTime(0.0001, now);
    rg.gain.linearRampToValueAtTime(volume * 0.35, now + 0.005);
    rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    ring.connect(rg);
    this.connectSfx(rg, 0.15);
    ring.start(now);
    ring.stop(now + 0.11);
  }

  /** Wooden crossbow snap + taut bowstring twang for Ballistas & Mortars */
  public playBallista(volume = 0.08): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    if (!this.canPlaySfx('ballista', 0.08)) return;
    const now = ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;

    // Wooden latch knock
    const wood = ctx.createOscillator();
    const wg = ctx.createGain();
    wood.type = 'sine';
    wood.frequency.setValueAtTime(195 * jitter, now);
    wood.frequency.exponentialRampToValueAtTime(74, now + 0.065);
    wg.gain.setValueAtTime(0.0001, now);
    wg.gain.linearRampToValueAtTime(volume, now + 0.004);
    wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    wood.connect(wg);
    this.connectSfx(wg, 0.1);
    wood.start(now);
    wood.stop(now + 0.09);

    // Taut silk bowstring twang
    const str = ctx.createOscillator();
    const sg = ctx.createGain();
    str.type = 'triangle';
    str.frequency.setValueAtTime(380 * jitter, now);
    str.frequency.exponentialRampToValueAtTime(215 * jitter, now + 0.12);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(volume * 0.55, now + 0.006);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    str.connect(sg);
    this.connectSfx(sg, 0.16);
    str.start(now);
    str.stop(now + 0.14);
  }

  /** Deep fiery boom for Pyroblast, Meteors, Mortar Shells & Boss Enrage */
  public playExplosion(volume = 0.115): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    if (!this.canPlaySfx('explosion', 0.09)) return;
    const now = ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    // Sub-bass punch drop
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(122 * jitter, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.28);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(volume, now + 0.008);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    sub.connect(sg);
    this.connectSfx(sg, 0.25);
    sub.start(now);
    sub.stop(now + 0.36);

    // Warm lowpass-swept fire burst noise
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1150 * jitter, now);
      lp.frequency.exponentialRampToValueAtTime(150, now + 0.32);

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(volume * 0.85, now + 0.012);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

      src.connect(lp);
      lp.connect(ng);
      this.connectSfx(ng, 0.3);
      src.start(now, Math.random() * 1.2, 0.38);
    }
  }

  /** Brittle crystalline ice shatter + micro-staggered glass harmonics */
  public playIceShatter(volume = 0.085): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    if (!this.canPlaySfx('ice', 0.08)) return;
    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3400;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(volume * 0.65, now + 0.004);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      src.connect(hp);
      hp.connect(ng);
      this.connectSfx(ng, 0.22);
      src.start(now, Math.random() * 1.4, 0.16);
    }

    const freqs = [2217, 2793, 3520];
    freqs.forEach((base, i) => {
      const t0 = now + i * 0.018;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * (0.95 + Math.random() * 0.12), t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(volume * (0.5 - i * 0.1), t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      osc.connect(g);
      this.connectSfx(g, 0.3);
      osc.start(t0);
      osc.stop(t0 + 0.25);
    });
  }

  /** High-voltage storm crackle + electric zap sweep for Railguns, EMP & Prisms */
  public playElectric(volume = 0.085): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    if (!this.canPlaySfx('electric', 0.075)) return;
    const now = ctx.currentTime;
    const jitter = 0.9 + Math.random() * 0.2;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2850 * jitter;
      bp.Q.value = 4.0;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(volume * 0.78, now + 0.005);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      src.connect(bp);
      bp.connect(ng);
      this.connectSfx(ng, 0.2);
      src.start(now, Math.random() * 1.4, 0.15);
    }

    const zap = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const zg = ctx.createGain();
    zap.type = 'sawtooth';
    zap.frequency.setValueAtTime(1480 * jitter, now);
    zap.frequency.exponentialRampToValueAtTime(290 * jitter, now + 0.12);
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    zg.gain.setValueAtTime(0.0001, now);
    zg.gain.linearRampToValueAtTime(volume * 0.36, now + 0.004);
    zg.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    zap.connect(lp);
    lp.connect(zg);
    this.connectSfx(zg, 0.18);
    zap.start(now);
    zap.stop(now + 0.15);
  }

  /** Heavy grounded Warrior / Golem earth-crater slam */
  public playEarthSlam(volume = 0.115): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    if (!this.canPlaySfx('slam', 0.085)) return;
    const now = ctx.currentTime;

    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(140, now);
    thump.frequency.exponentialRampToValueAtTime(36, now + 0.19);
    tg.gain.setValueAtTime(0.0001, now);
    tg.gain.linearRampToValueAtTime(volume, now + 0.005);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    thump.connect(tg);
    this.connectSfx(tg, 0.22);
    thump.start(now);
    thump.stop(now + 0.26);

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(440, now);
      bp.frequency.exponentialRampToValueAtTime(125, now + 0.22);
      bp.Q.value = 1.4;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(volume * 0.72, now + 0.008);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      src.connect(bp);
      bp.connect(ng);
      this.connectSfx(ng, 0.22);
      src.start(now, Math.random() * 1.2, 0.28);
    }
  }

  /** Tactile Silk Loop-Snap: taut whip-crack transient + radiant harmonic chord bloom */
  public playLoopSnap(hits: number, combo: number): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;

    // Crisp silk whip-crack transient
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, now);
      bp.frequency.exponentialRampToValueAtTime(900, now + 0.075);
      bp.Q.value = 2.0;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(hits >= 4 ? 0.11 : 0.075, now + 0.004);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      src.connect(bp);
      bp.connect(ng);
      this.connectSfx(ng, 0.25);
      src.start(now, Math.random() * 1.4, 0.1);
    }

    const lift = Math.min(4, Math.max(0, combo - 1));
    this.chord([lift, lift + 2, lift + 4, Math.min(9, 5 + combo)], hits >= 4 ? 0.125 : 0.1);
    if (hits >= 4) this.ripple(0.1);
  }

  /** Heavy dull thud when the player takes damage */
  private playPlayerHit(): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.18);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.13, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(g);
    this.connectSfx(g, 0.14);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  /** Deep resonant bronze temple gong with inharmonic bell overtones for Boss Phase II / Blood Pact */
  public playBossGong(volume = 0.15, rootHz = 110): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;
    const partials: readonly [number, number, number][] = [
      [1.0, 1.45, 1.0],
      [1.51, 1.1, 0.52],
      [2.38, 0.85, 0.34],
      [3.21, 0.6, 0.18],
    ];
    for (const [mult, dur, amp] of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = mult === 1.0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(rootHz * mult, now);
      osc.frequency.exponentialRampToValueAtTime(rootHz * mult * 0.985, now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(volume * amp, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      this.connectSfx(g, 0.48);
      osc.start(now);
      osc.stop(now + dur + 0.06);
    }
  }

  public note(index: number, volume = 0.09, duration = 0.55): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;
    if (now - this.lastNoteAt < 0.03) return;
    this.lastNoteAt = now;

    const scale = this.getActiveScale();
    const freq = scale[((index % scale.length) + scale.length) % scale.length];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    this.connectSfx(gain, 0.25);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  public glass(index: number, volume = 0.06): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;
    if (now - this.lastNoteAt < 0.032) return;
    this.lastNoteAt = now;

    const scale = this.getActiveScale();
    const freq = scale[((index % scale.length) + scale.length) % scale.length] * 1.5;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    osc.connect(gain);
    this.connectSfx(gain, 0.28);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public ripple(volume = 0.08): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(293.66, now);
    osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.24);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    osc.connect(gain);
    this.connectSfx(gain, 0.35);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public chord(indices: number[], volume = 0.1): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;
    const scale = this.getActiveScale();

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(scale[0] * 0.5, now);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(volume * 0.8, now + 0.022);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);
    sub.connect(subGain);
    this.connectSfx(subGain, 0.32);
    sub.start(now);
    sub.stop(now + 0.88);

    indices.forEach((idx, i) => {
      const freq = scale[((idx % scale.length) + scale.length) % scale.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.045;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.88);

      osc.connect(gain);
      this.connectSfx(gain, 0.38);
      osc.start(start);
      osc.stop(start + 0.94);
    });
  }

  /** Rising pentatonic harp cascade when vacuuming clusters of XP/Essence gems! */
  public gemCascade(isEssence: boolean): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;
    if (now - this.lastGemAt < 0.042) return;
    if (now - this.lastGemAt > 0.48) {
      this.gemCombo = 0;
    } else {
      this.gemCombo = Math.min(14, this.gemCombo + 1);
    }
    this.lastGemAt = now;

    const scale = this.getActiveScale();
    const scaleIdx = this.gemCombo % scale.length;
    const octaveBoost = this.gemCombo >= scale.length ? 2 : isEssence ? 1.5 : 1;
    const freq = scale[scaleIdx] * octaveBoost;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isEssence ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const vol = isEssence ? 0.064 : 0.038 + Math.min(0.026, this.gemCombo * 0.0024);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);

    osc.connect(gain);
    this.connectSfx(gain, 0.26);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  /** Crisp stereo silk wind-cut swoosh + shimmer glide for Active Dash */
  public silkWhoosh(volume = 0.095): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.8;
      bp.frequency.setValueAtTime(650, now);
      bp.frequency.exponentialRampToValueAtTime(2450, now + 0.065);
      bp.frequency.exponentialRampToValueAtTime(580, now + 0.18);

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(volume * 0.9, now + 0.02);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);

      src.connect(bp);
      bp.connect(ng);
      this.connectSfx(ng, 0.25);
      src.start(now, Math.random() * 1.4, 0.22);
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.16);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume * 0.42, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
    osc.connect(gain);
    this.connectSfx(gain, 0.22);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  /** Resonant shrine bell with authentic inharmonic bronze overtones + hall reverb */
  public templeBell(volume = 0.14): void {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.sfxBus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;
    const base = 783.99; // G5 bright bronze shrine bell
    const partials: readonly [number, number, number][] = [
      [1.0, 0.85, 1.0],
      [2.0, 0.62, 0.48],
      [2.76, 0.48, 0.3],
      [4.07, 0.34, 0.16],
    ];
    for (const [mult, dur, ratio] of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * mult, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume * ratio, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      this.connectSfx(gain, 0.5);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }
  }
}
