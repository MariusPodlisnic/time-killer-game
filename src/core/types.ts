export type SpiritId = 'kori' | 'mizu' | 'volt' | 'noctis' | 'sylva' | 'aurelia';

export type MapId =
  | 'whispering_grove'
  | 'astral_nebula'
  | 'sunken_sanctum'
  | 'sakura_shrine'
  | 'solar_citadel';

export type MapObjectKind =
  | 'shrine'
  | 'spring'
  | 'current'
  | 'crystal'
  | 'pillar'
  | 'blood_altar'
  | 'greed_bell';

export type ShrineBuffKind = 'fury' | 'haste' | 'magnet';

export type MapEventKind = 'firefly_migration' | 'meteor_shower' | 'ritual_circle';

export type RibbonSkinId = 'default' | 'sakura' | 'gold' | 'void' | 'prismatic';

export type DailyMutatorId = 'hyper_ribbon' | 'swarm_fest' | 'boss_rush' | 'overclock';

export interface DailyChallenge {
  dateKey: string;
  mutatorId: DailyMutatorId;
  title: string;
  description: string;
  bonusEssence: number;
}

export interface RibbonSkinDefinition {
  id: RibbonSkinId;
  name: string;
  description: string;
  cost: number;
  primaryColor: number;
  secondaryColor: number;
  hexPrimary: string;
  hexSecondary: string;
  animatedRainbow?: boolean;
}

export interface MilestoneDefinition {
  id: string;
  title: string;
  description: string;
  rewardEssence: number;
  target: number;
  progress: (save: SaveData) => number;
}

export type SkillId =
  // Kori — Assassin (15: 4 Melee · 4 Kunai · 4 Shadow Marks · 3 Defense)
  | 'kori_twinfang'
  | 'kori_flicker'
  | 'kori_vortex'
  | 'kori_guillotine'
  | 'kori_kunai'
  | 'kori_ricochet'
  | 'kori_yoyo'
  | 'kori_caltrops'
  | 'kori_unseen'
  | 'kori_detonation'
  | 'kori_mimic'
  | 'kori_chains'
  | 'kori_smoke'
  | 'kori_ward'
  | 'kori_siphon'
  // Mizu — Cryomancer / Glacial Weaver (13: 5 Lances · 4 Fields · 4 Cryo)
  | 'mizu_lance'
  | 'mizu_volley'
  | 'mizu_orb'
  | 'mizu_impale'
  | 'mizu_hail'
  | 'mizu_nova'
  | 'mizu_blizzard'
  | 'mizu_wall'
  | 'mizu_crevasse'
  | 'mizu_embrace'
  | 'mizu_orbitals'
  | 'mizu_stasis'
  | 'mizu_avalanche'
  // Volt — Electromancer / Arc-Tech Artillerist (14: 4 Arcs · 4 Prisms · 3 Railguns · 3 Overdrive)
  | 'volt_chain'
  | 'volt_plasma'
  | 'volt_storm'
  | 'volt_spark'
  | 'volt_prism'
  | 'volt_lenses'
  | 'volt_tribeam'
  | 'volt_mirror'
  | 'volt_railgun'
  | 'volt_gauss'
  | 'volt_magnetar'
  | 'volt_faraday'
  | 'volt_blink'
  | 'volt_overclock'
  // Noctis — Arcane Artificer / Shadow-Engineer (14: 5 Turrets · 3 Golems · 3 Artillery · 3 Architect)
  | 'noctis_ballista'
  | 'noctis_gatling'
  | 'noctis_tesla'
  | 'noctis_brazier'
  | 'noctis_gravity'
  | 'noctis_golem'
  | 'noctis_mites'
  | 'noctis_crystal'
  | 'noctis_mortar'
  | 'noctis_mines'
  | 'noctis_starfall'
  | 'noctis_recall'
  | 'noctis_conduit'
  | 'noctis_salvage'
  // Sylva — Juggernaut Titan (14: 5 Axes · 5 Earth Slams · 4 Juggernaut Tank)
  | 'sylva_cleave'
  | 'sylva_helix'
  | 'sylva_guillotine'
  | 'sylva_maelstrom'
  | 'sylva_rend'
  | 'sylva_tectonic'
  | 'sylva_fissure'
  | 'sylva_leap'
  | 'sylva_stride'
  | 'sylva_upheaval'
  | 'sylva_haymaker'
  | 'sylva_bulwark'
  | 'sylva_juggernaut'
  | 'sylva_bellow'
  // Aurelia — Pyromancer / Solar Archmage (13: 5 Fireballs · 4 Meteors · 4 Pyromancy)
  | 'aurelia_pyroblast'
  | 'aurelia_magma'
  | 'aurelia_living_bomb'
  | 'aurelia_breath'
  | 'aurelia_wisps'
  | 'aurelia_meteor'
  | 'aurelia_shower'
  | 'aurelia_beam'
  | 'aurelia_comet'
  | 'aurelia_nova'
  | 'aurelia_wall'
  | 'aurelia_hydra'
  | 'aurelia_phoenix'
  // Universal Build-Defining Keystones (6)
  | 'swiftHarmony'
  | 'silkOverdrive'
  | 'arcaneHaste'
  | 'titanReach'
  | 'echoCast'
  | 'reaperCrit';

