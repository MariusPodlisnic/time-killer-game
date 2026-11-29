import type { SaveData, SpiritId } from '../core/types';
import { getSkillsForSpirit } from '../data/skills';
import { SPIRIT_LIST } from '../data/spirits';
import { EssenceBadge, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';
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
    <div className="pointer-events-auto absolute inset-0 z-30 flex flex-col justify-end bg-gradient-to-b from-transparent via-[#070612]/62 to-[#070612]/96 p-3">
      <SanctuaryPanel className="flex max-h-[68%] w-full flex-col gap-3 overflow-y-auto p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-black tracking-[0.16em] text-[#fbe8b6]">
              SPIRIT SANCTUM ({save.unlockedSpirits.length}/{SPIRIT_LIST.length})
            </h2>
            <p className="text-[10.5px] text-[#b8ae9e]">Tap a Spirit to summon live above</p>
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
                    ? sp.hexPrimary
                    : selected
                      ? `${sp.hexPrimary}88`
                      : 'rgba(212, 168, 83, 0.2)',
                  boxShadow: previewing ? `0 0 18px ${sp.hexPrimary}28` : undefined,
                }}
                className="sanctuary-card flex cursor-pointer flex-col gap-2 rounded-2xl p-3 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <SpiritEmblem spiritId={sp.id} size={40} />
                    <div>
                      <div className="font-display text-[13px] font-black tracking-wide" style={{ color: sp.hexPrimary }}>
                        {sp.name}
                      </div>
                      <div className="text-[10px] font-semibold text-[#c8c0b4]">
                        {sp.title} • HP {sp.baseHp} • SPD {sp.baseSpeed}
                        {sp.draftCards === 4 ? ' • 4 Cards' : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {!unlocked && (
                      <button
                        type="button"
                        onClick={() => onTryPreview(sp.id)}
                        className="btn-lacquer rounded-xl px-2.5 py-1.5 text-[9.5px] font-extrabold text-cyan-200 active:scale-95"
                      >
                        TRY
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!unlocked && !canAfford}
                      onClick={() => onSelectOrUnlock(sp.id)}
                      className={`rounded-xl px-2.5 py-1.5 text-[10px] font-black tracking-wide transition active:scale-95 ${
                        selected
                          ? 'border border-[#f7df9c]/65 bg-[#d4a853]/25 text-[#fffbeb]'
                          : unlocked
                            ? 'btn-lacquer text-[#f6f0e4]'
                            : canAfford
                              ? 'btn-gilded'
                              : 'bg-white/5 text-slate-500'
                      }`}
                    >
                      {selected ? 'BOUND' : unlocked ? 'BIND' : `✦ ${sp.unlockCost}`}
                    </button>
                  </div>
                </div>

                {/* 7 Exclusive Hero Skill Pills */}
                <div className="flex flex-wrap gap-1">
                  {exclusiveSkills.map((sk) => (
                    <span
                      key={sk.id}
                      style={{ borderColor: `${sk.color}44`, color: sk.color }}
                      className="rounded-md border bg-[#090816]/80 px-1.5 py-0.5 text-[9.5px] font-bold"
                    >
                      {sk.name}
                    </span>
                  ))}
                </div>

                <div className="text-[10.5px] leading-snug text-[#d6cec2]">
                  <span className="font-bold text-[#f7df9c]">★ {sp.ultimateName}:</span> {sp.ultimateDesc}
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-gilded font-display mt-1 w-full rounded-2xl py-3 text-xs font-black tracking-[0.2em] uppercase active:scale-95"
        >
          Return to Sanctuary
        </button>
      </SanctuaryPanel>
    </div>
  );
}
