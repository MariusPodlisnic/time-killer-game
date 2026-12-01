import { useState } from 'react';
import type { MapId, SaveData } from '../core/types';
import { BIOMES, getMapDefinition } from '../data/biomes';
import { countClaimableMilestones } from '../data/milestones';
import { SPIRIT_LIST, SPIRIT_REGISTRY } from '../data/spirits';
import {
  BiomeCrestIcon,
  GearIcon,
  ScrollArchiveIcon,
  ShrineAltarIcon,
  SilkKnotCrest,
  SpiritMaskIcon,
} from './CraftIcons';
import { HankoSeal, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';
import { SpiritEmblem } from './SpiritEmblem';

interface MainMenuProps {
  save: SaveData;
  onPlay: () => void;
  onSelectMap: (mapId: MapId) => void;
  onOpenSpirits: () => void;
  onOpenShop: () => void;
  onOpenCodex: () => void;
  onOpenStore: () => void;
  onOpenSettings: () => void;
}

export function MainMenu({
  save,
  onPlay,
  onSelectMap,
  onOpenSpirits,
  onOpenShop,
  onOpenCodex,
  onOpenStore,
  onOpenSettings,
}: MainMenuProps) {
  const [realmOpen, setRealmOpen] = useState(false);
  const spirit = SPIRIT_REGISTRY[save.selectedSpirit];
  const activeMap = getMapDefinition(save.selectedMap);
  const claimableGoals = countClaimableMilestones(save);

  return (
    <div className="pointer-events-auto absolute inset-0 z-20 flex flex-col justify-between bg-gradient-to-b from-[#141117]/28 via-transparent to-[#141117]/94 px-4 pt-3.5 pb-4">
      {/* Top Minimal Corner Strip — Pass (Left) & Settings (Right) */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onOpenStore}
          className="cedar-plaque flex items-center gap-1.5 rounded-lg border-[#c9963a]/60 px-2.5 py-1.5 active:scale-95"
        >
          <span className="hanko-seal grid h-4 w-4 place-items-center rounded-[3px] text-[9px] leading-none font-black">
            ✦
          </span>
          <span className="font-display text-[11.5px] font-black tracking-[0.12em] text-[#ebd08c] uppercase">
            {save.removeAds ? 'Pass · Active' : 'Pass'}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings"
          className="cedar-plaque grid h-8 w-8 place-items-center rounded-lg text-[#e5dbc9]"
        >
          <GearIcon size={15} />
        </button>
      </div>

      {/* Editorial Folklore Title Masthead (Spaciously framed beneath the live painted Spirit!) */}
      <div className="mt-auto mb-5 flex flex-col items-center text-center">
        <SilkKnotCrest size={26} className="mb-1 drop-shadow-[0_3px_10px_rgba(0,0,0,0.85)]" />
        <div className="flex items-center gap-2.5">
          <h1 className="font-display text-[36px] leading-none font-black tracking-[0.04em] text-[#faf3e6] drop-shadow-[0_4px_14px_rgba(12,8,16,0.92)]">
            LUMEN WEAVE
          </h1>
          <HankoSeal size={24} />
        </div>
        <div className="mt-1.5 text-[9.5px] font-bold tracking-[0.34em] text-[#ebd08c] uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
          Spirit Ribbon Chronicle
        </div>
        <OrnamentalDivider tone="light" className="mt-2.5 w-40" />
      </div>

      {/* Focused Lower Command Deck — Zero Clutter */}
      <div className="flex flex-col gap-2.5">
        {/* Compact Loadout Strip: Active Class + Realm Selector */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenSpirits}
            className="cedar-plaque flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left"
          >
            <SpiritEmblem spiritId={spirit.id} size={32} />
            <div className="min-w-0 flex-1">
              <div className="text-[8px] font-bold tracking-[0.16em] text-[#b8aa95] uppercase">
                Class
              </div>
              <div className="font-display truncate text-[13px] leading-tight font-black text-[#faf3e6]">
                {spirit.name}
              </div>
              <div
                className="truncate text-[8.5px] font-bold tracking-wider uppercase"
                style={{ color: spirit.hexPrimary }}
              >
                {spirit.classRole}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setRealmOpen(true)}
            className="cedar-plaque flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left"
          >
            <div
              className="grid h-[32px] w-[32px] shrink-0 place-items-center rounded-lg border"
              style={{
                borderColor: `${activeMap.hexAccent}77`,
                backgroundColor: `${activeMap.hexAccent}18`,
              }}
            >
              <BiomeCrestIcon mapId={activeMap.id} size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[8px] font-bold tracking-[0.16em] text-[#b8aa95] uppercase">
                Realm
              </div>
              <div className="font-display truncate text-[13px] leading-tight font-black text-[#faf3e6]">
                {activeMap.name.replace('The ', '')}
              </div>
              <div
                className="truncate text-[8.5px] font-bold tracking-wider uppercase"
                style={{ color: activeMap.hexAccent }}
              >
                {activeMap.themeLabel} • Change
              </div>
            </div>
          </button>
        </div>

        {/* Full-Width Primary PLAY Button */}
        <button
          type="button"
          onClick={onPlay}
          className="btn-vermilion font-display w-full rounded-xl py-3.5 text-[19px] font-black tracking-[0.18em] uppercase"
        >
          Play
        </button>

        {/* Sculpted Cedar Shrine Bottom Navigation Dock: Classes · Altar · Archive */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onOpenSpirits}
            className="cedar-plaque flex flex-col items-center justify-center gap-1 rounded-xl py-2.5"
          >
            <SpiritMaskIcon size={18} className="text-[#ebd08c]" />
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-bold tracking-[0.1em] text-[#faf3e6] uppercase">
                Classes
              </span>
              <span className="font-mono text-[9px] text-[#b8aa95]">
                {save.unlockedSpirits.length}/{SPIRIT_LIST.length}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenShop}
            className="cedar-plaque flex flex-col items-center justify-center gap-1 rounded-xl py-2.5"
          >
            <ShrineAltarIcon size={18} className="text-[#ebd08c]" />
            <span className="text-[10px] font-bold tracking-[0.1em] text-[#faf3e6] uppercase">
              Altar
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCodex}
            className="cedar-plaque relative flex flex-col items-center justify-center gap-1 rounded-xl py-2.5"
          >
            <ScrollArchiveIcon size={18} className="text-[#ebd08c]" />
            <span className="text-[10px] font-bold tracking-[0.1em] text-[#faf3e6] uppercase">
              Archive
            </span>
            {claimableGoals > 0 && (
              <span className="hanko-seal absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-[4px] font-mono text-[10px] font-black">
                {claimableGoals}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Warm Washi Realm Atlas Sheet */}
      {realmOpen && (
        <div
          onClick={() => setRealmOpen(false)}
          className="absolute inset-0 z-40 flex items-end bg-[#100d14]/72 p-3 backdrop-blur-xs"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full">
            <SanctuaryPanel className="flex w-full flex-col gap-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <HankoSeal size={22} />
                  <div>
                    <h2 className="font-display text-base font-black text-[#1c161f]">
                      Realm Atlas
                    </h2>
                    <p className="text-[10.5px] font-medium text-[#5a4e42]">
                      Each realm shifts terrain, hazards & signature foes
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRealmOpen(false)}
                  className="btn-ink rounded-md px-2.5 py-1 text-[10px] font-bold uppercase"
                >
                  Close
                </button>
              </div>

              <OrnamentalDivider />

              <div className="flex flex-col gap-2">
                {BIOMES.map((b) => {
                  const selected = b.id === save.selectedMap;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        onSelectMap(b.id);
                        setRealmOpen(false);
                      }}
                      className={`washi-card flex items-center gap-3 rounded-lg p-2.5 text-left transition active:translate-y-[1px] ${
                        selected ? 'ring-2 ring-[#cf3a2b]' : ''
                      }`}
                    >
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-[#261e29]/25 bg-[#1c1720]">
                        <BiomeCrestIcon mapId={b.id} size={22} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-[13px] font-black text-[#1c161f]">
                            {b.name}
                          </span>
                          <span className="rounded-[3px] bg-[#261e29]/10 px-1.5 py-0.5 text-[8.5px] font-extrabold tracking-wider text-[#5a4e42] uppercase">
                            {b.themeLabel}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10.5px] font-medium text-[#5a4e42]">
                          {b.traitLabel}
                        </div>
                      </div>
                      {selected && (
                        <span className="hanko-seal shrink-0 rounded-[4px] px-2 py-0.5 text-[9px] font-black uppercase">
                          Active
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </SanctuaryPanel>
          </div>
        </div>
      )}
    </div>
  );
}
