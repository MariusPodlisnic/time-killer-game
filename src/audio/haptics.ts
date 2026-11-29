import type { GameEventBus } from '../core/types';

/**
 * Lightweight haptics wrapper. Uses Vibration API in mobile browsers now,
 * and swaps seamlessly to @capacitor/haptics when packaging for Android.
 */
export function attachHaptics(events: GameEventBus): () => void {
  const pulse = (ms: number) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignore browser autoplay restrictions
      }
    }
  };

  return events.onAny((ev) => {
    if (ev.type === 'loop_snap') pulse(ev.hits >= 6 ? 28 : 16);
    else if (ev.type === 'enemy_cleansed' && ev.isBoss) pulse(45);
    else if (ev.type === 'player_hit') pulse(22);
  });
}
