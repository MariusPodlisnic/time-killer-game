import type { RunState } from '../core/types';

interface RunSummaryProps {
  run: RunState;
  hasRemoveAds: boolean;
  doubledClaimed: boolean;
  onRevive: () => void;
  onDoubleEssence: () => void;
  onRetry: () => void;
  onOpenSanctuary: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RunSummary({
  run,
  hasRemoveAds,
  doubledClaimed,
  onRevive,
  onDoubleEssence,
  onRetry,
  onOpenSanctuary,
}: RunSummaryProps) {
  const earned = Math.floor(run.runEssence);

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#060614]/82 p-4 backdrop-blur-md">
      <div className="flex w-full max-w-sm flex-col gap-3 rounded-3xl border border-sky-200/20 bg-slate-950/95 p-5 shadow-2xl">
        <div className="text-center">
          <div className="text-lg font-black tracking-wide text-white">WEAVE COMPLETE</div>
          <p className="text-xs text-indigo-300">Your Essence returns to the Sanctuary</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-center">
            <div className="text-lg font-black text-white">{formatTime(run.runSec)}</div>
            <div className="text-[10px] font-bold text-slate-400 uppercase">Survived</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-center">
            <div className="text-lg font-black text-white">{run.kills}</div>
            <div className="text-[10px] font-bold text-slate-400 uppercase">Cleansed</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-center">
            <div className="text-lg font-black text-cyan-200">×{run.bestSnap}</div>
            <div className="text-[10px] font-bold text-slate-400 uppercase">Best Snap</div>
          </div>
          <div className="rounded-2xl border border-amber-300/25 bg-amber-500/10 p-3 text-center">
            <div className="text-lg font-black text-amber-200">
              +{doubledClaimed ? earned * 2 : earned} ✦
            </div>
            <div className="text-[10px] font-bold text-amber-200/70 uppercase">Essence</div>
          </div>
        </div>

        {!run.reviveUsed && (
          <button
            type="button"
            onClick={onRevive}
            className="w-full rounded-2xl border border-teal-300/50 bg-teal-400/15 py-3 text-xs font-extrabold text-teal-100 active:scale-95"
          >
            {hasRemoveAds
              ? '★ Revive Once & Continue (Sanctuary Pass)'
              : '▶ Revive Once & Continue (Rewarded Ad)'}
          </button>
        )}

        {!doubledClaimed && earned > 0 && (
          <button
            type="button"
            onClick={onDoubleEssence}
            className="w-full rounded-2xl border border-amber-300/50 bg-amber-400/15 py-3 text-xs font-extrabold text-amber-100 active:scale-95"
          >
            {hasRemoveAds
              ? `★ Claim 2× Essence Free (+${earned} ✦)`
              : `▶ Double Run Essence (+${earned} ✦)`}
          </button>
        )}

        <button
          type="button"
          onClick={onRetry}
          className="w-full rounded-2xl border border-sky-300/60 bg-gradient-to-r from-sky-500/45 to-fuchsia-500/50 py-3.5 text-sm font-black tracking-wider text-white active:scale-95"
        >
          PLAY AGAIN →
        </button>

        <button
          type="button"
          onClick={onOpenSanctuary}
          className="w-full rounded-2xl border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-indigo-200 active:scale-95"
        >
          ✦ Spend Essence in Sanctuary
        </button>
      </div>
    </div>
  );
}