export type SanctuaryUpgradeId =
  | 'vitality'
  | 'silkReach'
  | 'astralMight'
  | 'magnetPull'
  | 'essenceGreed'
  | 'shrineRate'
  | 'startingBoon'
  | 'freeRerolls'
  | 'critResonance'
  | 'bossBounty';

export type EnemyKind =
  | 'moth'
  | 'crow'
  | 'beetle'
  | 'splitter'
  | 'caster'
  | 'mite'
  | 'bramble'
  | 'pulsar'
  | 'nautilus'
  | 'oni_mask'
  | 'sun_golem'
  | 'thief'
  | 'boss';

export type BossVariant = 'serpent' | 'boar' | 'mantis';

export interface Vec2 {
  x: number;
  y: number;
}

export interface SpiritDefinition {
  id: SpiritId;
  name: string;
  title: string;
  classRole: string;
  classPassiveName: string;
  classPassiveDesc: string;
  animal: string;
  unlockCost: number;
  primaryColor: number;
  secondaryColor: number;
  hexPrimary: string;
  hexSecondary: string;
  baseHp: number;
  baseSpeed: number;
  ribbonBonus: number;
  draftCards?: number;
  essenceBonus?: number;
  starterSkill: SkillId;
  ultimateName: string;
  ultimateDesc: string;
  loopFinisherName: string;
  loopFinisherDesc: string;
}

export interface SkillDefinition {
  id: SkillId;
  /** If set, this ability belongs exclusively to that Spirit Animal */
  spiritId?: SpiritId;
  /** Optional class kit pillar category (e.g. 'Melee', 'Kunai', 'Marks') */
  category?: string;
  name: string;
  tag: string;
  color: string;
  maxLevel: number;
  evolutionName?: string;
  evolutionDesc?: string;
  describe: (currentLevel: number) => string;
}

export interface SanctuaryUpgradeDefinition {
  id: SanctuaryUpgradeId;
  name: string;
  description: string;
  baseCost: number;
  costScale: number;
  maxLevel: number;
}

export interface BiomeDefinition {
  id: MapId;
  name: string;
  themeLabel: string;
  tagline: string;
  traitLabel: string;
  hexAccent: string;
  startSec: number;
  bgCenter: number;
  bgEdge: number;
  gridColor: number;
  ambientColor: number;
  terrainColor: number;
  accentColor: number;
  preferredEvent: MapEventKind;
  signatureEnemy: EnemyKind;
  signatureEnemyName: string;
  biomeRoster: EnemyKind[];
  enemyTint: number;
}

export interface MapObjectEntity {
  id: number;
  kind: MapObjectKind;
  x: number;
  y: number;
  r: number;
  /** Direction vector for slipstream currents */
  dirX: number;
  dirY: number;
  /** HP for destructible crystals */
  hp: number;
  maxHp: number;
  /** Remaining healing pool energy for springs */
  energy: number;
  maxEnergy: number;
  /** Whether shrine has been activated */
  activated: boolean;
  /** 0..1 attunement progress for shrines */
  charge: number;
  color: number;
  animPhase: number;
  hitFlash: number;
}

export interface ShrineBuff {
  kind: ShrineBuffKind;
  label: string;
  remainingSec: number;
  color: string;
}

export interface EventFirefly {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  color: number;
}

export interface EventMeteor {
  id: number;
  x: number;
  y: number;
  r: number;
  delay: number;
  maxDelay: number;
  color: number;
}

