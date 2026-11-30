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
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#100c14]/80 p-4 backdrop-blur-xs">
      <SanctuaryPanel className="flex w-full max-w-sm flex-col items-center gap-3 p-5 text-center">
        <div className="flex items-center gap-2">
          <HankoSeal size={22} />
          <span className="font-mono text-[9.5px] font-black tracking-[0.18em] text-[#7a1b12] uppercase">
            {reward.bossName} Cleansed
          </span>
        </div>

        <h2 className="font-display text-2xl font-black text-[#1c161f]">
          Spirit Relic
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
          <div className="talisman-card flex w-full items-start gap-3 rounded-lg p-3 text-left">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-[#261e29]/25 bg-[#1c1720]">
              <SpellTagIcon tag={skill.tag} color={reward.isEvolution ? '#ebd08c' : skill.color} size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display truncate text-sm font-black text-[#1c161f]">
                  {reward.isEvolution ? skill.evolutionName : skill.name}
                </span>
                <span className="hanko-seal shrink-0 rounded-[4px] px-1.5 py-0.5 font-mono text-[8.5px] font-black">
                  {reward.isEvolution ? 'AWAKENED' : `LV.${reward.newLevel}`}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug font-medium text-[#4a4037]">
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
          Claim Relic
        </button>
      </SanctuaryPanel>
    </div>
  );
}
