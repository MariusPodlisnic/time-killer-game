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
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#060510]/82 p-4 backdrop-blur-md">
      <SanctuaryPanel className="flex w-full max-w-sm flex-col gap-3 p-5">
        <div className="text-center">
          <div className="text-[9.5px] font-bold tracking-[0.24em] text-[#d4a853] uppercase">
            ✦ {spirit.classRole} • LV {run.level} ✦
          </div>
          <h2 className="font-display mt-0.5 bg-gradient-to-b from-[#fffdf6] to-[#e5bf6b] bg-clip-text text-lg font-black text-transparent">
            WEAVE A BLESSING
          </h2>
          <OrnamentalDivider className="mx-auto mt-2 w-40" />
        </div>

        <div className="flex flex-col gap-2.5">
          {run.draftChoices.map((c) => {
            const def = SKILL_REGISTRY[c.skillId];
            const isKeystone = !def.spiritId;
            const accent = c.isEvolution ? '#f7df9c' : def.color;
            return (
              <button
                key={c.skillId}
                type="button"
                onClick={() => onPick(c.skillId)}
                style={{
                  borderColor: c.isEvolution ? 'rgba(247, 223, 156, 0.85)' : `${def.color}55`,
                  boxShadow: c.isEvolution ? '0 0 26px rgba(212, 168, 83, 0.28)' : undefined,
                }}
                className="sanctuary-card relative flex flex-col gap-1.5 overflow-hidden rounded-2xl py-3 pr-3.5 pl-4 text-left transition hover:border-[#f7df9c]/75 active:scale-[0.97]"
              >
                {/* Left Elemental Sigil Accent Bar */}
                <div
                  className="absolute top-2 bottom-2 left-1.5 w-1 rounded-full"
                  style={{ backgroundColor: accent }}
                />

                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[13px] font-extrabold tracking-wide" style={{ color: accent }}>
                    {c.isEvolution ? `★ ${def.evolutionName}` : isKeystone ? `◆ ${def.name}` : def.name}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-black tracking-wider uppercase ${
                      c.isEvolution
                        ? 'border border-[#f7df9c]/65 bg-[#d4a853]/30 text-[#fffbeb]'
                        : isKeystone
                          ? 'border border-[#d4a853]/55 bg-[#d4a853]/18 text-[#fbe8b6]'
                          : c.currentLevel === 0
                            ? 'border border-fuchsia-300/40 bg-fuchsia-500/20 text-fuchsia-200'
                            : 'border border-white/15 bg-white/10 text-[#e2d4b7]'
                    }`}
                  >
                    {c.isEvolution
                      ? 'AWAKENED'
                      : c.currentLevel === 0
                        ? `NEW • ${def.tag}`
                        : `LV ${c.currentLevel} → ${c.nextLevel}`}
                  </span>
                </div>

                <p className="text-[11.5px] leading-snug text-[#d6cec2]">
                  {c.isEvolution ? def.evolutionDesc : def.describe(c.currentLevel)}
                </p>

                {/* Skill Level Mastery Pips (shows path to Lv.5 Awakening!) */}
                {!c.isEvolution && (
                  <div className="mt-0.5 flex items-center gap-1">
                    {Array.from({ length: def.maxLevel }).map((_, idx) => {
                      const filled = idx < c.currentLevel;
                      const gaining = idx === c.currentLevel;
                      return (
                        <span
                          key={idx}
                          className="h-1.5 w-3.5 rounded-full transition"
                          style={{
                            backgroundColor: filled
                              ? accent
                              : gaining
                                ? '#fffdf6'
                                : 'rgba(255,255,255,0.12)',
                          }}
                        />
                      );
                    })}
                    {def.evolutionName && (
                      <span className="ml-1 text-[9px] font-bold text-[#d4a853]/85">★ Evolves at 5</span>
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
          className="btn-lacquer mt-0.5 w-full rounded-xl py-2.5 text-[11px] font-extrabold tracking-wider text-[#fbe8b6] uppercase active:scale-95"
        >
          {run.freeRerollsLeft > 0
            ? `↻ Reroll Blessings (${run.freeRerollsLeft} Free)`
            : hasRemoveAds
              ? '★ Reroll Blessings (Sanctuary Pass)'
              : '▶ Reroll Blessings (Rewarded Ad)'}
        </button>
      </SanctuaryPanel>
    </div>
  );
}
