import type { ChestReward } from '../core/types';
import { SKILL_REGISTRY } from '../data/skills';

interface RelicChestModalProps {
  reward: ChestReward;
  onClaim: () => void;
}

export function RelicChestModal({ reward, onClaim }: RelicChestModalProps) {
  const skill = reward.upgradedSkillId ? SKILL_REGISTRY[reward.upgradedSkillId] : null;

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#060614]/82 p-4 backdrop-blur-md">
      <div className="flex w-full max-w-sm flex-col items-center gap-3.5 rounded-3xl border border-amber-300/45 bg-gradient-to-b from-[#1d1738]/95 to-[#0b0a1f]/98 p-5 text-center shadow-[0_0_50px_rgba(251,191,36,0.28)]">
        <div className="rounded-full border border-amber-300/50 bg-amber-400/20 px-3 py-1 text-[10px] font-black tracking-[0.2em] text-amber-200 uppercase">
          {reward.bossName} Cleansed
        </div>

        <h2 className="bg-gradient-to-r from-amber-200 via-white to-amber-300 bg-clip-text text-2xl font-black tracking-wide text-transparent">
          SPIRIT RELIC CHEST
        </h2>

        <div className="grid w-full grid-cols-2 gap-2">
          <div className="rounded-2xl border border-amber-300/30 bg-amber-500/10 p-3">
            <div className="text-lg font-black text-amber-200">+{reward.essenceBonus} ✦</div>
            <div className="text-[10px] font-bold text-amber-200/70 uppercase">Essence</div>
          </div>
          <div className="rounded-2xl border border-emerald-300/30 bg-emerald-500/10 p-3">
            <div className="text-lg font-black text-emerald-200">
              +{Math.max(0, reward.healedHp)} HP
            </div>
            <div className="text-[10px] font-bold text-emerald-200/70 uppercase">Sanctuary Heal</div>
          </div>
        </div>

        {skill && (
          <div
            className={`w-full rounded-2xl border p-3.5 text-left ${
              reward.isEvolution
                ? 'border-amber-300/80 bg-amber-400/15 shadow-[0_0_24px_rgba(251,191,36,0.25)]'
                : 'border-sky-300/35 bg-white/[0.05]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-sm font-black"
                style={{ color: reward.isEvolution ? '#fde68a' : skill.color }}
              >
                {reward.isEvolution ? `★ ${skill.evolutionName}` : skill.name}
              </span>
              <span className="rounded-full bg-amber-400/25 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                {reward.isEvolution ? 'AWAKENED!' : `LV.${reward.newLevel}`}
              </span>
            </div>
            <p className="mt-1 text-xs leading-snug text-slate-300">
              {reward.isEvolution ? skill.evolutionDesc : skill.describe(reward.newLevel - 1)}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onClaim}
          className="mt-1 w-full rounded-2xl border border-amber-300/70 bg-gradient-to-r from-amber-500/50 to-fuchsia-500/50 py-3.5 text-sm font-black tracking-wider text-white shadow-[0_0_24px_rgba(251,191,36,0.3)] active:scale-95"
        >
          CLAIM RELIC →
        </button>
      </div>
    </div>
  );
}
