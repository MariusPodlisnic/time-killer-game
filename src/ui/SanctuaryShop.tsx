import type { SanctuaryUpgradeId, SaveData } from '../core/types';
import { getSanctuaryUpgradeCost, SANCTUARY_UPGRADES } from '../data/sanctuaryUpgrades';
import { EssenceBadge, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';

interface SanctuaryShopProps {
  save: SaveData;
  onBuy: (id: SanctuaryUpgradeId) => void;
  onClose: () => void;
}

export function SanctuaryShop({ save, onBuy, onClose }: SanctuaryShopProps) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#060510]/84 p-3.5 backdrop-blur-md">
      <SanctuaryPanel className="flex max-h-[92%] w-full max-w-sm flex-col gap-3 overflow-y-auto p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-black tracking-[0.16em] text-[#fbe8b6]">
              SANCTUARY
            </h2>
            <p className="text-[10.5px] text-[#b8ae9e]">Permanent blessings across every Spirit</p>
          </div>
          <EssenceBadge essence={save.essence} />
        </div>

        <OrnamentalDivider />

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
                className="sanctuary-card flex flex-col gap-1.5 rounded-2xl p-3 text-left transition hover:border-[#f7df9c]/55 active:scale-[0.98] disabled:opacity-50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs font-extrabold tracking-wide text-[#fffdf6]">
                    {u.name}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                      maxed
                        ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                        : canAfford
                          ? 'btn-gilded'
                          : 'border border-white/10 bg-white/5 text-[#b8ae9e]'
                    }`}
                  >
                    {maxed ? 'MAXED' : `✦ ${cost}`}
                  </span>
                </div>
                <div className="text-[11px] leading-snug text-[#c8c0b4]">{u.description}</div>
                <div className="mt-0.5 flex items-center gap-1">
                  {Array.from({ length: u.maxLevel }).map((_, idx) => (
                    <span
                      key={idx}
                      className="h-1 flex-1 rounded-full"
                      style={{
                        backgroundColor: idx < lv ? '#e5bf6b' : 'rgba(255,255,255,0.1)',
                      }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-gilded font-display mt-1 w-full rounded-2xl py-3 text-xs font-black tracking-[0.2em] uppercase active:scale-95"
        >
          Done
        </button>
      </SanctuaryPanel>
    </div>
  );
}
