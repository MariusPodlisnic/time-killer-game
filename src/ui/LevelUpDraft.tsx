import type { RunState, SkillId } from '../core/types';
import { SKILL_REGISTRY } from '../data/skills';

interface LevelUpDraftProps {
  run: RunState;
  hasRemoveAds: boolean;
  onPick: (id: SkillId) => void;
  onReroll: () => void;
}

export function LevelUpDraft({ run, hasRemoveAds, onPick, onReroll }: LevelUpDraftProps) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#060614]/78 p-4 backdrop-blur-md">
      <div className="flex w-full max-w-sm flex-col gap-3 rounded-3xl border border-sky-200/25 bg-slate-950/95 p-5 shadow-2xl">
        <div className="text-center">
          <div className="text-lg font-black tracking-wide text-white">
            LEVEL {run.level} — WEAVE A POWER
          </div>
          <p className="text-xs text-indigo-300">Choose 1 upgrade to evolve your Spirit</p>
        </div>

        <div className="flex flex-col gap-2.5">
          {run.draftChoices.map((c) => {
            const def = SKILL_REGISTRY[c.skillId];
            return (
              <button
                key={c.skillId}
                type="button"
                onClick={() => onPick(c.skillId)}
                className={`flex flex-col gap-1 rounded-2xl border p-3.5 text-left transition active:scale-[0.97] ${
                  c.isEvolution
                    ? 'border-amber-300/75 bg-amber-400/15 shadow-[0_0_24px_rgba(251,191,36,0.25)]'
                    : 'border-indigo-200/20 bg-white/[0.045] hover:border-sky-300/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-sm font-black"
                    style={{ color: c.isEvolution ? '#fde68a' : def.color }}
                  >
                    {c.isEvolution ? `★ ${def.evolutionName}` : def.name}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      c.isEvolution
                        ? 'bg-amber-400/25 text-amber-200'
                        : c.currentLevel === 0
                          ? 'bg-fuchsia-500/25 text-fuchsia-200'
                          : 'bg-sky-500/20 text-sky-200'
                    }`}
                  >
                    {c.isEvolution
                      ? 'AWAKENED'
                      : c.currentLevel === 0
                        ? `NEW • ${def.tag}`
                        : `LV ${c.currentLevel} → ${c.nextLevel}`}
                  </span>
                </div>
                <p className="text-xs leading-snug text-slate-300">
                  {c.isEvolution ? def.evolutionDesc : def.describe(c.currentLevel)}
                </p>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onReroll}
          className={`mt-1 w-full rounded-xl border py-2.5 text-xs font-extrabold active:scale-95 ${
            run.freeRerollsLeft > 0
              ? 'border-sky-300/45 bg-sky-400/15 text-sky-100'
              : 'border-amber-300/35 bg-amber-400/10 text-amber-200'
          }`}
        >
          {run.freeRerollsLeft > 0
            ? `↻ Reroll Cards (${run.freeRerollsLeft} Free)`
            : hasRemoveAds
              ? '★ Reroll Cards (Sanctuary Pass)'
              : '▶ Reroll Cards (Rewarded Ad)'}
        </button>
      </div>
    </div>
  );
}
