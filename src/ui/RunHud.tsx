import type { RunState } from '../core/types';
import { getMapDefinition } from '../data/biomes';
import { getSkillsForSpirit } from '../data/skills';
import { SPIRIT_REGISTRY } from '../data/spirits';

interface RunHudProps {
  run: RunState;
  muted: boolean;
  onToggleMute: () => void;
  onTriggerUltimate: () => void;
  onPause: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RunHud({ run, muted, onToggleMute, onTriggerUltimate, onPause }: RunHudProps) {
  const xpPct = Math.min(100, (run.xp / Math.max(1, run.xpNeed)) * 100);
  const hpPct = Math.max(0, (run.player.hp / Math.max(1, run.player.maxHp)) * 100);
  const lowHp = hpPct < 28 && run.phase === 'playing';
  const ultPct = Math.min(100, Math.round(run.ultimateCharge * 100));
  const ultReady = run.ultimateCharge >= 1 && run.ultimateActiveSec <= 0;
  const spirit = SPIRIT_REGISTRY[run.spiritId];
  const mapDef = getMapDefinition(run.mapId);
  const activeSkills = getSkillsForSpirit(run.spiritId).filter((s) => run.skills[s.id] > 0);
  const ev = run.activeEvent;
  const evPct = ev
    ? ev.kind === 'meteor_shower'
      ? Math.max(0, Math.min(100, (ev.remainingSec / Math.max(0.1, ev.maxSec)) * 100))
      : Math.max(0, Math.min(100, (ev.progress / Math.max(0.1, ev.targetProgress)) * 100))
    : 0;

  return (
    <>
      {/* Subtle Breathing Low-HP Edge Vignette */}
      {lowHp && (
        <div
          className="pointer-events-none absolute inset-0 z-10 animate-pulse"
          style={{
            boxShadow: 'inset 0 0 65px rgba(244, 63, 94, 0.5)',
          }}
        />
      )}
      <div className="pointer-events-none absolute top-0 right-0 left-0 z-10 flex flex-col gap-1.5 bg-gradient-to-b from-[#070614]/88 to-transparent px-3.5 pt-3 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="rounded-full border border-indigo-300/25 bg-slate-950/75 px-2.5 py-1 text-[11px] font-extrabold text-indigo-100">
              LV {run.level}
            </span>
            <span className="rounded-full border border-indigo-300/25 bg-slate-950/75 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-200">
              {formatTime(run.runSec)}
            </span>
            {run.ascensionLevel > 0 && (
              <span className="rounded-full border border-amber-300/45 bg-amber-500/20 px-2 py-1 text-[10px] font-black text-amber-200">
                A{run.ascensionLevel}
              </span>
            )}
            {run.flowCombo > 1 && (
              <span className="rounded-full border border-fuchsia-400/50 bg-fuchsia-500/25 px-2.5 py-1 text-[11px] font-black text-fuchsia-200">
                FLOW ×{run.flowCombo}
              </span>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <span className="rounded-full border border-amber-300/35 bg-slate-950/75 px-2.5 py-1 text-[11px] font-extrabold text-amber-200">
              ✦ {Math.floor(run.runEssence)}
            </span>
            <button
              type="button"
              onClick={onToggleMute}
              className="grid h-7 w-7 place-items-center rounded-lg border border-white/15 bg-slate-950/75 text-xs text-slate-200 active:scale-90"
            >
              {muted ? '✕' : '♪'}
            </button>
            <button
              type="button"
              onClick={onPause}
              title="Pause"
              className="grid h-7 w-7 place-items-center rounded-lg border border-white/15 bg-slate-950/75 text-xs text-slate-200 active:scale-90"
            >
              ⏸
            </button>
          </div>
        </div>

        {/* XP Bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 to-fuchsia-400 transition-all duration-100"
            style={{ width: `${xpPct}%` }}
          />
        </div>

        {/* HP Bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-all duration-100 ${
              hpPct < 30 ? 'bg-rose-500' : 'bg-emerald-400'
            }`}
            style={{ width: `${hpPct}%` }}
          />
        </div>

        {/* Realm Label + Active Shrine Blessing Pill */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span
            className="text-[9.5px] font-black tracking-widest uppercase opacity-85"
            style={{ color: mapDef.hexAccent }}
          >
            {mapDef.name} • {mapDef.themeLabel}
          </span>
          {run.shrineBuff && (
            <span
              className="rounded-full border px-2 py-0.5 text-[9.5px] font-black tracking-wide"
              style={{
                borderColor: `${run.shrineBuff.color}88`,
                backgroundColor: `${run.shrineBuff.color}24`,
                color: run.shrineBuff.color,
              }}
            >
              ✦ {run.shrineBuff.label} ({Math.ceil(run.shrineBuff.remainingSec)}s)
            </span>
          )}
        </div>

        {/* Live Dynamic Mini-Event Banner */}
        {ev && (
          <div className="mt-0.5 rounded-xl border border-amber-300/45 bg-slate-950/82 px-3 py-1.5 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black tracking-wider text-amber-200 uppercase">
                ✧ {ev.title}
              </span>
              <span className="font-mono text-[10px] font-bold text-amber-100">
                {Math.ceil(ev.remainingSec)}s
              </span>
            </div>
            <div className="text-[10px] text-slate-300">{ev.subtitle}</div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-300 to-cyan-300 transition-all duration-100"
                style={{ width: `${evPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Gentle First-Run Onboarding Hint (disappears automatically after first Loop-Snap!) */}
      {run.phase === 'playing' && run.bestSnap === 0 && run.runSec < 14 && (
        <div className="pointer-events-none absolute right-6 bottom-20 left-6 z-10 flex justify-center">
          <div className="rounded-full border border-sky-300/35 bg-slate-950/75 px-4 py-1.5 text-center text-[11px] font-bold text-sky-100 backdrop-blur-md">
            Drag to glide • Circle shadows to <span className="text-amber-300">LOOP SNAP!</span>
          </div>
        </div>
      )}

      {/* Bottom Bar: Active Skills + Glowing Ultimate Button */}
      <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-10 flex items-end justify-between gap-2">
        <div className="flex flex-1 flex-wrap gap-1">
          {activeSkills.map((s) => {
            const evolved = run.evolvedSkills.includes(s.id);
            return (
              <div
                key={s.id}
                style={{ borderColor: evolved ? '#fde047' : `${s.color}66` }}
                className="rounded-lg border bg-slate-950/75 px-2 py-0.5 text-[10px] font-bold text-slate-200 backdrop-blur-sm"
              >
                {evolved ? `★ ${s.evolutionName}` : `${s.name} ${run.skills[s.id]}`}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onTriggerUltimate}
          disabled={!ultReady}
          style={{
            borderColor: ultReady ? '#fde047' : `${spirit.hexPrimary}55`,
            boxShadow: ultReady ? `0 0 24px ${spirit.hexPrimary}aa` : 'none',
          }}
          className={`pointer-events-auto flex h-14 min-w-[92px] flex-col items-center justify-center rounded-2xl border px-2.5 text-center backdrop-blur-md transition active:scale-90 ${
            ultReady
              ? 'animate-pulse bg-gradient-to-br from-amber-400/35 via-sky-400/35 to-fuchsia-500/40 text-white'
              : 'bg-slate-950/75 text-slate-300'
          }`}
        >
          <span className="text-[9px] font-black tracking-wider uppercase" style={{ color: ultReady ? '#fde68a' : spirit.hexPrimary }}>
            {run.ultimateActiveSec > 0 ? 'ACTIVE!' : ultReady ? '★ TAP ULT' : `ULT ${ultPct}%`}
          </span>
          <span className="mt-0.5 text-[10px] leading-tight font-extrabold">
            {spirit.ultimateName.split(' ')[0]}
          </span>
        </button>
      </div>
    </>
  );
}
