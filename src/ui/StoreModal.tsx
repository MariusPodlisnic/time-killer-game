import { useState } from 'react';
import type { SaveData } from '../core/types';
import { type ProductId, STORE_PRODUCTS } from '../platform/billing';
import { EssenceBadge, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';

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
      setNotice('Thank you for supporting Lumen Weave! Rewards applied.');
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
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#060510]/86 p-3.5 backdrop-blur-md">
      <SanctuaryPanel className="flex max-h-[92%] w-full max-w-sm flex-col gap-3 overflow-y-auto p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-black tracking-[0.16em] text-[#fbe8b6]">
              SANCTUARY PASS
            </h2>
            <p className="text-[10.5px] text-[#b8ae9e]">100% fair support • Zero pay-to-win walls</p>
          </div>
          <EssenceBadge essence={save.essence} />
        </div>

        <OrnamentalDivider />

        <div className="flex flex-col gap-2.5">
          {STORE_PRODUCTS.map((prod) => {
            const ownedPass = Boolean(prod.grantsRemoveAds && save.removeAds);
            const isBusy = busyId === prod.id;
            return (
              <div
                key={prod.id}
                className={`sanctuary-card flex flex-col gap-2 rounded-2xl p-3.5 ${
                  prod.grantsRemoveAds ? 'border-[#f7df9c]/65' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-xs font-black text-[#fffdf6]">{prod.title}</span>
                    {prod.badge && (
                      <span className="rounded-full border border-[#f7df9c]/45 bg-[#d4a853]/25 px-2 py-0.5 text-[8.5px] font-black text-[#fbe8b6]">
                        {prod.badge}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={ownedPass || busyId !== null}
                    onClick={() => handleBuy(prod.id)}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-black active:scale-95 ${
                      ownedPass
                        ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                        : 'btn-gilded'
                    }`}
                  >
                    {ownedPass ? 'ACTIVE ✓' : isBusy ? '...' : prod.priceDisplay}
                  </button>
                </div>
                <p className="text-[11px] leading-snug text-[#c8c0b4]">{prod.description}</p>
              </div>
            );
          })}
        </div>

        {notice && (
          <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-center text-[11px] font-bold text-emerald-200">
            {notice}
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            disabled={busyId !== null}
            onClick={handleRestore}
            className="btn-lacquer flex-1 rounded-2xl py-2.5 text-[11px] font-bold text-[#c8c0b4] active:scale-95"
          >
            Restore Purchases
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-gilded font-display flex-1 rounded-2xl py-2.5 text-xs font-black tracking-[0.16em] uppercase active:scale-95"
          >
            Close
          </button>
        </div>

        <p className="text-center text-[9.5px] text-[#847c70]">
          Dev Preview Mode: Purchases simulate Google Play Billing locally without charging.
        </p>
      </SanctuaryPanel>
    </div>
  );
}
