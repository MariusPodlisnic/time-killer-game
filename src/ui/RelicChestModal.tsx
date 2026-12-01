import type { ChestReward } from '../core/types';
import { SKILL_REGISTRY } from '../data/skills';
import { SpellTagIcon } from './CraftIcons';
import { HankoSeal, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';

interface RelicChestModalProps {
  reward: ChestReward;
  onClaim: () => void;
}

export function RelicChestModal({ reward, onClaim }: RelicChestModalProps) {
  const skill = reward.upgradedSkillId ? SKILL_REGISTRY[reward.upgradedSkillId] : null;

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center overflow-hidden bg-[#0c0812]/84 p-4 backdrop-blur-sm">
      <div className="ascension-sunburst" />

      <SanctuaryPanel className="relative z-10 flex w-full max-w-sm flex-col items-center gap-3 p-5 text-center shadow-[0_0_55px_rgba(235,208,140,0.34)]">
        <div className="flex items-center gap-2">
          <HankoSeal size={22} />
          <span className="font-mono text-[9.5px] font-black tracking-[0.2em] text-[#7a1b12] uppercase">
            {reward.bossName} Relic Opened
          </span>
        </div>

        <h2 className="font-display text-2xl font-black text-[#1c161f]">
          Boss Relic Claimed
        </h2>

        <OrnamentalDivider className="w-44" />

        <div className="grid w-full grid-cols-2 gap-2">
          <div className="washi-card rounded-lg p-3">
            <div className="font-mono text-lg font-black text-[#cf3a2b]">+{reward.essenceBonus}</div>
            <div className="text-[9px] font-extrabold tracking-wider text-[#5a4e42] uppercase">Essence</div>
          </div>
          <div className="washi-card rounded-lg p-3">
            <div className="font-mono text-lg font-black text-[#13796a]">
              +{Math.max(0, reward.healedHp)} HP
            </div>
            <div className="text-[9px] font-extrabold tracking-wider text-[#5a4e42] uppercase">
              Restored
            </div>
          </div>
        </div>

        {skill && (
          <div className="talisman-card relative flex w-full items-start gap-3 overflow-hidden rounded-lg p-3.5 pl-4 text-left ring-2 ring-[#c9963a]">
            <span
              className="pointer-events-none absolute top-0 bottom-0 left-0 w-1.5"
              style={{ backgroundColor: reward.isEvolution ? '#cf3a2b' : skill.color }}
            />
            <div
              className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-[#c9963a]/55 bg-[#1a1520]"
              style={{ boxShadow: `0 0 14px ${skill.color}55` }}
            >
              <SpellTagIcon tag={skill.tag} color={reward.isEvolution ? '#ebd08c' : skill.color} size={22} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display truncate text-[15px] font-black text-[#1c161f]">
                  {reward.isEvolution ? skill.evolutionName : skill.name}
                </span>
                <span className="hanko-seal shrink-0 rounded-[4px] px-1.5 py-0.5 font-mono text-[8.5px] font-black">
                  {reward.isEvolution ? '★ AWAKENED' : `LV.${reward.newLevel}`}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug font-medium text-[#3f362e]">
                {reward.isEvolution ? skill.evolutionDesc : skill.describe(reward.newLevel - 1)}
              </p>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClaim}
          className="btn-vermilion font-display mt-1 w-full rounded-lg py-3 text-sm font-black tracking-[0.14em] uppercase"
        >
          Claim Upgrade
        </button>
      </SanctuaryPanel>
    </div>
  );
}
