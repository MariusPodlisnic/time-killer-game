import type { SaveData, SpiritId } from '../core/types';
import { getSkillsForSpirit } from '../data/skills';
import { SPIRIT_LIST } from '../data/spirits';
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
    <div className="pointer-events-auto absolute inset-0 z-30 flex flex-col justify-end bg-gradient-to-b from-transparent via-[#060614]/65 to-[#060614]/95 p-3">
      <div className="flex max-h-[68%] w-full flex-col gap-3 overflow-y-auto rounded-3xl border border-sky-200/20 bg-slate-950/92 p-4 shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-black tracking-wide text-white">
              SPIRIT ANIMALS ({save.unlockedSpirits.length}/{SPIRIT_LIST.length})
            </h2>
            <p className="text-[11px] text-indigo-300">Tap any card to preview live above!</p>
          </div>
          <div className="rounded-full border border-amber-300/35 bg-amber-500/15 px-3 py-1 text-xs font-extrabold text-amber-200">
            ✦ {Math.floor(save.essence)}
          </div>
        </div>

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
                      : 'rgba(165, 180, 252, 0.2)',
                }}
                className="flex cursor-pointer flex-col gap-2 rounded-2xl border bg-white/[0.04] p-3 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <SpiritEmblem spiritId={sp.id} size={40} />
                    <div>
                      <div className="text-sm font-black" style={{ color: sp.hexPrimary }}>
                        {sp.name} — {sp.title}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-400">
                        HP {sp.baseHp} • Speed {sp.baseSpeed}
                        {sp.draftCards === 4 ? ' • 4 Draft Cards' : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {!unlocked && (
                      <button
                        type="button"
                        onClick={() => onTryPreview(sp.id)}
                        className="rounded-xl border border-cyan-300/40 bg-cyan-500/15 px-2.5 py-1.5 text-[10px] font-extrabold text-cyan-100 active:scale-95"
                      >
                        TRY FREE
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!unlocked && !canAfford}
                      onClick={() => onSelectOrUnlock(sp.id)}
                      className={`rounded-xl px-2.5 py-1.5 text-[10px] font-extrabold transition active:scale-95 ${
                        selected
                          ? 'bg-sky-400/25 text-sky-100'
                          : unlocked
                            ? 'border border-white/20 bg-white/10 text-white'
                            : canAfford
                              ? 'border border-amber-300/60 bg-amber-400/25 text-amber-100'
                              : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      {selected ? 'EQUIPPED' : unlocked ? 'SELECT' : `✦ ${sp.unlockCost}`}
                    </button>
                  </div>
                </div>

                {/* Unique 4-Skill Kit Pills */}
                <div className="flex flex-wrap gap-1">
                  {exclusiveSkills.map((sk) => (
                    <span
                      key={sk.id}
                      style={{ borderColor: `${sk.color}55`, color: sk.color }}
                      className="rounded-md border bg-slate-900/70 px-1.5 py-0.5 text-[10px] font-bold"
                    >
                      {sk.name}
                    </span>
                  ))}
                </div>

                <div className="space-y-1 text-[11px] leading-snug text-slate-300">
                  <div>
                    <span className="font-bold text-amber-200">★ Ult — {sp.ultimateName}:</span>{' '}
                    {sp.ultimateDesc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-1 w-full rounded-2xl border border-sky-300/45 bg-gradient-to-r from-sky-500/35 to-fuchsia-500/35 py-3 text-xs font-extrabold tracking-wider text-white uppercase active:scale-95"
        >
          Back to Sanctuary
        </button>
      </div>
    </div>
  );
}
