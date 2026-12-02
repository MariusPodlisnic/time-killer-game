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

  // ======================== 4. AURELIA — PYROMANCER / SOLAR ARCHMAGE (13 SKILLS · 3 PILLARS) ========================
  // --- PILLAR 1: EXPLOSIVE FIREBALLS (5) ---
  aurelia_pyroblast: {
    id: 'aurelia_pyroblast',
    spiritId: 'aurelia',
    category: 'Fireballs',
    name: 'Pyroblast',
    tag: 'FIREBALL',
    color: '#fb7185',
    maxLevel: 5,
    evolutionName: 'Supernova Pyroblast',
    evolutionDesc: 'Awakened: Unleashes 5 white-hot Pyroblasts with huge Molten craters & chained crit blasts!',
    describe: (lv) =>
      lv === 0
        ? 'Every 1.5s, hurls a white-hot fireball (140px blast) knocking small mobs back & applying 2 Burn stacks.'
        : `Fires ${Math.min(4, 1 + lv)} sequential Pyroblasts, +60% radius, Molten Ground crater & crit double-blasts!`,
  },
  aurelia_magma: {
    id: 'aurelia_magma',
    spiritId: 'aurelia',
    category: 'Fireballs',
    name: 'Rolling Magma Orb',
    tag: 'BOUNCE',
    color: '#f97316',
    maxLevel: 5,
    evolutionName: 'Volcanic Pinball',
    evolutionDesc: 'Awakened: Bounces 8 times growing colossal with every hop & splitting into 5 magma fireballs!',
    describe: (lv) =>
      lv === 0
        ? 'Every 2.2s, lobs a magma orb bouncing 3 times—exploding 25% larger on every single bounce!'
        : `Bounces ${Math.min(7, 3 + lv)} times, pulls foes toward each bounce & splits into 3 mini-fireballs on final hop!`,
  },
  aurelia_living_bomb: {
    id: 'aurelia_living_bomb',
    spiritId: 'aurelia',
    category: 'Fireballs',
    name: 'Living Bomb',
    tag: 'CURSE',
    color: '#e4503f',
    maxLevel: 5,
    evolutionName: 'Chain Inferno',
    evolutionDesc: 'Awakened: Infects 16 foes simultaneously dealing +12% Max HP detonation blasts spreading forever!',
    describe: (lv) =>
      lv === 0
        ? 'Every 1.8s, ignites 2 foes for 2.5s; on expiry or death they detonate, spreading Living Bomb to 3 adjacent foes.'
        : `Infects up to ${Math.min(12, 4 + lv * 2)} hosts, spreads infinitely & deals +8% host Max HP blast damage!`,
  },
  aurelia_breath: {
    id: 'aurelia_breath',
    spiritId: 'aurelia',
    category: 'Fireballs',
    name: "Dragon's Breath",
    tag: 'CONE',
    color: '#fb923c',
    maxLevel: 5,
    evolutionName: 'Solar Drake Roar',
    evolutionDesc: 'Awakened: 220° roaring concussive blast wiping enemy bullets & instant-Combusting all burning foes!',
    describe: (lv) =>
      lv === 0
        ? 'Every 2.4s, exhales a 90° roaring flame cone knocking foes back & stunning them for 0.6s.'
        : `Expands toward 180°, vaporizes enemy projectiles & instantly triggers Combustion on burning targets!`,
  },
  aurelia_wisps: {
    id: 'aurelia_wisps',
    spiritId: 'aurelia',
    category: 'Fireballs',
    name: 'Volatile Fire-Wisps',
    tag: 'WISPS',
    color: '#fde047',
    maxLevel: 5,
    evolutionName: 'Sunfire Swarm',
    evolutionDesc: 'Awakened: Up to 12 sentient fire-wisps hunting bosses & Living Bombs with huge thermal blasts!',
    describe: (lv) =>
      lv === 0
        ? 'Every 0.8s, conjures orbiting fireballs (max 4) that break orbit to home & explode on nearby foes.'
        : `Up to ${Math.min(10, 4 + lv * 1.5)} orbiting wisps, spawns 2 per cycle & hunts bosses, elites & Living Bombs!`,
  },

  // --- PILLAR 2: METEORS & CELESTIAL BOMBARDMENT (4) ---
  aurelia_meteor: {
    id: 'aurelia_meteor',
    spiritId: 'aurelia',
    category: 'Meteors',
    name: 'Cataclysmic Meteor',
    tag: 'METEOR',
    color: '#fbbf24',
    maxLevel: 5,
    evolutionName: 'Armageddon Skyfall',
    evolutionDesc: 'Awakened: Drops 6 staggered colossal meteors pulling waves inward into huge boiling lava fields!',
    describe: (lv) =>
      lv === 0
        ? 'Every 3.4s, inscribes a solar rune under the densest pack; 0.75s later a meteor slams down stunning 0.8s + lava pool.'
        : `Drops ${Math.min(5, 1 + lv)} staggered meteors, doubles lava duration & pulls rune-edge foes inward!`,
  },
  aurelia_shower: {
    id: 'aurelia_shower',
    spiritId: 'aurelia',
    category: 'Meteors',
    name: 'Chaos Meteor Shower',
    tag: 'ROLLING',
    color: '#f59e0b',
    maxLevel: 5,
    evolutionName: 'Planetary Rain',
    evolutionDesc: 'Awakened: 6 giant rolling meteors bowling whole waves across the screen in blazing magma rivers!',
    describe: (lv) =>
      lv === 0
        ? 'Every 2.8s, rains 2 burning meteors that roll 240px forward crushing lines & leaving blazing fire trails.'
        : `Drops ${Math.min(5, 2 + lv)} rolling meteors traveling across half the screen & bowling lightweight foes aside!`,
  },
  aurelia_beam: {
    id: 'aurelia_beam',
    spiritId: 'aurelia',
    category: 'Meteors',
    name: 'Orbital Solar Beam',
    tag: 'BEAM',
    color: '#fef08a',
    maxLevel: 5,
    evolutionName: 'Helios Orbital Array',
    evolutionDesc: 'Awakened: 4 tracking sun-lasers carving molten glass scars, shredding 30% armor & going Supernova!',
    describe: (lv) =>
      lv === 0
        ? 'Every 4s, locks a tracking vertical sun-laser onto the highest-HP foe for 2s before collapsing in a Supernova!'
        : lv >= 2
          ? 'Splits into 3 simultaneous tracking beams, scars molten glass along the ground & shreds 30% armor!'
          : 'Leaves molten glass scars along its path, strips 30% armor & bigger Supernova blast!',
  },
  aurelia_comet: {
    id: 'aurelia_comet',
    spiritId: 'aurelia',
    category: 'Meteors',
    name: 'Comet Barrage',
    tag: 'COMET',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Star-Crossed Comet',
    evolutionDesc: 'Awakened: Intersecting blue-white X-comets applying instant max Burn stacks & chained Combustions!',
    describe: (lv) =>
      lv === 0
        ? 'Every 2.5s, a hyper-velocity blue-white comet streaks diagonally across the screen in sonic-fire shockwaves.'
        : lv >= 2
          ? 'Fires twin intersecting X-pattern comets instantly applying maximum (5) Burn stacks!'
          : 'Wider comet shockwave chain applying heavy Burn stacks across the entire screen!',
  },

  // --- PILLAR 3: PYROMANCY, FLAME WALLS & PHOENIX ARTS (4) ---
  aurelia_nova: {
    id: 'aurelia_nova',
    spiritId: 'aurelia',
    category: 'Pyromancy',
    name: 'Inferno Nova',
    tag: 'NOVA',
    color: '#ef4444',
    maxLevel: 5,
    evolutionName: 'Crimson Eclipse Nova',
    evolutionDesc: 'Awakened: Triple expanding fire rings sweeping the arena, healing HP & turbocharging speed!',
    describe: (lv) =>
      lv === 0
        ? 'Every 2.6s, pulses an expanding ring of crimson flame across the screen igniting & pushing back swarms.'
        : 'Fires a double-wave pulse (0.3s apart), heals +1 HP per 8 foes ignited & grants +20% speed for 1.5s!',
  },
  aurelia_wall: {
    id: 'aurelia_wall',
    spiritId: 'aurelia',
    category: 'Pyromancy',
    name: 'Wildfire Trail',
    tag: 'WALL',
    color: '#34d399',
    maxLevel: 5,
    evolutionName: 'Blue-Flame Conflagration',
    evolutionDesc: 'Awakened: 7.5s wide Flame Wall turning fireballs into split Blue-Fire blasts & loop fire-pillars!',
    describe: (lv) =>
      lv === 0
        ? 'Moving leaves a 3.5s Wall of Fire; your own fireballs crossing it catch Blue Fire (+35% dmg & split in 2)!'
        : `Wider, longer Flame Wall (up to 6s) & enclosing a closed ribbon loop erupts the entire interior in flame!`,
  },
  aurelia_hydra: {
    id: 'aurelia_hydra',
    spiritId: 'aurelia',
    category: 'Pyromancy',
    name: 'Cinder Hydra',
    tag: 'HYDRA',
    color: '#fb923c',
    maxLevel: 5,
    evolutionName: 'Infernal Leviathan Hydra',
    evolutionDesc: 'Awakened: 6-headed Cinder Hydras firing flame beams, firebolts & exploding into huge magma pools!',
    describe: (lv) =>
      lv === 0
        ? 'Every 4.5s, summons a 3-headed fire Hydra (max 2, lasts 8s) whose heads spit rapid explosive firebolts.'
        : `Grows to ${Math.min(5, 3 + Math.ceil(lv / 2))} heads, blasts close-range flame beams & erupts into lava on expiry!`,
  },
  aurelia_phoenix: {
    id: 'aurelia_phoenix',
    spiritId: 'aurelia',
    category: 'Pyromancy',
    name: 'Phoenix Ascension',
    tag: 'REBIRTH',
    color: '#fde68a',
    maxLevel: 5,
    evolutionName: 'Immortal Sunbird',
    evolutionDesc: 'Awakened: Huge Solar Corona, homing Phoenix Feathers on every heal & 25s Cheat-Death Supernova!',
    describe: (lv) =>
      lv === 0
        ? 'Permanent Solar Corona burns foes & heals 0.5 HP per burning kill. Lethal damage triggers Phoenix Rebirth (60s CD)!'
        : `Wider corona, fires homing Phoenix Feathers whenever you heal & lowers rebirth CD to ${Math.max(35, 60 - lv * 6)}s!`,
  },

  // ======================== 5. MIZU — CRYOMANCER / GLACIAL WEAVER (13 SKILLS · 3 PILLARS) ========================
  // --- PILLAR 1: ICE LANCES, BOLTS & SHATTER TRIGGERS (5) ---
  mizu_lance: {
    id: 'mizu_lance',
    spiritId: 'mizu',
    category: 'Lances',
    name: 'Glacial Lance',
    tag: 'SHATTER',
    color: '#67e8f9',
    maxLevel: 5,
    evolutionName: 'Absolute Zero Spear',
    evolutionDesc: 'Awakened: 6 parallel infinite-pierce lances dealing 350% Frozen crit & cascading mini-splinters!',
    describe: (lv) =>
      lv === 0
        ? 'Every 1.1s, fires a piercing ice spear (2 Chill). Deals 300% crit & instant Shatter vs Frozen foes!'
        : `Fires ${Math.min(5, 1 + lv)} parallel lances, infinite pierce through Frozen foes & splits 2 mini-splinters on hit!`,
  },
  mizu_volley: {
    id: 'mizu_volley',
    spiritId: 'mizu',
    category: 'Lances',
    name: 'Rime-Shard Volley',
    tag: 'VOLLEY',
    color: '#bae6fd',
    maxLevel: 5,
    evolutionName: 'Boreal Shotgun',
    evolutionDesc: 'Awakened: 13 screen-bouncing icicles instantly Freezing Chilled packs across the arena!',
    describe: (lv) =>
      lv === 0
        ? 'Every 1.6s, fires a 75° fan of 5 jagged icicles knocking lightweight mobs back & applying 2 Chill stacks.'
        : `Fires ${Math.min(11, 5 + lv * 2)} icicles bouncing off screen edges & instantly Freezing targets at 2+ Chill!`,
  },
  mizu_orb: {
    id: 'mizu_orb',
    spiritId: 'mizu',
    category: 'Lances',
    name: 'Frozen Orb',
    tag: 'ORB',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Primordial Winter',
    evolutionDesc: 'Awakened: Releases 3 slow-drifting Frozen Orbs carpeting the screen in bolts & massive Shatter novas!',
    describe: (lv) =>
      lv === 0
        ? 'Every 3.4s, glides a primordial ice sphere spraying 360° piercing ice bolts before detonating in a frost nova.'
        : lv >= 2
          ? 'Releases 2 opposite slow-drifting orbs whose final nova shatters every Frozen foe inside!'
          : 'Slower drift speed for higher bolt density & final nova shatters all Frozen targets!',
  },
  mizu_impale: {
    id: 'mizu_impale',
    spiritId: 'mizu',
    category: 'Lances',
    name: 'Permafrost Impale',
    tag: 'SPIKE',
    color: '#2dd4bf',
    maxLevel: 5,
    evolutionName: 'Glacial Cataclysm',
    evolutionDesc: 'Awakened: 7-spike black-ice eruption shattering Frozen foes into 16 splinters & floor shard fields!',
    describe: (lv) =>
      lv === 0
        ? 'Every 2.2s, erupts a black-ice spike under the toughest/Frozen foe for double Shatter splinters (12)!'
        : `Erupts a 5-spike star cluster knocking foes back & leaving jagged floor ice shards!`,
  },
  mizu_hail: {
    id: 'mizu_hail',
    spiritId: 'mizu',
    category: 'Lances',
    name: 'Hailstone Stream',
    tag: 'RAPID',
    color: '#a5f3fc',
    maxLevel: 5,
    evolutionName: 'Sub-Zero Minigun',
    evolutionDesc: 'Awakened: 16 hyper-cooled ricocheting needles/sec shredding armor & triggering nonstop Shatters!',
    describe: (lv) =>
      lv === 0
        ? 'Rapidly fires 6 hyper-cooled ice needles/sec at the closest threat, stacking Chill & shattering.'
        : `Up to ${Math.min(14, 6 + lv * 2)} shots/sec, ricochets twice to Chilled targets & shreds 20% armor!`,
  },

  // --- PILLAR 2: FREEZE FIELDS, BLIZZARDS & ICE MIRRORS (4) ---
  mizu_nova: {
    id: 'mizu_nova',
    spiritId: 'mizu',
    category: 'Fields',
    name: 'Frost Nova',
    tag: 'FREEZE',
    color: '#67e8f9',
    maxLevel: 5,
    evolutionName: 'Glacial Zero Nova',
    evolutionDesc: 'Awakened: 460px twin Freeze-then-Shatter rings locking & detonating the entire screen!',
    describe: (lv) =>
      lv === 0
        ? 'Every 3s, pulses a 220px sub-zero mist ring instantly Freezing every enemy caught inside for 2s.'
        : `Expands toward 420px, fires a 0.4s delayed Shatter pulse & leaves a 50%-slow frost patch!`,
  },
  mizu_blizzard: {
    id: 'mizu_blizzard',
    spiritId: 'mizu',
    category: 'Fields',
    name: 'Blizzard Tempest',
    tag: 'STORM',
    color: '#93c5fd',
    maxLevel: 5,
    evolutionName: 'Permafrost Vortex',
    evolutionDesc: 'Awakened: Up to 4 pulling Blizzards raining shattering icicle boulders nonstop!',
    describe: (lv) =>
      lv === 0
        ? 'Every 3.5s, summons a hailstorm over the densest pack (3.5s) stacking Chill & freezing foes solid.'
        : `Up to ${Math.min(3, 1 + Math.ceil(lv / 2))} active Blizzards pulling foes inward & dropping shattering icicle boulders!`,
  },
  mizu_wall: {
    id: 'mizu_wall',
    spiritId: 'mizu',
    category: 'Fields',
    name: 'Glacial Prism Wall',
    tag: 'MIRROR',
    color: '#e0f2fe',
    maxLevel: 5,
    evolutionName: 'Crystal Kaleidoscope',
    evolutionDesc: 'Awakened: V-shaped mirror ice barriers refracting shots 3× & exploding into 32 Ice Splinters!',
    describe: (lv) =>
      lv === 0
        ? 'Every 4s, raises a mirror-ice wall blocking foes/bullets; your Lances & Splinters crossing it multiply 3×!'
        : lv >= 2
          ? 'Deploys 2 angled V-funnel walls, freezes touching foes & explodes into 24 Ice Splinters on expiry!'
          : 'Freezes touching enemies & explodes into 24 outward Ice Splinters when expiring!',
  },
  mizu_crevasse: {
    id: 'mizu_crevasse',
    spiritId: 'mizu',
    category: 'Fields',
    name: 'Hoarfrost Crevasse',
    tag: 'PATH',
    color: '#5eead4',
    maxLevel: 5,
    evolutionName: 'Absolute Rift',
    evolutionDesc: 'Awakened: 3 diverging ice rifts amplifying damage +55% & chain-shattering entire waves!',
    describe: (lv) =>
      lv === 0
        ? 'Every 2.6s, cracks a straight ice path toward elites raising spikes after 0.4s freezing all for 2.2s.'
        : lv >= 2
          ? '3 diverging ice paths, frozen foes take +40% dmg from all sources & chain-shatter down the line!'
          : 'Frozen foes take +40% dmg from all sources & trigger chain-shatters on death!',
  },

  // --- PILLAR 3: CRYO-AURAS, ORBITALS & STASIS ARTS (4) ---
  mizu_embrace: {
    id: 'mizu_embrace',
    spiritId: 'mizu',
    category: 'Cryo',
    name: "Winter's Embrace",
    tag: 'AURA',
    color: '#7dd3fc',
    maxLevel: 5,
    evolutionName: 'Eternal Frost Crown',
    evolutionDesc: 'Awakened: 360px aura slowing enemy bullets 60%, auto-freezing waves, healing & +25% move speed!',
    describe: (lv) =>
      lv === 0
        ? 'Permanent 180px freezing aura auto-Freezing nearby foes after 1.2s & healing +1 HP per Shatter inside.'
        : `Expands to ${Math.min(320, 180 + lv * 35)}px, slows enemy bullets 45% & grants +15% speed near 5+ Frozen foes!`,
  },
  mizu_orbitals: {
    id: 'mizu_orbitals',
    spiritId: 'mizu',
    category: 'Cryo',
    name: 'Cryo-Crystal Orbitals',
    tag: 'ORBIT',
    color: '#c4b5fd',
    maxLevel: 5,
    evolutionName: 'Diamond Orrery',
    evolutionDesc: 'Awakened: 7 rapid orbiting ice prisms firing splinters on bullet block & shattering cryo-beams!',
    describe: (lv) =>
      lv === 0
        ? '3 orbiting ice prisms block bullets, freeze on contact & fire synchronized shattering cryo-beams every 2.5s.'
        : `Up to ${Math.min(6, 3 + lv)} faster prisms that fire a mini-splinter whenever blocking an enemy bullet!`,
  },
  mizu_stasis: {
    id: 'mizu_stasis',
    spiritId: 'mizu',
    category: 'Cryo',
    name: 'Absolute Zero Stasis',
    tag: 'STASIS',
    color: '#ffffff',
    maxLevel: 5,
    evolutionName: 'Cryogenic Sanctuary',
    evolutionDesc: 'Awakened: 12s CD emergency crystal tomb regenerating 35% HP, triple shatter wave & +65% haste!',
    describe: (lv) =>
      lv === 0
        ? 'At <35% HP or heavy burst (25s CD), encases you 1.5s invulnerable (+25% HP) freezing & shattering the screen!'
        : `Lower CD (${Math.max(15, 25 - lv * 2.5)}s), 3× shatter splinters & +50% cooldown speed for 3s after emerging!`,
  },
  mizu_avalanche: {
    id: 'mizu_avalanche',
    spiritId: 'mizu',
    category: 'Cryo',
    name: 'Avalanche Resonance',
    tag: 'COMET',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Glacial Cataclysm',
    evolutionDesc: 'Awakened: Every 3rd Shatter drops 4 colossal Glacial Comets erupting 16 homing splinters each!',
    describe: (lv) =>
      lv === 0
        ? 'Every 8th Shatter summons a colossal Glacial Comet onto the highest-HP foe erupting 16 piercing splinters!'
        : `Triggers every ${Math.max(4, 8 - lv)}th Shatter, calls up to 3 comets & makes splinters home onto survivors!`,
  },

  // ======================== 6. VOLT — ELECTROMANCER / ARC-TECH ARTILLERIST (14) ========================
  // Pillar 1: Automated Chaining Lightning (Arcs — 4)
  volt_chain: {
    id: 'volt_chain',
    spiritId: 'volt',
    category: 'Arcs',
    name: 'Arc-Chain Bolt',
    tag: 'STRIKE',
    color: '#22d3ee',
    maxLevel: 5,
    evolutionName: 'Tempest Matrix',
    evolutionDesc: 'Awakened: Forking 14-jump hyper-arcs shred bosses with +20% unused-bounce bonus & guaranteed crit stuns!',
    describe: (lv) =>
      lv === 0
        ? 'Every 1.2s fires jagged lightning jumping 4 foes (+15% dmg per unused bounce) prioritizing Static targets.'
        : `Up to ${Math.min(12, 4 + lv * 2)} jumps, forks into 2 chains every 3rd jump & stuns 0.2s on crits!`,
  },
  volt_plasma: {
    id: 'volt_plasma',
    spiritId: 'volt',
    category: 'Arcs',
    name: 'Ball Lightning Singularity',
    tag: 'ORB',
    color: '#7dd3fc',
    maxLevel: 5,
    evolutionName: 'Ion Singularity',
    evolutionDesc: 'Awakened: Launches 4 magnetic plasma singularities pulling hordes & bursting into 12 sparks!',
    describe: (lv) =>
      lv === 0
        ? 'Every 2.6s launches a slow plasma sphere (3.5s) zapping every enemy within 150px every 0.25s.'
        : `Fires ${lv >= 2 ? 3 : 2} spheres pulling light foes inward & detonating into 8 sparks on expiry!`,
  },
  volt_storm: {
    id: 'volt_storm',
    spiritId: 'volt',
    category: 'Arcs',
    name: 'Thunderhead Storm-Cloud',
    tag: 'ZONE',
    color: '#a78bfa',
    maxLevel: 5,
    evolutionName: 'Supercell Cataclysm',
    evolutionDesc: 'Awakened: 4 tracking supercells rain nonstop 0.12s bolts & bridge high-voltage arcs to every Prism!',
    describe: (lv) =>
      lv === 0
        ? 'Every 4.0s summons a tracking storm cloud (4.0s) striking foes with bolts & electrified patches.'
        : `Up to ${Math.min(3, 1 + Math.floor((lv + 1) / 2))} clouds, faster bolts (0.15s) & auto-arcs into nearby Laser Prisms!`,
  },
  volt_spark: {
    id: 'volt_spark',
    spiritId: 'volt',
    category: 'Arcs',
    name: 'Spark Surge',
    tag: 'VOLLEY',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Voltaic Deluge',
    evolutionDesc: 'Awakened: 20 hyper-skittering ground sparks duplicate endlessly through Laser Prisms!',
    describe: (lv) =>
      lv === 0
        ? 'Every 1.8s releases 5 erratic screen-bouncing sparks that duplicate 2x through Laser Prisms!'
        : `Releases ${Math.min(16, 5 + lv * 3)} sparks lasting up to 4.5s & supercharging through Laser Prisms!`,
  },

  // Pillar 2: Automated Laser Prisms & Geometric Beams (Prisms — 4)
  volt_prism: {
    id: 'volt_prism',
    spiritId: 'volt',
    category: 'Prisms',
    name: 'Refraction Prism Node',
    tag: 'TURRET',
    color: '#67e8f9',
    maxLevel: 5,
    evolutionName: 'Hyper-Prism Array',
    evolutionDesc: 'Awakened: 7 linked crystal prisms form a blazing laser tripwire web refracting every beam 3x!',
    describe: (lv) =>
      lv === 0
        ? 'Deploys floating Laser Prisms (max 4) firing lasers & splitting Railguns/Sparks into 3 beams (+25% dmg)!'
        : `Up to ${Math.min(6, 4 + Math.floor((lv + 1) / 2))} nodes linked by 340px laser tripwires + 3-Static expiry flash!`,
  },
  volt_lenses: {
    id: 'volt_lenses',
    spiritId: 'volt',
    category: 'Prisms',
    name: 'Orbital Laser-Lens Array',
    tag: 'ORBIT',
    color: '#2dd4bf',
    maxLevel: 5,
    evolutionName: 'Prismatic Halo Star',
    evolutionDesc: 'Awakened: 6 hyper-speed orbital lenses weave a blazing geometric laser star slicing everything!',
    describe: (lv) =>
      lv === 0
        ? '2 orbiting lenses sweep continuous 60° outward laser beams every 1.5s.'
        : `${Math.min(5, 2 + lv)} lenses, +40% spin speed & interlocking cross-beams forming a laser star!`,
  },
  volt_tribeam: {
    id: 'volt_tribeam',
    spiritId: 'volt',
    category: 'Prisms',
    name: 'Tri-Beam Convergence',
    tag: 'BEAM',
    color: '#e879f9',
    maxLevel: 5,
    evolutionName: 'Prismatic Death-X',
    evolutionDesc: 'Awakened: 6 intersecting plasma beams sear burning ground scars & chain-explode focal points!',
    describe: (lv) =>
      lv === 0
        ? 'Every 2.4s twin flank lasers intersect 250px ahead for 300% focal crit & plasma burn!'
        : `Fires ${lv >= 2 ? 4 : 2} double-X beams leaving plasma scars & triggering shock blasts at intersections!`,
  },
  volt_mirror: {
    id: 'volt_mirror',
    spiritId: 'volt',
    category: 'Prisms',
    name: 'Solaris Orbital Mirror',
    tag: 'BEAM',
    color: '#fde047',
    maxLevel: 5,
    evolutionName: 'Helios Refraction Array',
    evolutionDesc: 'Awakened: 4 orbital mirrors melt 45% armor & detonate every kill in blinding prismatic novas!',
    describe: (lv) =>
      lv === 0
        ? 'Anchors an orbital prism above the highest-HP foe channeling a hyper-laser + 4 ground-sweeping beams!'
        : `Deploys up to ${Math.min(3, 1 + Math.floor((lv + 1) / 2))} mirrors, strips 35% armor & erupts kills in prismatic novas!`,
  },

  // Pillar 3: Automated Railguns & Electromagnetic Artillery (Railguns — 3)
  volt_railgun: {
    id: 'volt_railgun',
    spiritId: 'volt',
    category: 'Railguns',
    name: 'Hyper-Velocity Railgun',
    tag: 'BEAM',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Hyperion Rail-Volley',
    evolutionDesc: 'Awakened: 4-round hypersonic railgun salvos refract 3x through Prisms with cascading sonic booms!',
    describe: (lv) =>
      lv === 0
        ? 'Every 2.2s projects a 0.35s sightline & fires a screen-piercing rail slug that vaporizes bullets & refracts 3x!'
        : `Faster CD (1.1s), ${lv >= 2 ? 3 : 2}-round rapid burst & sonic-boom shockwaves on every enemy pierced!`,
  },
  volt_gauss: {
    id: 'volt_gauss',
    spiritId: 'volt',
    category: 'Railguns',
    name: 'Gauss Coil-Barrage',
    tag: 'VOLLEY',
    color: '#60a5fa',
    maxLevel: 5,
    evolutionName: 'Hyper-Gauss Accelerator',
    evolutionDesc: 'Awakened: 12 magnetized tungsten needles per burst with explosive plasma rounds & +40% top speed!',
    describe: (lv) =>
      lv === 0
        ? 'Every 0.9s fires 4 magnetized tungsten needles that ricochet homing off Laser Prisms!'
        : `Fires ${Math.min(10, 4 + lv * 2)} needles, explosive plasma every 3rd shot & +2% move speed/hit (up to +30%)!`,
  },
  volt_magnetar: {
    id: 'volt_magnetar',
    spiritId: 'volt',
    category: 'Railguns',
    name: 'Magnetar Lance',
    tag: 'LOOP',
    color: '#c084fc',
    maxLevel: 5,
    evolutionName: 'Singularity Rail-Cannon',
    evolutionDesc: 'Awakened: 4 magnetic harpoons crush entire screens together for guaranteed-crit mega-rail blasts!',
    describe: (lv) =>
      lv === 0
        ? 'Fires a magnetic harpoon yanking foes within 200px tightly inward (0.6s) then blasts a mega-railgun through!'
        : `Up to ${Math.min(3, 1 + Math.floor((lv + 1) / 2))} harpoons, 320px pull & guaranteed critical hits on pulled foes!`,
  },

  // Pillar 4: Automated Suit Defense & Overdrive Systems (Overdrive — 3)
  volt_faraday: {
    id: 'volt_faraday',
    spiritId: 'volt',
    category: 'Overdrive',
    name: 'Faraday Cage Shield',
    tag: 'SHIELD',
    color: '#22d3ee',
    maxLevel: 5,
    evolutionName: 'Aegis Tesla Barrier',
    evolutionDesc: 'Awakened: 2.5s EMP shield reflects bullets as chaining lightning & grants +25% cooldown speed!',
    describe: (lv) =>
      lv === 0
        ? 'Electromagnetic barrier (8.0s CD) absorbing 1 hit & emitting a 0.8s stunning 360° EMP shockwave!'
        : `Recharges faster (down to 3.5s), reflects enemy bullets as chain lightning & grants +15% CDR intact!`,
  },
  volt_blink: {
    id: 'volt_blink',
    spiritId: 'volt',
    category: 'Overdrive',
    name: 'Arc-Blink Surge',
    tag: 'DEFENSE',
    color: '#a78bfa',
    maxLevel: 5,
    evolutionName: 'Flash-Circuit Phase',
    evolutionDesc: 'Awakened: 1.6s emergency arc-blink drops a Refraction Prism, lethal fence & +55% phase haste!',
    describe: (lv) =>
      lv === 0
        ? 'When 8+ foes crowd you (4.5s CD), blinks 200px invulnerably leaving a lethal high-voltage lightning fence!'
        : `Faster CD (2.2s), drops a Laser Prism at start point & grants +40% move speed for 1.5s!`,
  },
  volt_overclock: {
    id: 'volt_overclock',
    spiritId: 'volt',
    category: 'Overdrive',
    name: 'Overclock Capacitor',
    tag: 'AURA',
    color: '#fde047',
    maxLevel: 5,
    evolutionName: 'Perpetual Hyper-Core',
    evolutionDesc: 'Awakened: 6.0s Overdrive every 4.8s with nonstop passive chain lightning & half-CD railguns!',
    describe: (lv) =>
      lv === 0
        ? 'Every 10s enters 3.0s Overdrive: +4 Chain jumps, 2x Prism beam width & half Railgun cooldowns!'
        : `Lasts up to 5.0s every 6.0s & passively emits auto-targeting chain lightning every 0.3s!`,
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
