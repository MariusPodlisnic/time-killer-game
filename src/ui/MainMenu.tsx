import type { DailyChallenge, MapId, SaveData } from '../core/types';
import { BIOMES, getMapDefinition } from '../data/biomes';
import { LOGIN_STREAK_REWARDS } from '../data/daily';
import { countClaimableMilestones } from '../data/milestones';
import { SPIRIT_LIST, SPIRIT_REGISTRY } from '../data/spirits';
import { EssenceBadge, OrnamentalDivider } from './SanctuaryFrame';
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
    <div className="pointer-events-auto absolute inset-0 z-20 flex flex-col justify-between bg-gradient-to-b from-[#070612]/15 via-[#070612]/38 to-[#070612]/96 px-4 pt-3.5 pb-4">
      {/* Top Celestial Bar */}
      <div className="flex items-center justify-between gap-2">
        <EssenceBadge essence={save.essence} passActive={save.removeAds} onClick={onOpenStore} />

        <div className="flex items-center gap-1.5">
          {canClaimLogin && (
            <button
              type="button"
              onClick={onClaimLogin}
              className="animate-pulse rounded-full border border-[#f7df9c]/75 bg-[#d4a853]/25 px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#fffbeb] backdrop-blur-md active:scale-95"
            >
              Day {nextLoginDay}: {loginReward.label}
            </button>
          )}
          <div className="btn-lacquer rounded-full px-2.5 py-1.5 font-mono text-[10.5px] font-bold text-[#e2d4b7]">
            BEST {formatTime(save.bestSec)}
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings"
            className="btn-lacquer grid h-8 w-8 place-items-center rounded-full text-xs text-[#e2d4b7] transition active:scale-90"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Centerpiece: Live PixiJS Spirit Animal & Biome Showcase above Gilded Title */}
      <div className="flex flex-col items-center text-center">
        <div className="mt-20 flex items-center gap-2 text-[9.5px] font-bold tracking-[0.32em] text-[#e5bf6b]/85 uppercase">
          <span>✦</span>
          <span>Spirit Ribbon Sanctuary</span>
          <span>✦</span>
        </div>
        <h1 className="font-display mt-1 bg-gradient-to-b from-[#fffdf6] via-[#f7df9c] to-[#c4923e] bg-clip-text text-[34px] leading-none font-black tracking-[0.14em] text-transparent drop-shadow-[0_4px_18px_rgba(212,168,83,0.3)]">
          LUMEN WEAVE
        </h1>
        <OrnamentalDivider className="mt-2 w-48" />

        <button
          type="button"
          onClick={onOpenSpirits}
          className="btn-lacquer mt-2.5 inline-flex items-center gap-2 rounded-full py-1 pr-3.5 pl-1.5 transition active:scale-95"
        >
          <SpiritEmblem spiritId={spirit.id} size={24} />
          <span className="text-[11.5px] font-bold tracking-wide" style={{ color: spirit.hexPrimary }}>
            {spirit.name}
          </span>
          <span
            style={{
              borderColor: `${spirit.hexPrimary}55`,
              backgroundColor: `${spirit.hexPrimary}1a`,
              color: spirit.hexSecondary,
            }}
            className="rounded-full border px-1.5 py-0.5 text-[8.5px] font-black tracking-[0.12em] uppercase"
          >
            {spirit.classRole}
          </span>
        </button>
      </div>

      {/* Bottom Organized Sanctuary Command Deck */}
      <div className="flex flex-col gap-2">
        {offlineEssence > 0 && (
          <div className="sanctuary-card flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2 backdrop-blur-md">
            <div>
              <div className="text-[9px] font-bold tracking-[0.18em] text-[#d4a853] uppercase">
                Sanctuary Shrine Offering
              </div>
              <div className="text-xs font-extrabold text-[#fbe8b6]">+{offlineEssence} ✦ Ready</div>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => onClaimShrine(false)}
                className="btn-lacquer rounded-xl px-2.5 py-1.5 text-[10.5px] font-bold active:scale-95"
              >
                Claim
              </button>
              <button
                type="button"
                onClick={() => onClaimShrine(true)}
                className="btn-gilded rounded-xl px-2.5 py-1.5 text-[10.5px] font-black active:scale-95"
              >
                {save.removeAds ? '★ 2× Free' : '▶ 2×'}
              </button>
            </div>
          </div>
        )}

        {/* Realm Atlas Selector */}
        <div className="sanctuary-card rounded-2xl p-2 backdrop-blur-md">
          <div className="mb-1.5 flex items-center justify-between px-1">
            <span className="text-[9px] font-extrabold tracking-[0.2em] text-[#c7b99b] uppercase">
              Realm • <span style={{ color: activeMap.hexAccent }}>{activeMap.name}</span>
            </span>
            <span className="text-[9.5px] font-semibold text-[#b8ae9e]">{activeMap.traitLabel}</span>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {BIOMES.map((b) => {
              const selected = b.id === save.selectedMap;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectMap(b.id)}
                  style={{
                    borderColor: selected ? b.hexAccent : 'rgba(212, 168, 83, 0.16)',
                    backgroundColor: selected ? `${b.hexAccent}24` : 'rgba(9, 8, 20, 0.65)',
                    boxShadow: selected ? `0 0 12px ${b.hexAccent}33` : 'none',
                  }}
                  className="flex flex-col items-center justify-center rounded-xl border px-1 py-1.5 text-center transition active:scale-95"
                >
                  <span
                    className="mb-0.5 h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: b.hexAccent,
                      opacity: selected ? 1 : 0.45,
                    }}
                  />
                  <span
                    className="text-[8.5px] leading-tight font-extrabold tracking-wider uppercase"
                    style={{ color: selected ? '#fffdf6' : '#a8a29e' }}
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
          className="sanctuary-card flex items-center justify-between rounded-2xl px-3.5 py-2 text-left backdrop-blur-md transition hover:border-[#f7df9c]/45 active:scale-[0.98]"
        >
          <div className="pr-2">
            <div className="flex items-center gap-1.5 text-[9.5px] font-extrabold tracking-[0.16em] text-[#f7df9c] uppercase">
              <span>✧ Daily Trial</span>
              <span className="text-[#c7b99b]">•</span>
              <span className="text-[#f5d0fe]">{dailyChallenge.title}</span>
            </div>
            <div className="mt-0.5 text-[10.5px] leading-snug text-[#c8c0b4]">
              {dailyChallenge.description}
            </div>
          </div>
          <span
            className={`shrink-0 rounded-xl px-2.5 py-1 text-[10px] font-black ${
              dailyDone
                ? 'border border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                : 'border border-[#d4a853]/55 bg-[#d4a853]/20 text-[#fbe8b6]'
            }`}
          >
            {dailyDone ? '✓ DONE' : `+${dailyChallenge.bonusEssence} ✦`}
          </span>
        </button>

        {/* Primary Action Row */}
        <div className="flex items-center gap-2 pt-0.5">
          {save.maxAscensionUnlocked > 0 && (
            <div className="btn-lacquer flex items-center gap-1 rounded-2xl px-2 py-3 text-xs font-extrabold text-[#fbe8b6]">
              <button
                type="button"
                disabled={save.selectedAscension <= 0}
                onClick={() => onChangeAscension(save.selectedAscension - 1)}
                className="px-1 text-sm disabled:opacity-30"
              >
                ‹
              </button>
              <span className="font-display min-w-[30px] text-center text-xs">A{save.selectedAscension}</span>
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
            className="btn-gilded font-display flex-1 rounded-2xl py-3.5 text-[15px] font-black tracking-[0.18em] transition active:scale-[0.97]"
          >
            BEGIN WEAVE ✦
          </button>
        </div>

        {/* Sanctuary Bottom Navigation Dock */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onOpenSpirits}
            className="btn-lacquer flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 transition active:scale-95"
          >
            <span className="font-display text-[10.5px] font-bold tracking-[0.14em] text-[#fbe8b6]">
              SPIRITS
            </span>
            <span className="text-[9.5px] font-semibold text-[#a89f91]">
              {save.unlockedSpirits.length} / {SPIRIT_LIST.length} Awakened
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenShop}
            className="btn-lacquer flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 transition active:scale-95"
          >
            <span className="font-display text-[10.5px] font-bold tracking-[0.14em] text-[#fbe8b6]">
              SANCTUARY
            </span>
            <span className="text-[9.5px] font-semibold text-[#a89f91]">Permanent Boons</span>
          </button>

          <button
            type="button"
            onClick={onOpenCodex}
            className="btn-lacquer relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 transition active:scale-95"
          >
            <span className="font-display text-[10.5px] font-bold tracking-[0.14em] text-[#fbe8b6]">
              CODEX
            </span>
            <span className="text-[9.5px] font-semibold text-[#a89f91]">Ribbons & Lore</span>
            {claimableGoals > 0 && (
              <span className="absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full border border-[#fffdf6] bg-[#d4a853] text-[10px] font-black text-[#140f07] shadow-md">
                {claimableGoals}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
