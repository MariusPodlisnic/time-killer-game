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
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#100d14]/84 p-4 backdrop-blur-sm">
      <SanctuaryPanel className="flex w-full max-w-sm flex-col gap-3 p-5">
        <div className="text-center">
          <div className="font-display text-xl font-black tracking-[0.08em] text-[#fffaf2]">
            PAUSED
          </div>
          <p className="mt-0.5 font-mono text-xs text-[#b6aa98]">
            LV {run.level} • {run.kills} Cleansed • +{Math.floor(run.runEssence)} Essence
          </p>
          <OrnamentalDivider className="mx-auto mt-2 w-40" />
        </div>

        <SettingsControls settings={settings} onChange={onUpdateSettings} />

        <button
          type="button"
          onClick={onResume}
          className="btn-gilded font-display w-full rounded-xl py-3.5 text-sm font-black tracking-[0.14em] uppercase"
        >
          Resume
        </button>

        <button
          type="button"
          onClick={onEndAndBank}
          className="btn-lacquer w-full rounded-xl py-2.5 text-xs font-extrabold text-[#f2d594]"
        >
          End Run & Bank +{Math.floor(run.runEssence)} Essence
        </button>
      </SanctuaryPanel>
    </div>
  );
}
