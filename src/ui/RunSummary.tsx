import type { RunState } from '../core/types';
import { getMapDefinition } from '../data/biomes';
import { OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';
import { SpiritEmblem } from './SpiritEmblem';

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
  const mapDef = getMapDefinition(run.mapId);

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#060510]/86 p-4 backdrop-blur-md">
      <SanctuaryPanel className="flex w-full max-w-sm flex-col gap-3 p-5">
        <div className="flex flex-col items-center text-center">
          <SpiritEmblem spiritId={run.spiritId} size={42} />
          <div className="font-display mt-2 bg-gradient-to-b from-[#fffdf6] to-[#e5bf6b] bg-clip-text text-xl font-black tracking-[0.16em] text-transparent">
            WEAVE COMPLETE
          </div>
          <p className="text-[10.5px] font-semibold text-[#b8ae9e]">
            {mapDef.name} • Your Essence returns to the Sanctuary
          </p>
          <OrnamentalDivider className="mt-2 w-44" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="sanctuary-card rounded-2xl p-3 text-center">
            <div className="font-mono text-lg font-black text-[#fffdf6]">{formatTime(run.runSec)}</div>
            <div className="text-[9.5px] font-bold tracking-wider text-[#a89f91] uppercase">Survived</div>
          </div>
          <div className="sanctuary-card rounded-2xl p-3 text-center">
            <div className="font-mono text-lg font-black text-[#fffdf6]">{run.kills}</div>
            <div className="text-[9.5px] font-bold tracking-wider text-[#a89f91] uppercase">Cleansed</div>
          </div>
          <div className="sanctuary-card rounded-2xl p-3 text-center">
            <div className="font-mono text-lg font-black text-cyan-200">×{run.bestSnap}</div>
            <div className="text-[9.5px] font-bold tracking-wider text-[#a89f91] uppercase">Best Snap</div>
          </div>
          <div className="sanctuary-card rounded-2xl border-[#d4a853]/45 p-3 text-center">
            <div className="font-mono text-lg font-black text-[#fbe8b6]">
              +{doubledClaimed ? earned * 2 : earned} ✦
            </div>
            <div className="text-[9.5px] font-bold tracking-wider text-[#d4a853] uppercase">Essence</div>
          </div>
        </div>

        {!run.reviveUsed && (
          <button
            type="button"
            onClick={onRevive}
            className="btn-lacquer w-full rounded-2xl border-teal-300/45 py-3 text-xs font-extrabold text-teal-100 active:scale-95"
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
            className="btn-lacquer w-full rounded-2xl border-[#f7df9c]/50 py-3 text-xs font-extrabold text-[#fbe8b6] active:scale-95"
          >
            {hasRemoveAds
              ? `★ Claim 2× Essence Free (+${earned} ✦)`
              : `▶ Double Run Essence (+${earned} ✦)`}
          </button>
        )}

        <button
          type="button"
          onClick={onRetry}
          className="btn-gilded font-display w-full rounded-2xl py-3.5 text-sm font-black tracking-[0.18em] active:scale-95"
        >
          WEAVE AGAIN ✦
        </button>

        <button
          type="button"
          onClick={onOpenSanctuary}
          className="btn-lacquer w-full rounded-2xl py-2.5 text-xs font-bold text-[#e2d4b7] active:scale-95"
        >
          ✦ Return to Sanctuary
        </button>
      </SanctuaryPanel>
    </div>
  );
}
