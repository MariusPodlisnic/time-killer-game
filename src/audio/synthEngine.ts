import type { GameEventBus } from '../core/types';

// D-major / B-minor warm lo-fi pentatonic scale
const SCALE_HZ = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0, 987.77];

export class SynthEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastNoteAt = 0;
  private step = 0;

  public unlock(): void {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public attachToEngine(events: GameEventBus): () => void {
    return events.onAny((ev) => {
      if (ev.type === 'loop_snap') {
        this.chord([0, 2, 4, Math.min(9, 4 + ev.combo)], 0.11);
      } else if (ev.type === 'ultimate_cast') {
        this.chord([0, 2, 4, 5, 7, 9], 0.14);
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
        if (ev.kind === 'essence') this.note(7, 0.06, 0.35);
      } else if (ev.type === 'player_hit') {
        this.note(0, 0.1, 0.28);
      } else if (ev.type === 'boss_spawn') {
        this.chord([0, 1, 3], 0.11);
      }
    });
  }

  public note(index: number, volume = 0.09, duration = 0.55): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastNoteAt < 0.03) return;
    this.lastNoteAt = now;

    const freq = SCALE_HZ[((index % SCALE_HZ.length) + SCALE_HZ.length) % SCALE_HZ.length];
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  public glass(index: number, volume = 0.06): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastNoteAt < 0.032) return;
    this.lastNoteAt = now;

    const freq = SCALE_HZ[((index % SCALE_HZ.length) + SCALE_HZ.length) % SCALE_HZ.length] * 1.5;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public ripple(volume = 0.08): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(293.66, now);
    osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.24);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public chord(indices: number[], volume = 0.1): void {
    const ctx = this.ctx;
    if (this.muted || !ctx) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(146.83, now);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(volume * 0.85, now + 0.025);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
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
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.95);
    });
  }
}
