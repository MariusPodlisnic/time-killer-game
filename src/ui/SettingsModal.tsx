import { useState } from 'react';
import type { UserSettings } from '../core/types';
import { HankoSeal, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';
import { SettingsControls } from './SettingsControls';

interface SettingsModalProps {
  settings: UserSettings;
  onUpdateSettings: (partial: Partial<UserSettings>) => void;
  onResetSave: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onUpdateSettings,
  onResetSave,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#100c14]/78 p-4 backdrop-blur-xs">
      <SanctuaryPanel className="flex w-full max-w-sm flex-col gap-3 p-5">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2">
            <HankoSeal size={22} />
            <h2 className="font-display text-xl font-black text-[#1c161f]">Settings</h2>
          </div>
          <p className="mt-0.5 text-[11px] font-medium text-[#5a4e42]">
            Tune soundscape, haptics & comfort
          </p>
          <OrnamentalDivider className="mt-2 w-40" />
        </div>

        <SettingsControls settings={settings} onChange={onUpdateSettings} />

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-full rounded-lg border border-[#cf3a2b]/40 bg-[#cf3a2b]/10 py-2 text-[11px] font-extrabold text-[#8c1d13] transition active:scale-98"
          >
            Reset Save Progress
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="btn-ink flex-1 rounded-lg py-2 text-[11px] font-bold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onResetSave();
                setConfirmReset(false);
                onClose();
              }}
              className="btn-vermilion flex-1 rounded-lg py-2 text-[11px] font-black"
            >
              Confirm Reset
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="btn-vermilion font-display mt-0.5 w-full rounded-lg py-2.5 text-xs font-black tracking-[0.16em] uppercase"
        >
          Done
        </button>
      </SanctuaryPanel>
    </div>
  );
}
