import type { GameEventBus } from '../core/types';

/**
 * Haptics wrapper that respects UserSettings.hapticsEnabled.
 * Uses Vibration API in mobile browsers and swaps cleanly to @capacitor/haptics in Milestone 6.
 */
export function attachHaptics(events: GameEventBus, isEnabled: () => boolean): () => void {
  const pulse = (ms: number) => {
    if (!isEnabled()) return;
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
    else if (ev.type === 'ultimate_cast') pulse(38);
    else if (ev.type === 'enemy_cleansed' && ev.isBoss) pulse(45);
    else if (ev.type === 'player_hit') pulse(22);
  });
}
