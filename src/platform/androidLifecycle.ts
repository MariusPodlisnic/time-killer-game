import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

export interface AndroidLifecycleCallbacks {
  onBackButton: () => void;
  onBackground: () => void;
}

/**
 * Wires native Android hardware back button, auto-pause on app switch/screen lock,
 * and dark OLED status bar styling when running inside Capacitor.
 */
export function attachAndroidLifecycle(callbacks: AndroidLifecycleCallbacks): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  StatusBar.setBackgroundColor({ color: '#060613' }).catch(() => {});

  const backPromise = CapApp.addListener('backButton', () => {
    callbacks.onBackButton();
  });

  const statePromise = CapApp.addListener('appStateChange', ({ isActive }) => {
    if (!isActive) {
      callbacks.onBackground();
    }
  });

  return () => {
    backPromise.then((h) => h.remove()).catch(() => {});
    statePromise.then((h) => h.remove()).catch(() => {});
  };
}