export interface ActiveMapEvent {
  kind: MapEventKind;
  title: string;
  subtitle: string;
  remainingSec: number;
  maxSec: number;
  alertSec: number;
  x: number;
  y: number;
  r: number;
  progress: number;
  targetProgress: number;
  color: number;
  fireflies: EventFirefly[];
  meteors: EventMeteor[];
  spawnCd: number;
}

export interface PlayerEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number;
  r: number;
  hp: number;
  maxHp: number;
  invulnSec: number;
}

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  bossVariant?: BossVariant;
  bossName?: string;
  bossPhase?: 1 | 2;
  isFinalBoss?: boolean;
  dropCd?: number;
  bossTail?: Vec2[];
  chargePhase?: 'idle' | 'telegraph' | 'charging';
  chargeTimer?: number;
  chargeDirX?: number;
  chargeDirY?: number;
  /** Dynamic AI state for normal enemies (e.g. crow dive, wraith cast) */
  aiState?: 'approach' | 'telegraph' | 'action' | 'recover';
  aiTimer?: number;
  aimDirX?: number;
  aimDirY?: number;
  /** Individual animation phase so flocks flap/bob organically out of sync */
  animPhase: number;
  /** Smooth elastic knockback impulse */
  kbVx: number;
  kbVy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  maxHp: number;
  speed: number;
  color: number;
  rot: number;
  hitFlash: number;
  soakedSec: number;
  burnSec: number;
  burnDps: number;
  /** Kori Assassin Shadow Mark duration, stacks (1..5), hit counter & debuffs */
  markSec?: number;
  markStacks?: number;
  markHits?: number;
  armorShredSec?: number;
  markSlowSec?: number;
  /** Sylva Juggernaut statuses: Deep Bleed, Stun, Fear & Warlord Weaken */
  bleedSec?: number;
  bleedDps?: number;
  stunSec?: number;
  fearSec?: number;
  weakenedSec?: number;
  /** Noctis Shadow-Engineer statuses: Gravity-Well slow (2x Mortar bonus!), Hellfire death-blast & Golem taunt */
  gravitySlowSec?: number;
  hellfireBurn?: boolean;
  tauntedBySummonId?: number;
  tauntSec?: number;
  /** Aurelia Pyromancer statuses: Burn stacks (Combusts at 5!), Living Bomb fuse & Molten Ground exposure */
  burnStacks?: number;
  livingBombSec?: number;
  livingBombDmg?: number;
  onMoltenSec?: number;
  /** Mizu Cryomancer statuses: Chill stacks (Freezes at 3!), Solid Ice Frozen, Boss/Elite Brittle, Crevasse +40% vuln & Winter's Embrace exposure */
  chillStacks?: number;
  frozenSec?: number;
  brittleSec?: number;
  crevasseVulnSec?: number;
  embraceTime?: number;
  /** Volt Electromancer statuses: Static Charge stacks (5 -> Arc Discharge + -15% armor), Solaris Mirror & Magnetar crit lock */
  staticStacks?: number;
  staticSec?: number;
  underMirrorSec?: number;
  magnetarPulledSec?: number;
  xpValue: number;
  shootCd: number;
}

