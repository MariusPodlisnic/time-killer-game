import type { ChestReward } from '../core/types';
import { SKILL_REGISTRY } from '../data/skills';
import { OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';

interface RelicChestModalProps {
  reward: ChestReward;
  onClaim: () => void;
}

export function RelicChestModal({ reward, onClaim }: RelicChestModalProps) {
  const skill = reward.upgradedSkillId ? SKILL_REGISTRY[reward.upgradedSkillId] : null;

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#100d14]/84 p-4 backdrop-blur-sm">
      <SanctuaryPanel className="flex w-full max-w-sm flex-col items-center gap-3.5 border-[#f2d594]/60 p-5 text-center">
        <div className="hanko-seal rounded-md px-3 py-1 font-mono text-[9.5px] font-black tracking-[0.2em] uppercase">
          {reward.bossName} Cleansed
        </div>

        <h2 className="font-display text-2xl font-black tracking-[0.06em] text-[#fffaf2]">
          Spirit Relic
        </h2>

        <OrnamentalDivider className="w-44" />

        <div className="grid w-full grid-cols-2 gap-2">
          <div className="sanctuary-card rounded-xl border-[#d9a441]/40 p-3">
            <div className="font-mono text-lg font-black text-[#f2d594]">+{reward.essenceBonus}</div>
            <div className="text-[9.5px] font-bold tracking-wider text-[#b6aa98] uppercase">Essence</div>
          </div>
          <div className="sanctuary-card rounded-xl border-emerald-300/35 p-3">
            <div className="font-mono text-lg font-black text-emerald-200">
              +{Math.max(0, reward.healedHp)} HP
            </div>
            <div className="text-[9.5px] font-bold tracking-wider text-emerald-200/75 uppercase">
              Restored
            </div>
          </div>
        </div>

        {skill && (
          <div
            className="sanctuary-card w-full rounded-xl border-l-[4px] p-3.5 text-left"
            style={{
              borderColor: reward.isEvolution ? '#f2d594' : 'rgba(243, 236, 224, 0.16)',
              borderLeftColor: reward.isEvolution ? '#e04f3e' : skill.color,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-black text-[#fffaf2]">
                {reward.isEvolution ? skill.evolutionName : skill.name}
              </span>
              <span className="hanko-seal rounded-[4px] px-2 py-0.5 font-mono text-[9px] font-black">
                {reward.isEvolution ? 'AWAKENED' : `LV.${reward.newLevel}`}
              </span>
            </div>
            <p className="mt-1 text-xs leading-snug text-[#cfc4b3]">
              {reward.isEvolution ? skill.evolutionDesc : skill.describe(reward.newLevel - 1)}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onClaim}
          className="btn-gilded font-display mt-1 w-full rounded-xl py-3.5 text-sm font-black tracking-[0.14em] uppercase"
        >
          Claim Relic
        </button>
      </SanctuaryPanel>
    </div>
  );
}
