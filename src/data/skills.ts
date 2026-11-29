import type { SkillDefinition, SkillId, SpiritId } from '../core/types';

export const SKILL_REGISTRY: Record<SkillId, SkillDefinition> = {
  // ======================== KORI (AURORA FOX) ========================
  kori_foxfire: {
    id: 'kori_foxfire',
    spiritId: 'kori',
    name: 'Foxfire Wisps',
    tag: 'FIRE',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Nine-Tail Inferno',
    evolutionDesc: 'Awakened: 6 blazing aurora flames orbit & launch searing homing comets constantly!',
    describe: (lv) =>
      lv === 0
        ? 'Orbiting spirit-flames circle Kori and launch searing Foxfire comets that ignite shadows.'
        : `+1 Foxfire orb (${lv + 2} total), faster comet launches & stronger Spirit Burn.`,
  },
  kori_mirage: {
    id: 'kori_mirage',
    spiritId: 'kori',
    name: 'Aurora Mirage',
    tag: 'CLONE',
    color: '#f472b6',
    maxLevel: 5,
    evolutionName: 'Phantom Pack',
    evolutionDesc: 'Awakened: Leaves shimmering fox-clones every 1.6s that lure flocks & detonate in huge starbursts!',
    describe: (lv) =>
      lv === 0
        ? 'Periodically leaves a glowing Fox Mirage that taunts nearby shadows, then explodes in a starburst.'
        : `Faster Mirage clones with bigger star-nova blast radius & damage (Lv.${lv + 1}).`,
  },
  kori_pounce: {
    id: 'kori_pounce',
    spiritId: 'kori',
    name: 'Crescent Slash',
    tag: 'PIERCE',
    color: '#bae6fd',
    maxLevel: 5,
    evolutionName: 'Celestial Volley',
    evolutionDesc: 'Awakened: Unleashes sweeping triple moon-crescent waves piercing entire flocks!',
    describe: (lv) =>
      lv === 0
        ? 'Fires glowing crescent-moon slash waves ahead of Kori that slice straight through flocks.'
        : `Wider, faster crescent slashes with extra piercing blades (Lv.${lv + 1}).`,
  },
  kori_flare: {
    id: 'kori_flare',
    spiritId: 'kori',
    name: 'Nine-Tail Flare',
    tag: 'LOOP',
    color: '#fde047',
    maxLevel: 5,
    evolutionName: 'Supernova Kitsune',
    evolutionDesc: 'Awakened: Every Loop-Snap erupts 10 piercing Foxfire flares & restores +12 HP!',
    describe: (lv) =>
      lv === 0
        ? 'Closing a ribbon loop launches homing Foxfire flares from the burst & heals +5 HP.'
        : `Longer ribbon, stronger Loop-Snap & +2 extra homing flares per snap (Lv.${lv + 1}).`,
  },

  // ======================== MIZU (CELESTIAL KOI) ========================
  mizu_tidal: {
    id: 'mizu_tidal',
    spiritId: 'mizu',
    name: 'Tidal Surge',
    tag: 'WAVE',
    color: '#2dd4bf',
    maxLevel: 5,
    evolutionName: 'Abyssal Tsunami',
    evolutionDesc: 'Awakened: Relentless twin moonlit tsunamis knock back swarms & Soak foes (+45% dmg)!',
    describe: (lv) =>
      lv === 0
        ? 'Emits concentric glowing water ripples that push back swarms & Soak enemies (+35% dmg taken).'
        : `Larger, faster Tidal Surges with heavier wave impact (Lv.${lv + 1}).`,
  },
  mizu_lotus: {
    id: 'mizu_lotus',
    spiritId: 'mizu',
    name: 'Blooming Lotus',
    tag: 'TRAP',
    color: '#f9a8d4',
    maxLevel: 5,
    evolutionName: 'Sanctuary Reef',
    evolutionDesc: 'Awakened: Trails rapid clusters of giant glowing lotuses that chain-bloom & heal Mizu!',
    describe: (lv) =>
      lv === 0
        ? 'Sprouts luminous water-lilies behind Mizu that detonate in huge splash bursts when foes approach.'
        : `Faster lotus blooms with bigger splash radius & damage (Lv.${lv + 1}).`,
  },
  mizu_dragon: {
    id: 'mizu_dragon',
    spiritId: 'mizu',
    name: 'Spirit Dragon',
    tag: 'SUMMON',
    color: '#fbbf24',
    maxLevel: 5,
    evolutionName: 'Twin Sky Dragons',
    evolutionDesc: 'Awakened: Two luminous golden Sky Dragons hunt across the battlefield tearing through flocks!',
    describe: (lv) =>
      lv === 0
        ? 'Summons an independent glowing mini-dragon that swims swiftly through flocks tearing foes apart.'
        : `Faster, fiercer Spirit Dragon with heavier bite damage (Lv.${lv + 1}).`,
  },
  mizu_whirlpool: {
    id: 'mizu_whirlpool',
    spiritId: 'mizu',
    name: 'Maelstrom Loop',
    tag: 'LOOP',
    color: '#5eead4',
    maxLevel: 5,
    evolutionName: 'Oceanic Singularity',
    evolutionDesc: 'Awakened: Closed loops spawn massive 4s Maelstroms that drag even distant flocks into oblivion!',
    describe: (lv) =>
      lv === 0
        ? 'Amplifies Mizu’s Whirlpool Loop-Snap with stronger gravity pull, bigger radius & healing mist.'
        : `Longer-lasting, deadlier Whirlpool Vortices on every Loop-Snap (Lv.${lv + 1}).`,
  },

  // ======================== VOLT (ABYSSAL MANTA) ========================
  volt_chain: {
    id: 'volt_chain',
    spiritId: 'volt',
    name: 'Chain Arc',
    tag: 'SHOCK',
    color: '#22d3ee',
    maxLevel: 5,
    evolutionName: 'Tempest Matrix',
    evolutionDesc: 'Awakened: Blinding high-voltage arcs leap across up to 10 shadows every half-second!',
    describe: (lv) =>
      lv === 0
        ? 'Fires crackling cyan lightning that jumps across up to 4 nearby shadows.'
        : `+1 chain bounce (${lv + 4} targets) with faster recharge & higher voltage.`,
  },
  volt_pylons: {
    id: 'volt_pylons',
    spiritId: 'volt',
    name: 'Tesla Pylons',
    tag: 'FENCE',
    color: '#a78bfa',
    maxLevel: 5,
    evolutionName: 'Plasma Web',
    evolutionDesc: 'Awakened: Drops energized pylons linked by scorching laser-lightning fences slicing entire hordes!',
    describe: (lv) =>
      lv === 0
        ? 'Drops floating Plasma Pylons that link together with live electric fences slicing any foe crossing them!'
        : `More simultaneous Tesla Pylons with longer electric fence reach & damage (Lv.${lv + 1}).`,
  },
  volt_plasma: {
    id: 'volt_plasma',
    spiritId: 'volt',
    name: 'Ball Lightning',
    tag: 'ORB',
    color: '#7dd3fc',
    maxLevel: 5,
    evolutionName: 'Supercell Orbs',
    evolutionDesc: 'Awakened: Fires massive slow-drifting Storm Spheres radiating continuous chain-lightning!',
    describe: (lv) =>
      lv === 0
        ? 'Launches slow drifting Plasma Spheres that continuously zap every shadow within radius.'
        : `Larger Ball Lightning spheres firing faster radial arcs (Lv.${lv + 1}).`,
  },
  volt_cage: {
    id: 'volt_cage',
    spiritId: 'volt',
    name: 'Thunder Cage',
    tag: 'LOOP',
    color: '#e879f9',
    maxLevel: 5,
    evolutionName: 'Ion Cataclysm',
    evolutionDesc: 'Awakened: Electrified Loop-Snaps call down relentless Sky-Thunderbolts frying everything inside!',
    describe: (lv) =>
      lv === 0
        ? 'Charges Volt’s ribbon & Thunder Cage loops with falling Sky-Lightning bolts.'
        : `Longer Thunder Cages, stronger ribbon arcs & extra Sky-Bolts (Lv.${lv + 1}).`,
  },

  // ======================== UNIVERSAL PASSIVES ========================
  swiftHarmony: {
    id: 'swiftHarmony',
    name: 'Swift Harmony',
    tag: 'PASSIVE',
    color: '#86efac',
    maxLevel: 5,
    describe: () => 'Heal +35 HP immediately, +10% glide speed & +24% XP/Essence magnet pull.',
  },
  silkOverdrive: {
    id: 'silkOverdrive',
    name: 'Silk Resonance',
    tag: 'PASSIVE',
    color: '#fde68a',
    maxLevel: 5,
    describe: () => '+18% ribbon length, +25% Loop-Snap damage & +25% faster Ultimate charge.',
  },
};

export function getSkillsForSpirit(spiritId: SpiritId): SkillDefinition[] {
  return Object.values(SKILL_REGISTRY).filter(
    (sk) => !sk.spiritId || sk.spiritId === spiritId,
  );
}
