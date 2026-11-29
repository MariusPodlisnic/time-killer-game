import type { RunState, UserSettings } from '../core/types';
import { OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';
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
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#060510]/85 p-4 backdrop-blur-md">
      <SanctuaryPanel className="flex w-full max-w-sm flex-col gap-3 p-5">
        <div className="text-center">
          <div className="font-display text-lg font-black tracking-[0.18em] text-[#fbe8b6]">
            WEAVE PAUSED
          </div>
          <p className="mt-0.5 text-xs text-[#b8ae9e]">
            LV {run.level} • {run.kills} Cleansed • +{Math.floor(run.runEssence)} ✦ Bankable
          </p>
          <OrnamentalDivider className="mx-auto mt-2 w-40" />
        </div>

        <SettingsControls settings={settings} onChange={onUpdateSettings} />

        <button
          type="button"
          onClick={onResume}
          className="btn-gilded font-display w-full rounded-2xl py-3.5 text-sm font-black tracking-[0.18em] active:scale-95"
        >
          RESUME WEAVE ✦
        </button>

        <button
          type="button"
          onClick={onEndAndBank}
          className="btn-lacquer w-full rounded-2xl py-2.5 text-xs font-extrabold text-[#fbe8b6] active:scale-95"
        >
          End Run & Bank +{Math.floor(run.runEssence)} ✦
        </button>
      </SanctuaryPanel>
    </div>
  );
}
