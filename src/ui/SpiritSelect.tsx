import type { SaveData, SpiritId } from '../core/types';
import { SPIRIT_LIST } from '../data/spirits';

interface SpiritSelectProps {
  save: SaveData;
  onSelectOrUnlock: (id: SpiritId) => void;
  onClose: () => void;
}

export function SpiritSelect({ save, onSelectOrUnlock, onClose }: SpiritSelectProps) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#060614]/80 p-4 backdrop-blur-md">
      <div className="flex max-h-[92%] w-full max-w-sm flex-col gap-3 overflow-y-auto rounded-3xl border border-sky-200/20 bg-slate-950/95 p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black tracking-wide text-white">SPIRIT ANIMALS</h2>
            <p className="text-[11px] text-indigo-300">Each Spirit has a unique attack & Loop-Snap</p>
          </div>
          <div className="rounded-full border border-amber-300/35 bg-amber-500/15 px-3 py-1 text-xs font-extrabold text-amber-200">
            ✦ {Math.floor(save.essence)}
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {SPIRIT_LIST.map((sp) => {
            const unlocked = save.unlockedSpirits.includes(sp.id);
            const selected = save.selectedSpirit === sp.id;
            const canAfford = save.essence >= sp.unlockCost;

            return (
              <div
                key={sp.id}
                style={{
                  borderColor: selected ? sp.hexPrimary : 'rgba(165, 180, 252, 0.2)',
                }}
                className="flex flex-col gap-2 rounded-2xl border bg-white/[0.04] p-3.5"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-black" style={{ color: sp.hexPrimary }}>
                      {sp.name} — {sp.title}
                    </div>
                    <div className="text-[10px] font-semibold text-slate-400">
                      HP {sp.baseHp} • Speed {sp.baseSpeed}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!unlocked && !canAfford}
                    onClick={() => onSelectOrUnlock(sp.id)}
                    className={`rounded-xl px-3 py-1.5 text-[11px] font-extrabold transition active:scale-95 ${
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

                <div className="space-y-1 text-[11px] leading-snug text-slate-300">
                  <div>
                    <span className="font-bold text-white">{sp.signatureAttackName}:</span>{' '}
                    {sp.signatureAttackDesc}
                  </div>
                  <div>
                    <span className="font-bold text-amber-200">{sp.loopFinisherName}:</span>{' '}
                    {sp.loopFinisherDesc}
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
