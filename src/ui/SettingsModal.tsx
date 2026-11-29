import type { UserSettings } from '../core/types';
import { SettingsControls } from './SettingsControls';

interface SettingsModalProps {
  settings: UserSettings;
  onUpdateSettings: (partial: Partial<UserSettings>) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onUpdateSettings, onClose }: SettingsModalProps) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#060614]/84 p-4 backdrop-blur-md">
      <div className="flex w-full max-w-sm flex-col gap-3 rounded-3xl border border-sky-200/20 bg-slate-950/95 p-5 shadow-2xl">
        <div className="text-center">
          <h2 className="text-lg font-black tracking-wide text-white">SETTINGS</h2>
          <p className="text-xs text-indigo-300">Tune audio, haptics & comfort</p>
        </div>

        <SettingsControls settings={settings} onChange={onUpdateSettings} />

        <button
          type="button"
          onClick={onClose}
          className="mt-1 w-full rounded-2xl border border-sky-300/45 bg-gradient-to-r from-sky-500/35 to-fuchsia-500/35 py-3 text-xs font-extrabold tracking-wider text-white uppercase active:scale-95"
        >
          Done
        </button>
      </div>
    </div>
  );
}
