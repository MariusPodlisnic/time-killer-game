import type { RunState } from '../core/types';
import { getMapDefinition } from '../data/biomes';
import { HankoSeal, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';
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
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#100c14]/82 p-4 backdrop-blur-xs">
      <SanctuaryPanel className="flex w-full max-w-sm flex-col gap-3 p-5">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2.5">
            <SpiritEmblem spiritId={run.spiritId} size={40} />
            <HankoSeal size={24} />
          </div>
          <h2 className="font-display mt-2 text-2xl font-black text-[#1c161f]">
            Run Complete
          </h2>
          <p className="text-[10.5px] font-semibold text-[#5a4e42]">
            {mapDef.name} — Essence returned to your Altar
          </p>
          <OrnamentalDivider className="mt-2 w-44" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="washi-card rounded-lg p-3 text-center">
            <div className="font-mono text-lg font-black text-[#1c161f]">{formatTime(run.runSec)}</div>
            <div className="text-[9px] font-extrabold tracking-wider text-[#5a4e42] uppercase">Survived</div>
          </div>
          <div className="washi-card rounded-lg p-3 text-center">
            <div className="font-mono text-lg font-black text-[#1c161f]">{run.kills}</div>
            <div className="text-[9px] font-extrabold tracking-wider text-[#5a4e42] uppercase">Cleansed</div>
          </div>
          <div className="washi-card rounded-lg p-3 text-center">
            <div className="font-mono text-lg font-black text-[#13796a]">×{run.bestSnap}</div>
            <div className="text-[9px] font-extrabold tracking-wider text-[#5a4e42] uppercase">Best Loop</div>
          </div>
          <div className="washi-card rounded-lg border-[#cf3a2b]/45 p-3 text-center">
            <div className="font-mono text-lg font-black text-[#cf3a2b]">
              +{doubledClaimed ? earned * 2 : earned}
            </div>
            <div className="text-[9px] font-extrabold tracking-wider text-[#7a1b12] uppercase">Essence</div>
          </div>
        </div>

        {!run.reviveUsed && (
          <button
            type="button"
            onClick={onRevive}
            className="btn-ink w-full rounded-lg py-2.5 text-xs font-extrabold"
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
            className="washi-card w-full rounded-lg border-[#cf3a2b]/45 py-2.5 text-xs font-extrabold text-[#7a1b12]"
          >
            {hasRemoveAds
              ? `Claim 2× Essence Free (+${earned})`
              : `Double Run Essence (+${earned})`}
          </button>
        )}

        <button
          type="button"
          onClick={onRetry}
          className="btn-vermilion font-display w-full rounded-lg py-3 text-sm font-black tracking-[0.14em] uppercase"
        >
          Play Again
        </button>

        <button
          type="button"
          onClick={onOpenSanctuary}
          className="btn-ink w-full rounded-lg py-2.5 text-xs font-bold"
        >
          Altar & Menu
        </button>
      </SanctuaryPanel>
    </div>
  );
}