export interface ProjectileEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dmg: number;
  color: number;
  life: number;
  homing: boolean;
  friendly: boolean;
  pierce: number;
  style:
    | 'orb'
    | 'foxfire'
    | 'slash'
    | 'plasma'
    | 'feather'
    | 'ember'
    | 'bossOrb'
    | 'chakram'
    | 'pearl'
    | 'butterfly'
    | 'needle'
    | 'bolt'
    | 'icicle'
    | 'fireball'
    | 'kunai'
    | 'mortarShell';
  heading: number;
  zapCd?: number;
  boomerang?: boolean;
  maxLife?: number;
  bounces?: number;
  lastHitId?: number;
  explodeR?: number;
  frostShatter?: boolean;
  appliesMark?: boolean;
  /** Extra crit chance on this projectile (e.g. Razor Kunai +25%) */
  critBonus?: number;
  /** Bounces off viewport boundaries and prioritizes Marked foes (Ricochet Kunai) */
  screenBounce?: boolean;
  bounceDmgStep?: number;
  /** Spiral Return / Yo-Yo Kunai state machine */
  yoyoPhase?: 'out' | 'pause' | 'return';
  yoyoTimer?: number;
  yoyoPull?: boolean;
  yoyoHitIds?: number[];
  /** Guillotine Crescent: +50% dmg per Shadow Mark & instant detonation */
  guillotineBonus?: boolean;
  /** Homing Needle Swarm: hunts Marked foes, splits & extends mark duration */
  targetMarkedOnly?: boolean;
  splitOnHit?: boolean;
  extendMarkSec?: number;
  /** Sylva Twin-Axe Maelstrom expanding spiral axes + Sunder Fissure shrapnel */
  spiralAxe?: boolean;
  spiralOriginAngle?: number;
  spiralTime?: number;
  spiralShredArmor?: boolean;
  spiralBleed?: boolean;
  shrapnelOnKill?: boolean;
  /** Noctis construct projectiles: elite explosions, knockback stalling, armor shred & Conduit overshield siphon */
  explodeElite?: boolean;
  knockbackForce?: number;
  shredArmor?: boolean;
  fromConstruct?: boolean;
  /** Aurelia Pyromancer projectiles: Burn stacks, Molten Ground craters, crit double-blast, Rolling Magma, Rolling Meteor & Blue-Fire Wall split */
  burnStacksToApply?: number;
  leaveMoltenGround?: boolean;
  critDoubleBlast?: boolean;
  isFireball?: boolean;
  blueFire?: boolean;
  magmaBouncesLeft?: number;
  magmaBounceCd?: number;
  magmaBlastR?: number;
  magmaPull?: boolean;
  magmaSplit?: boolean;
  rollingMeteor?: boolean;
  meteorTrailCd?: number;
  /** Mizu Cryomancer projectiles: Ice Splinters, Prism Wall 3x refraction, Glacial Lance shatter & Frozen Orb */
  isIceSplinter?: boolean;
  canRefract?: boolean;
  refracted?: boolean;
  chillStacksToApply?: number;
  shatterFrozen?: boolean;
  infinitePierceFrozen?: boolean;
  splitMiniSplinters?: boolean;
  freezeAtTwoChill?: boolean;
  frozenOrb?: boolean;
  orbSprayCd?: number;
  orbSprayAng?: number;
  orbShatterEnd?: boolean;
  /** Volt Electromancer projectiles: Spark Surge ground skitter, Gauss tungsten needles, Ball Lightning pull & death-sparks */
  isVoltSpark?: boolean;
  isGaussNeedle?: boolean;
  gaussExplosive?: boolean;
  plasmaPull?: boolean;
  plasmaExplodeSparks?: boolean;
  voltErraticTimer?: number;
}

export interface GemEntity {
  id: number;
  x: number;
  y: number;
  kind: 'xp' | 'essence' | 'shard' | 'gear' | 'cinder';
  value: number;
  magnetized: boolean;
}

export interface RelicChestEntity {
  id: number;
  x: number;
  y: number;
  pulse: number;
  bossName: string;
  pickupDelaySec?: number;
}

export interface ChestReward {
  bossName: string;
  essenceBonus: number;
  healedHp: number;
  upgradedSkillId: SkillId | null;
  newLevel: number;
  isEvolution: boolean;
}

export interface MirageClone {
  id: number;
  x: number;
  y: number;
  heading: number;
  life: number;
  maxLife: number;
  blastR: number;
  dmg: number;
  color: number;
}

export interface LotusMine {
  id: number;
  x: number;
  y: number;
  r: number;
  blastR: number;
  dmg: number;
  life: number;
  pulse: number;
  color: number;
}

export interface SpiritDragonEntity {
  id: number;
  x: number;
  y: number;
  heading: number;
  speed: number;
  dmg: number;
  color: number;
  secondaryColor: number;
  tail: Vec2[];
  hitCd: number;
}

export interface StormPylon {
  id: number;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  dmg: number;
  color: number;
}

export interface StarTotem {
  id: number;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  cd: number;
  dmg: number;
  color: number;
}

