import { useState } from 'react';
import type { SaveData } from '../core/types';
import { type ProductId, STORE_PRODUCTS } from '../platform/billing';
import { EssenceBadge, HankoSeal, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';

interface StoreModalProps {
  save: SaveData;
  onPurchase: (productId: ProductId) => Promise<void>;
  onRestore: () => Promise<void>;
  onClose: () => void;
}

export function StoreModal({ save, onPurchase, onRestore, onClose }: StoreModalProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleBuy = async (id: ProductId) => {
    setBusyId(id);
    setNotice(null);
    try {
      await onPurchase(id);
      setNotice('Thank you for supporting Lumen Weave. Rewards applied.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async () => {
    setBusyId('restore');
    setNotice(null);
    try {
      await onRestore();
      setNotice('Purchases checked.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#100c14]/78 p-3.5 backdrop-blur-xs">
      <SanctuaryPanel className="flex max-h-[90%] w-full max-w-sm flex-col gap-3 overflow-y-auto p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HankoSeal size={22} />
            <div>
              <h2 className="font-display text-base font-black text-[#1c161f]">
                Supporter Pass
              </h2>
              <p className="text-[10px] font-medium text-[#5a4e42]">
                Fair support — zero pay-to-win walls
              </p>
            </div>
          </div>
          <EssenceBadge essence={save.essence} surface="washi" />
        </div>

        <OrnamentalDivider />

        <div className="flex flex-col gap-2.5">
          {STORE_PRODUCTS.map((prod) => {
            const ownedPass = Boolean(prod.grantsRemoveAds && save.removeAds);
            const isBusy = busyId === prod.id;
            return (
              <div
                key={prod.id}
                className={`washi-card flex flex-col gap-2 rounded-lg p-3.5 ${
                  prod.grantsRemoveAds ? 'ring-2 ring-[#cf3a2b]/65' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-[13px] font-black text-[#1c161f]">
                      {prod.title}
                    </span>
                    {prod.badge && (
                      <span className="hanko-seal rounded-[3px] px-1.5 py-0.5 text-[8px] font-black uppercase">
                        {prod.badge}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={ownedPass || busyId !== null}
                    onClick={() => handleBuy(prod.id)}
                    className={`shrink-0 rounded-md px-3 py-1.5 font-mono text-xs font-black ${
                      ownedPass
                        ? 'border border-emerald-700/35 bg-emerald-700/15 text-emerald-900'
                        : 'btn-vermilion'
                    }`}
                  >
                    {ownedPass ? 'ACTIVE' : isBusy ? '...' : prod.priceDisplay}
                  </button>
                </div>
                <p className="text-[11px] leading-snug font-medium text-[#4a4037]">
                  {prod.description}
                </p>
              </div>
            );
          })}
        </div>

        {notice && (
          <div className="rounded-md border border-emerald-700/35 bg-emerald-700/15 px-3 py-2 text-center text-[11px] font-bold text-emerald-950">
            {notice}
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            disabled={busyId !== null}
            onClick={handleRestore}
            className="btn-ink flex-1 rounded-lg py-2.5 text-[10.5px] font-bold"
          >
            Restore Purchases
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-vermilion font-display flex-1 rounded-lg py-2.5 text-xs font-black tracking-[0.14em] uppercase"
          >
            Close
          </button>
        </div>

        <p className="text-center text-[9.5px] font-medium text-[#6e6256]">
          Dev Preview Mode: Purchases simulate Google Play Billing locally.
        </p>
      </SanctuaryPanel>
    </div>
  );
}
