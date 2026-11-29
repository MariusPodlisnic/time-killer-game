import type { SkillDefinition, SkillId, SpiritId } from '../core/types';

export const SKILL_REGISTRY: Record<SkillId, SkillDefinition> = {
  // ======================== 1. KORI — BLADE DANCER (9) ========================
  kori_pounce: {
    id: 'kori_pounce',
    spiritId: 'kori',
    name: 'Crescent Katana',
    tag: 'MELEE',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Twin Moon Iaido',
    evolutionDesc: 'Awakened: Sweeps colossal twin 200° steel-aurora katana arcs branding every foe!',
    describe: (lv) =>
      lv === 0
        ? 'Sweeps a wide 145° melee katana arc around Kori with crisp sword-smear & Shadow Marks.'
        : `Wider, faster katana cleave arcs with heavier melee steel impact (Lv.${lv + 1}).`,
  },
  kori_foxfire: {
    id: 'kori_foxfire',
    spiritId: 'kori',
    name: 'Phantom Kunai',
    tag: 'DAGGER',
    color: '#67e8f9',
    maxLevel: 5,
    evolutionName: 'Nine-Blade Storm',
    evolutionDesc: 'Awakened: 6 spectral blades orbit Kori & fire relentless homing kunai that brand targets!',
    describe: (lv) =>
      lv === 0
        ? 'Orbiting spectral blades circle Kori and fire rapid homing kunai that apply Shadow Mark.'
        : `+1 orbiting blade (${lv + 2} total) with faster kunai volleys & bleed burn.`,
  },
  kori_mirage: {
    id: 'kori_mirage',
    spiritId: 'kori',
    name: 'Shadow Clone',
    tag: 'CLONE',
    color: '#f472b6',
    maxLevel: 5,
    evolutionName: 'Phantom Pack',
    evolutionDesc: 'Awakened: Drops shadow fox decoys every 1.5s that lure waves & detonate in shuriken blasts!',
    describe: (lv) =>
      lv === 0
        ? 'Leaves a glowing decoy Fox Clone that lures shadows inward, then explodes in blades.'
        : `Faster Shadow Clones with huge starburst detonation radius (Lv.${lv + 1}).`,
  },
  kori_blink: {
    id: 'kori_blink',
    spiritId: 'kori',
    name: 'Iaijutsu Flash-Cut',
    tag: 'BLITZ',
    color: '#e879f9',
    maxLevel: 5,
    evolutionName: 'Nine-Step Execution',
    evolutionDesc: 'Awakened: Chains 10 anime diagonal X-slashes across the battlefield detonating all Marks!',
    describe: (lv) =>
      lv === 0
        ? 'Flashes between enemies carving glowing diagonal X-cuts & detonating Shadow Marks.'
        : `+1 Flash-Cut chain target (${lv + 4} foes) with heavier execution damage.`,
  },
  kori_chakram: {
    id: 'kori_chakram',
    spiritId: 'kori',
    name: 'Twin Shuriken',
    tag: 'BOOMERANG',
    color: '#a5f3fc',
    maxLevel: 5,
    evolutionName: 'Eclipse Shurikens',
    evolutionDesc: 'Awakened: Throws 4 oversized spinning aurora shurikens boomerang-slicing crowds twice!',
    describe: (lv) =>
      lv === 0
        ? 'Hurls spinning 4-blade shurikens that pierce outward & whip back through flocks.'
        : `Extra returning shurikens with wider spinning blades (Lv.${lv + 1}).`,
  },
  kori_starfall: {
    id: 'kori_starfall',
    spiritId: 'kori',
    name: 'Moon Execution',
    tag: 'EXECUTE',
    color: '#fde047',
    maxLevel: 5,
    evolutionName: 'Heavenly Guillotine',
    evolutionDesc: 'Awakened: Plunges 3 colossal spectral falling greatswords straight into elites & bosses!',
    describe: (lv) =>
      lv === 0
        ? 'Calls down a giant vertical spectral sword straight into the toughest nearby enemy!'
        : `Heavier execution greatsword strikes with massive boss-melting impact (Lv.${lv + 1}).`,
  },
  kori_whirl: {
    id: 'kori_whirl',
    spiritId: 'kori',
    name: 'Bladestorm Dash',
    tag: 'SPIN',
    color: '#bae6fd',
    maxLevel: 5,
    evolutionName: 'Tempest Katana',
    evolutionDesc: 'Awakened: Unleashes rapid 360° dual-ring katana spins shredding everything around Kori!',
    describe: (lv) =>
      lv === 0
        ? 'Periodically erupts in a full 360° spinning katana cyclone slicing nearby shadows.'
        : `Larger, faster 360° Bladestorm spins with bonus crit chance (Lv.${lv + 1}).`,
  },
  kori_fan: {
    id: 'kori_fan',
    spiritId: 'kori',
    name: 'Kunai Barrage',
    tag: 'VOLLEY',
    color: '#f9a8d4',
    maxLevel: 5,
    evolutionName: 'Thousand Needles',
    evolutionDesc: 'Awakened: Fires a sweeping 9-kunai fan piercing entire lines & applying Shadow Marks!',
    describe: (lv) =>
      lv === 0
        ? 'Throws a razor cone of aurora kunai straight ahead piercing through shadows.'
        : `+1 Kunai dagger per fan with faster volley recharge (Lv.${lv + 1}).`,
  },
  kori_flare: {
    id: 'kori_flare',
    spiritId: 'kori',
    name: 'Nine-Tail Execution',
    tag: 'LOOP',
    color: '#fde047',
    maxLevel: 5,
    evolutionName: 'Supernova Kitsune',
    evolutionDesc: 'Awakened: Every Loop-Snap detonates all Marks in X-cuts, fires 10 kunai & heals +12 HP!',
    describe: (lv) =>
      lv === 0
        ? 'Loop-Snaps detonate every Shadow Mark on screen, launch homing kunai & heal +5 HP.'
        : `Longer ribbon, deadlier Mark detonations & +2 kunai per snap (Lv.${lv + 1}).`,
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
