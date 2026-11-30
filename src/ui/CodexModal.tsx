import { useState } from 'react';
import type { BossVariant, RibbonSkinId, SaveData } from '../core/types';
import { MILESTONES } from '../data/milestones';
import { RIBBON_SKIN_LIST } from '../data/ribbons';
import { SKILL_REGISTRY } from '../data/skills';
import { EssenceBadge, HankoSeal, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';

interface CodexModalProps {
  save: SaveData;
  onClaimMilestone: (id: string) => void;
  onSelectOrUnlockRibbon: (id: RibbonSkinId) => void;
  onClose: () => void;
}

type CodexTab = 'milestones' | 'ribbons' | 'codex';

const BOSS_ENTRIES: Array<{ id: BossVariant; name: string; subtitle: string }> = [
  { id: 'serpent', name: 'Masked Serpent', subtitle: '12-segment porcelain spirit dragon' },
  { id: 'boar', name: 'Eclipse Boar', subtitle: 'Iron-clad crimson tusk juggernaut' },
  { id: 'mantis', name: 'Void Mantis', subtitle: 'Twin-scythe amethyst stalker' },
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
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#100c14]/78 p-3.5 backdrop-blur-xs">
      <SanctuaryPanel className="flex max-h-[90%] w-full max-w-sm flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HankoSeal size={22} />
            <h2 className="font-display text-base font-black text-[#1c161f]">
              Archive & Ribbons
            </h2>
          </div>
          <EssenceBadge essence={save.essence} surface="washi" />
        </div>

        {/* Carved Woodblock Sub-Tabs */}
        <div className="grid grid-cols-3 gap-1.5">
          {(['milestones', 'ribbons', 'codex'] as CodexTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-md py-2 text-[10px] font-black tracking-wider uppercase transition ${
                tab === t
                  ? 'btn-ink'
                  : 'border border-[#261e29]/20 bg-[#f7f0e2]/70 text-[#5a4e42]'
              }`}
            >
              {t === 'milestones' ? 'Goals' : t === 'ribbons' ? 'Ribbons' : 'Lore'}
            </button>
          ))}
        </div>

        <OrnamentalDivider />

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
                  className={`washi-card flex flex-col gap-1.5 rounded-lg p-3 ${
                    done && !claimed ? 'ring-2 ring-[#cf3a2b]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-display text-[13px] font-black text-[#1c161f]">
                        {m.title}
                      </div>
                      <div className="text-[10.5px] font-medium text-[#5a4e42]">
                        {m.description}
                      </div>
                    </div>
                    {claimed ? (
                      <span className="rounded-[4px] border border-emerald-700/35 bg-emerald-700/15 px-2 py-0.5 text-[9px] font-black text-emerald-900">
                        CLAIMED
                      </span>
                    ) : done ? (
                      <button
                        type="button"
                        onClick={() => onClaimMilestone(m.id)}
                        className="btn-vermilion rounded-md px-2.5 py-1 font-mono text-[10px] font-black"
                      >
                        +{m.rewardEssence}
                      </button>
                    ) : (
                      <span className="font-mono text-[10px] font-extrabold text-[#5a4e42]">
                        {cur}/{m.target}
                      </span>
                    )}
                  </div>
                  {!claimed && (
                    <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-[#261e29]/14">
                      <div className="h-full bg-[#cf3a2b]" style={{ width: `${pct}%` }} />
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
                  className={`washi-card flex items-center justify-between gap-2.5 rounded-lg p-3 ${
                    equipped ? 'ring-2 ring-[#cf3a2b]' : ''
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="h-8 w-8 shrink-0 rounded-md border-2 border-[#1c161f]"
                      style={{
                        background: sk.animatedRainbow
                          ? 'conic-gradient(#38bdf8, #c084fc, #f472b6, #fde047, #34d399, #38bdf8)'
                          : `linear-gradient(135deg, ${sk.hexPrimary}, ${sk.hexSecondary})`,
                      }}
                    />
                    <div>
                      <div className="font-display text-[13px] font-black text-[#1c161f]">
                        {sk.name}
                      </div>
                      <div className="text-[10.5px] leading-snug font-medium text-[#5a4e42]">
                        {sk.description}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!unlocked && !canAfford}
                    onClick={() => onSelectOrUnlockRibbon(sk.id)}
                    className={`shrink-0 rounded-md px-2.5 py-1.5 text-[9.5px] font-black uppercase ${
                      equipped
                        ? 'hanko-seal'
                        : unlocked
                          ? 'btn-ink'
                          : canAfford
                            ? 'btn-vermilion'
                            : 'bg-[#261e29]/10 text-[#7d7163]'
                    }`}
                  >
                    {equipped ? 'Worn' : unlocked ? 'Wear' : `${sk.cost}`}
                  </button>
                </div>
              );
            })}

          {tab === 'codex' && (
            <div className="flex flex-col gap-3">
              <div>
                <div className="mb-1.5 text-[9.5px] font-extrabold tracking-[0.16em] text-[#7a1b12] uppercase">
                  Eclipse Bosses ({save.cleansedBosses.length}/3)
                </div>
                <div className="flex flex-col gap-1.5">
                  {BOSS_ENTRIES.map((b) => {
                    const seen = save.cleansedBosses.includes(b.id);
                    return (
                      <div
                        key={b.id}
                        className="washi-card flex items-center justify-between rounded-lg px-3 py-2"
                      >
                        <div>
                          <div className="font-display text-xs font-black text-[#1c161f]">
                            {seen ? b.name : 'Undiscovered Guardian'}
                          </div>
                          <div className="text-[10px] font-medium text-[#5a4e42]">
                            {seen ? b.subtitle : 'Cleanse in battle to record'}
                          </div>
                        </div>
                        <span
                          className={`rounded-[3px] px-1.5 py-0.5 font-mono text-[9px] font-black ${
                            seen ? 'hanko-seal' : 'bg-[#261e29]/10 text-[#6e6256]'
                          }`}
                        >
                          {seen ? 'DONE' : '???'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[9.5px] font-extrabold tracking-[0.16em] text-[#7a1b12] uppercase">
                  Awakened Techniques ({save.discoveredEvolutions.length}/{allEvolutions.length})
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {allEvolutions.map((ev) => {
                    const found = save.discoveredEvolutions.includes(ev.id);
                    return (
                      <div
                        key={ev.id}
                        className={`rounded-md border px-2.5 py-1.5 text-[10px] font-bold ${
                          found
                            ? 'border-[#cf3a2b]/45 bg-[#faf4e6] text-[#1c161f]'
                            : 'border-[#261e29]/12 bg-[#261e29]/5 text-[#7d7163]'
                        }`}
                      >
                        {found ? ev.evolutionName : 'Unawakened'}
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
          className="btn-vermilion font-display w-full rounded-lg py-2.5 text-xs font-black tracking-[0.16em] uppercase"
        >
          Close
        </button>
      </SanctuaryPanel>
    </div>
  );
}
