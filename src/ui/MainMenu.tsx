import type { DailyChallenge, MapId, SaveData } from '../core/types';
import { BIOMES, getMapDefinition } from '../data/biomes';
import { LOGIN_STREAK_REWARDS } from '../data/daily';
import { countClaimableMilestones } from '../data/milestones';
import { SPIRIT_LIST, SPIRIT_REGISTRY } from '../data/spirits';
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
    <div className="pointer-events-auto absolute inset-0 z-20 flex flex-col justify-between bg-gradient-to-b from-[#070614]/20 via-[#070614]/45 to-[#070614]/94 px-4 pb-5 pt-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onOpenStore}
          className="flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-slate-950/75 px-3 py-1.5 text-xs font-extrabold tracking-wide text-amber-200 backdrop-blur-md active:scale-95"
        >
          <span>✦ {Math.floor(save.essence).toLocaleString()}</span>
          <span className="rounded-full bg-amber-400/25 px-1.5 py-0.2 text-[9px] font-black text-amber-100">
            {save.removeAds ? '★ PASS' : '+'}
          </span>
        </button>
        <div className="flex items-center gap-1.5">
          {canClaimLogin && (
            <button
              type="button"
              onClick={onClaimLogin}
              className="animate-pulse rounded-full border border-emerald-300/60 bg-emerald-400/20 px-3 py-1.5 text-[11px] font-black text-emerald-100 backdrop-blur-md active:scale-95"
            >
              Day {nextLoginDay}: {loginReward.label}
            </button>
          )}
          <div className="rounded-full border border-indigo-300/25 bg-slate-950/75 px-2.5 py-1.5 text-[11px] font-bold text-indigo-200 backdrop-blur-md">
            Best {formatTime(save.bestSec)}
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings"
            className="grid h-7 w-7 place-items-center rounded-full border border-white/20 bg-slate-950/75 text-xs text-slate-200 backdrop-blur-md active:scale-90"
          >
            ⚙
          </button>
        </div>
      </div>

      {/* Center Spacer showing live PixiJS Spirit Animal & Equipped Ribbon above! */}
      <div className="flex flex-col items-center text-center">
        <div className="mt-24 text-[10px] font-bold tracking-[0.26em] text-cyan-300/90 uppercase">
          Spirit Ribbon Roguelite
        </div>
        <h1 className="mt-1 bg-gradient-to-br from-white via-sky-200 to-fuchsia-300 bg-clip-text text-4xl font-black tracking-wider text-transparent">
          LUMEN WEAVE
        </h1>
        <div className="mt-1.5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/60 py-1 pr-3 pl-1.5 backdrop-blur-md">
          <SpiritEmblem spiritId={spirit.id} size={24} />
          <span className="text-xs font-bold" style={{ color: spirit.hexPrimary }}>
            {spirit.name} — {spirit.title}
          </span>
        </div>
      </div>

      {/* Bottom Interactive Cards & Actions */}
      <div className="flex flex-col gap-2">
        {offlineEssence > 0 && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-300/30 bg-amber-500/10 px-3.5 py-2 backdrop-blur-md">
            <div>
              <div className="text-[9.5px] font-bold tracking-wider text-amber-200/80 uppercase">
                Offline Sanctuary Shrine
              </div>
              <div className="text-xs font-black text-amber-200">+{offlineEssence} ✦ Ready</div>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => onClaimShrine(false)}
                className="rounded-xl border border-amber-300/35 bg-slate-900/70 px-2.5 py-1.5 text-[10.5px] font-bold text-amber-100 active:scale-95"
              >
                Claim
              </button>
              <button
                type="button"
                onClick={() => onClaimShrine(true)}
                className="rounded-xl border border-amber-300/60 bg-amber-400/25 px-2.5 py-1.5 text-[10.5px] font-extrabold text-amber-100 active:scale-95"
              >
                {save.removeAds ? '★ 2× Free' : '▶ 2×'}
              </button>
            </div>
          </div>
        )}

        {/* Daily Weave Challenge Card */}
        <button
          type="button"
          onClick={onPlayDaily}
          className="flex items-center justify-between rounded-2xl border border-fuchsia-300/35 bg-fuchsia-500/12 px-3.5 py-2.5 text-left backdrop-blur-md transition active:scale-[0.98]"
        >
          <div className="pr-2">
            <div className="text-[10px] font-black tracking-wider text-fuchsia-200 uppercase">
              Daily Weave • {dailyChallenge.title}
            </div>
            <div className="text-[11px] leading-snug text-slate-300">
              {dailyChallenge.description}
            </div>
          </div>
          <span
            className={`shrink-0 rounded-xl px-2.5 py-1.5 text-[10px] font-black ${
              dailyDone
                ? 'bg-emerald-500/20 text-emerald-200'
                : 'border border-fuchsia-300/50 bg-fuchsia-500/25 text-white'
            }`}
          >
            {dailyDone ? '✓ DONE' : `+${dailyChallenge.bonusEssence} ✦`}
          </span>
        </button>

        {/* Selectable Realm / Biome Strip */}
        <div className="rounded-2xl border border-white/12 bg-slate-950/70 p-2 backdrop-blur-md">
          <div className="mb-1.5 flex items-center justify-between px-1">
            <span className="text-[9.5px] font-black tracking-widest text-slate-400 uppercase">
              Realm • <span style={{ color: activeMap.hexAccent }}>{activeMap.themeLabel}</span>
            </span>
            <span className="text-[9.5px] font-bold text-slate-300">{activeMap.traitLabel}</span>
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
                    borderColor: selected ? b.hexAccent : 'rgba(255,255,255,0.1)',
                    backgroundColor: selected ? `${b.hexAccent}26` : 'rgba(15,23,42,0.55)',
                  }}
                  className="flex flex-col items-center justify-center rounded-xl border px-1 py-1.5 text-center transition active:scale-95"
                >
                  <span
                    className="text-[9px] leading-tight font-black tracking-wide uppercase"
                    style={{ color: selected ? b.hexAccent : '#cbd5e1' }}
                  >
                    {b.themeLabel}
                  </span>
                  <span className="mt-0.5 line-clamp-1 text-[8.5px] font-semibold text-slate-400">
                    {b.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {save.maxAscensionUnlocked > 0 && (
            <div className="flex items-center gap-1 rounded-2xl border border-amber-300/40 bg-slate-950/80 px-2 py-2.5 text-xs font-black text-amber-200 backdrop-blur-md">
              <button
                type="button"
                disabled={save.selectedAscension <= 0}
                onClick={() => onChangeAscension(save.selectedAscension - 1)}
                className="px-1.5 text-sm disabled:opacity-30"
              >
                ‹
              </button>
              <span className="min-w-[34px] text-center">A{save.selectedAscension}</span>
              <button
                type="button"
                disabled={save.selectedAscension >= save.maxAscensionUnlocked}
                onClick={() => onChangeAscension(save.selectedAscension + 1)}
                className="px-1.5 text-sm disabled:opacity-30"
              >
                ›
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={onPlay}
            className="flex-1 rounded-2xl border border-sky-300/60 bg-gradient-to-r from-sky-500/50 to-fuchsia-500/55 py-3.5 text-base font-black tracking-widest text-white shadow-[0_0_28px_rgba(56,189,248,0.28)] backdrop-blur-md transition active:scale-[0.97]"
          >
            BEGIN WEAVE →
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onOpenSpirits}
            className="rounded-2xl border border-cyan-300/35 bg-cyan-500/15 py-2.5 text-[11px] font-extrabold tracking-wide text-cyan-100 backdrop-blur-md transition active:scale-95"
          >
            SPIRITS {save.unlockedSpirits.length}/{SPIRIT_LIST.length}
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="rounded-2xl border border-amber-300/35 bg-amber-500/15 py-2.5 text-[11px] font-extrabold tracking-wide text-amber-100 backdrop-blur-md transition active:scale-95"
          >
            ✦ SANCTUARY
          </button>
          <button
            type="button"
            onClick={onOpenCodex}
            className="relative rounded-2xl border border-indigo-300/35 bg-indigo-500/15 py-2.5 text-[11px] font-extrabold tracking-wide text-indigo-100 backdrop-blur-md transition active:scale-95"
          >
            CODEX
            {claimableGoals > 0 && (
              <span className="absolute -top-1.5 -right-1 grid h-5 w-5 place-items-center rounded-full bg-amber-400 text-[10px] font-black text-slate-950 shadow">
                {claimableGoals}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
