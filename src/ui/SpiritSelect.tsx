import { useEffect, useState } from 'react';
import type { SaveData, SkillId, SpiritId } from '../core/types';
import { getSkillsForSpirit } from '../data/skills';
import { SPIRIT_LIST, SPIRIT_REGISTRY } from '../data/spirits';
import { SpellTagIcon } from './CraftIcons';
import { EssenceBadge, HankoSeal, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';
import { SkillDemoPreview } from './SkillDemoPreview';
import { SpiritEmblem } from './SpiritEmblem';

interface SpiritSelectProps {
  save: SaveData;
  previewSpirit: SpiritId;
  onPreviewSpirit: (id: SpiritId) => void;
  onSelectOrUnlock: (id: SpiritId) => void;
  onTryPreview: (id: SpiritId) => void;
  onClose: () => void;
}

const BRIEF_SUMMARY: Record<SpiritId, string> = {
  kori: 'Assassin — chains Shadow Marks with melee slashes, kunai & clones.',
  sylva: 'Juggernaut — scales axe cleaves & earth slams from Max HP, Armor & Grit.',
  noctis: 'Shadow-Engineer — deploys ballistas, turrets, golems & orbital artillery.',
  aurelia: 'Pyromancer — chains Burn Combustions, Heat Overload, fireballs & meteors.',
  mizu: 'Cryomancer — freezes hordes solid & chains refracting Ice Splinter shatters.',
  volt: 'Electromancer — refracts railguns & lasers through prisms while chaining lightning.',
};

/**
 * Clean, Spacious Class Folio with Live Looping Skill Video Demonstrations.
 */
export function SpiritSelect({
  save,
  previewSpirit,
  onPreviewSpirit,
  onSelectOrUnlock,
  onTryPreview,
  onClose,
}: SpiritSelectProps) {
  const sp = SPIRIT_REGISTRY[previewSpirit];
  const unlocked = save.unlockedSpirits.includes(sp.id);
  const selected = save.selectedSpirit === sp.id;
  const canAfford = save.essence >= sp.unlockCost;
  const exclusiveSkills = getSkillsForSpirit(sp.id).filter((s) => s.spiritId === sp.id);

  const [inspectedSkillId, setInspectedSkillId] = useState<SkillId>(sp.starterSkill);
  const categories = Array.from(
    new Set(exclusiveSkills.map((s) => s.category).filter((c): c is string => Boolean(c))),
  );
  const [activeCategory, setActiveCategory] = useState<string>(categories[0] ?? '');

  useEffect(() => {
    setInspectedSkillId(sp.starterSkill);
    const firstCat = exclusiveSkills.find((s) => s.id === sp.starterSkill)?.category ?? categories[0] ?? '';
    setActiveCategory(firstCat);
  }, [sp.id, sp.starterSkill]);

  const visibleSkills =
    categories.length > 0 && activeCategory
      ? exclusiveSkills.filter((s) => s.category === activeCategory)
      : exclusiveSkills;

  const inspectedSkill =
    exclusiveSkills.find((s) => s.id === inspectedSkillId) ?? visibleSkills[0] ?? exclusiveSkills[0];

  const hpPct = Math.min(100, Math.round((sp.baseHp / 185) * 100));
  const spdPct = Math.min(100, Math.round((sp.baseSpeed / 196) * 100));

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex flex-col justify-end bg-gradient-to-b from-[#141117]/20 via-[#141117]/58 to-[#141117]/95 p-3">
      <SanctuaryPanel className="flex max-h-[90%] w-full flex-col gap-2.5 overflow-y-auto p-4">
        {/* Folio Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HankoSeal size={22} />
            <h2 className="font-display text-base font-black tracking-[0.04em] text-[#1c161f]">
              Classes
            </h2>
          </div>
          <EssenceBadge essence={save.essence} surface="washi" />
        </div>

        {/* Clean 6-Hero Horizontal Roster Strip */}
        <div className="grid grid-cols-6 gap-1.5">
          {SPIRIT_LIST.map((item) => {
            const isActive = item.id === previewSpirit;
            const isBound = item.id === save.selectedSpirit;
            const isUnlocked = save.unlockedSpirits.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onPreviewSpirit(item.id)}
                className={`relative flex flex-col items-center gap-1 rounded-lg border p-1.5 transition ${
                  isActive
                    ? 'border-[#cf3a2b] bg-[#faf4e6] shadow-[0_2px_0_rgba(38,30,41,0.25)]'
                    : 'border-[#261e29]/15 bg-[#e5d7be]/65 opacity-80 hover:opacity-100'
                } ${!isUnlocked && !isActive ? 'grayscale-[40%]' : ''}`}
              >
                <SpiritEmblem spiritId={item.id} size={32} />
                <span className="truncate text-[9px] font-extrabold text-[#1c161f]">
                  {item.name}
                </span>
                {isBound && (
                  <span
                    className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border border-[#faf4e6] bg-[#cf3a2b]"
                    title="Selected"
                  />
                )}
              </button>
            );
          })}
        </div>

        <OrnamentalDivider />

        {/* Focused Single-Hero Section */}
        <div className="flex flex-col gap-2.5">
          {/* Name, Brief 1-Line Pitch & Select/Unlock Button */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="font-display text-xl leading-none font-black text-[#1c161f]">
                {sp.name}
              </div>
              <p className="mt-1 text-[11px] leading-snug font-semibold text-[#4a4037]">
                {BRIEF_SUMMARY[sp.id]}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {!unlocked && (
                <button
                  type="button"
                  onClick={() => onTryPreview(sp.id)}
                  className="btn-ink rounded-md px-2.5 py-1.5 text-[10px] font-extrabold uppercase"
                >
                  Try
                </button>
              )}
              <button
                type="button"
                disabled={!unlocked && !canAfford}
                onClick={() => onSelectOrUnlock(sp.id)}
                className={`rounded-md px-3 py-1.5 text-[10.5px] font-black tracking-wider uppercase ${
                  selected
                    ? 'hanko-seal'
                    : unlocked
                      ? 'btn-ink'
                      : canAfford
                        ? 'btn-vermilion'
                        : 'border border-[#261e29]/15 bg-[#261e29]/10 text-[#7d7163]'
                }`}
              >
                {selected ? 'Selected' : unlocked ? 'Select' : `${sp.unlockCost}`}
              </button>
            </div>
          </div>

          {/* Crisp HP & Speed Bars */}
          <div className="grid grid-cols-2 gap-2">
            <div className="washi-card flex items-center gap-2 rounded-md px-2.5 py-1.5">
              <span className="text-[9px] font-extrabold tracking-wider text-[#5a4e42] uppercase">
                HP
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-[2px] bg-[#261e29]/15">
                <div className="h-full bg-[#1f7a68]" style={{ width: `${hpPct}%` }} />
              </div>
              <span className="font-mono text-[10px] font-extrabold text-[#1c161f]">
                {sp.baseHp}
              </span>
            </div>
            <div className="washi-card flex items-center gap-2 rounded-md px-2.5 py-1.5">
              <span className="text-[9px] font-extrabold tracking-wider text-[#5a4e42] uppercase">
                SPD
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-[2px] bg-[#261e29]/15">
                <div className="h-full bg-[#c9963a]" style={{ width: `${spdPct}%` }} />
              </div>
              <span className="font-mono text-[10px] font-extrabold text-[#1c161f]">
                {sp.baseSpeed}
              </span>
            </div>
          </div>

          {/* Interactive Skill Kit — Pillar Tabs (for 15-skill classes) + Live Looping Demo! */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[9.5px] font-extrabold tracking-[0.16em] text-[#5a4e42] uppercase">
                Skills ({exclusiveSkills.length}) — Tap to Watch Demo
              </span>
              <span className="text-[9px] font-bold text-[#7a1b12]">
                Starter: {exclusiveSkills.find((s) => s.id === sp.starterSkill)?.name}
              </span>
            </div>

            {/* Live Real-Art Animated Skill Demonstration */}
            {inspectedSkill && (
              <SkillDemoPreview
                skill={inspectedSkill}
                spiritId={sp.id}
                isStarter={inspectedSkill.id === sp.starterSkill}
              />
            )}

            {/* Clean Category Pillar Filter Tabs (e.g. Kori Melee / Kunai / Marks / Defense) */}
            {categories.length > 0 && (
              <div
                className={`grid gap-1.5 ${
                  categories.length >= 4 ? 'grid-cols-4' : 'grid-cols-3'
                }`}
              >
                {categories.map((cat) => {
                  const active = cat === activeCategory;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setActiveCategory(cat);
                        const firstInCat = exclusiveSkills.find((s) => s.category === cat);
                        if (firstInCat) setInspectedSkillId(firstInCat.id);
                      }}
                      className={`rounded-md py-1 text-[9.5px] font-black tracking-wider uppercase transition ${
                        active
                          ? 'hanko-seal'
                          : 'border border-[#261e29]/18 bg-[#e5d7be]/75 text-[#3f362e]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-3 gap-1.5">
              {visibleSkills.map((sk) => {
                const isInspected = sk.id === inspectedSkill?.id;
                const isStarter = sk.id === sp.starterSkill;
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => setInspectedSkillId(sk.id)}
                    className={`flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-left transition ${
                      isInspected
                        ? 'border-[#cf3a2b] bg-[#1c1720] text-[#faf3e6]'
                        : 'border-[#261e29]/18 bg-[#f7f0e2]/85 text-[#1c161f] hover:border-[#261e29]/40'
                    }`}
                  >
                    <SpellTagIcon
                      tag={sk.tag}
                      color={isInspected ? sk.color : '#261e29'}
                      size={14}
                      className="shrink-0"
                    />
                    <span className="truncate text-[9.5px] font-bold">
                      {sk.name}
                    </span>
                    {isStarter && !isInspected && (
                      <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-[#cf3a2b]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-vermilion font-display mt-0.5 w-full rounded-lg py-2.5 text-xs font-black tracking-[0.16em] uppercase"
        >
          Done
        </button>
      </SanctuaryPanel>
    </div>
  );
}
