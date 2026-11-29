import { useState } from 'react';
import type { BossVariant, RibbonSkinId, SaveData } from '../core/types';
import { MILESTONES } from '../data/milestones';
import { RIBBON_SKIN_LIST } from '../data/ribbons';
import { SKILL_REGISTRY } from '../data/skills';

interface CodexModalProps {
  save: SaveData;
  onClaimMilestone: (id: string) => void;
  onSelectOrUnlockRibbon: (id: RibbonSkinId) => void;
  onClose: () => void;
}

type CodexTab = 'milestones' | 'ribbons' | 'codex';

const BOSS_ENTRIES: Array<{ id: BossVariant; name: string; subtitle: string; color: string }> = [
  { id: 'serpent', name: 'Masked Serpent', subtitle: '12-segment obsidian spirit dragon', color: '#f43f5e' },
  { id: 'boar', name: 'Eclipse Boar', subtitle: 'Telegraphed crimson juggernaut', color: '#f97316' },
  { id: 'mantis', name: 'Void Mantis', subtitle: 'Twin-scythe astral stalker', color: '#e879f9' },
];

export function CodexModal({
  save,
  onClaimMilestone,
  onSelectOrUnlockRibbon,
  onClose,
}: CodexModalProps) {
  const [tab, setTab] = useState<CodexTab>('milestones');

  const allEvolutions = Object.values(SKILL_REGISTRY).filter((s) => s.evolutionName);

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#060614]/84 p-3.5 backdrop-blur-md">
      <div className="flex max-h-[92%] w-full max-w-sm flex-col gap-3 rounded-3xl border border-sky-200/20 bg-slate-950/95 p-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black tracking-wide text-white">CODEX & RIBBONS</h2>
          <div className="rounded-full border border-amber-300/35 bg-amber-500/15 px-3 py-1 text-xs font-extrabold text-amber-200">
            ✦ {Math.floor(save.essence)}
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="grid grid-cols-3 gap-1.5">
          {(['milestones', 'ribbons', 'codex'] as CodexTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-xl py-2 text-[11px] font-extrabold uppercase transition ${
                tab === t
                  ? 'border border-sky-300/60 bg-sky-400/20 text-white'
                  : 'border border-white/10 bg-white/5 text-slate-400'
              }`}
            >
              {t === 'milestones' ? 'Goals' : t === 'ribbons' ? 'Ribbons' : 'Codex'}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
          {tab === 'milestones' &&
            MILESTONES.map((m) => {
              const cur = Math.min(m.target, m.progress(save));
              const done = cur >= m.target;
              const claimed = save.claimedMilestones.includes(m.id);
              const pct = Math.round((cur / m.target) * 100);

              return (
                <div
                  key={m.id}
                  className={`flex flex-col gap-1.5 rounded-2xl border p-3 ${
                    done && !claimed
                      ? 'border-amber-300/65 bg-amber-500/12'
                      : 'border-white/12 bg-white/[0.035]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-white">{m.title}</div>
                      <div className="text-[10.5px] text-slate-400">{m.description}</div>
                    </div>
                    {claimed ? (
                      <span className="rounded-lg bg-emerald-500/20 px-2 py-1 text-[10px] font-extrabold text-emerald-300">
                        CLAIMED
                      </span>
                    ) : done ? (
                      <button
                        type="button"
                        onClick={() => onClaimMilestone(m.id)}
                        className="rounded-xl border border-amber-300/70 bg-amber-400/25 px-2.5 py-1.5 text-[10px] font-black text-amber-100 active:scale-95"
                      >
                        +{m.rewardEssence} ✦
                      </button>
                    ) : (
                      <span className="text-[10px] font-bold text-slate-400">
                        {cur}/{m.target}
                      </span>
                    )}
                  </div>
                  {!claimed && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}

          {tab === 'ribbons' &&
            RIBBON_SKIN_LIST.map((sk) => {
              const unlocked = save.unlockedRibbons.includes(sk.id);
              const equipped = save.selectedRibbon === sk.id;
              const canAfford = save.essence >= sk.cost;

              return (
                <div
                  key={sk.id}
                  style={{ borderColor: equipped ? sk.hexPrimary : 'rgba(255,255,255,0.12)' }}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border bg-white/[0.04] p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="h-8 w-8 shrink-0 rounded-full border border-white/30"
                      style={{
                        background: sk.animatedRainbow
                          ? 'conic-gradient(#38bdf8, #c084fc, #f472b6, #fde047, #34d399, #38bdf8)'
                          : `linear-gradient(135deg, ${sk.hexPrimary}, ${sk.hexSecondary})`,
                      }}
                    />
                    <div>
                      <div className="text-xs font-extrabold text-white">{sk.name}</div>
                      <div className="text-[10.5px] leading-snug text-slate-400">
                        {sk.description}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!unlocked && !canAfford}
                    onClick={() => onSelectOrUnlockRibbon(sk.id)}
                    className={`shrink-0 rounded-xl px-2.5 py-1.5 text-[10px] font-extrabold active:scale-95 ${
                      equipped
                        ? 'bg-sky-400/25 text-sky-100'
                        : unlocked
                          ? 'border border-white/20 bg-white/10 text-white'
                          : canAfford
                            ? 'border border-amber-300/60 bg-amber-400/25 text-amber-100'
                            : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {equipped ? 'EQUIPPED' : unlocked ? 'EQUIP' : `✦ ${sk.cost}`}
                  </button>
                </div>
              );
            })}

          {tab === 'codex' && (
            <div className="flex flex-col gap-3">
              <div>
                <div className="mb-1.5 text-[10px] font-extrabold tracking-wider text-indigo-300 uppercase">
                  Eclipse Bosses ({save.cleansedBosses.length}/3)
                </div>
                <div className="flex flex-col gap-1.5">
                  {BOSS_ENTRIES.map((b) => {
                    const seen = save.cleansedBosses.includes(b.id);
                    return (
                      <div
                        key={b.id}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
                      >
                        <div>
                          <div
                            className="text-xs font-extrabold"
                            style={{ color: seen ? b.color : '#64748b' }}
                          >
                            {seen ? b.name : '??? Undiscovered Boss'}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {seen ? b.subtitle : 'Cleanse in Endless Weave to unlock'}
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-slate-400">
                          {seen ? '✓' : '🔒'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[10px] font-extrabold tracking-wider text-amber-200 uppercase">
                  Awakened Evolutions ({save.discoveredEvolutions.length}/{allEvolutions.length})
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {allEvolutions.map((ev) => {
                    const found = save.discoveredEvolutions.includes(ev.id);
                    return (
                      <div
                        key={ev.id}
                        className={`rounded-xl border px-2.5 py-2 text-[10.5px] font-bold ${
                          found
                            ? 'border-amber-300/40 bg-amber-400/10 text-amber-100'
                            : 'border-white/8 bg-white/[0.02] text-slate-500'
                        }`}
                      >
                        {found ? `★ ${ev.evolutionName}` : '★ ???'}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-2xl border border-sky-300/45 bg-gradient-to-r from-sky-500/35 to-fuchsia-500/35 py-3 text-xs font-extrabold tracking-wider text-white uppercase active:scale-95"
        >
          Back
        </button>
      </div>
    </div>
  );
}
