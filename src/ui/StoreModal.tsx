import { useState } from 'react';
import type { SaveData } from '../core/types';
import { type ProductId, STORE_PRODUCTS } from '../platform/billing';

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
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#060614]/84 p-3.5 backdrop-blur-md">
      <div className="flex max-h-[92%] w-full max-w-sm flex-col gap-3 overflow-y-auto rounded-3xl border border-amber-300/30 bg-slate-950/95 p-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-black tracking-wide text-white">SANCTUARY PASS</h2>
            <p className="text-[11px] text-amber-200/80">100% fair support • Zero pay-to-win walls</p>
          </div>
          <div className="rounded-full border border-amber-300/35 bg-amber-500/15 px-3 py-1 text-xs font-extrabold text-amber-200">
            ✦ {Math.floor(save.essence)}
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {STORE_PRODUCTS.map((prod) => {
            const ownedPass = Boolean(prod.grantsRemoveAds && save.removeAds);
            const isBusy = busyId === prod.id;
            return (
              <div
                key={prod.id}
                className={`flex flex-col gap-2 rounded-2xl border p-3.5 ${
                  prod.grantsRemoveAds
                    ? 'border-amber-300/60 bg-gradient-to-br from-amber-500/15 to-fuchsia-500/12'
                    : 'border-white/15 bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-black text-white">{prod.title}</span>
                      {prod.badge && (
                        <span className="rounded-full bg-amber-400/25 px-2 py-0.5 text-[9px] font-black text-amber-200">
                          {prod.badge}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={ownedPass || busyId !== null}
                    onClick={() => handleBuy(prod.id)}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-black active:scale-95 ${
                      ownedPass
                        ? 'bg-emerald-500/25 text-emerald-200'
                        : 'border border-amber-300/60 bg-amber-400/25 text-amber-100'
                    }`}
                  >
                    {ownedPass ? 'ACTIVE ✓' : isBusy ? '...' : prod.priceDisplay}
                  </button>
                </div>
                <p className="text-[11px] leading-snug text-slate-300">{prod.description}</p>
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
            className="flex-1 rounded-2xl border border-white/15 bg-white/5 py-2.5 text-[11px] font-bold text-slate-300 active:scale-95"
          >
            Restore Purchases
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-2xl border border-sky-300/45 bg-gradient-to-r from-sky-500/35 to-fuchsia-500/35 py-2.5 text-xs font-extrabold tracking-wider text-white uppercase active:scale-95"
          >
            Close
          </button>
        </div>

        <p className="text-center text-[10px] text-slate-500">
          Dev Preview Mode: Purchases simulate Google Play Billing locally without charging.
        </p>
      </div>
    </div>
  );
}
