import type { SaveData, SpiritId } from '../core/types';
import { getSkillsForSpirit } from '../data/skills';
import { SPIRIT_LIST } from '../data/spirits';
import { EssenceBadge, HankoSeal, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';
import { SpiritEmblem } from './SpiritEmblem';

interface SpiritSelectProps {
  save: SaveData;
  previewSpirit: SpiritId;
  onPreviewSpirit: (id: SpiritId) => void;
  onSelectOrUnlock: (id: SpiritId) => void;
  onTryPreview: (id: SpiritId) => void;
  onClose: () => void;
}

export function SpiritSelect({
  save,
  previewSpirit,
  onPreviewSpirit,
  onSelectOrUnlock,
  onTryPreview,
  onClose,
}: SpiritSelectProps) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex flex-col justify-end bg-gradient-to-b from-transparent via-[#131116]/60 to-[#131116]/96 p-3">
      <SanctuaryPanel className="flex max-h-[68%] w-full flex-col gap-3 overflow-y-auto p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HankoSeal size={22} />
            <div>
              <h2 className="font-display text-sm font-black tracking-[0.1em] text-[#f7f1e6]">
                SPIRIT CLASSES ({save.unlockedSpirits.length}/{SPIRIT_LIST.length})
              </h2>
              <p className="text-[10.5px] text-[#a89e8e]">Tap any class to preview live above</p>
            </div>
          </div>
          <EssenceBadge essence={save.essence} />
        </div>

        <OrnamentalDivider />

        <div className="flex flex-col gap-2.5">
          {SPIRIT_LIST.map((sp) => {
            const unlocked = save.unlockedSpirits.includes(sp.id);
            const selected = save.selectedSpirit === sp.id;
            const previewing = previewSpirit === sp.id;
            const canAfford = save.essence >= sp.unlockCost;
            const exclusiveSkills = getSkillsForSpirit(sp.id).filter((s) => s.spiritId === sp.id);

            return (
              <div
                key={sp.id}
                onClick={() => onPreviewSpirit(sp.id)}
                style={{
                  borderColor: previewing
                    ? '#f2d594'
                    : selected
                      ? `${sp.hexPrimary}99`
                      : 'rgba(243, 236, 224, 0.14)',
                  borderLeftColor: sp.hexPrimary,
                }}
                className="sanctuary-card flex cursor-pointer flex-col gap-2 rounded-xl border-l-[3.5px] p-3 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <SpiritEmblem spiritId={sp.id} size={40} />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-display text-[14px] font-black text-[#fffaf2]">
                          {sp.name}
                        </span>
                        <span
                          style={{
                            borderColor: `${sp.hexPrimary}66`,
                            backgroundColor: `${sp.hexPrimary}1c`,
                            color: sp.hexPrimary,
                          }}
                          className="rounded-[4px] border px-1.5 py-0.5 text-[8.5px] font-black tracking-[0.14em] uppercase"
                        >
                          {sp.classRole}
                        </span>
                      </div>
                      <div className="font-mono text-[10px] font-semibold text-[#b6aa98]">
                        HP {sp.baseHp} • SPD {sp.baseSpeed}
                        {sp.draftCards === 4 ? ' • 4 DRAFT CARDS' : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {!unlocked && (
                      <button
                        type="button"
                        onClick={() => onTryPreview(sp.id)}
                        className="btn-lacquer rounded-lg px-2.5 py-1.5 text-[9.5px] font-extrabold text-[#a5f3fc]"
                      >
                        TRY
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!unlocked && !canAfford}
                      onClick={() => onSelectOrUnlock(sp.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-[10px] font-black tracking-wider uppercase ${
                        selected
                          ? 'hanko-seal'
                          : unlocked
                            ? 'btn-lacquer text-[#f7f1e6]'
                            : canAfford
                              ? 'btn-gilded'
                              : 'bg-white/5 text-stone-500'
                      }`}
                    >
                      {selected ? 'BOUND' : unlocked ? 'BIND' : `${sp.unlockCost}`}
                    </button>
                  </div>
                </div>

                {/* Class Passive Identity Strip */}
                <div className="rounded-lg border border-[#d9a441]/25 bg-[#131116]/75 px-2.5 py-1.5 text-[10px] leading-snug text-[#dcd3c4]">
                  <span className="font-extrabold tracking-wide text-[#f2d594] uppercase">
                    Passive — {sp.classPassiveName}:
                  </span>{' '}
                  {sp.classPassiveDesc}
                </div>

                {/* 9 Exclusive Active Class Spell Plaques */}
                <div className="flex flex-wrap gap-1">
                  {exclusiveSkills.map((sk) => {
                    const isStarter = sk.id === sp.starterSkill;
                    return (
                      <span
                        key={sk.id}
                        style={{
                          borderColor: isStarter ? '#f2d594' : 'rgba(243, 236, 224, 0.14)',
                          borderLeftColor: sk.color,
                          backgroundColor: isStarter ? 'rgba(217, 164, 65, 0.16)' : 'rgba(19, 16, 23, 0.85)',
                          color: isStarter ? '#fffaf2' : '#d6ccbc',
                        }}
                        className="rounded-[4px] border border-l-[2.5px] px-1.5 py-0.5 text-[9.5px] font-bold"
                      >
                        {sk.name}
                      </span>
                    );
                  })}
                </div>

                <div className="text-[10.5px] leading-snug text-[#cfc4b3]">
                  <span className="font-extrabold text-[#ffbfb5] uppercase">Ultimate — {sp.ultimateName}:</span>{' '}
                  {sp.ultimateDesc}
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-gilded font-display mt-1 w-full rounded-xl py-3 text-xs font-black tracking-[0.16em] uppercase"
        >
          Return to Realm
        </button>
      </SanctuaryPanel>
    </div>
  );
}
