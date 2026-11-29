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
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#100d14]/86 p-4 backdrop-blur-sm">
      <SanctuaryPanel className="flex w-full max-w-sm flex-col gap-3 p-5">
        <div className="flex flex-col items-center text-center">
          <SpiritEmblem spiritId={run.spiritId} size={42} />
          <div className="font-display mt-2 text-2xl font-black tracking-[0.06em] text-[#fffaf2]">
            Run Complete
          </div>
          <p className="text-[10.5px] font-semibold text-[#b6aa98]">
            {mapDef.name} — Essence banked to your Altar
          </p>
          <OrnamentalDivider className="mt-2 w-44" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="sanctuary-card rounded-xl p-3 text-center">
            <div className="font-mono text-lg font-black text-[#fffaf2]">{formatTime(run.runSec)}</div>
            <div className="text-[9.5px] font-bold tracking-wider text-[#a89e8e] uppercase">Survived</div>
          </div>
          <div className="sanctuary-card rounded-xl p-3 text-center">
            <div className="font-mono text-lg font-black text-[#fffaf2]">{run.kills}</div>
            <div className="text-[9.5px] font-bold tracking-wider text-[#a89e8e] uppercase">Cleansed</div>
          </div>
          <div className="sanctuary-card rounded-xl p-3 text-center">
            <div className="font-mono text-lg font-black text-[#a5f3fc]">×{run.bestSnap}</div>
            <div className="text-[9.5px] font-bold tracking-wider text-[#a89e8e] uppercase">Best Loop</div>
          </div>
          <div className="sanctuary-card rounded-xl border-[#d9a441]/45 p-3 text-center">
            <div className="font-mono text-lg font-black text-[#f2d594]">
              +{doubledClaimed ? earned * 2 : earned}
            </div>
            <div className="text-[9.5px] font-bold tracking-wider text-[#d9a441] uppercase">Essence</div>
          </div>
        </div>

        {!run.reviveUsed && (
          <button
            type="button"
            onClick={onRevive}
            className="btn-lacquer w-full rounded-xl border-teal-300/45 py-3 text-xs font-extrabold text-teal-100"
          >
            {hasRemoveAds
              ? 'Revive Once & Continue (Pass)'
              : 'Revive Once & Continue (Rewarded Ad)'}
          </button>
        )}

        {!doubledClaimed && earned > 0 && (
          <button
            type="button"
            onClick={onDoubleEssence}
            className="btn-lacquer w-full rounded-xl border-[#d9a441]/55 py-3 text-xs font-extrabold text-[#f2d594]"
          >
            {hasRemoveAds
              ? `Claim 2× Essence Free (+${earned})`
              : `Double Run Essence (+${earned})`}
          </button>
        )}

        <button
          type="button"
          onClick={onRetry}
          className="btn-gilded font-display w-full rounded-xl py-3.5 text-sm font-black tracking-[0.14em] uppercase"
        >
          Play Again
        </button>

        <button
          type="button"
          onClick={onOpenSanctuary}
          className="btn-lacquer w-full rounded-xl py-2.5 text-xs font-bold text-[#e5dbc9]"
        >
          Return to Menu
        </button>
      </SanctuaryPanel>
    </div>
  );
}
