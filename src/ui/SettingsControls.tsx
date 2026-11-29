import type { UserSettings } from '../core/types';

interface SettingsControlsProps {
  settings: UserSettings;
  onChange: (partial: Partial<UserSettings>) => void;
}

export function SettingsControls({ settings, onChange }: SettingsControlsProps) {
  return (
    <div className="sanctuary-card flex flex-col gap-3 rounded-2xl p-3.5">
      <label className="flex flex-col gap-1">
        <div className="flex justify-between text-xs font-bold text-[#f6f0e4]">
          <span>Sanctuary Music</span>
          <span className="font-mono text-[#f7df9c]">{Math.round(settings.musicVolume * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(settings.musicVolume * 100)}
          onChange={(e) => onChange({ musicVolume: Number(e.target.value) / 100 })}
          className="h-1.5 w-full cursor-pointer accent-[#e5bf6b]"
        />
      </label>

      <label className="flex flex-col gap-1">
        <div className="flex justify-between text-xs font-bold text-[#f6f0e4]">
          <span>Chimes & SFX</span>
          <span className="font-mono text-[#f7df9c]">{Math.round(settings.sfxVolume * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(settings.sfxVolume * 100)}
          onChange={(e) => onChange({ sfxVolume: Number(e.target.value) / 100 })}
          className="h-1.5 w-full cursor-pointer accent-[#e5bf6b]"
        />
      </label>

      <div className="flex items-center justify-between pt-0.5">
        <span className="text-xs font-bold text-[#f6f0e4]">Haptics Vibration</span>
        <button
          type="button"
          onClick={() => onChange({ hapticsEnabled: !settings.hapticsEnabled })}
          className={`rounded-xl px-3 py-1 text-[10.5px] font-black tracking-wider ${
            settings.hapticsEnabled
              ? 'border border-[#f7df9c]/60 bg-[#d4a853]/25 text-[#fffbeb]'
              : 'border border-white/15 bg-white/5 text-[#847c70]'
          }`}
        >
          {settings.hapticsEnabled ? 'ON' : 'OFF'}
        </button>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#f6f0e4]">Reduced Motion</span>
        <button
          type="button"
          onClick={() => onChange({ reducedMotion: !settings.reducedMotion })}
          className={`rounded-xl px-3 py-1 text-[10.5px] font-black tracking-wider ${
            settings.reducedMotion
              ? 'border border-[#f7df9c]/60 bg-[#d4a853]/25 text-[#fffbeb]'
              : 'border border-white/15 bg-white/5 text-[#847c70]'
          }`}
        >
          {settings.reducedMotion ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>
  );
}
