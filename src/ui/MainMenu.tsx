import type { DailyChallenge, MapId, SaveData } from '../core/types';
import { BIOMES, getMapDefinition } from '../data/biomes';
import { LOGIN_STREAK_REWARDS } from '../data/daily';
import { countClaimableMilestones } from '../data/milestones';
import { SPIRIT_LIST, SPIRIT_REGISTRY } from '../data/spirits';
import { EssenceBadge, HankoSeal, OrnamentalDivider } from './SanctuaryFrame';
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
  const spirit = SPIRIT_REGISTRY[save.selectedSpirit];
  const activeMap = getMapDefinition(save.selectedMap);
  const claimableGoals = countClaimableMilestones(save);
  const loginReward = LOGIN_STREAK_REWARDS[nextLoginDay - 1];

  return (
    <div className="pointer-events-auto absolute inset-0 z-20 flex flex-col justify-between bg-gradient-to-b from-[#131116]/25 via-transparent to-[#131116]/96 px-4 pt-3.5 pb-4">
      {/* Top Editorial Instrument Bar */}
      <div className="flex items-center justify-between gap-2">
        <EssenceBadge essence={save.essence} passActive={save.removeAds} onClick={onOpenStore} />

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
          <div className="btn-lacquer rounded-lg px-2.5 py-1.5 font-mono text-[10.5px] font-bold text-[#e5dbc9]">
            BEST {formatTime(save.bestSec)}
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings"
            className="btn-lacquer grid h-8 w-8 place-items-center rounded-lg text-xs text-[#e5dbc9]"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Centerpiece: Live Painted Diorama & Hero Showcase above Editorial Title Masthead */}
      <div className="flex flex-col items-center text-center">
        <div className="mt-24 flex items-center gap-2.5">
          <HankoSeal size={26} />
          <h1 className="font-display text-[36px] leading-none font-black tracking-[0.04em] text-[#f7f1e6] drop-shadow-[0_4px_14px_rgba(12,9,16,0.88)]">
            LUMEN WEAVE
          </h1>
        </div>
        <div className="mt-1.5 text-[9.5px] font-bold tracking-[0.34em] text-[#d9a441] uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
          Spirit Ribbon Chronicle
        </div>
        <OrnamentalDivider className="mt-2 w-44" />

        {/* Bound Hero Class Plaque */}
        <button
          type="button"
          onClick={onOpenSpirits}
          className="btn-lacquer mt-2.5 inline-flex items-center gap-2 rounded-lg py-1 pr-3 pl-1.5"
        >
          <SpiritEmblem spiritId={spirit.id} size={24} />
          <span className="font-display text-xs font-extrabold tracking-wide text-[#f7f1e6]">
            {spirit.name}
          </span>
          <span className="h-3 w-[1px] bg-[#d9a441]/35" />
          <span
            style={{ color: spirit.hexPrimary }}
            className="text-[9.5px] font-bold tracking-[0.14em] uppercase"
          >
            {spirit.classRole}
          </span>
        </button>
      </div>

      {/* Bottom Organized Printmaker Command Deck */}
      <div className="flex flex-col gap-2">
        {offlineEssence > 0 && (
          <div className="sanctuary-card flex items-center justify-between gap-2 rounded-xl px-3.5 py-2">
            <div>
              <div className="text-[9px] font-bold tracking-[0.18em] text-[#d9a441] uppercase">
                Shrine Offering Ready
              </div>
              <div className="font-mono text-xs font-extrabold text-[#f7f1e6]">
                +{offlineEssence} Essence
              </div>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => onClaimShrine(false)}
                className="btn-lacquer rounded-lg px-2.5 py-1.5 text-[10.5px] font-bold"
              >
                Claim
              </button>
              <button
                type="button"
                onClick={() => onClaimShrine(true)}
                className="btn-gilded rounded-lg px-2.5 py-1.5 text-[10.5px] font-extrabold"
              >
                {save.removeAds ? '2× Pass' : '2× Ad'}
              </button>
            </div>
          </div>
        )}

        {/* Realm Atlas Strip with Painted Biome Swatch Bars */}
        <div className="sanctuary-card rounded-xl p-2">
          <div className="mb-1.5 flex items-center justify-between px-1">
            <span className="text-[9.5px] font-bold tracking-[0.18em] text-[#b6aa98] uppercase">
              Realm — <span className="text-[#f7f1e6]">{activeMap.name}</span>
            </span>
            <span className="text-[9.5px] font-semibold text-[#d9a441]">{activeMap.traitLabel}</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {BIOMES.map((b) => {
              const selected = b.id === save.selectedMap;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectMap(b.id)}
                  style={{
                    borderColor: selected ? '#f2d594' : 'rgba(243, 236, 224, 0.12)',
                    backgroundColor: selected ? 'rgba(217, 164, 65, 0.14)' : 'rgba(19, 16, 23, 0.72)',
                  }}
                  className="flex flex-col items-center justify-center overflow-hidden rounded-lg border px-1 pt-1.5 pb-1.5 text-center transition active:scale-95"
                >
                  <span
                    className="mb-1.5 h-1.5 w-full rounded-[2px]"
                    style={{
                      backgroundColor: b.hexAccent,
                      opacity: selected ? 1 : 0.45,
                    }}
                  />
                  <span
                    className="text-[8.5px] leading-tight font-bold tracking-[0.08em] uppercase"
                    style={{ color: selected ? '#fffaf2' : '#9c9284' }}
                  >
                    {b.themeLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Trial Proclamation */}
        <button
          type="button"
          onClick={onPlayDaily}
          className="sanctuary-card flex items-center justify-between rounded-xl px-3.5 py-2 text-left transition hover:border-[#d9a441]/50 active:scale-[0.99]"
        >
          <div className="pr-2">
            <div className="flex items-center gap-2 text-[9.5px] font-bold tracking-[0.14em] uppercase">
              <span className="rounded-[3px] bg-[#e04f3e]/25 px-1.5 py-0.5 text-[#ffbfb5]">Daily</span>
              <span className="text-[#f7f1e6]">{dailyChallenge.title}</span>
            </div>
            <div className="mt-0.5 text-[10.5px] leading-snug text-[#b6aa98]">
              {dailyChallenge.description}
            </div>
          </div>
          <span
            className={`shrink-0 rounded-md px-2.5 py-1 font-mono text-[10px] font-extrabold ${
              dailyDone
                ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                : 'border border-[#d9a441]/55 bg-[#d9a441]/15 text-[#f2d594]'
            }`}
          >
            {dailyDone ? 'DONE' : `+${dailyChallenge.bonusEssence}`}
          </span>
        </button>

        {/* Primary Action Row */}
        <div className="flex items-center gap-2 pt-0.5">
          {save.maxAscensionUnlocked > 0 && (
            <div className="btn-lacquer flex items-center gap-1 rounded-xl px-2 py-3 text-xs font-extrabold text-[#f2d594]">
              <button
                type="button"
                disabled={save.selectedAscension <= 0}
                onClick={() => onChangeAscension(save.selectedAscension - 1)}
                className="px-1 text-sm disabled:opacity-30"
              >
                ‹
              </button>
              <span className="font-mono min-w-[30px] text-center text-xs">A{save.selectedAscension}</span>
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
            className="btn-gilded font-display flex-1 rounded-xl py-3.5 text-[16px] font-black tracking-[0.14em] uppercase"
          >
            Enter Realm
          </button>
        </div>

        {/* Bottom Architectural Dock */}
        <div className="grid grid-cols-3 gap-2 pt-0.5">
          <button
            type="button"
            onClick={onOpenSpirits}
            className="btn-lacquer flex flex-col items-center justify-center gap-0.5 rounded-xl py-2"
          >
            <span className="font-display text-[11px] font-extrabold tracking-[0.08em] text-[#f7f1e6]">
              CLASSES
            </span>
            <span className="text-[9.5px] font-medium text-[#a39887]">
              {save.unlockedSpirits.length}/{SPIRIT_LIST.length} Bound
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenShop}
            className="btn-lacquer flex flex-col items-center justify-center gap-0.5 rounded-xl py-2"
          >
            <span className="font-display text-[11px] font-extrabold tracking-[0.08em] text-[#f7f1e6]">
              ALTAR
            </span>
            <span className="text-[9.5px] font-medium text-[#a39887]">Upgrades</span>
          </button>

          <button
            type="button"
            onClick={onOpenCodex}
            className="btn-lacquer relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-2"
          >
            <span className="font-display text-[11px] font-extrabold tracking-[0.08em] text-[#f7f1e6]">
              ARCHIVE
            </span>
            <span className="text-[9.5px] font-medium text-[#a39887]">Ribbons & Lore</span>
            {claimableGoals > 0 && (
              <span className="hanko-seal absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-[5px] font-mono text-[10px] font-black">
                {claimableGoals}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
