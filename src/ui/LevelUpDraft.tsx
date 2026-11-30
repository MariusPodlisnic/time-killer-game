import type { RunState, SkillId } from '../core/types';
import { SKILL_REGISTRY } from '../data/skills';
import { SPIRIT_REGISTRY } from '../data/spirits';
import { SpellTagIcon } from './CraftIcons';
import { HankoSeal, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';

interface LevelUpDraftProps {
  run: RunState;
  hasRemoveAds: boolean;
  onPick: (id: SkillId) => void;
  onReroll: () => void;
}

export function LevelUpDraft({ run, hasRemoveAds, onPick, onReroll }: LevelUpDraftProps) {
  const spirit = SPIRIT_REGISTRY[run.spiritId];

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#100c14]/78 p-3.5 backdrop-blur-xs">
      <SanctuaryPanel className="flex w-full max-w-sm flex-col gap-3 p-4">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2">
            <HankoSeal size={20} />
            <span className="font-mono text-[9.5px] font-extrabold tracking-[0.2em] text-[#7a1b12] uppercase">
              {spirit.classRole} · LV {run.level}
            </span>
          </div>
          <h2 className="font-display mt-1 text-xl font-black text-[#1c161f]">
            Draw a Talisman
          </h2>
          <OrnamentalDivider className="mt-1.5 w-40" />
        </div>

        <div className="flex flex-col gap-2.5">
          {run.draftChoices.map((c, index) => {
            const def = SKILL_REGISTRY[c.skillId];
            const isKeystone = !def.spiritId;
            return (
              <button
                key={c.skillId}
                type="button"
                onClick={() => onPick(c.skillId)}
                style={{ animationDelay: `${index * 60}ms` }}
                className={`talisman-card flex items-start gap-3 rounded-lg p-3 text-left ${
                  c.isEvolution ? 'ring-2 ring-[#cf3a2b]' : ''
                }`}
              >
                {/* Left Carved Spell Icon Medallion */}
                <div
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-[#261e29]/30 bg-[#1c1720]"
                  style={{
                    boxShadow: c.isEvolution ? '0 0 12px rgba(207,58,43,0.45)' : undefined,
                  }}
                >
                  <SpellTagIcon
                    tag={def.tag}
                    color={c.isEvolution ? '#ebd08c' : def.color}
                    size={20}
                  />
                </div>

                {/* Right Talisman Copy & Mastery Notches */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display truncate text-[14px] font-black text-[#1c161f]">
                      {c.isEvolution ? def.evolutionName : def.name}
                    </span>
                    <span
                      className={`shrink-0 rounded-[4px] px-1.5 py-0.5 font-mono text-[8.5px] font-black tracking-wider uppercase ${
                        c.isEvolution
                          ? 'hanko-seal'
                          : isKeystone
                            ? 'bg-[#c9963a]/28 text-[#5c3d0c]'
                            : c.currentLevel === 0
                              ? 'bg-[#cf3a2b] text-[#fffaf2]'
                              : 'bg-[#1c1720] text-[#f4ead6]'
                      }`}
                    >
                      {c.isEvolution
                        ? 'AWAKENED'
                        : c.currentLevel === 0
                          ? `NEW · ${def.tag}`
                          : `LV ${c.currentLevel}→${c.nextLevel}`}
                    </span>
                  </div>

                  <p className="mt-1 text-[11px] leading-snug font-medium text-[#4a4037]">
                    {c.isEvolution ? def.evolutionDesc : def.describe(c.currentLevel)}
                  </p>

                  {!c.isEvolution && (
                    <div className="mt-1.5 flex items-center gap-1">
                      {Array.from({ length: def.maxLevel }).map((_, idx) => {
                        const filled = idx < c.currentLevel;
                        const gaining = idx === c.currentLevel;
                        return (
                          <span
                            key={idx}
                            className="h-1.5 w-3.5 rounded-[1px]"
                            style={{
                              backgroundColor: filled
                                ? '#1c1720'
                                : gaining
                                  ? '#cf3a2b'
                                  : 'rgba(38, 30, 41, 0.16)',
                            }}
                          />
                        );
                      })}
                      {def.evolutionName && (
                        <span className="ml-1.5 text-[9px] font-bold text-[#7a1b12]">
                          Awakens at LV 5
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onReroll}
          className="btn-ink mt-0.5 w-full rounded-lg py-2.5 text-[10.5px] font-extrabold tracking-wider uppercase"
        >
          {run.freeRerollsLeft > 0
            ? `Redraw Talismans (${run.freeRerollsLeft} Free)`
            : hasRemoveAds
              ? 'Redraw Talismans (Pass)'
              : 'Redraw Talismans (Ad)'}
        </button>
      </SanctuaryPanel>
    </div>
  );
}
