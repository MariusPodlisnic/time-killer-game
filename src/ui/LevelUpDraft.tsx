import type { RunState, SkillId } from '../core/types';
import { SKILL_REGISTRY } from '../data/skills';
import { SPIRIT_REGISTRY } from '../data/spirits';
import { OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';

interface LevelUpDraftProps {
  run: RunState;
  hasRemoveAds: boolean;
  onPick: (id: SkillId) => void;
  onReroll: () => void;
}

export function LevelUpDraft({ run, hasRemoveAds, onPick, onReroll }: LevelUpDraftProps) {
  const spirit = SPIRIT_REGISTRY[run.spiritId];
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#100d14]/84 p-4 backdrop-blur-sm">
      <SanctuaryPanel className="flex w-full max-w-sm flex-col gap-3 p-5">
        <div className="text-center">
          <div className="font-mono text-[9.5px] font-bold tracking-[0.22em] text-[#d9a441] uppercase">
            {spirit.classRole} • LV {run.level}
          </div>
          <h2 className="font-display mt-0.5 text-xl font-black tracking-[0.04em] text-[#fffaf2]">
            Choose a Technique
          </h2>
          <OrnamentalDivider className="mx-auto mt-2 w-40" />
        </div>

        <div className="flex flex-col gap-2.5">
          {run.draftChoices.map((c) => {
            const def = SKILL_REGISTRY[c.skillId];
            const isKeystone = !def.spiritId;
            const accent = c.isEvolution ? '#e04f3e' : def.color;
            return (
              <button
                key={c.skillId}
                type="button"
                onClick={() => onPick(c.skillId)}
                style={{
                  borderColor: c.isEvolution ? '#f2d594' : 'rgba(243, 236, 224, 0.16)',
                  borderLeftColor: accent,
                  boxShadow: c.isEvolution ? '0 0 24px rgba(224, 79, 62, 0.28)' : undefined,
                }}
                className="sanctuary-card relative flex flex-col gap-1.5 overflow-hidden rounded-xl border-l-[4px] py-3 pr-3.5 pl-3.5 text-left transition hover:border-[#f2d594]/70 active:translate-y-[1px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[14px] font-extrabold text-[#fffaf2]">
                    {c.isEvolution ? def.evolutionName : def.name}
                  </span>
                  <span
                    className={`shrink-0 rounded-[4px] px-2 py-0.5 font-mono text-[9px] font-black tracking-wider uppercase ${
                      c.isEvolution
                        ? 'hanko-seal'
                        : isKeystone
                          ? 'border border-[#d9a441]/60 bg-[#d9a441]/20 text-[#f2d594]'
                          : c.currentLevel === 0
                            ? 'border border-[#e04f3e]/60 bg-[#e04f3e]/22 text-[#ffcfc7]'
                            : 'border border-white/15 bg-white/10 text-[#e5dbc9]'
                    }`}
                  >
                    {c.isEvolution
                      ? 'AWAKENED'
                      : c.currentLevel === 0
                        ? `NEW • ${def.tag}`
                        : `LV ${c.currentLevel}→${c.nextLevel}`}
                  </span>
                </div>

                <p className="text-[11.5px] leading-snug text-[#cfc4b3]">
                  {c.isEvolution ? def.evolutionDesc : def.describe(c.currentLevel)}
                </p>

                {/* Mastery Pips (architectural notches leading to Lv.5 Awakening!) */}
                {!c.isEvolution && (
                  <div className="mt-0.5 flex items-center gap-1">
                    {Array.from({ length: def.maxLevel }).map((_, idx) => {
                      const filled = idx < c.currentLevel;
                      const gaining = idx === c.currentLevel;
                      return (
                        <span
                          key={idx}
                          className="h-1.5 w-3.5 rounded-[2px] transition"
                          style={{
                            backgroundColor: filled
                              ? accent
                              : gaining
                                ? '#fffaf2'
                                : 'rgba(243, 236, 224, 0.14)',
                          }}
                        />
                      );
                    })}
                    {def.evolutionName && (
                      <span className="ml-1.5 text-[9px] font-bold text-[#d9a441]">
                        Awakens at LV 5
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onReroll}
          className="btn-lacquer mt-0.5 w-full rounded-lg py-2.5 text-[11px] font-extrabold tracking-wider text-[#f2d594] uppercase"
        >
          {run.freeRerollsLeft > 0
            ? `Redraw Techniques (${run.freeRerollsLeft} Free)`
            : hasRemoveAds
              ? 'Redraw Techniques (Pass)'
              : 'Redraw Techniques (Ad)'}
        </button>
      </SanctuaryPanel>
    </div>
  );
}
