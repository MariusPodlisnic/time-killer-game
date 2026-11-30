import { useEffect, useState } from 'react';
import type { SaveData, SkillId, SpiritId } from '../core/types';
import { getSkillsForSpirit } from '../data/skills';
import { SPIRIT_LIST, SPIRIT_REGISTRY } from '../data/spirits';
import { SpellTagIcon } from './CraftIcons';
import { EssenceBadge, HankoSeal, OrnamentalDivider, SanctuaryPanel } from './SanctuaryFrame';
import { SpiritEmblem } from './SpiritEmblem';

interface SpiritSelectProps {
  save: SaveData;
  previewSpirit: SpiritId;
  onPreviewSpirit: (id: SpiritId) => void;
  onSelectOrUnlock: (id: SpiritId) => void;
  onTryPreview: (id: SpiritId) => void;
  onClose: () => void;
}

/**
 * Organised Single-Hero Washi Character Folio:
 * - Top: Clean 6-Spirit portrait selector (tap to watch it glide live on the canvas above!)
 * - Body: Spacious, readable folio for the active Spirit with interactive 9-Spell inspector.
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

  useEffect(() => {
    setInspectedSkillId(sp.starterSkill);
  }, [sp.id, sp.starterSkill]);

  const inspectedSkill =
    exclusiveSkills.find((s) => s.id === inspectedSkillId) ?? exclusiveSkills[0];

  const hpPct = Math.min(100, Math.round((sp.baseHp / 135) * 100));
  const spdPct = Math.min(100, Math.round((sp.baseSpeed / 195) * 100));

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex flex-col justify-end bg-gradient-to-b from-transparent via-[#141117]/48 to-[#141117]/94 p-3">
      <SanctuaryPanel className="flex max-h-[68%] w-full flex-col gap-2.5 overflow-y-auto p-4">
        {/* Folio Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HankoSeal size={22} />
            <div>
              <h2 className="font-display text-sm font-black tracking-[0.04em] text-[#1c161f]">
                Spirit Classes
              </h2>
              <p className="text-[10px] font-medium text-[#5a4e42]">
                {save.unlockedSpirits.length}/{SPIRIT_LIST.length} bound — tap an emblem to preview live
              </p>
            </div>
          </div>
          <EssenceBadge essence={save.essence} surface="washi" />
        </div>

        {/* Clean 6-Spirit Horizontal Roster Strip */}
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
                    title="Currently Bound"
                  />
                )}
              </button>
            );
          })}
        </div>

        <OrnamentalDivider />

        {/* Focused Single-Spirit Folio Sheet */}
        <div className="flex flex-col gap-2.5">
          {/* Identity & Bind Actions */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-display text-lg leading-none font-black text-[#1c161f]">
                  {sp.name}
                </span>
                <span className="rounded-[4px] bg-[#1c1720] px-1.5 py-0.5 text-[8.5px] font-black tracking-[0.14em] text-[#ebd08c] uppercase">
                  {sp.classRole}
                </span>
              </div>
              <p className="mt-0.5 text-[10.5px] font-medium text-[#5a4e42]">
                {sp.title}
                {sp.draftCards === 4 ? ' • Draws 4 Blessings' : ''}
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
                {selected ? 'Bound' : unlocked ? 'Bind' : `${sp.unlockCost}`}
              </button>
            </div>
          </div>

          {/* Crisp Visual Stat Gauges (Vitality & Agility) */}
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

          {/* Class Passive & Ultimate Ledger */}
          <div className="washi-card flex flex-col gap-1.5 rounded-lg p-2.5 text-[10.5px] leading-snug">
            <div>
              <span className="font-extrabold tracking-wide text-[#7a1b12] uppercase">
                Passive · {sp.classPassiveName}:{' '}
              </span>
              <span className="text-[#352c26]">{sp.classPassiveDesc}</span>
            </div>
            <div className="h-[1px] bg-[#261e29]/12" />
            <div>
              <span className="font-extrabold tracking-wide text-[#1c161f] uppercase">
                Ultimate · {sp.ultimateName}:{' '}
              </span>
              <span className="text-[#352c26]">{sp.ultimateDesc}</span>
            </div>
          </div>

          {/* Interactive 9-Spell Talisman Kit (Tap any spell to inspect!) */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-extrabold tracking-[0.16em] text-[#5a4e42] uppercase">
                Class Techniques (9) — Tap to Inspect
              </span>
              <span className="text-[9px] font-bold text-[#7a1b12]">
                Starter: {exclusiveSkills.find((s) => s.id === sp.starterSkill)?.name}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {exclusiveSkills.map((sk) => {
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

            {/* Clean Single-Spell Inspector Strip */}
            {inspectedSkill && (
              <div className="rounded-md border border-[#261e29]/25 bg-[#1c1720] px-3 py-2 text-[#f4ead6]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs font-extrabold text-[#faf3e6]">
                    {inspectedSkill.name}
                  </span>
                  <span className="font-mono text-[8.5px] font-bold tracking-wider text-[#ebd08c] uppercase">
                    {inspectedSkill.id === sp.starterSkill ? 'STARTER • ' : ''}
                    {inspectedSkill.tag}
                  </span>
                </div>
                <p className="mt-0.5 text-[10.5px] leading-snug text-[#cfc4b3]">
                  {inspectedSkill.describe(0)}
                </p>
                {inspectedSkill.evolutionName && (
                  <p className="mt-1 text-[9.5px] font-semibold text-[#f4a498]">
                    LV 5 Awakening — {inspectedSkill.evolutionName}: {inspectedSkill.evolutionDesc}
                  </p>
                )}
              </div>
            )}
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
