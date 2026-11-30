import type { SanctuaryUpgradeId, SaveData } from '../core/types';
import { getSanctuaryUpgradeCost, SANCTUARY_UPGRADES } from '../data/sanctuaryUpgrades';
import { EssenceBadge, HankoSeal, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';

interface SanctuaryShopProps {
  save: SaveData;
  onBuy: (id: SanctuaryUpgradeId) => void;
  onClose: () => void;
}

export function SanctuaryShop({ save, onBuy, onClose }: SanctuaryShopProps) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#100c14]/78 p-3.5 backdrop-blur-xs">
      <SanctuaryPanel className="flex max-h-[90%] w-full max-w-sm flex-col gap-3 overflow-y-auto p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HankoSeal size={22} />
            <div>
              <h2 className="font-display text-base font-black text-[#1c161f]">
                Altar Upgrades
              </h2>
              <p className="text-[10px] font-medium text-[#5a4e42]">
                Permanent boons across every class
              </p>
            </div>
          </div>
          <EssenceBadge essence={save.essence} surface="washi" />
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
                className="washi-card flex flex-col gap-1.5 rounded-lg p-3 text-left transition hover:border-[#cf3a2b]/65 disabled:opacity-60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[13px] font-black text-[#1c161f]">
                    {u.name}
                  </span>
                  <span
                    className={`rounded-[4px] px-2 py-0.5 font-mono text-[10px] font-black ${
                      maxed
                        ? 'border border-emerald-700/35 bg-emerald-700/15 text-emerald-900'
                        : canAfford
                          ? 'btn-vermilion'
                          : 'border border-[#261e29]/15 bg-[#261e29]/10 text-[#6e6256]'
                    }`}
                  >
                    {maxed ? 'MAX' : `${cost}`}
                  </span>
                </div>
                <div className="text-[11px] leading-snug font-medium text-[#4a4037]">
                  {u.description}
                </div>
                <div className="mt-0.5 flex items-center gap-1">
                  {Array.from({ length: u.maxLevel }).map((_, idx) => (
                    <span
                      key={idx}
                      className="h-1.5 flex-1 rounded-[1px]"
                      style={{
                        backgroundColor: idx < lv ? '#cf3a2b' : 'rgba(38, 30, 41, 0.14)',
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
          className="btn-vermilion font-display mt-1 w-full rounded-lg py-3 text-xs font-black tracking-[0.16em] uppercase"
        >
          Done
        </button>
      </SanctuaryPanel>
    </div>
  );
}
