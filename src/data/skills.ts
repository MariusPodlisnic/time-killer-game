import type { SkillDefinition, SkillId, SpiritId } from '../core/types';

export const SKILL_REGISTRY: Record<SkillId, SkillDefinition> = {
  // ======================== 1. KORI — ASSASSIN (15 SKILLS · 3 PILLARS) ========================
  // --- PILLAR 1: MELEE SLASH WEAPONS ---
  kori_twinfang: {
    id: 'kori_twinfang',
    spiritId: 'kori',
    category: 'Melee',
    name: 'Twin-Fang Slash',
    tag: 'MELEE',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Eclipse Fang',
    evolutionDesc: 'Awakened: 6-slash front & back flurry; every strike applies a Shadow Mark!',
    describe: (lv) => {
      if (lv === 0) return 'Every 0.9s, unleashes a rapid 2-hit crescent slash ahead. Final hit applies 1 Shadow Mark.';
      if (lv === 1) return 'Adds backward slash on hit 2 + wider crescent arc.';
      if (lv === 2) return '3-slash front & back flurry with heavier steel damage.';
      if (lv === 3) return '4-slash rapid flurry + extended cleave reach.';
      return 'Full 5-slash sweeping flurry applying Shadow Marks on combo finisher.';
    },
  },
  kori_flicker: {
    id: 'kori_flicker',
    spiritId: 'kori',
    category: 'Melee',
    name: 'Shadow Flicker',
    tag: 'BLITZ',
    color: '#e879f9',
    maxLevel: 5,
    evolutionName: 'Phantom Tempest',
    evolutionDesc: 'Awakened: Blinks across 12 marked foes with instant Mark detonation on every kill!',
    describe: (lv) =>
      lv === 0
        ? 'Every 2.5s, shadow-blinks across the 3 nearest foes (prioritizing Marked targets).'
        : `Up to ${Math.min(10, 3 + (lv + 1) * 2 - 1)} blinks, faster CD, refreshes bounces on Marked kill.`,
  },
  kori_vortex: {
    id: 'kori_vortex',
    spiritId: 'kori',
    category: 'Melee',
    name: 'Blade Vortex',
    tag: 'AURA',
    color: '#f43f5e',
    maxLevel: 5,
    evolutionName: 'Crimson Waltz',
    evolutionDesc: 'Awakened: Twin counter-rotating blade rings shredding enemies, bullets & armor nonstop!',
    describe: (lv) =>
      lv === 0
        ? 'Spinning ring of spectral slashes shreds foes in melee range every 0.3s.'
        : `Wider vortex, faster tick rate, pushes foes back & strips armor (+20% dmg taken) (Lv.${lv + 1}).`,
  },
  kori_guillotine: {
    id: 'kori_guillotine',
    spiritId: 'kori',
    category: 'Melee',
    name: 'Guillotine Crescent',
    tag: 'WAVE',
    color: '#c084fc',
    maxLevel: 5,
    evolutionName: "Reaper's Verdict",
    evolutionDesc: 'Awakened: Twin colossal shadow waves dealing +75% per Mark & cleaving bosses!',
    describe: (lv) =>
      lv === 0
        ? 'Every 3s, fires a huge vertical shadow-wave at the highest-HP enemy (+50% dmg per Mark & detonates).'
        : `Wider crescent wave with heavier +50%/Mark execution scaling & faster CD (Lv.${lv + 1}).`,
  },

  // --- PILLAR 2: KUNAI WEAPONS (4) ---
  kori_kunai: {
    id: 'kori_kunai',
    spiritId: 'kori',
    category: 'Kunai',
    name: 'Razor Kunai',
    tag: 'DAGGER',
    color: '#67e8f9',
    maxLevel: 5,
    evolutionName: 'Thousand Needles',
    evolutionDesc: 'Awakened: Relentless 10-kunai razor stream with +35% crit & piercing Shadow Marks!',
    describe: (lv) => {
      const counts = [1, 2, 4, 6, 8];
      const next = counts[Math.min(4, lv)];
      return lv === 0
        ? 'Fires a continuous stream of high-velocity kunai straight ahead.'
        : `Fires ${next} fanning kunai with +2 pierce & +25% crit chance.`;
    },
  },
  kori_ricochet: {
    id: 'kori_ricochet',
    spiritId: 'kori',
    category: 'Kunai',
    name: 'Ricochet Kunai',
    tag: 'BOUNCE',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Pinball Executioner',
    evolutionDesc: 'Awakened: Launches 3 heavy kunai with 16 bounces & +15% damage per bounce!',
    describe: (lv) =>
      lv === 0
        ? 'Heavy kunai bounces between Marked foes & screen edges, gaining +10% dmg per bounce.'
        : `Up to ${Math.min(12, 4 + (lv + 1) * 2)} bounces prioritizing Marked targets (+10% dmg/bounce).`,
  },
  kori_yoyo: {
    id: 'kori_yoyo',
    spiritId: 'kori',
    category: 'Kunai',
    name: 'Spiral Return',
    tag: 'BOOMERANG',
    color: '#a5f3fc',
    maxLevel: 5,
    evolutionName: 'Venom Gyre',
    evolutionDesc: 'Awakened: 20 returning kunai pulling waves inward & branding everything twice!',
    describe: (lv) => {
      const ring = [6, 8, 10, 13, 16][Math.min(4, lv)];
      return lv === 0
        ? 'Every 2.2s, fires 6 kunai in a circle that pause & snap back to you, piercing twice.'
        : `Fires ${ring} kunai, pulls small foes inward on return & Marks foes pierced twice.`;
    },
  },
  kori_caltrops: {
    id: 'kori_caltrops',
    spiritId: 'kori',
    category: 'Kunai',
    name: 'Caltrop Scatter',
    tag: 'TRAP',
    color: '#f472b6',
    maxLevel: 5,
    evolutionName: 'Shadow Minefield',
    evolutionDesc: 'Awakened: Massive razor fields slowing 55% & auto-detonating Shadow Marks!',
    describe: (lv) =>
      lv === 0
        ? 'Drops spiked shadow-kunai behind you as you run, slowing foes 40% & applying Marks.'
        : `Larger caltrop clusters, longer ground duration & faster Mark ticks (Lv.${lv + 1}).`,
  },

  // --- PILLAR 3: SHADOW MARK ENGINE & CLONES (4) ---
  kori_unseen: {
    id: 'kori_unseen',
    spiritId: 'kori',
    category: 'Marks',
    name: 'Mark of the Unseen',
    tag: 'CURSE',
    color: '#a855f7',
    maxLevel: 5,
    evolutionName: 'Eclipsed Sight',
    evolutionDesc: 'Awakened: Brands 16 foes, slows 30% & amplifies critical damage by +55%!',
    describe: (lv) => {
      const targets = [3, 5, 7, 10, 12][Math.min(4, lv)];
      return lv === 0
        ? 'Every 1.5s, brands the 3 closest unmarked foes (elites/bosses first) for 5s.'
        : `Brands ${targets} foes at once, slows them 20% & adds +30% crit damage taken.`;
    },
  },
  kori_detonation: {
    id: 'kori_detonation',
    spiritId: 'kori',
    category: 'Marks',
    name: 'Umbral Detonation',
    tag: 'EXPLODE',
    color: '#e4503f',
    maxLevel: 5,
    evolutionName: 'Chain Cataclysm',
    evolutionDesc: 'Awakened: Colossal shadow blasts spreading 4 fresh Marks across entire waves!',
    describe: (lv) =>
      lv === 0
        ? 'Marked foes explode on death or after 5 hits, blasting nearby enemies.'
        : `Bigger explosion radius & spreads fresh Shadow Marks to ${lv >= 3 ? 3 : 2} survivors (Lv.${lv + 1}).`,
  },
  kori_mimic: {
    id: 'kori_mimic',
    spiritId: 'kori',
    category: 'Marks',
    name: 'Shadow Mimic',
    tag: 'CLONE',
    color: '#d946ef',
    maxLevel: 5,
    evolutionName: 'Legion of Four',
    evolutionDesc: 'Awakened: Up to 4 Shadow Clones copying slashes & kunai at 75% power & exploding!',
    describe: (lv) =>
      lv === 0
        ? 'Every 6s, spawns an untargetable Shadow Clone for 4s that copies your slashes & kunai at 50% dmg.'
        : `Up to ${lv >= 3 ? 3 : 2} active clones, longer duration & clones explode when expiring (Lv.${lv + 1}).`,
  },
  kori_chains: {
    id: 'kori_chains',
    spiritId: 'kori',
    category: 'Marks',
    name: 'Chain of Shadows',
    tag: 'TETHER',
    color: '#818cf8',
    maxLevel: 5,
    evolutionName: 'Soul Web',
    evolutionDesc: 'Awakened: Links 14 Marked foes sharing 55% damage with lethal shadow burn!',
    describe: (lv) => {
      const maxLinks = [4, 5, 7, 8, 10][Math.min(4, lv)];
      return lv === 0
        ? 'Links up to 4 Marked enemies; damage to one is shared at 40% to all linked foes.'
        : `Links up to ${maxLinks} Marked foes, adds continuous shadow DoT & slows tethered enemies.`;
    },
  },
  // --- PILLAR 4: DEFENSIVE & SUSTAIN TECHNIQUES (3) ---
  kori_smoke: {
    id: 'kori_smoke',
    spiritId: 'kori',
    category: 'Defense',
    name: 'Smoke Bomb Veil',
    tag: 'CLOAK',
    color: '#94a3b8',
    maxLevel: 5,
    evolutionName: 'Phantom Vanish',
    evolutionDesc: 'Awakened: Drops huge blinding smoke clouds every 2.8s with 2.2s phase-cloak & +12 HP heal!',
    describe: (lv) =>
      lv === 0
        ? 'Drops a blinding smoke cloud when crowded, wiping bullets, slowing foes 55% & granting 1s phase-cloak.'
        : `Larger smoke cloud, faster recharge, longer phase-cloak (${(1.0 + lv * 0.2).toFixed(1)}s) & escape speed burst.`,
  },
  kori_ward: {
    id: 'kori_ward',
    spiritId: 'kori',
    category: 'Defense',
    name: 'Phantom Substitution',
    tag: 'SHIELD',
    color: '#34d399',
    maxLevel: 5,
    evolutionName: 'Shadow Aegis',
    evolutionDesc: 'Awakened: Up to 4 orbiting Substitution shields, +22% dodge & heals +10 HP on block!',
    describe: (lv) => {
      const charges = lv >= 3 ? 3 : lv >= 1 ? 2 : 1;
      return lv === 0
        ? 'Orbiting Shadow Substitute blocks 1 incoming hit completely, knocking foes back & wiping bullets.'
        : `Up to ${charges} block charges, faster regen, +${6 + lv * 3}% passive dodge & heals on block.`;
    },
  },
  kori_siphon: {
    id: 'kori_siphon',
    spiritId: 'kori',
    category: 'Defense',
    name: 'Soul Siphon Brand',
    tag: 'SIPHON',
    color: '#fbbf24',
    maxLevel: 5,
    evolutionName: 'Crimson Harvest',
    evolutionDesc: 'Awakened: 45% Shadow Shard drop rate, up to 8 speed/haste stacks & huge XP pull!',
    describe: (lv) =>
      lv === 0
        ? 'Marked foes have 15% chance on hit to drop Shadow Shards healing 1–2 HP & pulling XP gems.'
        : `Higher drop rate (${15 + lv * 5}%) & stacking move + attack speed buff per shard picked up.`,
  },

  // ======================== 2. SYLVA — JUGGERNAUT (14 SKILLS · 3 PILLARS) ========================
  // --- PILLAR 1: HEAVY AXE CLEAVES (5) ---
  sylva_cleave: {
    id: 'sylva_cleave',
    spiritId: 'sylva',
    category: 'Axes',
    name: 'Titanic Cleave',
    tag: 'MELEE',
    color: '#34d399',
    maxLevel: 5,
    evolutionName: 'Worldsplitter Cleave',
    evolutionDesc: 'Awakened: 260° twin-swing colossal greataxe bowling whole waves & erupting Fault-Lines!',
    describe: (lv) => {
      if (lv === 0) return 'Every 1.6s, swings a huge 160° greataxe. Outer blade edge deals 200% crit, Deep Bleed & heals 1% Max HP.';
      if (lv === 1) return 'Wider arc + adds an immediate backhand second swing & ruptures ground.';
      return `Expands arc toward 240°, doubles Deep Bleed damage & heavier bowling knockback (Lv.${lv + 1}).`;
    },
  },
  sylva_helix: {
    id: 'sylva_helix',
    spiritId: 'sylva',
    category: 'Axes',
    name: 'Counter-Helix Whirlwind',
    tag: 'SPIN',
    color: '#86efac',
    maxLevel: 5,
    evolutionName: 'Berserker Cyclone',
    evolutionDesc: 'Awakened: Huge 360° spins with 80% reactive trigger chance, +35% Armor & strong inward pull!',
    describe: (lv) =>
      lv === 0
        ? 'Spins 360° every 3s. Taking or blocking a hit has 35% chance (no CD) for a free bonus spin.'
        : `Wider spin, ${Math.min(65, 35 + lv * 8)}% reactive trigger, +25% Armor during spin & pulls foes inward.`,
  },
  sylva_guillotine: {
    id: 'sylva_guillotine',
    spiritId: 'sylva',
    category: 'Axes',
    name: "Executioner's Guillotine",
    tag: 'EXECUTE',
    color: '#ef4444',
    maxLevel: 5,
    evolutionName: 'Noxian Execution',
    evolutionDesc: 'Awakened: Chains up to 6 instant-reset executions unleashing massive fear shockwaves!',
    describe: (lv) =>
      lv === 0
        ? 'Every 2.8s, chops the highest-HP melee foe for up to +250% missing-HP bonus damage.'
        : `Kills reset CD instantly (up to ${Math.min(4, lv + 1)} chains) & fear nearby minor foes for 1.5s.`,
  },
  sylva_maelstrom: {
    id: 'sylva_maelstrom',
    spiritId: 'sylva',
    category: 'Axes',
    name: 'Twin-Axe Maelstrom',
    tag: 'SPIRAL',
    color: '#fde68a',
    maxLevel: 5,
    evolutionName: 'Titan Helix Storm',
    evolutionDesc: 'Awakened: Hurls 8 massive spiraling spectral waraxes shredding armor & bleeding waves!',
    describe: (lv) =>
      lv === 0
        ? 'Every 3.5s, hurls 2 spectral waraxes spiraling outward in wide loops & snapping back.'
        : `Launches ${Math.min(6, 2 + lv)} spiraling axes, shreds 20% armor per hit & applies Deep Bleed.`,
  },
  sylva_rend: {
    id: 'sylva_rend',
    spiritId: 'sylva',
    category: 'Axes',
    name: "Bloodthirster's Rend",
    tag: 'FRENZY',
    color: '#fb7185',
    maxLevel: 5,
    evolutionName: 'Crimson Rampage',
    evolutionDesc: 'Awakened: Nonstop X-cleaves & crimson waves converting 45% bleed damage into Stone Barrier!',
    describe: (lv) =>
      lv === 0
        ? 'X-slashes ahead every 1.1s. Below 40% HP: double speed & launches crimson waves.'
        : `Converts 30% of all Deep Bleed damage into an overheal Stone Barrier (up to +25% Max HP) (Lv.${lv + 1}).`,
  },

  // --- PILLAR 2: EARTH SLAMS (5) ---
  sylva_tectonic: {
    id: 'sylva_tectonic',
    spiritId: 'sylva',
    category: 'Earth',
    name: 'Tectonic Slam',
    tag: 'SLAM',
    color: '#6ee7b7',
    maxLevel: 5,
    evolutionName: 'Seismic Cataclysm',
    evolutionDesc: 'Awakened: Screen-wide 3-ring tectonic aftershocks stunning & shattering every Fault-Line!',
    describe: (lv) =>
      lv === 0
        ? 'Every 2.4s, slams the earth stunning foes 0.6s; 1s later erupts in a 160% Aftershock.'
        : `Wider quake, up to ${lv >= 3 ? 3 : 2} concentric aftershock rings & slows survivors 40% for 3s.`,
  },
  sylva_fissure: {
    id: 'sylva_fissure',
    spiritId: 'sylva',
    category: 'Earth',
    name: 'Sunder Fissure',
    tag: 'FISSURE',
    color: '#10b981',
    maxLevel: 5,
    evolutionName: 'Worldbreak Ridge',
    evolutionDesc: 'Awakened: 5 diverging stone spike fissures raising rock walls & bursting shrapnel!',
    describe: (lv) =>
      lv === 0
        ? 'Every 2s, tears a jagged line of erupting stone spikes toward the densest enemy pack.'
        : `${lv >= 2 ? '3 diverging fissures, ' : ''}raises 2.5s jagged rock walls & fissure kills burst into shrapnel.`,
  },
  sylva_leap: {
    id: 'sylva_leap',
    spiritId: 'sylva',
    category: 'Earth',
    name: 'Cataclysmic Leap',
    tag: 'LEAP',
    color: '#fbbf24',
    maxLevel: 5,
    evolutionName: 'Meteor Juggernaut',
    evolutionDesc: 'Awakened: 2.0s CD unstoppable leaps leaving colossal molten craters pulsing fire & earth!',
    describe: (lv) =>
      lv === 0
        ? 'Every 5s, leaps invulnerably (0.6s) onto the biggest enemy clump, leaving a molten crater.'
        : `Faster CD (down to 2.5s), wider crater pulsing damage every 0.5s & pulls foes inward on impact.`,
  },
  sylva_stride: {
    id: 'sylva_stride',
    spiritId: 'sylva',
    category: 'Earth',
    name: 'Seismic Stride',
    tag: 'TREMOR',
    color: '#a7f3d0',
    maxLevel: 5,
    evolutionName: 'Earthshaker March',
    evolutionDesc: 'Awakened: Every 20px moved erupts tremors & volleys of jagged boulders!',
    describe: (lv) =>
      lv === 0
        ? 'Walking triggers localized ground stomps every 60px moved, knocking back swarmers.'
        : `Triggers every ${Math.max(25, 60 - lv * 9)}px moved, scales with Speed + Max HP & fires rock shards.`,
  },
  sylva_upheaval: {
    id: 'sylva_upheaval',
    spiritId: 'sylva',
    category: 'Earth',
    name: 'Volcanic Upheaval',
    tag: 'ERUPT',
    color: '#f97316',
    maxLevel: 5,
    evolutionName: 'Magma Apocalypse',
    evolutionDesc: 'Awakened: Fractures beneath 18 enemies simultaneously with chaining magma geysers!',
    describe: (lv) =>
      lv === 0
        ? 'Every 1.5s, magma pillars erupt beneath 4 random foes after 0.5s warning, applying Burn.'
        : `Targets ${Math.min(14, 4 + lv * 2)} foes, +60% blast size & chains to adjacent foes on kill.`,
  },

  // --- PILLAR 3: HIGH-HP JUGGERNAUT & RETALIATION (4) ---
  sylva_haymaker: {
    id: 'sylva_haymaker',
    spiritId: 'sylva',
    category: 'Juggernaut',
    name: 'Haymaker Grit',
    tag: 'GRIT',
    color: '#f59e0b',
    maxLevel: 5,
    evolutionName: 'Showstopper Punch',
    evolutionDesc: 'Awakened: +350 Max HP, 120% Grit cap & colossal True-Damage punches healing 25%!',
    describe: (lv) =>
      lv === 0
        ? '+100 Max HP. Stores damage taken as Grit, firing a True-Damage cone punch & Stone Shield.'
        : `+${100 + lv * 45} Max HP, Grit cap up to 100% Max HP, wider punch & heals 15% of damage dealt.`,
  },
  sylva_bulwark: {
    id: 'sylva_bulwark',
    spiritId: 'sylva',
    category: 'Juggernaut',
    name: 'Bulwark of Thorns',
    tag: 'THORNS',
    color: '#94a3b8',
    maxLevel: 5,
    evolutionName: 'Obsidian Fortress',
    evolutionDesc: 'Awakened: Massive Armor + flat block; every hit erupts screen-wide razor obsidian shards!',
    describe: (lv) =>
      lv === 0
        ? 'Boosts Max HP & Armor. Taking a hit erupts obsidian spikes for (4×Armor + 8% Max HP) dmg.'
        : `Higher Armor, flat damage reduction & fires razor stone shards across the screen on hit (Lv.${lv + 1}).`,
  },
  sylva_juggernaut: {
    id: 'sylva_juggernaut',
    spiritId: 'sylva',
    category: 'Juggernaut',
    name: 'Unstoppable Juggernaut',
    tag: 'RAMPAGE',
    color: '#eab308',
    maxLevel: 5,
    evolutionName: 'Mountain Crusher',
    evolutionDesc: 'Awakened: 5.5s giant +60% speed bulldozer rampage ending in twin Tectonic Slams!',
    describe: (lv) =>
      lv === 0
        ? 'Every 7s, grow 25% larger for 3s: immune to slows & trample foes for 15% Max HP damage.'
        : `Up to 4.5s duration, +50% speed during charge & ends with an automatic Tectonic Slam (Lv.${lv + 1}).`,
  },
  sylva_bellow: {
    id: 'sylva_bellow',
    spiritId: 'sylva',
    category: 'Juggernaut',
    name: "Warlord's Bellow",
    tag: 'TAUNT',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Sovereign Roar',
    evolutionDesc: 'Awakened: Pulls whole waves into sweet-spot range, weakens 45% & triggers double Cleave!',
    describe: (lv) =>
      lv === 0
        ? 'Every 4.5s, pulls all foes 25% closer, weakens their dmg 30% & boosts Armor +50% for 2.5s.'
        : `Instantly triggers your strongest Axe Cleave right as enemies are pulled into sweet-spot range!`,
  },

  // ======================== 3. NOCTIS — ARCANE ARTIFICER (14 SKILLS · 4 PILLARS) ========================
  // --- PILLAR 1: BALLISTAS & TURRET SYSTEMS (5) ---
  noctis_ballista: {
    id: 'noctis_ballista',
    spiritId: 'noctis',
    category: 'Turrets',
    name: 'Obsidian Ballista',
    tag: 'SNIPER',
    color: '#fde047',
    maxLevel: 5,
    evolutionName: 'Obsidian Siege Battery',
    evolutionDesc: 'Awakened: Up to 6 Ballistas firing infinite-pierce 3-bolt explosive fans that shatter bosses!',
    describe: (lv) => {
      if (lv === 0) return 'Every 3.2s, deploys a shadow-wood Ballista (10s, max 3) sniping the highest-HP foe with piercing bolts.';
      if (lv === 2) return 'Fires a 3-bolt fan volley per shot, higher cap (4 max) & heavier knockback.';
      return `Up to ${Math.min(5, 3 + Math.ceil(lv / 2))} Ballistas, infinite pierce & explosive blasts on elites/bosses (Lv.${lv + 1}).`;
    },
  },
  noctis_gatling: {
    id: 'noctis_gatling',
    spiritId: 'noctis',
    category: 'Turrets',
    name: 'Clockwork Gatling',
    tag: 'RAPID',
    color: '#fbbf24',
    maxLevel: 5,
    evolutionName: 'Hyperion Vulcan',
    evolutionDesc: 'Awakened: 5 Gatling Turrets firing 11 shots/sec with ricochets & devastating rail-rounds!',
    describe: (lv) =>
      lv === 0
        ? 'Every 2.8s, drops a repeater turret (8s, max 4) firing 5 bolts/sec; every 12th shot is an armor-piercing rail-round.'
        : `Faster fire rate (${Math.min(9, 5 + lv)} shots/sec), ricochet every 4th bullet & knockback stalling.`,
  },
  noctis_tesla: {
    id: 'noctis_tesla',
    spiritId: 'noctis',
    category: 'Turrets',
    name: 'Arcane Tesla Pylon',
    tag: 'FENCE',
    color: '#a78bfa',
    maxLevel: 5,
    evolutionName: 'Shadow-Arc Citadel',
    evolutionDesc: 'Awakened: Up to 7 Tesla Pylons forming lethal polygon laser fences with 6-target stun chains!',
    describe: (lv) =>
      lv === 0
        ? 'Every 3.5s, plants an obelisk (10s, max 4) zapping 3 foes. Nearby pylons (<320px) link into a continuous laser fence!'
        : `Up to ${Math.min(6, 4 + Math.ceil(lv / 2))} pylons, double lightning bounces & adds 0.3s micro-stun.`,
  },
  noctis_brazier: {
    id: 'noctis_brazier',
    spiritId: 'noctis',
    category: 'Turrets',
    name: 'Hellfire Brazier',
    tag: 'FLAME',
    color: '#34d399',
    maxLevel: 5,
    evolutionName: 'Emerald Crematorium',
    evolutionDesc: 'Awakened: 4 dual-jet 180° sweeping Hellfire furnaces detonating every burning enemy on death!',
    describe: (lv) =>
      lv === 0
        ? 'Every 4.0s, deploys a rotating furnace (9s, max 3) sweeping a 90° cone of dark-emerald fire applying stacking Burn.'
        : lv >= 2
          ? 'Dual opposite flame cones (180°), +50% reach & burning enemies explode on death!'
          : 'Wider flame reach, stronger stacking Burn & faster furnace rotation.',
  },
  noctis_gravity: {
    id: 'noctis_gravity',
    spiritId: 'noctis',
    category: 'Turrets',
    name: 'Gravity-Well Sentinel',
    tag: 'GRAVITY',
    color: '#818cf8',
    maxLevel: 5,
    evolutionName: 'Singularity Core',
    evolutionDesc: 'Awakened: 3 Gravity Sentinels crushing waves, stripping armor & shattering in giant frost novas!',
    describe: (lv) =>
      lv === 0
        ? 'Every 4.5s, deploys a hovering runic sphere (8s, max 2) pulsing a 45% slow & pulling hordes into mortar range.'
        : 'Stronger gravity pull, strips 25% enemy armor & detonates in a freezing nova on expiry!',
  },

  // --- PILLAR 2: GOLEM CONSTRUCTS (3) ---
  noctis_golem: {
    id: 'noctis_golem',
    spiritId: 'noctis',
    category: 'Golems',
    name: 'Obsidian Juggernaut',
    tag: 'TANK',
    color: '#6366f1',
    maxLevel: 5,
    evolutionName: 'Obsidian Colossus',
    evolutionDesc: 'Awakened: 4 towering Juggernaut Golems inheriting 200% Max HP, heavy Thorns & seismic stomps!',
    describe: (lv) =>
      lv === 0
        ? 'Summons a permanent stone-shadow Golem that charges packs, cleaves every 1.5s & taunts nearby foes.'
        : `Up to ${Math.min(3, 1 + Math.ceil(lv / 2))} Golems with 150% Max HP, Thorns reflection & seismic stomp every 3rd hit!`,
  },
  noctis_mites: {
    id: 'noctis_mites',
    spiritId: 'noctis',
    category: 'Golems',
    name: 'Volatile Ember-Mites',
    tag: 'SWARM',
    color: '#f97316',
    maxLevel: 5,
    evolutionName: 'Clockwork Hellswarm',
    evolutionDesc: 'Awakened: Hatches 7 blazing turbo Ember-Mites leaving huge napalm tar pools!',
    describe: (lv) =>
      lv === 0
        ? 'Every 1.4s, hatches 2 fast clockwork spider-golems that sprint at foes & self-detonate in AoE fire blasts.'
        : `Hatches ${Math.min(5, 2 + lv)} faster mites, leaves burning tar puddles & hunts burning/debuffed targets!`,
  },
  noctis_crystal: {
    id: 'noctis_crystal',
    spiritId: 'noctis',
    category: 'Golems',
    name: 'Soul-Crystal Golem',
    tag: 'HARVEST',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Astral Reliquary',
    evolutionDesc: 'Awakened: 3 Soul-Crystal Golems healing +4.5 HP/sec, firing homing storms & permanent haste!',
    describe: (lv) =>
      lv === 0
        ? 'Orbiting crystal helper fires 3 homing shards every 1s & flies out to vacuum XP gems straight to you.'
        : `Up to ${lv >= 2 ? 2 : 1} Crystal Golems, +1.5 HP/sec healing aura & +10% attack speed every 10 XP gems!`,
  },

  // --- PILLAR 3: MORTARS & HEAVY ARTILLERY (3) ---
  noctis_mortar: {
    id: 'noctis_mortar',
    spiritId: 'noctis',
    category: 'Artillery',
    name: 'Abyssal Siege Mortar',
    tag: 'MORTAR',
    color: '#f59e0b',
    maxLevel: 5,
    evolutionName: 'Cataclysm Battery',
    evolutionDesc: 'Awakened: 4 Abyssal Mortars firing 3-shell salvos dealing 2.5× damage to Gravity-slowed foes!',
    describe: (lv) =>
      lv === 0
        ? 'Every 4.2s, deploys a mortar (10s, max 3) shelling the largest enemy clump after 0.6s warning, leaving scorched earth.'
        : lv >= 2
          ? 'Fires 3 staggered shells per volley, +45% blast radius & 2× damage vs Gravity-slowed foes!'
          : 'Larger mortar blast radius, stronger scorched earth & 2× damage vs Gravity-slowed foes!',
  },
  noctis_mines: {
    id: 'noctis_mines',
    spiritId: 'noctis',
    category: 'Artillery',
    name: 'Proximity Mine-Layer',
    tag: 'MINES',
    color: '#fb7185',
    maxLevel: 5,
    evolutionName: 'Cluster-Mine Web',
    evolutionDesc: 'Awakened: Lobs 6 homing shadow-mines shredding armor & triggering cascading chain-detonations!',
    describe: (lv) =>
      lv === 0
        ? 'Following launcher lobs 4 armed shadow-mines every 2.5s that spring & burst into shrapnel when stepped on.'
        : 'Mines hop toward foes within 120px, shred armor & chain-detonate adjacent mines for amplified blasts!',
  },
  noctis_starfall: {
    id: 'noctis_starfall',
    spiritId: 'noctis',
    category: 'Artillery',
    name: 'Starfall Target-Painter',
    tag: 'ORBITAL',
    color: '#e879f9',
    maxLevel: 5,
    evolutionName: 'Eclipse Ion Cannon',
    evolutionDesc: 'Awakened: Calls down 4 tracking dark orbital rail-beams scorching massive radiation fields!',
    describe: (lv) =>
      lv === 0
        ? 'Every 3.5s, paints a beacon under the highest-HP foe; after 0.9s a colossal orbital beam obliterates the zone.'
        : lv >= 2
          ? 'Calls down 3 sequential tracking orbital beams leaving a lingering radiation DoT zone!'
          : 'Faster target painting, huge orbital splash damage & lingering radiation zone!',
  },

  // --- PILLAR 4: ARCHITECT & OVERCLOCK SUPPORT (3) ---
  noctis_recall: {
    id: 'noctis_recall',
    spiritId: 'noctis',
    category: 'Architect',
    name: 'Tactical Recall',
    tag: 'RECALL',
    color: '#c4b5fd',
    maxLevel: 5,
    evolutionName: 'Fortress Snap',
    evolutionDesc: 'Awakened: Every 2.8s teleports all turrets into formation, +90% speed, full Golem heal & shockwaves!',
    describe: (lv) =>
      lv === 0
        ? 'Every 6s, teleports all Ballistas, Turrets & Mortars into tight formation around you with +60% speed for 3s.'
        : `Faster cooldown (${Math.max(3.5, 6 - lv * 0.6).toFixed(1)}s), full Golem heal & knockback shockwave on each recalled turret!`,
  },
  noctis_conduit: {
    id: 'noctis_conduit',
    spiritId: 'noctis',
    category: 'Architect',
    name: 'Arcane Conduit',
    tag: 'TETHER',
    color: '#a855f7',
    maxLevel: 5,
    evolutionName: 'Sovereign Grid',
    evolutionDesc: 'Awakened: 750px violet tripwire network across turrets & Golems siphoning 22% overshield & +35% crit!',
    describe: (lv) =>
      lv === 0
        ? 'Links you to turrets (<400px) with violet tethers frying crossing foes & siphoning 15% construct dmg as overshield.'
        : `Extends range to 600px, links Golems into moving tripwires & grants constructs +20% crit chance!`,
  },
  noctis_salvage: {
    id: 'noctis_salvage',
    spiritId: 'noctis',
    category: 'Architect',
    name: 'Scrap Salvage',
    tag: 'GEARS',
    color: '#fde68a',
    maxLevel: 5,
    evolutionName: 'Perpetual Foundry',
    evolutionDesc: 'Awakened: Triple Shadow Gear drops scaling infinite construct DPS & triggering Orbital Starfalls!',
    describe: (lv) =>
      lv === 0
        ? 'Expired/replaced turrets & fallen Golems drop Shadow Gears granting permanent +0.5% construct dmg & -0.5s CDs.'
        : 'Double gear drops, wide magnet pull & every 10th gear triggers a free Orbital Starfall strike!',
  },

  // ======================== 4. AURELIA — CELESTIAL ARCHMAGE (9) ========================
  aurelia_embers: {
    id: 'aurelia_embers',
    spiritId: 'aurelia',
    name: 'Pyroblast Orb',
    tag: 'FIREBALL',
    color: '#fb7185',
    maxLevel: 5,
    evolutionName: 'Cataclysm Pyroblast',
    evolutionDesc: 'Awakened: Launches giant molten magma fireballs erupting in massive fiery explosions!',
    describe: (lv) =>
      lv === 0
        ? 'Hurls blazing magma fireballs that detonate on impact in fiery explosive rings!'
        : `Bigger Pyroblast explosions with extra fireballs & Solar Burn (Lv.${lv + 1}).`,
  },
  aurelia_pillars: {
    id: 'aurelia_pillars',
    spiritId: 'aurelia',
    name: 'Cataclysm Meteor',
    tag: 'METEOR',
    color: '#fbbf24',
    maxLevel: 5,
    evolutionName: 'Armageddon',
    evolutionDesc: 'Awakened: Drops triple blazing Arcane Meteors leaving scorching craters across waves!',
    describe: (lv) =>
      lv === 0
        ? 'Draws a glowing rune circle & drops a blazing Arcane Meteor leaving a molten crater!'
        : `More frequent, wider Cataclysm Meteors with intense crater burn (Lv.${lv + 1}).`,
  },
  aurelia_beam: {
    id: 'aurelia_beam',
    spiritId: 'aurelia',
    name: 'Disintegration Ray',
    tag: 'BEAM',
    color: '#fef08a',
    maxLevel: 5,
    evolutionName: 'Solar Prism Cannon',
    evolutionDesc: 'Awakened: Fires twin blinding golden arcane beams melting straight through dense waves!',
    describe: (lv) =>
      lv === 0
        ? 'Channels a piercing golden-crimson arcane ray vaporizing every enemy along its line!'
        : `Wider, deadlier Disintegration Rays with faster arcane recharge (Lv.${lv + 1}).`,
  },
  aurelia_sigil: {
    id: 'aurelia_sigil',
    spiritId: 'aurelia',
    name: 'Detonation Runes',
    tag: 'TRAP',
    color: '#f97316',
    maxLevel: 5,
    evolutionName: 'Runic Chain-Blast',
    evolutionDesc: 'Awakened: Scribes blazing arcane floor seals that arm & explode in colossal fire pillars!',
    describe: (lv) =>
      lv === 0
        ? 'Scribes glowing explosive arcane trap sigils on the ground that detonate approaching foes!'
        : `More active Detonation Runes with bigger fiery blast rings (Lv.${lv + 1}).`,
  },
  aurelia_corona: {
    id: 'aurelia_corona',
    spiritId: 'aurelia',
    name: 'Arcane Nova',
    tag: 'NOVA',
    color: '#fb923c',
    maxLevel: 5,
    evolutionName: 'Dyson Crown',
    evolutionDesc: 'Awakened: Molten-gold arcane spell rings continuously ignite & vaporize nearby packs!',
    describe: (lv) =>
      lv === 0
        ? 'Radiates rhythmic golden arcane spell rings around Aurelia igniting nearby shadows.'
        : `Wider Arcane Nova rings with heavier Solar Burn damage (Lv.${lv + 1}).`,
  },
  aurelia_wings: {
    id: 'aurelia_wings',
    spiritId: 'aurelia',
    name: 'Inferno Cyclone',
    tag: 'TORNADO',
    color: '#f59e0b',
    maxLevel: 5,
    evolutionName: 'Solar Tempest',
    evolutionDesc: 'Awakened: Summons twin roaming blazing fire-whirlwinds carving through the arena!',
    describe: (lv) =>
      lv === 0
        ? 'Conjures a roaming blazing fire-tornado that hunts flocks & ignites everything inside.'
        : `Larger, faster Inferno Cyclones with scorching vortex ticks (Lv.${lv + 1}).`,
  },
  aurelia_flare: {
    id: 'aurelia_flare',
    spiritId: 'aurelia',
    name: 'Solar Chakram',
    tag: 'BOOMERANG',
    color: '#fde047',
    maxLevel: 5,
    evolutionName: 'Double Corona',
    evolutionDesc: 'Awakened: Fires twin colossal blazing solar rings boomeranging back scorching waves twice!',
    describe: (lv) =>
      lv === 0
        ? 'Hurls a blazing golden eclipse ring outward that whips back scorching foes twice.'
        : `Wider Solar Chakrams with heavier burn on both passes (Lv.${lv + 1}).`,
  },
  aurelia_feathers: {
    id: 'aurelia_feathers',
    spiritId: 'aurelia',
    name: 'Arcane Barrage',
    tag: 'RAIN',
    color: '#fda4af',
    maxLevel: 5,
    evolutionName: 'Skyfire Apocalypse',
    evolutionDesc: 'Awakened: Saturates enemy pockets around Aurelia in nonstop explosive arcane missiles!',
    describe: (lv) =>
      lv === 0
        ? 'Rains rapid explosive solar-arcane bursts onto surrounding enemy clusters.'
        : `Faster Arcane Barrages with extra fiery blasts (Lv.${lv + 1}).`,
  },
  aurelia_eclipse: {
    id: 'aurelia_eclipse',
    spiritId: 'aurelia',
    name: 'Supernova Ritual',
    tag: 'LOOP',
    color: '#fef08a',
    maxLevel: 5,
    evolutionName: 'Supernova Dawn',
    evolutionDesc: 'Awakened: Closed loops ignite in giant Arcane Seals calling down 4 Cataclysm Meteors!',
    describe: (lv) =>
      lv === 0
        ? 'Turns Loop-Snaps into blazing Arcane Seals dropping bonus Cataclysm Meteors.'
        : `Longer Corona Silk, extra Meteors & massive supernova blast (Lv.${lv + 1}).`,
  },

  // ======================== 5. MIZU — CRYOMANCER (9) ========================
  mizu_lance: {
    id: 'mizu_lance',
    spiritId: 'mizu',
    name: 'Glacial Lance',
    tag: 'FROST',
    color: '#67e8f9',
    maxLevel: 5,
    evolutionName: 'Absolute Zero Spear',
    evolutionDesc: 'Awakened: Fires triple piercing hexagonal ice spears that shatter into frost bursts on hit!',
    describe: (lv) =>
      lv === 0
        ? 'Fires crisp crystalline ice spears that pierce, Chill & erupt in hexagonal frost shatters!'
        : `+1 Glacial Lance with higher pierce & frost shatter burst (Lv.${lv + 1}).`,
  },
  mizu_blizzard: {
    id: 'mizu_blizzard',
    spiritId: 'mizu',
    name: 'Blizzard Tempest',
    tag: 'STORM',
    color: '#bae6fd',
    maxLevel: 5,
    evolutionName: 'Permafrost Vortex',
    evolutionDesc: 'Awakened: Conjures roaming icy blizzards freezing waves solid & shattering crystals!',
    describe: (lv) =>
      lv === 0
        ? 'Summons a roaming icy blizzard zone that rains frost shards & deeply Chills flocks!'
        : `Larger, longer-lasting Blizzards with heavy frost tick damage (Lv.${lv + 1}).`,
  },
  mizu_tidal: {
    id: 'mizu_tidal',
    spiritId: 'mizu',
    name: 'Frost-Tide Wave',
    tag: 'WAVE',
    color: '#2dd4bf',
    maxLevel: 5,
    evolutionName: 'Abyssal Tsunami',
    evolutionDesc: 'Awakened: Relentless twin frost-water tsunamis knock back swarms & Chill (+40% dmg)!',
    describe: (lv) =>
      lv === 0
        ? 'Emits sweeping turquoise frost-water waves that push back swarms & apply Chill.'
        : `Larger, faster Frost-Tide Waves with heavier impact (Lv.${lv + 1}).`,
  },
  mizu_lotus: {
    id: 'mizu_lotus',
    spiritId: 'mizu',
    name: 'Frost-Lotus Mine',
    tag: 'TRAP',
    color: '#f9a8d4',
    maxLevel: 5,
    evolutionName: 'Glacial Reef',
    evolutionDesc: 'Awakened: Trails rapid clusters of crystalline ice-lotuses that shatter & heal Mizu!',
    describe: (lv) =>
      lv === 0
        ? 'Plants shimmering frost-lotus mines that erupt in hexagonal ice-shatter rings!'
        : `Faster Frost-Lotus blooms with bigger shatter blast radius (Lv.${lv + 1}).`,
  },
  mizu_dragon: {
    id: 'mizu_dragon',
    spiritId: 'mizu',
    name: 'Celestial Sky Dragon',
    tag: 'SUMMON',
    color: '#fbbf24',
    maxLevel: 5,
    evolutionName: 'Twin Ice Dragons',
    evolutionDesc: 'Awakened: Two luminous golden Sky Dragons hunt across the battlefield tearing through waves!',
    describe: (lv) =>
      lv === 0
        ? 'Summons an independent orientally sculpted Sky Dragon swimming swiftly through flocks.'
        : `Faster, fiercer Sky Dragon with heavier glacial bite damage (Lv.${lv + 1}).`,
  },
  mizu_geyser: {
    id: 'mizu_geyser',
    spiritId: 'mizu',
    name: 'Glacial Geyser',
    tag: 'ERUPT',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Abyssal Trench',
    evolutionDesc: 'Awakened: Erupts triple towering frost-water columns freezing & shattering packs!',
    describe: (lv) =>
      lv === 0
        ? 'Summons erupting aqua-ice geysers beneath enemy clusters that blast & Chill foes.'
        : `More frequent, wider Glacial Geysers with frost shatters (Lv.${lv + 1}).`,
  },
  mizu_pearls: {
    id: 'mizu_pearls',
    spiritId: 'mizu',
    name: 'Ricochet Hailstone',
    tag: 'BOUNCE',
    color: '#fde68a',
    maxLevel: 5,
    evolutionName: 'Tidebreaker Pinball',
    evolutionDesc: 'Awakened: Giant glacial pearls ricochet up to 9 times shattering ice on every bounce!',
    describe: (lv) =>
      lv === 0
        ? 'Launches glacial hailstone pearls that pinball-ricochet between enemies with ice splashes!'
        : `+1 ricochet bounce & faster hailstone volleys (Lv.${lv + 1}).`,
  },
  mizu_monsoon: {
    id: 'mizu_monsoon',
    spiritId: 'mizu',
    name: 'Icicle Deluge',
    tag: 'VOLLEY',
    color: '#99f6e4',
    maxLevel: 5,
    evolutionName: 'Celestial Deluge',
    evolutionDesc: 'Awakened: Relentless 360° bursts of razor frost needles keep entire screens Chilled!',
    describe: (lv) =>
      lv === 0
        ? 'Fires rapid radial salvos of silver frost-needles piercing & Chilling everything around.'
        : `+2 Icicle Needles per burst with faster deluge cadence (Lv.${lv + 1}).`,
  },
  mizu_whirlpool: {
    id: 'mizu_whirlpool',
    spiritId: 'mizu',
    name: 'Maelstrom Freeze',
    tag: 'LOOP',
    color: '#5eead4',
    maxLevel: 5,
    evolutionName: 'Oceanic Singularity',
    evolutionDesc: 'Awakened: Loop-Snaps spawn 4s freezing Maelstroms dragging & shattering entire flocks!',
    describe: (lv) =>
      lv === 0
        ? 'Amplifies Mizu’s Whirlpool Loop-Snap with stronger pull, Chill & healing mist.'
        : `Longer-lasting, deadlier freezing Whirlpools on every Loop-Snap (Lv.${lv + 1}).`,
  },

  // ======================== 6. VOLT — STORM ARTIFICER (9) ========================
  volt_chain: {
    id: 'volt_chain',
    spiritId: 'volt',
    name: 'Chain Lightning',
    tag: 'SHOCK',
    color: '#22d3ee',
    maxLevel: 5,
    evolutionName: 'Tempest Matrix',
    evolutionDesc: 'Awakened: Blinding high-voltage arcs leap across 10 foes triggering nonstop EMP Overload!',
    describe: (lv) =>
      lv === 0
        ? 'Fires crackling forked lightning across nearby shadows applying Static Charge stacks.'
        : `+1 chain bounce (${lv + 4} targets) with faster high-voltage recharge.`,
  },
  volt_pylons: {
    id: 'volt_pylons',
    spiritId: 'volt',
    name: 'Tesla Fence Grid',
    tag: 'FENCE',
    color: '#a78bfa',
    maxLevel: 5,
    evolutionName: 'Plasma Web',
    evolutionDesc: 'Awakened: Deploys energized Tesla Towers linked by scorching electric laser fences!',
    describe: (lv) =>
      lv === 0
        ? 'Plants floating Tesla Pylons linked together by live electric fences slicing crossing foes!'
        : `More simultaneous Tesla Pylons with longer fence reach & damage (Lv.${lv + 1}).`,
  },
  volt_railgun: {
    id: 'volt_railgun',
    spiritId: 'volt',
    name: 'Lock-On Railgun',
    tag: 'BEAM',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Hyperion Twin-Rail',
    evolutionDesc: 'Awakened: Fires colossal twin parallel Ion Railbeams with barrel shock-rings!',
    describe: (lv) =>
      lv === 0
        ? 'Fires a thick screen-piercing Ion Railgun plasma beam with concentric barrel shock-rings!'
        : `Wider, deadlier Ion Railbeams with faster capacitor recharge (Lv.${lv + 1}).`,
  },
  volt_prism: {
    id: 'volt_prism',
    spiritId: 'volt',
    name: 'Laser Prism Turret',
    tag: 'TURRET',
    color: '#67e8f9',
    maxLevel: 5,
    evolutionName: 'Hyper-Prism Array',
    evolutionDesc: 'Awakened: Deploys spinning 4-beam crystal laser turrets slicing 360° across the arena!',
    describe: (lv) =>
      lv === 0
        ? 'Deploys a spinning crystal turret that sweeps twin 360° cyan laser beams through packs!'
        : `More Laser Prisms with longer beam reach & faster rotation (Lv.${lv + 1}).`,
  },
  volt_mines: {
    id: 'volt_mines',
    spiritId: 'volt',
    name: 'Arc Capacitors',
    tag: 'MINE',
    color: '#e879f9',
    maxLevel: 5,
    evolutionName: 'Voltaic Minefield',
    evolutionDesc: 'Awakened: Drops blinking hex-capacitors exploding in 6-way EMP lightning spokes!',
    describe: (lv) =>
      lv === 0
        ? 'Drops blinking hexagonal voltaic proximity mines that detonate in radial EMP lightning!'
        : `More active Arc Capacitors with heavier EMP blast radius (Lv.${lv + 1}).`,
  },
  volt_plasma: {
    id: 'volt_plasma',
    spiritId: 'volt',
    name: 'Supercell Orb',
    tag: 'ORB',
    color: '#7dd3fc',
    maxLevel: 5,
    evolutionName: 'Ion Singularity',
    evolutionDesc: 'Awakened: Fires giant slow-drifting Storm Spheres radiating continuous chain-lightning!',
    describe: (lv) =>
      lv === 0
        ? 'Launches slow drifting Plasma Spheres that continuously zap every shadow in radius.'
        : `Larger Supercell Orbs firing faster radial arcs (Lv.${lv + 1}).`,
  },
  volt_nova: {
    id: 'volt_nova',
    spiritId: 'volt',
    name: 'EMP Hex-Pulse',
    tag: 'EMP',
    color: '#c084fc',
    maxLevel: 5,
    evolutionName: 'Singularity Coil',
    evolutionDesc: 'Awakened: Massive electromagnetic pulses yank waves inward & fry them in EMP grids!',
    describe: (lv) =>
      lv === 0
        ? 'Pulls shadows inward and erupts a sharp hexagonal cyan EMP shock-grid!'
        : `Wider pull radius, stronger EMP grid blast & faster cadence (Lv.${lv + 1}).`,
  },
  volt_drones: {
    id: 'volt_drones',
    spiritId: 'volt',
    name: 'Combat Drones',
    tag: 'DRONE',
    color: '#22d3ee',
    maxLevel: 5,
    evolutionName: 'Overclocked Swarm',
    evolutionDesc: 'Awakened: 4 hyperactive abyssal plasma drones orbit Volt zapping nearby foes nonstop!',
    describe: (lv) =>
      lv === 0
        ? 'Deploys orbiting abyssal Combat Drones that automatically zap passing enemies!'
        : `Extra Combat Drones with faster zap rate & lightning reach (Lv.${lv + 1}).`,
  },
  volt_cage: {
    id: 'volt_cage',
    spiritId: 'volt',
    name: 'Ion Cataclysm',
    tag: 'LOOP',
    color: '#e879f9',
    maxLevel: 5,
    evolutionName: 'Storm Sovereign',
    evolutionDesc: 'Awakened: Loop-Snaps electrify Thunder Cages calling down relentless Sky-Bolts!',
    describe: (lv) =>
      lv === 0
        ? 'Charges Volt’s ribbon & Thunder Cage loops with falling Sky-Bolts & EMP surges.'
        : `Longer Thunder Cages, stronger ribbon arcs & extra Sky-Bolts (Lv.${lv + 1}).`,
  },

  // ======================== UNIVERSAL BUILD KEYSTONES (6) ========================
  swiftHarmony: {
    id: 'swiftHarmony',
    name: 'Windrunner',
    tag: 'KEYSTONE',
    color: '#86efac',
    maxLevel: 5,
    describe: () => 'Heal +35 HP immediately, +10% glide speed & +24% XP/Essence magnet pull.',
  },
  silkOverdrive: {
    id: 'silkOverdrive',
    name: 'Loom Mastery',
    tag: 'KEYSTONE',
    color: '#fde68a',
    maxLevel: 5,
    describe: () => '+18% ribbon length, +25% Loop-Snap damage & +25% faster Ultimate charge.',
  },
  arcaneHaste: {
    id: 'arcaneHaste',
    name: 'Chrono Rhythm',
    tag: 'BUILD • CDR',
    color: '#38bdf8',
    maxLevel: 5,
    describe: (lv) =>
      `All active spells cast ${(lv + 1) * 11}% faster — enables machine-gun spell & turret builds!`,
  },
  titanReach: {
    id: 'titanReach',
    name: 'Colossal Scope',
    tag: 'BUILD • AOE',
    color: '#fbbf24',
    maxLevel: 5,
    describe: (lv) =>
      `+${(lv + 1) * 16}% AoE radius on melee cleaves, meteors, craters, shatters & explosions!`,
  },
  echoCast: {
    id: 'echoCast',
    name: 'Twin Echo',
    tag: 'BUILD • ECHO',
    color: '#e879f9',
    maxLevel: 5,
    describe: (lv) =>
      `${(lv + 1) * 18}% chance for spells & strikes to trigger a golden bonus Echo cast!`,
  },
  reaperCrit: {
    id: 'reaperCrit',
    name: 'Executioner’s Edge',
    tag: 'BUILD • CRIT',
    color: '#fb7185',
    maxLevel: 5,
    describe: (lv) =>
      `+${(lv + 1) * 12}% Crit Chance & +${(lv + 1) * 30}% Crit Damage across all abilities & summons!`,
  },
};

export function getSkillsForSpirit(spiritId: SpiritId): SkillDefinition[] {
  return Object.values(SKILL_REGISTRY).filter(
    (sk) => !sk.spiritId || sk.spiritId === spiritId,
  );
}
