import type { RunState, SkillId } from '../core/types';
import { SKILL_REGISTRY } from '../data/skills';
import { SPIRIT_REGISTRY } from '../data/spirits';
import { SpellTagIcon } from './CraftIcons';
import { HankoSeal, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';
import { SpiritEmblem } from './SpiritEmblem';

interface LevelUpDraftProps {
  run: RunState;
  hasRemoveAds: boolean;
  onPick: (id: SkillId) => void;
  onReroll: () => void;
}

export function LevelUpDraft({ run, hasRemoveAds, onPick, onReroll }: LevelUpDraftProps) {
  const spirit = SPIRIT_REGISTRY[run.spiritId];

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center overflow-hidden bg-[#0c0812]/84 p-3.5 backdrop-blur-sm">
      {/* Radiant Rotating Golden Sunburst behind the Ascension Scroll */}
      <div className="ascension-sunburst" />

      <SanctuaryPanel className="relative z-10 flex w-full max-w-sm flex-col gap-3 p-4 shadow-[0_0_55px_rgba(235,208,140,0.28)]">
        {/* Grand Imperial Ascension Crest Header */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-1 flex items-center justify-center">
            <div className="rounded-xl border-2 border-[#c9963a] bg-[#18141e] p-1 shadow-[0_0_24px_rgba(201,150,58,0.48)]">
              <SpiritEmblem spiritId={run.spiritId} size={42} />
            </div>
            <span className="hanko-seal absolute -right-3 -bottom-1.5 rounded-[4px] px-1.5 py-0.5 font-mono text-[10px] leading-none font-black tracking-wider">
              LV.{run.level}
            </span>
          </div>

          <div className="mt-1 flex items-center gap-1.5">
            <HankoSeal size={16} />
            <span className="font-mono text-[9.5px] font-black tracking-[0.22em] text-[#7a1b12] uppercase">
              Spirit Ascension · {spirit.classRole}
            </span>
          </div>
          <h2 className="font-display mt-0.5 text-[23px] leading-tight font-black text-[#1c161f]">
            Claim a Sacred Technique
          </h2>
          <p className="text-[10.5px] font-semibold text-[#5a4e42]">
            Empower your {spirit.name} — active skills also slice enemy bullets
          </p>
          <OrnamentalDivider className="mt-1.5 w-44" />
        </div>

        {/* Staggered Epic Talisman Draw Cards */}
        <div className="flex flex-col gap-2.5">
          {run.draftChoices.map((c, index) => {
            const def = SKILL_REGISTRY[c.skillId];
            const isKeystone = !def.spiritId;
            const isNew = !c.isEvolution && c.currentLevel === 0;
            return (
              <button
                key={c.skillId}
                type="button"
                onClick={() => onPick(c.skillId)}
                style={{ animationDelay: `${index * 95}ms` }}
                className={`talisman-card group relative flex items-start gap-3 overflow-hidden rounded-lg p-3 pl-3.5 text-left ${
                  c.isEvolution
                    ? 'ring-2 ring-[#cf3a2b] shadow-[0_0_22px_rgba(207,58,43,0.34)]'
                    : isNew
                      ? 'ring-1 ring-[#c9963a]'
                      : ''
                }`}
              >
                {/* Vertical Rarity / Spell Color Lacquer Accent Ribbon */}
                <span
                  className="pointer-events-none absolute top-0 bottom-0 left-0 w-1.5"
                  style={{
                    backgroundColor: c.isEvolution ? '#cf3a2b' : def.color,
                  }}
                />

                {/* Left Carved Spell Icon Medallion */}
                <div
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-[#c9963a]/55 bg-[#1a1520] transition-transform duration-150 group-hover:scale-105"
                  style={{
                    boxShadow: c.isEvolution
                      ? '0 0 16px rgba(207,58,43,0.58)'
                      : `0 0 12px ${def.color}44`,
                  }}
                >
                  <SpellTagIcon
                    tag={def.tag}
                    color={c.isEvolution ? '#ebd08c' : def.color}
                    size={22}
                  />
                </div>

                {/* Right Talisman Copy & Mastery Notches */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display truncate text-[15px] font-black text-[#1c161f]">
                      {c.isEvolution ? def.evolutionName : def.name}
                    </span>
                    <span
                      className={`shrink-0 rounded-[4px] px-1.5 py-0.5 font-mono text-[8.5px] font-black tracking-wider uppercase ${
                        c.isEvolution
                          ? 'hanko-seal animate-pulse'
                          : isKeystone
                            ? 'bg-[#c9963a]/32 text-[#5c3d0c]'
                            : isNew
                              ? 'bg-[#cf3a2b] text-[#fffaf2]'
                              : 'bg-[#1c1720] text-[#ebd08c]'
                      }`}
                    >
                      {c.isEvolution
                        ? '★ AWAKENED'
                        : isNew
                          ? `NEW · ${def.tag}`
                          : `RANK ${c.currentLevel} → ${c.nextLevel}`}
                    </span>
                  </div>

                  <p className="mt-1 text-[11.5px] leading-snug font-medium text-[#3f362e]">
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
                            className={`h-1.5 w-4 rounded-[1px] ${gaining ? 'animate-pulse' : ''}`}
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
                        <span className="ml-1.5 text-[9px] font-extrabold text-[#7a1b12]">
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
