import { useState } from 'react';
import type { UserSettings } from '../core/types';
import { OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';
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
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#100d14]/84 p-4 backdrop-blur-sm">
      <SanctuaryPanel className="flex w-full max-w-sm flex-col gap-3 p-5">
        <div className="text-center">
          <h2 className="font-display text-lg font-black tracking-[0.08em] text-[#fffaf2]">SETTINGS</h2>
          <p className="text-[11px] text-[#b6aa98]">Tune soundscape, haptics & comfort</p>
          <OrnamentalDivider className="mx-auto mt-2 w-40" />
        </div>

        <SettingsControls settings={settings} onChange={onUpdateSettings} />

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-full rounded-xl border border-rose-400/30 bg-rose-500/10 py-2 text-[11px] font-bold text-rose-300 active:scale-95"
          >
            Reset Progress
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="btn-lacquer flex-1 rounded-xl py-2 text-[11px] font-bold"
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
              className="flex-1 rounded-xl border border-rose-400/60 bg-rose-500/30 py-2 text-[11px] font-black text-rose-100"
            >
              Confirm Reset
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="btn-gilded font-display mt-1 w-full rounded-2xl py-3 text-xs font-black tracking-[0.2em] uppercase active:scale-95"
        >
          Done
        </button>
      </SanctuaryPanel>
    </div>
  );
}
