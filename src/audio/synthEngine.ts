import type { GameEventBus, UserSettings } from '../core/types';

// D-major / B-minor warm lo-fi pentatonic scale
const SCALE_HZ = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0, 987.77];

// Cozy 4-chord lo-fi progression (Dmaj9 -> Bm9 -> Gmaj7 -> A13sus4)
const LOFI_CHORDS: number[][] = [
  [146.83, 220.0, 277.18, 329.63],
  [123.47, 185.0, 246.94, 293.66],
  [98.0, 196.0, 246.94, 369.99],
  [110.0, 220.0, 293.66, 329.63],
];

export interface MusicContext {
  playing: boolean;
  flowCombo: number;
  bossActive: boolean;
  feverActive?: boolean;
}

/**
 * Adaptive Procedural Lo-Fi Synth Engine.
 * Zero MP3 bloat: warm filtered Rhodes pads + dynamic Flow Combo arpeggios + Boss pulse.
 */
export class SynthEngine {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;

  private musicVolume = 0.55;
  private sfxVolume = 0.85;
  private muted = false;
  private lastNoteAt = 0;
  private step = 0;
  private gemCombo = 0;
  private lastGemAt = 0;

  private musicTimer: number | null = null;
  private beatCount = 0;
  private musicCtx: MusicContext = { playing: false, flowCombo: 1, bossActive: false, feverActive: false };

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
        this.musicBus = this.ctx.createGain();
        this.sfxBus = this.ctx.createGain();

        // Warm lo-fi low-pass filter on the music bus!
        const warmFilter = this.ctx.createBiquadFilter();
        warmFilter.type = 'lowpass';
        warmFilter.frequency.value = 1350;
        warmFilter.Q.value = 0.7;

