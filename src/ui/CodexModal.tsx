import { useState } from 'react';
import type { BossVariant, RibbonSkinId, SaveData } from '../core/types';
import { MILESTONES } from '../data/milestones';
import { RIBBON_SKIN_LIST } from '../data/ribbons';
import { SKILL_REGISTRY } from '../data/skills';
import { EssenceBadge, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';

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
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#100d14]/86 p-3.5 backdrop-blur-sm">
      <SanctuaryPanel className="flex max-h-[92%] w-full max-w-sm flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-black tracking-[0.08em] text-[#fffaf2]">
            ARCHIVE & RIBBONS
          </h2>
          <EssenceBadge essence={save.essence} />
        </div>

        {/* Gilded Sub-Tabs */}
        <div className="grid grid-cols-3 gap-1.5">
          {(['milestones', 'ribbons', 'codex'] as CodexTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`font-display rounded-xl py-2 text-[10px] font-extrabold tracking-wider uppercase transition ${
                tab === t
                  ? 'border border-[#f7df9c]/70 bg-[#d4a853]/25 text-[#fffdf6]'
                  : 'btn-lacquer text-[#a89f91]'
              }`}
            >
              {t === 'milestones' ? 'Goals' : t === 'ribbons' ? 'Ribbons' : 'Archive'}
            </button>
          ))}
        </div>

        <OrnamentalDivider />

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
                  className={`sanctuary-card flex flex-col gap-1.5 rounded-2xl p-3 ${
                    done && !claimed ? 'border-[#f7df9c]/70' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-[#fffdf6]">{m.title}</div>
                      <div className="text-[10.5px] text-[#b8ae9e]">{m.description}</div>
                    </div>
                    {claimed ? (
                      <span className="rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2 py-1 text-[9.5px] font-extrabold text-emerald-200">
                        CLAIMED
                      </span>
                    ) : done ? (
                      <button
                        type="button"
                        onClick={() => onClaimMilestone(m.id)}
                        className="btn-gilded rounded-xl px-2.5 py-1.5 text-[10px] font-black active:scale-95"
                      >
                        +{m.rewardEssence} ✦
                      </button>
                    ) : (
                      <span className="font-mono text-[10px] font-bold text-[#a89f91]">
                        {cur}/{m.target}
                      </span>
                    )}
                  </div>
                  {!claimed && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#d4a853] to-[#f7df9c]"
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
                  style={{ borderColor: equipped ? sk.hexPrimary : 'rgba(212,168,83,0.22)' }}
                  className="sanctuary-card flex items-center justify-between gap-2.5 rounded-2xl p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="h-8 w-8 shrink-0 rounded-full border border-[#f7df9c]/45"
                      style={{
                        background: sk.animatedRainbow
                          ? 'conic-gradient(#38bdf8, #c084fc, #f472b6, #fde047, #34d399, #38bdf8)'
                          : `linear-gradient(135deg, ${sk.hexPrimary}, ${sk.hexSecondary})`,
                      }}
                    />
                    <div>
                      <div className="text-xs font-extrabold text-[#fffdf6]">{sk.name}</div>
                      <div className="text-[10.5px] leading-snug text-[#b8ae9e]">
                        {sk.description}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!unlocked && !canAfford}
                    onClick={() => onSelectOrUnlockRibbon(sk.id)}
                    className={`shrink-0 rounded-xl px-2.5 py-1.5 text-[10px] font-black active:scale-95 ${
                      equipped
                        ? 'border border-[#f7df9c]/65 bg-[#d4a853]/25 text-[#fffbeb]'
                        : unlocked
                          ? 'btn-lacquer'
                          : canAfford
                            ? 'btn-gilded'
                            : 'bg-white/5 text-slate-500'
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
                <div className="font-display mb-1.5 text-[10px] font-extrabold tracking-[0.16em] text-[#d4a853] uppercase">
                  Eclipse Bosses ({save.cleansedBosses.length}/3)
                </div>
                <div className="flex flex-col gap-1.5">
                  {BOSS_ENTRIES.map((b) => {
                    const seen = save.cleansedBosses.includes(b.id);
                    return (
                      <div
                        key={b.id}
                        className="sanctuary-card flex items-center justify-between rounded-xl px-3 py-2"
                      >
                        <div>
                          <div
                            className="font-display text-xs font-extrabold"
                            style={{ color: seen ? b.color : '#64748b' }}
                          >
                            {seen ? b.name : '??? Undiscovered Boss'}
                          </div>
                          <div className="text-[10px] text-[#b8ae9e]">
                            {seen ? b.subtitle : 'Cleanse in Endless Weave to unlock'}
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-[#d4a853]">
                          {seen ? '✓' : '🔒'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="font-display mb-1.5 text-[10px] font-extrabold tracking-[0.16em] text-[#f7df9c] uppercase">
                  Awakened Evolutions ({save.discoveredEvolutions.length}/{allEvolutions.length})
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {allEvolutions.map((ev) => {
                    const found = save.discoveredEvolutions.includes(ev.id);
                    return (
                      <div
                        key={ev.id}
                        className={`rounded-xl border px-2.5 py-2 text-[10px] font-bold ${
                          found
                            ? 'border-[#f7df9c]/50 bg-[#d4a853]/15 text-[#fbe8b6]'
                            : 'border-white/8 bg-white/[0.02] text-[#6d6875]'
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
          className="btn-gilded font-display w-full rounded-2xl py-3 text-xs font-black tracking-[0.2em] uppercase active:scale-95"
        >
          Back
        </button>
      </SanctuaryPanel>
    </div>
  );
}
