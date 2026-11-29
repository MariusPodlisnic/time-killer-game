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
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#060510]/85 p-4 backdrop-blur-md">
      <SanctuaryPanel className="flex w-full max-w-sm flex-col items-center gap-3.5 border-[#f7df9c]/55 p-5 text-center shadow-[0_0_55px_rgba(212,168,83,0.28)]">
        <div className="rounded-full border border-[#f7df9c]/50 bg-[#d4a853]/20 px-3 py-1 text-[9.5px] font-black tracking-[0.24em] text-[#fbe8b6] uppercase">
          ✦ {reward.bossName} Cleansed ✦
        </div>

        <h2 className="font-display bg-gradient-to-b from-[#fffdf6] via-[#f7df9c] to-[#d4a853] bg-clip-text text-2xl font-black tracking-[0.14em] text-transparent">
          SPIRIT RELIC
        </h2>

        <OrnamentalDivider className="w-44" />

        <div className="grid w-full grid-cols-2 gap-2">
          <div className="sanctuary-card rounded-2xl border-[#d4a853]/35 p-3">
            <div className="font-mono text-lg font-black text-[#fbe8b6]">+{reward.essenceBonus} ✦</div>
            <div className="text-[9.5px] font-bold tracking-wider text-[#b8ae9e] uppercase">Essence</div>
          </div>
          <div className="sanctuary-card rounded-2xl border-emerald-300/30 p-3">
            <div className="font-mono text-lg font-black text-emerald-200">
              +{Math.max(0, reward.healedHp)} HP
            </div>
            <div className="text-[9.5px] font-bold tracking-wider text-emerald-200/70 uppercase">
              Vitality Restored
            </div>
          </div>
        </div>

        {skill && (
          <div
            className="sanctuary-card w-full rounded-2xl p-3.5 text-left"
            style={{
              borderColor: reward.isEvolution ? 'rgba(247, 223, 156, 0.85)' : `${skill.color}55`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="font-display text-sm font-black"
                style={{ color: reward.isEvolution ? '#f7df9c' : skill.color }}
              >
                {reward.isEvolution ? `★ ${skill.evolutionName}` : skill.name}
              </span>
              <span className="rounded-full border border-[#f7df9c]/45 bg-[#d4a853]/25 px-2.5 py-0.5 text-[9.5px] font-black text-[#fffbeb]">
                {reward.isEvolution ? 'AWAKENED!' : `LV.${reward.newLevel}`}
              </span>
            </div>
            <p className="mt-1 text-xs leading-snug text-[#d6cec2]">
              {reward.isEvolution ? skill.evolutionDesc : skill.describe(reward.newLevel - 1)}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onClaim}
          className="btn-gilded font-display mt-1 w-full rounded-2xl py-3.5 text-sm font-black tracking-[0.18em] active:scale-95"
        >
          CLAIM RELIC ✦
        </button>
      </SanctuaryPanel>
    </div>
  );
}
