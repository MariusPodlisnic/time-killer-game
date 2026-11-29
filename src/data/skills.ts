import type { SkillDefinition, SkillId } from '../core/types';

export const SKILL_REGISTRY: Record<SkillId, SkillDefinition> = {
  petals: {
    id: 'petals',
    name: 'Origami Petals',
    tag: 'ORBIT',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Blossom Cyclone',
    evolutionDesc: 'Awakened: Dual hyperspeed razor-rings shred everything around your Spirit!',
    describe: (lv) =>
      lv === 0
        ? 'Summon 2 glowing petals orbiting your Spirit, slicing Ink Spirits on contact.'
        : `+1 orbiting petal (${lv + 2} total) with faster spin & sharper damage.`,
  },
  silkLightning: {
    id: 'silkLightning',
    name: 'Silk Lightning',
    tag: 'RIBBON',
    color: '#c084fc',
    maxLevel: 5,
    evolutionName: 'Aurora Storm',
    evolutionDesc: 'Awakened: Your silk ribbon arcs rapid chain-lightning across entire flocks!',
    describe: (lv) =>
      lv === 0
        ? 'Electrify your trailing silk ribbon to zap enemies crossing your wake.'
        : `Stronger ribbon arcs & wider zap reach (Lv.${lv + 1}).`,
  },
  echoPulse: {
    id: 'echoPulse',
    name: 'Echo Pulse',
    tag: 'AURA',
    color: '#34d399',
    maxLevel: 5,
    evolutionName: 'Resonant Supernova',
    evolutionDesc: 'Awakened: Rapid twin-ring harmonic waves push back swarms & shatter orbs!',
    describe: (lv) =>
      lv === 0
        ? 'Emit rhythmic harmonic shockwaves that knock back & damage nearby flocks.'
        : `Faster harmonic pulses with larger blast radius & damage (Lv.${lv + 1}).`,
  },
  starfall: {
    id: 'starfall',
    name: 'Starfall Chimes',
    tag: 'HOMING',
    color: '#fbbf24',
    maxLevel: 5,
    evolutionName: 'Meteor Choir',
    evolutionDesc: 'Awakened: Launches relentless golden comet salvos that hunt down elites!',
    describe: (lv) =>
      lv === 0
        ? 'Launch glowing homing starlight comets at nearby shadows.'
        : `+1 homing comet per volley with stronger bursts (Lv.${lv + 1}).`,
  },
  spiritLanterns: {
    id: 'spiritLanterns',
    name: 'Loop Supernova',
    tag: 'SNAP',
    color: '#f472b6',
    maxLevel: 5,
    evolutionName: 'Constellation Burst',
    evolutionDesc: 'Awakened: Every Loop-Snap releases a constellation of 10 homing star-wisps & heals!',
    describe: (lv) =>
      lv === 0
        ? 'Closing a ribbon loop launches homing spirit wisps & restores +5 HP.'
        : `Longer silk ribbon, stronger Loop-Snap bursts & +2 wisps (Lv.${lv + 1}).`,
  },
  swiftHarmony: {
    id: 'swiftHarmony',
    name: 'Swift Harmony',
    tag: 'PASSIVE',
    color: '#7dd3fc',
    maxLevel: 5,
    describe: () => 'Restore +30 HP immediately, +10% glide speed & +22% XP magnet radius.',
  },
};

export const SKILL_LIST: SkillDefinition[] = Object.values(SKILL_REGISTRY);
