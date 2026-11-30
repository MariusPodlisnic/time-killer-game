import { useState } from 'react';
import type { DailyChallenge, MapId, SaveData } from '../core/types';
import { BIOMES, getMapDefinition } from '../data/biomes';
import { LOGIN_STREAK_REWARDS } from '../data/daily';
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
import { EssenceBadge, HankoSeal, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';
import { SpiritEmblem } from './SpiritEmblem';

interface MainMenuProps {
  save: SaveData;
  offlineEssence: number;
  dailyChallenge: DailyChallenge;
  dailyDone: boolean;
  canClaimLogin: boolean;
  nextLoginDay: number;
  onPlay: () => void;
  onPlayDaily: () => void;
  onSelectMap: (mapId: MapId) => void;
  onOpenSpirits: () => void;
  onOpenShop: () => void;
  onOpenCodex: () => void;
  onOpenStore: () => void;
  onOpenSettings: () => void;
  onClaimShrine: (doubled: boolean) => void;
  onClaimLogin: () => void;
  onChangeAscension: (next: number) => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MainMenu({
  save,
  offlineEssence,
  dailyChallenge,
  dailyDone,
  canClaimLogin,
  nextLoginDay,
  onPlay,
  onPlayDaily,
  onSelectMap,
  onOpenSpirits,
  onOpenShop,
  onOpenCodex,
  onOpenStore,
  onOpenSettings,
  onClaimShrine,
  onClaimLogin,
  onChangeAscension,
}: MainMenuProps) {
  const [realmOpen, setRealmOpen] = useState(false);
  const spirit = SPIRIT_REGISTRY[save.selectedSpirit];
  const activeMap = getMapDefinition(save.selectedMap);
  const claimableGoals = countClaimableMilestones(save);
  const loginReward = LOGIN_STREAK_REWARDS[nextLoginDay - 1];

  return (
    <div className="pointer-events-auto absolute inset-0 z-20 flex flex-col justify-between bg-gradient-to-b from-[#141117]/30 via-transparent to-[#141117]/95 px-4 pt-3.5 pb-4">
      {/* Top Floating Corner Strip — minimal, letting the live painted diorama breathe */}
      <div className="flex items-center justify-between gap-2">
        <EssenceBadge
          essence={save.essence}
          passActive={save.removeAds}
          onClick={onOpenStore}
          surface="cedar"
        />

        <div className="flex items-center gap-1.5">
          {canClaimLogin && (
            <button
              type="button"
              onClick={onClaimLogin}
              className="hanko-seal rounded-md px-2.5 py-1 text-[10px] font-extrabold tracking-wide uppercase active:scale-95"
            >
              Day {nextLoginDay}: {loginReward.label}
            </button>
          )}
          <div className="cedar-plaque rounded-lg px-2.5 py-1.5 font-mono text-[10.5px] font-bold text-[#e5dbc9]">
            BEST {formatTime(save.bestSec)}
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings"
            className="cedar-plaque grid h-8 w-8 place-items-center rounded-lg text-[#e5dbc9]"
          >
            <GearIcon size={15} />
          </button>
        </div>
      </div>

      {/* Editorial Folklore Title Masthead (Positioned below the live animated Spirit Animal!) */}
      <div className="mt-auto mb-4 flex flex-col items-center text-center">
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

      {/* Organised Lower Command Deck — Clean, Balanced, Zero Clutter */}
      <div className="flex flex-col gap-2">
        {/* Offline Shrine Offering Ribbon (only visible when ready) */}
        {offlineEssence > 0 && (
          <div className="washi-scroll flex items-center justify-between gap-2 rounded-lg px-3.5 py-2">
            <div>
              <div className="text-[9px] font-extrabold tracking-[0.16em] text-[#7a1b12] uppercase">
                Shrine Offering Ready
              </div>
              <div className="font-mono text-xs font-black text-[#1c161f]">
                +{offlineEssence} Essence
              </div>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => onClaimShrine(false)}
                className="btn-ink rounded-md px-2.5 py-1.5 text-[10px] font-bold"
              >
                Claim
              </button>
              <button
                type="button"
                onClick={() => onClaimShrine(true)}
                className="btn-vermilion rounded-md px-2.5 py-1.5 text-[10px] font-extrabold"
              >
                {save.removeAds ? '2× Pass' : '2× Ad'}
              </button>
            </div>
          </div>
        )}

        {/* Balanced Side-by-Side Loadout Pair: Bound Class + Selected Realm */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenSpirits}
            className="cedar-plaque flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left"
          >
            <SpiritEmblem spiritId={spirit.id} size={34} />
            <div className="min-w-0 flex-1">
              <div className="text-[8.5px] font-bold tracking-[0.16em] text-[#b8aa95] uppercase">
                Class
              </div>
              <div className="font-display truncate text-[13px] leading-tight font-black text-[#faf3e6]">
                {spirit.name}
              </div>
              <div
                className="truncate text-[9px] font-bold tracking-wider uppercase"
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
              className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-lg border"
              style={{
                borderColor: `${activeMap.hexAccent}77`,
                backgroundColor: `${activeMap.hexAccent}18`,
              }}
            >
              <BiomeCrestIcon mapId={activeMap.id} size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[8.5px] font-bold tracking-[0.16em] text-[#b8aa95] uppercase">
                Realm
              </div>
              <div className="font-display truncate text-[13px] leading-tight font-black text-[#faf3e6]">
                {activeMap.name.replace('The ', '')}
              </div>
              <div
                className="truncate text-[9px] font-bold tracking-wider uppercase"
                style={{ color: activeMap.hexAccent }}
              >
                {activeMap.themeLabel} • Change
              </div>
            </div>
          </button>
        </div>

        {/* Clean Single-Strip Warm Washi Daily Trial Scroll */}
        <button
          type="button"
          onClick={onPlayDaily}
          className="washi-scroll flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition active:translate-y-[1px]"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="hanko-seal rounded-[3px] px-1.5 py-0.5 text-[8px] font-black tracking-wider uppercase">
                Daily
              </span>
              <span className="font-display truncate text-xs font-black text-[#1c161f]">
                {dailyChallenge.title}
              </span>
            </div>
            <div className="mt-0.5 truncate text-[10px] font-medium text-[#5a4e42]">
              {dailyChallenge.description}
            </div>
          </div>
          <span
            className={`shrink-0 rounded-[4px] px-2 py-1 font-mono text-[10px] font-black ${
              dailyDone
                ? 'border border-emerald-700/35 bg-emerald-700/15 text-emerald-900'
                : 'border border-[#261e29]/25 bg-[#261e29] text-[#f4ead6]'
            }`}
          >
            {dailyDone ? 'DONE' : `+${dailyChallenge.bonusEssence}`}
          </span>
        </button>

        {/* Primary Play Action Row */}
        <div className="flex items-center gap-2 pt-0.5">
          {save.maxAscensionUnlocked > 0 && (
            <div className="cedar-plaque flex items-center gap-1 rounded-xl px-2 py-3 text-xs font-extrabold text-[#ebd08c]">
              <button
                type="button"
                disabled={save.selectedAscension <= 0}
                onClick={() => onChangeAscension(save.selectedAscension - 1)}
                className="px-1 text-sm disabled:opacity-30"
              >
                ‹
              </button>
              <span className="font-mono min-w-[28px] text-center text-xs">
                A{save.selectedAscension}
              </span>
              <button
                type="button"
                disabled={save.selectedAscension >= save.maxAscensionUnlocked}
                onClick={() => onChangeAscension(save.selectedAscension + 1)}
                className="px-1 text-sm disabled:opacity-30"
              >
                ›
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={onPlay}
            className="btn-vermilion font-display flex-1 rounded-xl py-3.5 text-[17px] font-black tracking-[0.14em] uppercase"
          >
            Enter Realm
          </button>
        </div>

        {/* Sculpted Cedar Shrine Bottom Navigation Dock with Hand-Inked SVG Icons */}
        <div className="grid grid-cols-3 gap-2 pt-0.5">
          <button
            type="button"
            onClick={onOpenSpirits}
            className="cedar-plaque flex flex-col items-center justify-center gap-1 rounded-xl py-2"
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
            className="cedar-plaque flex flex-col items-center justify-center gap-1 rounded-xl py-2"
          >
            <ShrineAltarIcon size={18} className="text-[#ebd08c]" />
            <span className="text-[10px] font-bold tracking-[0.1em] text-[#faf3e6] uppercase">
              Altar
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCodex}
            className="cedar-plaque relative flex flex-col items-center justify-center gap-1 rounded-xl py-2"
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

      {/* Warm Washi Realm Atlas Sheet (Opens cleanly on tap so Home Screen stays uncluttered!) */}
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
                      <div
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-[#261e29]/25 bg-[#1c1720]"
                      >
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