export interface ActiveZone {
  id: number;
  kind:
    | 'vortex'
    | 'thunderCage'
    | 'garden'
    | 'gravity'
    | 'fireVortex'
    | 'blizzard'
    | 'caltrops'
    | 'smoke'
    | 'rupture'
    | 'moltenCrater'
    | 'rockWall'
    | 'volcanicTelegraph'
    | 'tarPuddle'
    | 'scorchedEarth'
    | 'mortarTelegraph'
    | 'starfallBeacon'
    | 'radiationZone'
    | 'moltenGround'
    | 'meteorRune'
    | 'solarBeam'
    | 'flameWall'
    | 'iceShards'
    | 'frostPatch'
    | 'prismWall'
    | 'crevasseTelegraph'
    | 'stormCloud'
    | 'shockPatch'
    | 'plasmaScar'
    | 'solarisMirror'
    | 'railTelegraph'
    | 'ionTrail'
    | 'magnetarPull'
    | 'blinkFence';
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  vx?: number;
  vy?: number;
  r: number;
  poly: Vec2[];
  life: number;
  maxLife: number;
  tickCd: number;
  dmg: number;
  color: number;
  /** Optional chain flag for Volcanic Upheaval */
  canChain?: boolean;
  /** Optional target tracking & wave count for Starfall Target-Painter / Siege Mortar / Solar Beam / Cataclysmic Meteor / Blizzard / Prism Wall / Volt */
  targetEnemyId?: number;
  remainingWaves?: number;
  fromConstruct?: boolean;
  scarCd?: number;
  moltenDur?: number;
  meteorPull?: boolean;
  boulderCd?: number;
  wallFreeze?: boolean;
  wallExplode?: boolean;
  aimAngle?: number;
  railBurst?: number;
  railSonicBoom?: boolean;
  mirrorStripArmor?: boolean;
  mirrorNovaKill?: boolean;
  stormArcPrisms?: boolean;
  magnetarCrit?: boolean;
}

export type SummonKind =
  | 'ballista'
  | 'gatling'
  | 'tesla'
  | 'brazier'
  | 'gravityTurret'
  | 'mortar'
  | 'golem'
  | 'emberMite'
  | 'crystalGolem'
  | 'mineLayer'
  | 'shadowMine'
  | 'fireWisp'
  | 'hydra'
  | 'prism'
  | 'arcMine'
  | 'sigil'
  | 'banner';

export interface SummonEntity {
  id: number;
  kind: SummonKind;
  x: number;
  y: number;
  aimAngle: number;
  life: number;
  maxLife: number;
  cd: number;
  dmg: number;
  r: number;
  color: number;
  overchargedSec: number;
  recoil: number;
  evolved?: boolean;
  /** Noctis & Aurelia construct fields */
  hp?: number;
  maxHp?: number;
  shotCount?: number;
  tauntCd?: number;
  orbitIdx?: number;
  overclockedAura?: boolean;
  permanent?: boolean;
  wispState?: 'orbit' | 'chase';
  heads?: number;
  blueFire?: boolean;
}

export type SpellFxKind =
  | 'melee_arc'
  | 'x_slash'
  | 'earth_crater'
  | 'ice_shatter'
  | 'meteor_drop'
  | 'rail_beam'
  | 'emp_grid'
  | 'chain_hook'
  | 'falling_sword'
  | 'fire_blast';

export interface SpellFxEntity {
  id: number;
  kind: SpellFxKind;
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  angle: number;
  r: number;
  color: number;
  life: number;
  maxLife: number;
}

export interface LightningArc {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: number;
  life: number;
  width?: number;
}

export interface SkyBoltFx {
  x: number;
  y: number;
  color: number;
  life: number;
}

export interface RotatingBeam {
  angle: number;
  length: number;
  color: number;
}

export interface DraftChoice {
  skillId: SkillId;
  currentLevel: number;
  nextLevel: number;
  isEvolution: boolean;
}

export interface UserSettings {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  hapticsEnabled: boolean;
  reducedMotion: boolean;
}

export interface SaveData {
  version: number;
  essence: number;
  bestSec: number;
  bestSnap: number;
  totalKills: number;
  totalSnaps: number;
  totalBosses: number;
  selectedSpirit: SpiritId;
  unlockedSpirits: SpiritId[];
  selectedMap: MapId;
  selectedRibbon: RibbonSkinId;
  unlockedRibbons: RibbonSkinId[];
  upgrades: Record<SanctuaryUpgradeId, number>;
  lastShrineClaimMs: number;
  loginStreak: number;
  lastLoginClaimDate: string | null;
  completedDailyDate: string | null;
  claimedMilestones: string[];
  discoveredEvolutions: SkillId[];
  cleansedBosses: BossVariant[];
  maxAscensionUnlocked: number;
  selectedAscension: number;
  settings: UserSettings;
  removeAds: boolean;
}

export type GamePhase = 'menu' | 'playing' | 'paused' | 'draft' | 'chest' | 'victory' | 'gameover';

export interface LoopPreviewState {
  anchor: Vec2;
  centroid: Vec2;
  count: number;
  enemyIds: number[];
}

