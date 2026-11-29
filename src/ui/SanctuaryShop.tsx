import type { SanctuaryUpgradeId, SaveData } from '../core/types';
import { getSanctuaryUpgradeCost, SANCTUARY_UPGRADES } from '../data/sanctuaryUpgrades';

interface SanctuaryShopProps {
  save: SaveData;
  onBuy: (id: SanctuaryUpgradeId) => void;
  onClose: () => void;
}

export function SanctuaryShop({ save, onBuy, onClose }: SanctuaryShopProps) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#060614]/80 p-4 backdrop-blur-md">
      <div className="flex max-h-[92%] w-full max-w-sm flex-col gap-3 overflow-y-auto rounded-3xl border border-sky-200/20 bg-slate-950/95 p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black tracking-wide text-white">SANCTUARY</h2>
            <p className="text-[11px] text-indigo-300">Permanent upgrades across every Spirit & run</p>
          </div>
          <div className="rounded-full border border-amber-300/35 bg-amber-500/15 px-3 py-1 text-xs font-extrabold text-amber-200">
            ✦ {Math.floor(save.essence)}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {SANCTUARY_UPGRADES.map((u) => {
            const lv = save.upgrades[u.id];
            const maxed = lv >= u.maxLevel;
            const cost = getSanctuaryUpgradeCost(u.id, lv);
            const canAfford = !maxed && save.essence >= cost;

            return (
              <button
                key={u.id}
                type="button"
                disabled={!canAfford}
                onClick={() => onBuy(u.id)}
                className="flex flex-col gap-1 rounded-2xl border border-indigo-200/20 bg-white/[0.04] p-3 text-left transition hover:border-sky-300/50 active:scale-[0.98] disabled:opacity-45"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-white">
                    {u.name}{' '}
                    <span className="font-semibold text-slate-400">
                      Lv.{lv}/{u.maxLevel}
                    </span>
                  </span>
                  <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                    {maxed ? 'MAXED' : `✦ ${cost}`}
                  </span>
                </div>
                <div className="text-[11px] leading-snug text-slate-300">{u.description}</div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-1 w-full rounded-2xl border border-sky-300/45 bg-gradient-to-r from-sky-500/35 to-fuchsia-500/35 py-3 text-xs font-extrabold tracking-wider text-white uppercase active:scale-95"
        >
          Done
        </button>
      </div>
    </div>
  );
}