        this.musicBus.connect(warmFilter);
        warmFilter.connect(this.ctx.destination);
        this.sfxBus.connect(this.ctx.destination);
        this.syncGains();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.ensureMusicLoop();
  }

  public setMusicContext(next: MusicContext): void {
    this.musicCtx = next;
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

    const now = ctx.currentTime;
    const stepInBar = this.beatCount % 8;
    const chordIdx = Math.floor(this.beatCount / 8) % LOFI_CHORDS.length;
    const chord = LOFI_CHORDS[chordIdx];

    // Layer 1: Warm Dreamy Lo-Fi Pad on beat 0 of every bar
    if (stepInBar === 0) {
      for (const freq of chord) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.042, now + 0.18);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.65);

        osc.connect(g);
        g.connect(bus);
        osc.start(now);
        osc.stop(now + 2.75);
      }
    }

    // Layer 2 (Flow Combo >= 2 or Fever): Sparkling pentatonic kalimba arpeggio (double-time in Fever!)
    const fever = Boolean(this.musicCtx.feverActive);
    if ((fever || this.musicCtx.flowCombo >= 2) && (fever || stepInBar % 2 === 0 || stepInBar === 5)) {
      const noteFreq = SCALE_HZ[(this.beatCount + chordIdx * 2) % SCALE_HZ.length] * (fever ? 1.5 : 1);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = fever ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(noteFreq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(fever ? 0.055 : 0.045, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (fever ? 0.42 : 0.55));
      osc.connect(g);
      g.connect(bus);
      osc.start(now);
      osc.stop(now + 0.6);
    }

    // Layer 3 (Flow Combo >= 3, Fever, or Boss Active): Driving heartbeat kick + sub bass!
    if (
      (fever || this.musicCtx.flowCombo >= 3 || this.musicCtx.bossActive) &&
      (stepInBar === 0 || stepInBar === 4 || ((this.musicCtx.bossActive || fever) && (stepInBar === 2 || stepInBar === 6)))
    ) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const startFreq = this.musicCtx.bossActive || fever ? 122 : 95;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(this.musicCtx.bossActive || fever ? 0.145 : 0.09, now + 0.01);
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
      if (ev.type === 'loop_snap') {
        const lift = Math.min(4, ev.combo - 1);
        this.chord([lift, lift + 2, lift + 4, Math.min(9, 5 + ev.combo)], 0.12);
        if (ev.hits >= 4) this.ripple(0.11);
      } else if (ev.type === 'ultimate_cast') {
        this.ripple(0.13);
        this.chord([0, 2, 4, 5, 7, 9], 0.14);
      } else if (ev.type === 'dash') {
        this.silkWhoosh(0.09);
      } else if (ev.type === 'perfect_dodge') {
        this.templeBell(0.14);
      } else if (ev.type === 'fever_start') {
        this.ripple(0.14);
        this.chord([0, 2, 4, 7, 9], 0.15);
      } else if (ev.type === 'setpiece') {
        this.ripple(0.1);
      } else if (ev.type === 'boss_phase2') {
        this.chord([0, 1, 4, 7], 0.14);
      } else if (ev.type === 'blood_pact') {
        this.chord([0, 1, 3, 6], 0.13);
      } else if (ev.type === 'greed_bell') {
        this.templeBell(0.16);
      } else if (ev.type === 'realm_conquered') {
        this.chord([0, 2, 4, 5, 7, 9], 0.16);
      } else if (ev.type === 'crit_hit') {
        this.glass(8 + (this.step++ % 2), 0.055);
      } else if (ev.type === 'chest_opened') {
        this.chord([0, 2, 4, 6, 8, 9], 0.13);
      } else if (ev.type === 'enemy_cleansed') {
        if (ev.isBoss) {
          this.chord([0, 2, 4, 6, 8], 0.13);
        } else {
          this.glass(this.step++, 0.055);
        }
      } else if (ev.type === 'shockwave') {
        this.ripple(0.08);
      } else if (ev.type === 'level_up') {
        this.chord([2, 4, 6, 8], 0.11);
      } else if (ev.type === 'gem_pickup') {
        this.gemCascade(ev.kind === 'essence');
      } else if (ev.type === 'player_hit') {
        this.note(0, 0.1, 0.28);
      } else if (ev.type === 'boss_spawn') {
        this.chord([0, 1, 3], 0.11);
      } else if (ev.type === 'shrine_activated') {
        this.chord([1, 3, 5, 8], 0.12);
      } else if (ev.type === 'crystal_shattered') {
        this.glass(6, 0.08);
        this.glass(9, 0.07);
      } else if (ev.type === 'map_event_start') {
        this.ripple(0.09);
      } else if (ev.type === 'map_event_complete') {
        this.chord([0, 2, 4, 6, 9], 0.13);
      }
    });
  }

  public note(index: number, volume = 0.09, duration = 0.55): void {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (this.muted || !ctx || !bus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;
    if (now - this.lastNoteAt < 0.03) return;
    this.lastNoteAt = now;

    const freq = SCALE_HZ[((index % SCALE_HZ.length) + SCALE_HZ.length) % SCALE_HZ.length];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  public glass(index: number, volume = 0.06): void {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (this.muted || !ctx || !bus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;
    if (now - this.lastNoteAt < 0.032) return;
    this.lastNoteAt = now;

    const freq = SCALE_HZ[((index % SCALE_HZ.length) + SCALE_HZ.length) % SCALE_HZ.length] * 1.5;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public ripple(volume = 0.08): void {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (this.muted || !ctx || !bus || this.sfxVolume <= 0.01) return;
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
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public chord(indices: number[], volume = 0.1): void {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (this.muted || !ctx || !bus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(146.83, now);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(volume * 0.85, now + 0.025);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    sub.connect(subGain);
    subGain.connect(bus);
    sub.start(now);
    sub.stop(now + 0.9);

    indices.forEach((idx, i) => {
      const freq = SCALE_HZ[((idx % SCALE_HZ.length) + SCALE_HZ.length) % SCALE_HZ.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.05;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 0.95);
    });
  }

  /** Rising pentatonic harp cascade when vacuuming clusters of XP/Essence gems! */
  public gemCascade(isEssence: boolean): void {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (this.muted || !ctx || !bus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;
    if (now - this.lastGemAt < 0.042) return;
    if (now - this.lastGemAt > 0.48) {
      this.gemCombo = 0;
    } else {
      this.gemCombo = Math.min(14, this.gemCombo + 1);
    }
    this.lastGemAt = now;

    const scaleIdx = this.gemCombo % SCALE_HZ.length;
    const octaveBoost = this.gemCombo >= SCALE_HZ.length ? 2 : isEssence ? 1.5 : 1;
    const freq = SCALE_HZ[scaleIdx] * octaveBoost;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isEssence ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const vol = isEssence ? 0.068 : 0.042 + Math.min(0.028, this.gemCombo * 0.0025);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  /** Crisp silk wind-cut swoosh for Active Dash */
  public silkWhoosh(volume = 0.09): void {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (this.muted || !ctx || !bus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.16);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /** Resonant high shrine bell + harmonic shimmer for Perfect Dodge ("Graze")! */
  public templeBell(volume = 0.14): void {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (this.muted || !ctx || !bus || this.sfxVolume <= 0.01) return;
    const now = ctx.currentTime;
    for (const [freq, dur, ratio] of [
      [880, 0.72, 1.0],
      [1318.5, 0.55, 0.55],
      [1760, 0.42, 0.32],
    ] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume * ratio, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + dur + 0.04);
    }
  }
}
