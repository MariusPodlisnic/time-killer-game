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
  kori_starfall: {
    id: 'kori_starfall',
    spiritId: 'kori',
    name: 'Aurora Meteor',
    tag: 'METEOR',
    color: '#67e8f9',
    maxLevel: 5,
    evolutionName: 'Starlight Cataclysm',
    evolutionDesc: 'Awakened: Calls down triple staggered aurora star-meteors igniting entire waves!',
    describe: (lv) =>
      lv === 0
        ? 'Drops a blazing aurora star-comet onto nearby clusters, erupting in a burning shockwave.'
        : `Faster, wider Aurora Meteors with heavier supernova splash damage (Lv.${lv + 1}).`,
  },
  kori_blink: {
    id: 'kori_blink',
    spiritId: 'kori',
    name: 'Spirit Step',
    tag: 'BLITZ',
    color: '#e879f9',
    maxLevel: 5,
    evolutionName: 'Nine-Step Mirage',
    evolutionDesc: 'Awakened: Chains 10 blinding prismatic fox-blitz slashes across the battlefield!',
    describe: (lv) =>
      lv === 0
        ? 'Unleashes a rapid chain of prismatic fox-lightning dashes slashing through nearby shadows.'
        : `+1 blitz slash target (${lv + 4} foes) with faster cooldown & heavier crit strikes.`,
  },
  kori_chakram: {
    id: 'kori_chakram',
    spiritId: 'kori',
    name: 'Starlight Chakram',
    tag: 'BOOMERANG',
    color: '#a5f3fc',
    maxLevel: 5,
    evolutionName: 'Twin Eclipse Rings',
    evolutionDesc: 'Awakened: Throws 4 oversized spinning aurora chakrams that boomerang back slicing flocks twice!',
    describe: (lv) =>
      lv === 0
        ? 'Throws spinning aurora chakrams that pierce outward and whip back to Kori slicing foes twice.'
        : `Extra returning chakrams with wider spinning blades & higher pierce (Lv.${lv + 1}).`,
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
  mizu_geyser: {
    id: 'mizu_geyser',
    spiritId: 'mizu',
    name: 'Coral Geyser',
    tag: 'ERUPT',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Abyssal Trench',
    evolutionDesc: 'Awakened: Erupts triple towering bioluminescent water columns launching & soaking swarms!',
    describe: (lv) =>
      lv === 0
        ? 'Summons erupting aqua geysers directly beneath enemy clusters that blast & Soak foes.'
        : `More frequent, wider Coral Geysers with heavier hydro impact (Lv.${lv + 1}).`,
  },
  mizu_pearls: {
    id: 'mizu_pearls',
    spiritId: 'mizu',
    name: 'Pearl Ricochet',
    tag: 'BOUNCE',
    color: '#fde68a',
    maxLevel: 5,
    evolutionName: 'Tidebreaker Pinball',
    evolutionDesc: 'Awakened: Giant celestial pearls ricochet up to 9 times bursting in tidal splashes on every hit!',
    describe: (lv) =>
      lv === 0
        ? 'Fires luminous celestial pearls that ricochet rapidly from shadow to shadow with water splashes.'
        : `+1 ricochet bounce & faster pearl volleys with heavier splash bursts (Lv.${lv + 1}).`,
  },
  mizu_monsoon: {
    id: 'mizu_monsoon',
    spiritId: 'mizu',
    name: 'Monsoon Needles',
    tag: 'STORM',
    color: '#99f6e4',
    maxLevel: 5,
    evolutionName: 'Celestial Deluge',
    evolutionDesc: 'Awakened: Relentless radial salvos of silver rain-needles shred and permanently Soak waves!',
    describe: (lv) =>
      lv === 0
        ? 'Pelts surrounding shadows with rapid radial silver rain-needles that apply Soak.'
        : `+2 Monsoon Needles per burst with faster rain cadence (Lv.${lv + 1}).`,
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
  volt_railgun: {
    id: 'volt_railgun',
    spiritId: 'volt',
    name: 'Ion Railbeam',
    tag: 'BEAM',
    color: '#38bdf8',
    maxLevel: 5,
    evolutionName: 'Hyperion Twin-Rail',
    evolutionDesc: 'Awakened: Fires colossal twin parallel railgun lightning beams vaporizing entire lanes!',
    describe: (lv) =>
      lv === 0
        ? 'Fires a blinding screen-piercing high-voltage Ion Railbeam ahead of Volt.'
        : `Wider, deadlier Ion Railbeams with faster capacitor recharge (Lv.${lv + 1}).`,
  },
  volt_nova: {
    id: 'volt_nova',
    spiritId: 'volt',
    name: 'Magnetic Pulse',
    tag: 'MAGNET',
    color: '#c084fc',
    maxLevel: 5,
    evolutionName: 'Singularity Coil',
    evolutionDesc: 'Awakened: Massive electromagnetic surges yank flocks inward and blast them with chain-bolts!',
    describe: (lv) =>
      lv === 0
        ? 'Emits an electromagnetic surge that pulls shadows inward then erupts in a crackling shock ring.'
        : `Wider pull radius, stronger shock-nova & faster pulse cadence (Lv.${lv + 1}).`,
  },
  volt_drones: {
    id: 'volt_drones',
    spiritId: 'volt',
    name: 'Spark Drones',
    tag: 'SWARM',
    color: '#67e8f9',
    maxLevel: 5,
    evolutionName: 'Overclocked Swarm',
    evolutionDesc: 'Awakened: 4 hyperactive abyssal plasma drones orbit Volt zapping nearby foes nonstop!',
    describe: (lv) =>
      lv === 0
        ? 'Deploys orbiting abyssal Spark Drones that automatically arc lightning at passing enemies.'
        : `Extra Spark Drones with faster zap rate & longer lightning reach (Lv.${lv + 1}).`,
  },

  // ======================== NOCTIS (ASTRAL OWL) ========================
  noctis_feathers: {
    id: 'noctis_feathers',
    spiritId: 'noctis',
    name: 'Moon Feathers',
    tag: 'HOMING',
    color: '#c4b5fd',
    maxLevel: 5,
    evolutionName: 'Astral Quiver',
    evolutionDesc: 'Awakened: Fires rapid salvos of 5 piercing silver feathers hunting elites & bosses!',
    describe: (lv) =>
      lv === 0
        ? 'Fires sleek homing silver feather-daggers straight at the toughest nearby shadows.'
        : `+1 homing Moon Feather per volley with piercing strikes (Lv.${lv + 1}).`,
  },
  noctis_totem: {
    id: 'noctis_totem',
    spiritId: 'noctis',
    name: 'Starlight Totem',
    tag: 'TURRET',
    color: '#fde047',
    maxLevel: 5,
    evolutionName: 'Observatory Spire',
    evolutionDesc: 'Awakened: Summons radiant Moon Spires firing twin lunar laser beams across the screen!',
    describe: (lv) =>
      lv === 0
        ? 'Drops glowing crystal Moon Totems that snipe passing Ink Spirits with silver beams.'
        : `More Starlight Totems with faster fire rate & beam power (Lv.${lv + 1}).`,
  },
  noctis_gale: {
    id: 'noctis_gale',
    spiritId: 'noctis',
    name: 'Silver Gale',
    tag: 'FAN',
    color: '#e0e7ff',
    maxLevel: 5,
    evolutionName: 'Tempest Wings',
    evolutionDesc: 'Awakened: Sweeping 7-feather astral fans blast flocks backward with moonlit force!',
    describe: (lv) =>
      lv === 0
        ? 'Releases a sweeping conical fan of razor-sharp feathers ahead of Noctis.'
        : `Wider Silver Gale fans with heavier piercing power (Lv.${lv + 1}).`,
  },
  noctis_barrage: {
    id: 'noctis_barrage',
    spiritId: 'noctis',
    name: 'Crescent Barrage',
    tag: 'LOOP',
    color: '#a78bfa',
    maxLevel: 5,
    evolutionName: 'Celestial Halo',
    evolutionDesc: 'Awakened: Loop-Snaps unleash 14 piercing astral feathers & briefly slow nearby flocks!',
    describe: (lv) =>
      lv === 0
        ? 'Closing a loop fires piercing Moon Feathers outward from every loop vertex.'
        : `More vertex feathers, longer Moonbeam ribbon & stronger Loop-Snap (Lv.${lv + 1}).`,
  },
  noctis_gravity: {
    id: 'noctis_gravity',
    spiritId: 'noctis',
    name: 'Nebula Well',
    tag: 'GRAVITY',
    color: '#818cf8',
    maxLevel: 5,
    evolutionName: 'Event Horizon',
    evolutionDesc: 'Awakened: Conjures giant violet black holes that crush hordes before imploding in a supernova!',
    describe: (lv) =>
      lv === 0
        ? 'Summons a swirling cosmic gravity well that pulls enemies inward then implodes in a star-nova.'
        : `Larger Nebula Wells with heavier crush damage & stronger final implosion (Lv.${lv + 1}).`,
  },
  noctis_constellation: {
    id: 'noctis_constellation',
    spiritId: 'noctis',
    name: 'Star Tether',
    tag: 'CONSTELLATION',
    color: '#fef08a',
    maxLevel: 5,
    evolutionName: 'Zodiac Shatter',
    evolutionDesc: 'Awakened: Links up to 8 enemies in a blazing golden zodiac web and shatters all at once!',
    describe: (lv) =>
      lv === 0
        ? 'Links nearby enemies with glowing golden constellation lines and detonates every linked star.'
        : `+1 tethered star target (${lv + 4} foes) with huge constellation shatter damage.`,
  },
  noctis_orbit: {
    id: 'noctis_orbit',
    spiritId: 'noctis',
    name: 'Lunar Moons',
    tag: 'ORBIT',
    color: '#e0e7ff',
    maxLevel: 5,
    evolutionName: 'Eclipse Orrery',
    evolutionDesc: 'Awakened: 4 luminous crescent moons whirl swiftly around Noctis slicing foes & erasing orbs!',
    describe: (lv) =>
      lv === 0
        ? 'Summons silver crescent moons orbiting Noctis that cleave foes & erase hostile orbs on contact.'
        : `Faster, wider Lunar Moons with extra orbiting crescents (Lv.${lv + 1}).`,
  },

  // ======================== SYLVA (BLOSSOM STAG) ========================
  sylva_petals: {
    id: 'sylva_petals',
    spiritId: 'sylva',
    name: 'Blossom Ring',
    tag: 'ORBIT',
    color: '#f9a8d4',
    maxLevel: 5,
    evolutionName: 'Sakura Cyclone',
    evolutionDesc: 'Awakened: Dual swirling cyclone rings of 10 glowing sakura blades shred swarms!',
    describe: (lv) =>
      lv === 0
        ? 'Graceful glowing cherry-blossom petals orbit Sylva, slicing shadows on contact.'
        : `+2 orbiting sakura blades with wider reach & faster cyclone spin (Lv.${lv + 1}).`,
  },
  sylva_spores: {
    id: 'sylva_spores',
    spiritId: 'sylva',
    name: 'Spore Grove',
    tag: 'ZONE',
    color: '#34d399',
    maxLevel: 5,
    evolutionName: 'Ancient Canopy',
    evolutionDesc: 'Awakened: Blooms massive emerald groves along your path that slow, cleanse & heal!',
    describe: (lv) =>
      lv === 0
        ? 'Leaves glowing emerald spore groves behind Sylva that cleanse passing shadows.'
        : `Bigger, longer-lasting Spore Groves with higher cleansing damage (Lv.${lv + 1}).`,
  },
  sylva_thorns: {
    id: 'sylva_thorns',
    spiritId: 'sylva',
    name: 'Starlight Antlers',
    tag: 'FLANK',
    color: '#86efac',
    maxLevel: 5,
    evolutionName: 'Radiant Crown',
    evolutionDesc: 'Awakened: Fires colossal twin emerald-gold crescent antler arcs sweeping both flanks!',
    describe: (lv) =>
      lv === 0
        ? 'Launches twin glowing emerald crescent waves outward to Sylva’s left and right flanks.'
        : `Wider, stronger flanking antler waves with extra pierce (Lv.${lv + 1}).`,
  },
  sylva_sanctuary: {
    id: 'sylva_sanctuary',
    spiritId: 'sylva',
    name: 'Sanctuary Bloom',
    tag: 'LOOP',
    color: '#fde68a',
    maxLevel: 5,
    evolutionName: 'Eden’s Embrace',
    evolutionDesc: 'Awakened: Closed loops bloom lush 5s Eden Gardens dealing heavy damage & strong regen!',
    describe: (lv) =>
      lv === 0
        ? 'Empowers Sylva’s Healing Garden Loop-Snap with stronger regen & wider emerald bloom.'
        : `Longer, deadlier Sanctuary Gardens with faster HP restoration (Lv.${lv + 1}).`,
  },
  sylva_vines: {
    id: 'sylva_vines',
    spiritId: 'sylva',
    name: 'Bramble Lash',
    tag: 'WHIP',
    color: '#10b981',
    maxLevel: 5,
    evolutionName: 'Worldtree Vines',
    evolutionDesc: 'Awakened: Lashes out 4 colossal emerald spirit vines in all directions slowing & shredding packs!',
    describe: (lv) =>
      lv === 0
        ? 'Whips glowing thorny spirit vines through nearby shadows, slowing and dealing crisp burst damage.'
        : `Longer, faster Bramble Lashes striking more clusters per whip (Lv.${lv + 1}).`,
  },
  sylva_pollen: {
    id: 'sylva_pollen',
    spiritId: 'sylva',
    name: 'Monarch Bloom',
    tag: 'SWARM',
    color: '#f472b6',
    maxLevel: 5,
    evolutionName: 'Monarch Migration',
    evolutionDesc: 'Awakened: Releases 6 homing golden-sakura butterflies every burst & restores +6 HP!',
    describe: (lv) =>
      lv === 0
        ? 'Releases glowing sakura butterflies that flutter toward enemies and pop in healing petal bursts.'
        : `+1 homing Blossom Butterfly per wave with stronger petal bursts (Lv.${lv + 1}).`,
  },
  sylva_roots: {
    id: 'sylva_roots',
    spiritId: 'sylva',
    name: 'Sylvan Eruption',
    tag: 'ROOTS',
    color: '#6ee7b7',
    maxLevel: 5,
    evolutionName: 'Emerald Stampede',
    evolutionDesc: 'Awakened: Unleashes a triple diverging fan of cascading crystalline root-spikes ahead!',
    describe: (lv) =>
      lv === 0
        ? 'Causes a cascading line of emerald crystal root-spikes to erupt ahead of Sylva.'
        : `Longer root-spike cascades with wider eruption blasts (Lv.${lv + 1}).`,
  },

  // ======================== AURELIA (ECLIPSE PHOENIX) ========================
  aurelia_pillars: {
    id: 'aurelia_pillars',
    spiritId: 'aurelia',
    name: 'Sunflare Pillars',
    tag: 'SMITE',
    color: '#fbbf24',
    maxLevel: 5,
    evolutionName: 'Solar Judgment',
    evolutionDesc: 'Awakened: Calls down rapid triple Pillars of Golden Light scorching dense flocks!',
    describe: (lv) =>
      lv === 0
        ? 'Calls down blazing vertical Pillars of Golden Light directly onto enemy clusters.'
        : `More frequent, wider Sunflare Pillars with searing Solar Burn (Lv.${lv + 1}).`,
  },
  aurelia_corona: {
    id: 'aurelia_corona',
    spiritId: 'aurelia',
    name: 'Corona Halo',
    tag: 'AURA',
    color: '#fb923c',
    maxLevel: 5,
    evolutionName: 'Dyson Crown',
    evolutionDesc: 'Awakened: Molten-gold solar pulses continuously ignite & vaporize everything nearby!',
    describe: (lv) =>
      lv === 0
        ? 'Radiates rhythmic molten-gold solar rings around Aurelia igniting all nearby shadows.'
        : `Wider Corona Halo pulses with intense Solar Burn damage (Lv.${lv + 1}).`,
  },
  aurelia_embers: {
    id: 'aurelia_embers',
    spiritId: 'aurelia',
    name: 'Phoenix Plumes',
    tag: 'VOLLEY',
    color: '#fb7185',
    maxLevel: 5,
    evolutionName: 'Blazing Ascension',
    evolutionDesc: 'Awakened: Fires blazing 6-plume phoenix arcs exploding in fiery golden bursts!',
    describe: (lv) =>
      lv === 0
        ? 'Launches glowing fiery phoenix plumes ahead that ignite shadows in golden flames.'
        : `+1 Phoenix Plume per volley with heavier impact & burn (Lv.${lv + 1}).`,
  },
  aurelia_eclipse: {
    id: 'aurelia_eclipse',
    spiritId: 'aurelia',
    name: 'Solar Eclipse',
    tag: 'LOOP',
    color: '#fef08a',
    maxLevel: 5,
    evolutionName: 'Supernova Dawn',
    evolutionDesc: 'Awakened: Closed loops erupt in massive double supernovas & call down 4 Solar Pillars!',
    describe: (lv) =>
      lv === 0
        ? 'Enhances Aurelia’s Solar Eclipse Loop-Snap with bonus Light Pillars & burning nova.'
        : `Longer Corona Silk, extra Pillars & massive supernova blast (Lv.${lv + 1}).`,
  },
  aurelia_wings: {
    id: 'aurelia_wings',
    spiritId: 'aurelia',
    name: 'Solar Cyclone',
    tag: 'TORNADO',
    color: '#f97316',
    maxLevel: 5,
    evolutionName: 'Inferno Tempest',
    evolutionDesc: 'Awakened: Summons twin roaming blazing golden fire-whirlwinds carving through swarms!',
    describe: (lv) =>
      lv === 0
        ? 'Launches a roaming blazing fire-cyclone that hunts flocks and ignites everything in its path.'
        : `Larger, faster Solar Cyclones with intense burning vortex damage (Lv.${lv + 1}).`,
  },
  aurelia_flare: {
    id: 'aurelia_flare',
    spiritId: 'aurelia',
    name: 'Supernova Chakram',
    tag: 'BOOMERANG',
    color: '#fde047',
    maxLevel: 5,
    evolutionName: 'Double Corona',
    evolutionDesc: 'Awakened: Fires twin colossal blazing solar rings that boomerang back scorching flocks twice!',
    describe: (lv) =>
      lv === 0
        ? 'Hurls a blazing solar eclipse ring outward that ignites flocks and whips back to Aurelia.'
        : `Wider Supernova Rings with heavier solar burn on both passes (Lv.${lv + 1}).`,
  },
  aurelia_feathers: {
    id: 'aurelia_feathers',
    spiritId: 'aurelia',
    name: 'Molten Rain',
    tag: 'RAIN',
    color: '#fb923c',
    maxLevel: 5,
    evolutionName: 'Skyfire Apocalypse',
    evolutionDesc: 'Awakened: Saturates enemy pockets around Aurelia in nonstop explosive molten sky-feathers!',
    describe: (lv) =>
      lv === 0
        ? 'Rains rapid fiery sky-feathers down onto surrounding shadows in explosive ember bursts.'
        : `Faster Molten Rain barrages with extra burning strikes (Lv.${lv + 1}).`,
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
