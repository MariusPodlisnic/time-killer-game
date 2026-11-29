import type { SpiritDefinition, SpiritId } from '../core/types';

/**
 * Playable Spiritual Animals Registry (v1.0: Kori, Mizu, Volt).
 * Adding a new Spirit Animal in future updates takes one entry here + its procedural renderer.
 */
export const SPIRIT_REGISTRY: Record<SpiritId, SpiritDefinition> = {
  kori: {
    id: 'kori',
    name: 'Kori',
    title: 'Aurora Fox',
    animal: 'Kitsune',
    unlockCost: 0,
    primaryColor: 0x38bdf8,
    secondaryColor: 0xc084fc,
    hexPrimary: '#38bdf8',
    hexSecondary: '#c084fc',
    baseHp: 110,
    baseSpeed: 175,
    ribbonBonus: 1,
    signatureAttackName: 'Foxfire Wisps',
    signatureAttackDesc: 'Twin luminous spirit-flames dart out to sear nearby Ink Spirits.',
    loopFinisherName: 'Nine-Tail Flare',
    loopFinisherDesc: 'Loop-Snaps burst with bonus golden flame & magnetize all nearby XP shards.',
  },
  mizu: {
    id: 'mizu',
    name: 'Mizu',
    title: 'Celestial Koi',
    animal: 'Spirit Koi',
    unlockCost: 140,
    primaryColor: 0x5eead4,
    secondaryColor: 0xfbbf24,
    hexPrimary: '#5eead4',
    hexSecondary: '#fbbf24',
    baseHp: 135,
    baseSpeed: 165,
    ribbonBonus: 1.15,
    signatureAttackName: 'Tidal Ripples',
    signatureAttackDesc: 'Periodic moonlit water rings push back swarms and cleanse shadows.',
    loopFinisherName: 'Whirlpool Surge',
    loopFinisherDesc: 'Closed loops become a 2.2s spinning vortex that pulls nearby enemies inward!',
  },
  volt: {
    id: 'volt',
    name: 'Volt',
    title: 'Abyssal Manta',
    animal: 'Storm Ray',
    unlockCost: 260,
    primaryColor: 0x22d3ee,
    secondaryColor: 0x818cf8,
    hexPrimary: '#22d3ee',
    hexSecondary: '#818cf8',
    baseHp: 105,
    baseSpeed: 192,
    ribbonBonus: 1.1,
    signatureAttackName: 'Static Arcs',
    signatureAttackDesc: 'High-voltage cyan arcs jump automatically across up to 4 Ink Spirits.',
    loopFinisherName: 'Thunder Cage',
    loopFinisherDesc: 'Closed loops remain electrified for 3s, frying everything trapped inside!',
  },
};

export const SPIRIT_LIST: SpiritDefinition[] = [
  SPIRIT_REGISTRY.kori,
  SPIRIT_REGISTRY.mizu,
  SPIRIT_REGISTRY.volt,
];