export interface RunState {
  phase: GamePhase;
  spiritId: SpiritId;
  ribbonSkinId: RibbonSkinId;
  ascensionLevel: number;
  ascensionUnlockedThisRun: boolean;
  dailyChallenge: DailyChallenge | null;
  dailyCompletedThisRun: boolean;
  runSec: number;
  mapId: MapId;
  biomeIndex: number;
  mapObjects: MapObjectEntity[];
  activeEvent: ActiveMapEvent | null;
  shrineBuff: ShrineBuff | null;
  slipstreamSec: number;
  slipstreamDirX: number;
  slipstreamDirY: number;
  dashCd: number;
  dashMaxCd: number;
  dashActiveSec: number;
  dashDirX: number;
  dashDirY: number;
  feverGauge: number; // 0..100
  feverSec: number; // >0 while Silk Fever Overdrive is blazing
  bloodPactStacks: number; // Permanent Blood Altar risk-reward stacks
  greedFrenzySec: number; // >0 while Bell of Greed 2x spawn challenge is active
  chestAlertSec: number; // >0 while displaying the "Boss Relic Chest Dropped" herald banner
  chestAlertLabel: string;
  finalBossSpawned: boolean;
  endlessMode: boolean;
  loopPreview: LoopPreviewState | null;
  kills: number;
  bestSnap: number;
  flowCombo: number;
  flowTimerSec: number;
  runEssence: number;
  level: number;
  xp: number;
  xpNeed: number;
  reviveUsed: boolean;
  freeRerollsLeft: number;
  pendingStartingDrafts: number;
  ultimateCharge: number; // 0..1
  ultimateActiveSec: number;
  timeSlowSec: number;
  player: PlayerEntity;
  ribbon: Vec2[];
  enemies: EnemyEntity[];
  projectiles: ProjectileEntity[];
  gems: GemEntity[];
  chests: RelicChestEntity[];
  pendingChestReward: ChestReward | null;
  clones: MirageClone[];
  lotuses: LotusMine[];
  dragons: SpiritDragonEntity[];
  pylons: StormPylon[];
  totems: StarTotem[];
  zones: ActiveZone[];
  summons: SummonEntity[];
  spellFx: SpellFxEntity[];
  arcs: LightningArc[];
  shadowLinks: Array<{ x1: number; y1: number; x2: number; y2: number; life: number }>;
  skyBolts: SkyBoltFx[];
  beams: RotatingBeam[];
  furyGauge: number; // 0..1 Warrior Fury / Class meter
  arcaneCastCount: number;
  commandTargetId: number | null;
  shadowShardStacks: number; // Kori Soul Siphon Brand stacking move/attack speed buff
  shadowShardSec: number;
  wardCharges: number; // Kori Phantom Substitution active damage-blocking charges
  wardMaxCharges: number;
  smokeCloakSec: number; // Kori Smoke Bomb Veil brief phase-cloak invulnerability + speed
  gritGauge: number; // Sylva Haymaker stored incoming damage (True Damage burst + shield!)
  gritMax: number;
  stoneShield: number; // Sylva decaying Stone Barrier overheal/Grit shield
  rampageSec: number; // Sylva Unstoppable Juggernaut collision bulldozer state
  leapAirSec: number; // Sylva Cataclysmic Leap invulnerable airborne arc
  bellowArmorSec: number; // Sylva Warlord's Bellow +50% Armor buff
  helixSpinSec: number; // Sylva Counter-Helix active spin visual + +25% Armor
  sylvaArmor: number; // Live computed Armor
  arcaneShield: number; // Noctis Arcane Conduit 15% overshield siphoned from constructs
  scrapGears: number; // Noctis Scrap Salvage permanent +0.5% Construct Damage stacks
  crystalHasteSec: number; // Noctis Soul-Crystal Golem +10% attack speed buff on 10 XP gems
  crystalGemCount: number; // XP gems harvested toward next Crystal Haste trigger
  conduitLinks: Array<{ x1: number; y1: number; x2: number; y2: number; kind: 'conduit' | 'teslaFence' | 'prismTripwire' }>;
  heatGauge: number; // Aurelia Stoke the Flame 0..100 (+40% AoE, +25% CDR, 2x fireball blast at 100%!)
  phoenixFormSec: number; // Aurelia Phoenix Ascension 3s invulnerable rebirth flight
  phoenixRebirthCd: number; // 60s -> 35s rebirth cooldown
  novaSpeedSec: number; // Aurelia Inferno Nova +20% movement speed window
  novaRings: Array<{ x: number; y: number; r: number; maxR: number; color: number; alpha: number }>;
  rimeFocus: number; // Mizu Glacial Refraction 0..50 stacks (+1% proj speed & +2% crit dmg per stack!)
  shatterCount: number; // Total Shatter bursts -> triggers Avalanche Resonance every 8th->4th!
  stasisSec: number; // Mizu Absolute Zero Stasis 1.5s crystal tomb invuln + regen
  stasisCd: number; // 25s -> 15s cooldown
  stasisHasteSec: number; // 3.0s of +50% cooldown speed upon emerging!
  kineticCharge: number; // Volt Kinetic Suit Capacitor 0..100 (100% -> next Railgun/Lightning double-casts + EMP pulse!)
  faradayReady: boolean; // Volt Faraday Cage Shield intact state
  faradayCd: number; // 8.0s -> 3.5s recharge countdown
  overdriveSec: number; // Volt Overclock Capacitor active Overdrive duration (3s -> 5s)
  overdriveCd: number; // 10s -> 6s cycle cooldown
  blinkCd: number; // Volt Arc-Blink Surge emergency cooldown
  blinkSpeedSec: number; // +40% move speed window after Arc-Blink
  gaussSpeedStacks: number; // +2% move speed per Gauss hit (up to 15 = +30%)
  gaussSpeedSec: number; // Decay window for Gauss speed stacks
  voltLensSweepSec: number; // Active 0.8s sweep window for Orbital Laser-Lens Array
  voltLensAngle: number; // Live orbit angle for Orbital Laser-Lens Array
  skills: Record<SkillId, number>;
  evolvedSkills: SkillId[];
  orbitAngle: number;
  draftChoices: DraftChoice[];
}

