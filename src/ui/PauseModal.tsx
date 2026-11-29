import type { RunState, UserSettings } from '../core/types';
import { SettingsControls } from './SettingsControls';

interface PauseModalProps {
  run: RunState;
  settings: UserSettings;
  onUpdateSettings: (partial: Partial<UserSettings>) => void;
  onResume: () => void;
  onEndAndBank: () => void;
}

export function PauseModal({
  run,
  settings,
  onUpdateSettings,
  onResume,
  onEndAndBank,
}: PauseModalProps) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#060614]/82 p-4 backdrop-blur-md">
      <div className="flex w-full max-w-sm flex-col gap-3 rounded-3xl border border-sky-200/25 bg-slate-950/95 p-5 shadow-2xl">
        <div className="text-center">
          <div className="text-lg font-black tracking-wide text-white">WEAVE PAUSED</div>
          <p className="text-xs text-indigo-300">
            Level {run.level} • {run.kills} Cleansed • +{Math.floor(run.runEssence)} ✦ Bankable
          </p>
        </div>

        <SettingsControls settings={settings} onChange={onUpdateSettings} />

        <button
          type="button"
          onClick={onResume}
          className="w-full rounded-2xl border border-sky-300/60 bg-gradient-to-r from-sky-500/45 to-fuchsia-500/50 py-3.5 text-sm font-black tracking-wider text-white active:scale-95"
        >
          RESUME WEAVE →
        </button>

        <button
          type="button"
          onClick={onEndAndBank}
          className="w-full rounded-2xl border border-amber-300/35 bg-amber-500/12 py-2.5 text-xs font-extrabold text-amber-200 active:scale-95"
        >
          End Run & Bank +{Math.floor(run.runEssence)} ✦
        </button>
      </div>
    </div>
  );
}
