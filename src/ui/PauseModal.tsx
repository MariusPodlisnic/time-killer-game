import type { RunState, UserSettings } from '../core/types';
import { HankoSeal, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';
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
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#100c14]/78 p-4 backdrop-blur-xs">
      <SanctuaryPanel className="flex w-full max-w-sm flex-col gap-3 p-5">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2">
            <HankoSeal size={22} />
            <h2 className="font-display text-xl font-black text-[#1c161f]">Paused</h2>
          </div>
          <p className="mt-0.5 font-mono text-[11px] font-bold text-[#5a4e42]">
            LV {run.level} · {run.kills} Cleansed · +{Math.floor(run.runEssence)} Essence
          </p>
          <OrnamentalDivider className="mt-2 w-40" />
        </div>

        <SettingsControls settings={settings} onChange={onUpdateSettings} />

        <button
          type="button"
          onClick={onResume}
          className="btn-vermilion font-display w-full rounded-lg py-3 text-sm font-black tracking-[0.14em] uppercase"
        >
          Resume
        </button>

        <button
          type="button"
          onClick={onEndAndBank}
          className="btn-ink w-full rounded-lg py-2.5 text-xs font-extrabold"
        >
          End Run & Bank +{Math.floor(run.runEssence)} Essence
        </button>
      </SanctuaryPanel>
    </div>
  );
}
