import type { UserSettings } from '../core/types';

interface SettingsControlsProps {
  settings: UserSettings;
  onChange: (partial: Partial<UserSettings>) => void;
}

export function SettingsControls({ settings, onChange }: SettingsControlsProps) {
  return (
    <div className="washi-card flex flex-col gap-3 rounded-lg p-3.5">
      <label className="flex flex-col gap-1">
        <div className="flex justify-between text-xs font-bold text-[#1c161f]">
          <span>Sanctuary Music</span>
          <span className="font-mono font-extrabold text-[#7a1b12]">
            {Math.round(settings.musicVolume * 100)}%
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(settings.musicVolume * 100)}
          onChange={(e) => onChange({ musicVolume: Number(e.target.value) / 100 })}
          className="h-1.5 w-full cursor-pointer accent-[#cf3a2b]"
        />
      </label>

      <label className="flex flex-col gap-1">
        <div className="flex justify-between text-xs font-bold text-[#1c161f]">
          <span>Chimes & SFX</span>
          <span className="font-mono font-extrabold text-[#7a1b12]">
            {Math.round(settings.sfxVolume * 100)}%
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(settings.sfxVolume * 100)}
          onChange={(e) => onChange({ sfxVolume: Number(e.target.value) / 100 })}
          className="h-1.5 w-full cursor-pointer accent-[#cf3a2b]"
        />
      </label>

      <div className="flex items-center justify-between pt-0.5">
        <span className="text-xs font-bold text-[#1c161f]">Haptics Vibration</span>
        <button
          type="button"
          onClick={() => onChange({ hapticsEnabled: !settings.hapticsEnabled })}
          className={`rounded-md px-3 py-1 font-mono text-[10px] font-black tracking-wider ${
            settings.hapticsEnabled
              ? 'hanko-seal'
              : 'border border-[#261e29]/20 bg-[#261e29]/10 text-[#6e6256]'
          }`}
        >
          {settings.hapticsEnabled ? 'ON' : 'OFF'}
        </button>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#1c161f]">Reduced Motion</span>
        <button
          type="button"
          onClick={() => onChange({ reducedMotion: !settings.reducedMotion })}
          className={`rounded-md px-3 py-1 font-mono text-[10px] font-black tracking-wider ${
            settings.reducedMotion
              ? 'hanko-seal'
              : 'border border-[#261e29]/20 bg-[#261e29]/10 text-[#6e6256]'
          }`}
        >
          {settings.reducedMotion ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>
  );
}
