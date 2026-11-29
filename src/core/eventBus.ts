import type { GameEvent, GameEventBus } from './types';

export function createEventBus(): GameEventBus {
  const typed = new Map<GameEvent['type'], Set<(event: GameEvent) => void>>();
  const anyListeners = new Set<(event: GameEvent) => void>();

  return {
    on(type, listener) {
      let set = typed.get(type);
      if (!set) {
        set = new Set();
        typed.set(type, set);
      }
      const fn = listener as (event: GameEvent) => void;
      set.add(fn);
      return () => {
        set?.delete(fn);
      };
    },
    onAny(listener) {
      anyListeners.add(listener);
      return () => {
        anyListeners.delete(listener);
      };
    },
    emit(event) {
      const set = typed.get(event.type);
      if (set) {
        for (const fn of set) fn(event);
      }
      for (const fn of anyListeners) fn(event);
    },
    clear() {
      typed.clear();
      anyListeners.clear();
    },
  };
}
