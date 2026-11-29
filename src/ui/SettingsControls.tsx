import type { UserSettings } from '../core/types';

interface SettingsControlsProps {
  settings: UserSettings;
  onChange: (partial: Partial<UserSettings>) => void;
}

export function SettingsControls({ settings, onChange }: SettingsControlsProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
      <label className="flex flex-col gap-1">
        <div className="flex justify-between text-xs font-bold text-slate-200">
          <span>Lo-Fi Music</span>
          <span className="text-sky-300">{Math.round(settings.musicVolume * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(settings.musicVolume * 100)}
          onChange={(e) => onChange({ musicVolume: Number(e.target.value) / 100 })}
          className="h-1.5 w-full cursor-pointer accent-sky-400"
        />
      </label>

      <label className="flex flex-col gap-1">
        <div className="flex justify-between text-xs font-bold text-slate-200">
          <span>Chimes & SFX</span>
          <span className="text-fuchsia-300">{Math.round(settings.sfxVolume * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(settings.sfxVolume * 100)}
          onChange={(e) => onChange({ sfxVolume: Number(e.target.value) / 100 })}
          className="h-1.5 w-full cursor-pointer accent-fuchsia-400"
        />
      </label>

      <div className="flex items-center justify-between pt-0.5">
        <span className="text-xs font-bold text-slate-200">Haptics Vibration</span>
        <button
          type="button"
          onClick={() => onChange({ hapticsEnabled: !settings.hapticsEnabled })}
          className={`rounded-xl px-3 py-1 text-[11px] font-extrabold ${
            settings.hapticsEnabled
              ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
              : 'border border-white/15 bg-white/5 text-slate-400'
          }`}
        >
          {settings.hapticsEnabled ? 'ON' : 'OFF'}
        </button>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-200">Reduced Motion</span>
        <button
          type="button"
          onClick={() => onChange({ reducedMotion: !settings.reducedMotion })}
          className={`rounded-xl px-3 py-1 text-[11px] font-extrabold ${
            settings.reducedMotion
              ? 'border border-sky-400/50 bg-sky-500/20 text-sky-200'
              : 'border border-white/15 bg-white/5 text-slate-400'
          }`}
        >
          {settings.reducedMotion ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>
  );
}
