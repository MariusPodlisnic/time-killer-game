import type { RunState } from '../core/types';
import { getMapDefinition } from '../data/biomes';
import { BiomeCrestIcon } from './CraftIcons';
import { HankoSeal, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';

interface RealmVictoryModalProps {
  run: RunState;
  onExtract: () => void;
  onEndless: () => void;
}

export function RealmVictoryModal({ run, onExtract, onEndless }: RealmVictoryModalProps) {
  const mapDef = getMapDefinition(run.mapId);
  const currentEssence = Math.floor(run.runEssence);

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#100c14]/84 p-4 backdrop-blur-xs">
      <SanctuaryPanel className="flex w-full max-w-sm flex-col items-center gap-3 p-5 text-center">
        <div className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-md border border-[#261e29]/25 bg-[#1c1720]">
            <BiomeCrestIcon mapId={mapDef.id} size={20} />
          </div>
          <HankoSeal size={24} />
        </div>

        <div>
          <div className="font-mono text-[9.5px] font-black tracking-[0.22em] text-[#cf3a2b] uppercase">
            Realm Guardian Cleansed
          </div>
          <h2 className="font-display mt-0.5 text-2xl font-black text-[#1c161f]">
            {mapDef.name} Conquered
          </h2>
          <p className="mt-1 text-[11px] leading-snug font-medium text-[#5a4e42]">
            Extract safely with double Essence, or descend into Endless Abyss to push your build to the limit.
          </p>
        </div>

        <OrnamentalDivider className="w-44" />

        <div className="grid w-full grid-cols-2 gap-2">
          <div className="washi-card rounded-lg p-2.5">
            <div className="font-mono text-lg font-black text-[#cf3a2b]">
              +{currentEssence * 2}
            </div>
            <div className="text-[9px] font-extrabold tracking-wider text-[#5a4e42] uppercase">
              Extract (2× Loot)
            </div>
          </div>
          <div className="washi-card rounded-lg p-2.5">
            <div className="font-mono text-lg font-black text-[#1c161f]">
              {run.kills}
            </div>
            <div className="text-[9px] font-extrabold tracking-wider text-[#5a4e42] uppercase">
              Foes Cleansed
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onExtract}
          className="btn-vermilion font-display mt-1 w-full rounded-lg py-3 text-sm font-black tracking-[0.14em] uppercase"
        >
          Extract With 2× Essence
        </button>

        <button
          type="button"
          onClick={onEndless}
          className="btn-ink w-full rounded-lg py-2.5 text-xs font-extrabold tracking-wide uppercase"
        >
          Descend Into Endless Abyss (+50% HP)
        </button>
      </SanctuaryPanel>
    </div>
  );
}
