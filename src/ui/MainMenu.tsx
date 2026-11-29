import type { SaveData } from '../core/types';
import { SPIRIT_LIST, SPIRIT_REGISTRY } from '../data/spirits';

interface MainMenuProps {
  save: SaveData;
  offlineEssence: number;
  onPlay: () => void;
  onOpenSpirits: () => void;
  onOpenShop: () => void;
  onClaimShrine: (doubled: boolean) => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MainMenu({
  save,
  offlineEssence,
  onPlay,
  onOpenSpirits,
  onOpenShop,
  onClaimShrine,
}: MainMenuProps) {
  const spirit = SPIRIT_REGISTRY[save.selectedSpirit];

  return (
    <div className="pointer-events-auto absolute inset-0 z-20 flex flex-col justify-between bg-gradient-to-b from-[#070614]/25 via-[#070614]/45 to-[#070614]/92 px-5 pb-6 pt-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <div className="rounded-full border border-amber-300/35 bg-slate-950/70 px-3.5 py-1.5 text-xs font-extrabold tracking-wide text-amber-200 backdrop-blur-md">
          ✦ {Math.floor(save.essence).toLocaleString()} Essence
        </div>
        <div className="rounded-full border border-indigo-300/25 bg-slate-950/70 px-3 py-1.5 text-xs font-bold text-indigo-200 backdrop-blur-md">
          Best {formatTime(save.bestSec)}
        </div>
      </div>

      {/* Center Spacer showing the live PixiJS Spirit Animal swimming above! */}
      <div className="flex flex-col items-center text-center">
        <div className="mt-28 text-[10px] font-bold tracking-[0.26em] text-cyan-300/90 uppercase">
          Spirit Ribbon Roguelite
        </div>
        <h1 className="mt-1 bg-gradient-to-br from-white via-sky-200 to-fuchsia-300 bg-clip-text text-4xl font-black tracking-wider text-transparent">
          LUMEN WEAVE
        </h1>
        <p className="mt-1.5 text-xs font-medium text-indigo-200/80">
          Active Spirit:{' '}
          <span className="font-bold" style={{ color: spirit.hexPrimary }}>
            {spirit.name} — {spirit.title}
          </span>
        </p>
      </div>

      {/* Bottom Interactive Cards & Actions */}
      <div className="flex flex-col gap-2.5">
        {offlineEssence > 0 && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-300/30 bg-amber-500/10 px-3.5 py-2.5 backdrop-blur-md">
            <div>
              <div className="text-[10px] font-bold tracking-wider text-amber-200/80 uppercase">
                Offline Sanctuary Shrine
              </div>
              <div className="text-sm font-black text-amber-200">+{offlineEssence} ✦ Ready</div>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => onClaimShrine(false)}
                className="rounded-xl border border-amber-300/35 bg-slate-900/70 px-2.5 py-1.5 text-[11px] font-bold text-amber-100 active:scale-95"
              >
                Claim
              </button>
              <button
                type="button"
                onClick={() => onClaimShrine(true)}
                className="rounded-xl border border-amber-300/60 bg-amber-400/25 px-2.5 py-1.5 text-[11px] font-extrabold text-amber-100 active:scale-95"
              >
                ▶ 2×
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onPlay}
          className="w-full rounded-2xl border border-sky-300/60 bg-gradient-to-r from-sky-500/50 to-fuchsia-500/55 py-4 text-base font-black tracking-widest text-white shadow-[0_0_28px_rgba(56,189,248,0.28)] backdrop-blur-md transition active:scale-[0.97]"
        >
          BEGIN WEAVE →
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenSpirits}
            className="rounded-2xl border border-cyan-300/35 bg-cyan-500/15 py-3 text-xs font-extrabold tracking-wide text-cyan-100 backdrop-blur-md transition active:scale-95"
          >
            SPIRITS ({save.unlockedSpirits.length}/{SPIRIT_LIST.length})
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="rounded-2xl border border-amber-300/35 bg-amber-500/15 py-3 text-xs font-extrabold tracking-wide text-amber-100 backdrop-blur-md transition active:scale-95"
          >
            ✦ SANCTUARY
          </button>
        </div>
      </div>
    </div>
  );
}