export type CombatSfxKind = 'slash' | 'ballista' | 'explosion' | 'ice' | 'electric' | 'slam';

export type GameEvent =
  | { type: 'sfx'; kind: CombatSfxKind }
  | { type: 'loop_snap'; x: number; y: number; poly: Vec2[]; hits: number; combo: number; color: number; finisher: string }
  | { type: 'ultimate_cast'; x: number; y: number; name: string; color: number }
  | { type: 'dash'; x: number; y: number; dirX: number; dirY: number; color: number }
  | { type: 'perfect_dodge'; x: number; y: number }
  | { type: 'fever_start'; x: number; y: number }
  | { type: 'setpiece'; title: string; color: number }
  | { type: 'boss_phase2'; x: number; y: number; name: string }
  | { type: 'blood_pact'; x: number; y: number; stacks: number }
  | { type: 'greed_bell'; x: number; y: number; active: boolean }
  | { type: 'realm_conquered'; realmName: string; bonusEssence: number }
  | { type: 'enemy_cleansed'; x: number; y: number; color: number; isBoss: boolean }
  | { type: 'crit_hit'; x: number; y: number; dmg: number }
  | { type: 'chest_dropped'; x: number; y: number; bossName: string }
  | { type: 'chest_opened'; x: number; y: number }
  | { type: 'shockwave'; x: number; y: number; maxR: number; color: number }
  | { type: 'burst'; x: number; y: number; color: number; count: number }
  | { type: 'ward_block'; x: number; y: number; kind: 'substitute' | 'smoke' | 'evade' }
  | { type: 'player_hit'; x: number; y: number }
  | { type: 'gem_pickup'; kind: 'xp' | 'essence' | 'shard' | 'gear' | 'cinder' }
  | { type: 'level_up'; level: number }
  | { type: 'biome_shift'; biomeName: string }
  | { type: 'boss_spawn'; name: string }
  | { type: 'shrine_activated'; x: number; y: number; buffLabel: string; color: number }
  | { type: 'crystal_shattered'; x: number; y: number; color: number }
  | { type: 'map_event_start'; title: string; subtitle: string; x: number; y: number; color: number }
  | { type: 'map_event_complete'; title: string; x: number; y: number; color: number }
  | { type: 'run_over'; essenceEarned: number };

export interface GameEventBus {
  on<T extends GameEvent['type']>(
    type: T,
    listener: (event: Extract<GameEvent, { type: T }>) => void,
  ): () => void;
  onAny(listener: (event: GameEvent) => void): () => void;
  emit(event: GameEvent): void;
  clear(): void;
}
