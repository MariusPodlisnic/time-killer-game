import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import type { GameEventBus } from '../core/types';

/**
 * Native Android Haptics via @capacitor/haptics with clean mobile-browser fallback.
 * Respects UserSettings.hapticsEnabled at all times.
 */
export function attachHaptics(events: GameEventBus, isEnabled: () => boolean): () => void {
  const isNative = Capacitor.isNativePlatform();

  const trigger = (style: ImpactStyle, webMs: number) => {
    if (!isEnabled()) return;
    if (isNative) {
      Haptics.impact({ style }).catch(() => {});
      return;
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(webMs);
      } catch {
        // Ignore browser autoplay restrictions
      }
    }
  };

  return events.onAny((ev) => {
    if (ev.type === 'loop_snap') {
      trigger(ev.hits >= 6 ? ImpactStyle.Heavy : ImpactStyle.Medium, ev.hits >= 6 ? 28 : 16);
    } else if (ev.type === 'ultimate_cast') {
      trigger(ImpactStyle.Heavy, 38);
    } else if (ev.type === 'chest_opened' || ev.type === 'shrine_activated' || ev.type === 'map_event_complete') {
      trigger(ImpactStyle.Medium, 24);
    } else if (ev.type === 'crystal_shattered') {
      trigger(ImpactStyle.Light, 14);
    } else if (ev.type === 'enemy_cleansed' && ev.isBoss) {
      trigger(ImpactStyle.Heavy, 45);
    } else if (ev.type === 'player_hit') {
      trigger(ImpactStyle.Light, 20);
    }
  });
}
