import type { RunState } from '../core/types';
import { SKILL_LIST } from '../data/skills';

interface RunHudProps {
  run: RunState;
  muted: boolean;
  onToggleMute: () => void;
  onMenu: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RunHud({ run, muted, onToggleMute, onMenu }: RunHudProps) {
  const xpPct = Math.min(100, (run.xp / Math.max(1, run.xpNeed)) * 100);
  const hpPct = Math.max(0, (run.player.hp / Math.max(1, run.player.maxHp)) * 100);

  return (
    <>
      <div className="pointer-events-none absolute top-0 right-0 left-0 z-10 flex flex-col gap-1.5 bg-gradient-to-b from-[#070614]/88 to-transparent px-3.5 pt-3 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="rounded-full border border-indigo-300/25 bg-slate-950/75 px-2.5 py-1 text-[11px] font-extrabold text-indigo-100">
              LV {run.level}
            </span>
            <span className="rounded-full border border-indigo-300/25 bg-slate-950/75 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-200">
              {formatTime(run.runSec)}
            </span>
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
              onClick={onMenu}
              className="grid h-7 w-7 place-items-center rounded-lg border border-white/15 bg-slate-950/75 text-xs text-slate-200 active:scale-90"
            >
              ☰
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
      </div>

      {/* Active Skills Strip at Bottom */}
      <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-10 flex flex-wrap justify-center gap-1.5">
        {SKILL_LIST.filter((s) => run.skills[s.id] > 0).map((s) => {
          const evolved = run.evolvedSkills.includes(s.id);
          return (
            <div
              key={s.id}
              style={{ borderColor: evolved ? '#fde047' : `${s.color}66` }}
              className="rounded-lg border bg-slate-950/75 px-2 py-0.5 text-[10px] font-bold text-slate-200 backdrop-blur-sm"
            >
              {evolved ? `★ ${s.evolutionName}` : `${s.name} Lv.${run.skills[s.id]}`}
            </div>
          );
        })}
      </div>
    </>
  );
}
