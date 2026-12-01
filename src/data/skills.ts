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

  // ======================== 2. SYLVA — WARDEN WARRIOR (9) ========================
  sylva_thorns: {
    id: 'sylva_thorns',
    spiritId: 'sylva',
    name: 'Antler Greataxe',
    tag: 'MELEE',
    color: '#34d399',
    maxLevel: 5,
    evolutionName: 'Worldsplitter Cleave',
    evolutionDesc: 'Awakened: Swings massive 210° emerald-gold greataxe cleaves sending waves flying!',
    describe: (lv) =>
      lv === 0
        ? 'Swings a heavy 180° melee greataxe arc ahead, knocking back crowds & building Fury.'
        : `Wider, heavier Greataxe cleaves with stronger knockback & Fury gain (Lv.${lv + 1}).`,
  },
  sylva_petals: {
    id: 'sylva_petals',
    spiritId: 'sylva',
    name: 'Spirit Warhammers',
    tag: 'ORBIT',
    color: '#fde68a',
    maxLevel: 5,
    evolutionName: 'Titan Hammer Ring',
    evolutionDesc: 'Awakened: 6 massive gilded warhammers whirl around Sylva smashing hordes away!',
    describe: (lv) =>
      lv === 0
        ? 'Heavy emerald-gold warhammers orbit Sylva, crushing & knocking back foes on contact.'
        : `More orbiting Warhammers with wider reach & faster spin (Lv.${lv + 1}).`,
  },
  sylva_roots: {
    id: 'sylva_roots',
    spiritId: 'sylva',
    name: 'Earthshaker Slam',
    tag: 'SLAM',
    color: '#6ee7b7',
    maxLevel: 5,
    evolutionName: 'Tectonic Cataclysm',
    evolutionDesc: 'Awakened: Pounds the earth in triple diverging seismic craters impaling whole waves!',
    describe: (lv) =>
      lv === 0
        ? 'Slams the ground to crack open cascading emerald seismic craters ahead of Sylva.'
        : `Longer seismic fissure lines with bigger crater shockwaves (Lv.${lv + 1}).`,
  },
  sylva_vines: {
    id: 'sylva_vines',
    spiritId: 'sylva',
    name: 'Bramble Chain-Hook',
    tag: 'HOOK',
    color: '#10b981',
    maxLevel: 5,
    evolutionName: 'Worldtree Grapple',
    evolutionDesc: 'Awakened: Fires 4 thorny chains yanking packs straight into melee range & crushing them!',
    describe: (lv) =>
      lv === 0
        ? 'Hurls a barbed spirit vine-chain that yanks enemies inward & crushes them.'
        : `Extra Chain-Hooks with heavier yank impact & slow (Lv.${lv + 1}).`,
  },
  sylva_spores: {
    id: 'sylva_spores',
    spiritId: 'sylva',
    name: 'Paladin War-Banner',
    tag: 'BANNER',
    color: '#a7f3d0',
    maxLevel: 5,
    evolutionName: 'Citadel Standard',
    evolutionDesc: 'Awakened: Plants sacred emerald War-Banners pulsing shockwaves & strong healing auras!',
    describe: (lv) =>
      lv === 0
        ? 'Plants a glowing Warden War-Banner on the ground that pulses healing & seismic damage.'
        : `Longer-lasting War-Banners with bigger aura radius & pulse power (Lv.${lv + 1}).`,
  },
  sylva_pollen: {
    id: 'sylva_pollen',
    spiritId: 'sylva',
    name: 'Thorn Aegis',
    tag: 'SHIELD',
    color: '#f9a8d4',
    maxLevel: 5,
    evolutionName: 'Bastion of Eden',
    evolutionDesc: 'Awakened: Projects a pulsing thorn-aegis bursting radial spike waves & healing +8 HP!',
    describe: (lv) =>
      lv === 0
        ? 'Radiates a protective Warden Thorn pulse that damages nearby packs & restores HP.'
        : `Stronger Thorn Aegis bursts with higher HP restoration (Lv.${lv + 1}).`,
  },
  sylva_shockwave: {
    id: 'sylva_shockwave',
    spiritId: 'sylva',
    name: 'Titan Leap-Slam',
    tag: 'CRATER',
    color: '#fbbf24',
    maxLevel: 5,
    evolutionName: 'Colossus Shatter',
    evolutionDesc: 'Awakened: Drops twin colossal seismic earth-craters onto dense packs shattering armor!',
    describe: (lv) =>
      lv === 0
        ? 'Calls down a heavy seismic earth-crater blast right onto the nearest enemy pack.'
        : `Huge seismic craters with devastating stun-knockback (Lv.${lv + 1}).`,
  },
  sylva_whirl: {
    id: 'sylva_whirl',
    spiritId: 'sylva',
    name: 'Berserker Whirlwind',
    tag: 'SPIN',
    color: '#86efac',
    maxLevel: 5,
    evolutionName: 'Juggernaut Cyclone',
    evolutionDesc: 'Awakened: Sweeps colossal 360° twin-axe whirlwinds fueled by Warden Fury!',
    describe: (lv) =>
      lv === 0
        ? 'Unleashes a brutal 360° sweeping greataxe whirlwind shredding surrounding hordes.'
        : `Faster, wider Berserker Whirlwinds scaling hard with Fury (Lv.${lv + 1}).`,
  },
  sylva_sanctuary: {
    id: 'sylva_sanctuary',
    spiritId: 'sylva',
    name: 'Colossus Quake',
    tag: 'LOOP',
    color: '#fde68a',
    maxLevel: 5,
    evolutionName: 'Eden’s Fortress',
    evolutionDesc: 'Awakened: Loop-Snaps shatter the earth in giant healing craters & max Warden Fury!',
    describe: (lv) =>
      lv === 0
        ? 'Turns Loop-Snaps into massive tectonic earth-craters that heal & crush trapped packs.'
        : `Longer, deadlier Colossus Quake zones with heavier healing (Lv.${lv + 1}).`,
  },

  // ======================== 3. NOCTIS — GRAND SUMMONER (9) ========================
  noctis_totem: {
    id: 'noctis_totem',
    spiritId: 'noctis',
    name: 'Astral Ballista',
    tag: 'BALLISTA',
    color: '#fde047',
    maxLevel: 5,
    evolutionName: 'Siege Battery',
    evolutionDesc: 'Awakened: Deploys up to 5 pivoting golden Spirit Ballistas firing heavy piercing twin bolts!',
    describe: (lv) =>
      lv === 0
        ? 'Deploys a pivoting mechanical Spirit Ballista turret that aims & fires piercing siege bolts!'
        : `Higher Ballista cap, faster fire rate & heavier piercing bolts (Lv.${lv + 1}).`,
  },
  noctis_gale: {
    id: 'noctis_gale',
    spiritId: 'noctis',
    name: 'Prism Obelisk',
    tag: 'TOTEM',
    color: '#c4b5fd',
    maxLevel: 5,
    evolutionName: 'Observatory Spire',
    evolutionDesc: 'Awakened: Summons radiant Moon Obelisks firing twin crackling starlight beams nonstop!',
    describe: (lv) =>
      lv === 0
        ? 'Plants a levitating crystal Obelisk Totem that zaps passing shadows with starlight beams.'
        : `More Prism Obelisks with faster beam fire rate & range (Lv.${lv + 1}).`,
  },
  noctis_golem: {
    id: 'noctis_golem',
    spiritId: 'noctis',
    name: 'Starforged Golem',
    tag: 'GOLEM',
    color: '#818cf8',
    maxLevel: 5,
    evolutionName: 'Astral Titans',
    evolutionDesc: 'Awakened: Summons 3 autonomous armored Rune-Golems marching out to earth-slam flocks!',
    describe: (lv) =>
      lv === 0
        ? 'Summons an autonomous floating Rune-Golem that marches at enemies & ground-slams packs!'
        : `Tougher, faster Starforged Golems with bigger AoE slam craters (Lv.${lv + 1}).`,
  },
  noctis_mortar: {
    id: 'noctis_mortar',
    spiritId: 'noctis',
    name: 'Celestial Mortar',
    tag: 'MORTAR',
    color: '#fbbf24',
    maxLevel: 5,
    evolutionName: 'Starfall Artillery',
    evolutionDesc: 'Awakened: Deploys heavy star-artillery cauldrons shelling crowds in huge golden blasts!',
    describe: (lv) =>
      lv === 0
        ? 'Plants a bronze-gold Celestial Mortar turret lobbing explosive star-shells onto clusters!'
        : `Faster Mortar shelling with larger explosion blast radius (Lv.${lv + 1}).`,
  },
  noctis_feathers: {
    id: 'noctis_feathers',
    spiritId: 'noctis',
    name: 'Command Mark',
    tag: 'COMMAND',
    color: '#e0e7ff',
    maxLevel: 5,
    evolutionName: 'Sovereign Volley',
    evolutionDesc: 'Awakened: Fires 5 piercing command feathers rallying ALL Ballistas & Totems onto elites!',
    describe: (lv) =>
      lv === 0
        ? 'Fires homing command feathers at elites, directing nearby Ballistas & Totems to focus-fire!'
        : `+1 homing Command Feather with stronger piercing strikes (Lv.${lv + 1}).`,
  },
  noctis_gravity: {
    id: 'noctis_gravity',
    spiritId: 'noctis',
    name: 'Singularity Spire',
    tag: 'GRAVITY',
    color: '#a78bfa',
    maxLevel: 5,
    evolutionName: 'Event Horizon',
    evolutionDesc: 'Awakened: Conjures giant cosmic black holes grouping packs in front of your turrets!',
    describe: (lv) =>
      lv === 0
        ? 'Summons a swirling gravity well pulling foes neatly into your turret kill-zone!'
        : `Larger Singularity Spires with devastating supernova implosion (Lv.${lv + 1}).`,
  },
  noctis_constellation: {
    id: 'noctis_constellation',
    spiritId: 'noctis',
    name: 'Link Conduit',
    tag: 'SYNERGY',
    color: '#fef08a',
    maxLevel: 5,
    evolutionName: 'Zodiac Network',
    evolutionDesc: 'Awakened: Connects up to 8 enemies & turrets in blazing golden star-beams shattering all!',
    describe: (lv) =>
      lv === 0
        ? 'Tethers nearby foes in blazing golden constellation beams & detonates every linked star.'
        : `+1 tethered star target (${lv + 4} foes) with huge burst damage.`,
  },
  noctis_orbit: {
    id: 'noctis_orbit',
    spiritId: 'noctis',
    name: 'Aegis Wardens',
    tag: 'ORBIT',
    color: '#bae6fd',
    maxLevel: 5,
    evolutionName: 'Eclipse Orrery',
    evolutionDesc: 'Awakened: 4 orbiting runic shields whirl around Noctis slicing foes & erasing enemy orbs!',
    describe: (lv) =>
      lv === 0
        ? 'Summons orbiting lunar rune shields that cleave foes & erase hostile enemy orbs.'
        : `More orbiting Aegis Wardens with wider protective orbit (Lv.${lv + 1}).`,
  },
  noctis_barrage: {
    id: 'noctis_barrage',
    spiritId: 'noctis',
    name: 'Grand Overclock',
    tag: 'LOOP',
    color: '#c4b5fd',
    maxLevel: 5,
    evolutionName: 'Citadel Dominion',
    evolutionDesc: 'Awakened: Loop-Snaps Overcharge EVERY summon, drop a bonus Ballista & slow all foes!',
    describe: (lv) =>
      lv === 0
        ? 'Loop-Snaps Overcharge all Ballistas/Totems/Mortars (+100% speed) & deploy a bonus turret!'
        : `Longer Overcharge, stronger vertex volleys & bonus siege bolts (Lv.${lv + 1}).`,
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
