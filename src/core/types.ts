export type SpiritId = 'kori' | 'mizu' | 'volt' | 'noctis' | 'sylva' | 'aurelia';

export type MapId =
  | 'whispering_grove'
  | 'astral_nebula'
  | 'sunken_sanctum'
  | 'sakura_shrine'
  | 'solar_citadel';

export type MapObjectKind = 'shrine' | 'spring' | 'current' | 'crystal' | 'pillar';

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
  // Kori (Aurora Fox) exclusive kit (7)
  | 'kori_foxfire'
  | 'kori_mirage'
  | 'kori_pounce'
  | 'kori_flare'
  | 'kori_starfall'
  | 'kori_blink'
  | 'kori_chakram'
  // Mizu (Celestial Koi) exclusive kit (7)
  | 'mizu_tidal'
  | 'mizu_lotus'
  | 'mizu_dragon'
  | 'mizu_whirlpool'
  | 'mizu_geyser'
  | 'mizu_pearls'
  | 'mizu_monsoon'
  // Volt (Abyssal Manta) exclusive kit (7)
  | 'volt_chain'
  | 'volt_pylons'
  | 'volt_plasma'
  | 'volt_cage'
  | 'volt_railgun'
  | 'volt_nova'
  | 'volt_drones'
  // Noctis (Astral Owl) exclusive kit (7)
  | 'noctis_feathers'
  | 'noctis_totem'
  | 'noctis_gale'
  | 'noctis_barrage'
  | 'noctis_gravity'
  | 'noctis_constellation'
  | 'noctis_orbit'
  // Sylva (Blossom Stag) exclusive kit (7)
  | 'sylva_petals'
  | 'sylva_spores'
  | 'sylva_thorns'
  | 'sylva_sanctuary'
  | 'sylva_vines'
  | 'sylva_pollen'
  | 'sylva_roots'
  // Aurelia (Eclipse Phoenix) exclusive kit (7)
  | 'aurelia_pillars'
  | 'aurelia_corona'
  | 'aurelia_embers'
  | 'aurelia_eclipse'
  | 'aurelia_wings'
  | 'aurelia_flare'
  | 'aurelia_feathers'
  // Universal passives
  | 'swiftHarmony'
  | 'silkOverdrive';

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
    | 'needle';
  heading: number;
  zapCd?: number;
  boomerang?: boolean;
  maxLife?: number;
  bounces?: number;
  lastHitId?: number;
}

export interface GemEntity {
  id: number;
  x: number;
  y: number;
  kind: 'xp' | 'essence';
  value: number;
  magnetized: boolean;
}

export interface RelicChestEntity {
  id: number;
  x: number;
  y: number;
  pulse: number;
  bossName: string;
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
  kind: 'vortex' | 'thunderCage' | 'garden' | 'gravity' | 'fireVortex';
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  r: number;
  poly: Vec2[];
  life: number;
  maxLife: number;
  tickCd: number;
  dmg: number;
  color: number;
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

export type GamePhase = 'menu' | 'playing' | 'paused' | 'draft' | 'chest' | 'gameover';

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
  arcs: LightningArc[];
  skyBolts: SkyBoltFx[];
  beams: RotatingBeam[];
  skills: Record<SkillId, number>;
  evolvedSkills: SkillId[];
  orbitAngle: number;
  draftChoices: DraftChoice[];
}

export type GameEvent =
  | { type: 'loop_snap'; x: number; y: number; poly: Vec2[]; hits: number; combo: number; color: number; finisher: string }
  | { type: 'ultimate_cast'; x: number; y: number; name: string; color: number }
  | { type: 'enemy_cleansed'; x: number; y: number; color: number; isBoss: boolean }
  | { type: 'crit_hit'; x: number; y: number; dmg: number }
  | { type: 'chest_opened'; x: number; y: number }
  | { type: 'shockwave'; x: number; y: number; maxR: number; color: number }
  | { type: 'burst'; x: number; y: number; color: number; count: number }
  | { type: 'player_hit'; x: number; y: number }
  | { type: 'gem_pickup'; kind: 'xp' | 'essence' }
  | { type: 'level_up'; level: number }
  | { type: 'biome_shift'; biomeName: string }
  | { type: 'boss_spawn'; name: string }
  | { type: 'shrine_activated'; x: number; y: number; buffLabel: string; color: number }
  | { type: 'crystal_shattered'; x: number; y: number; color: number }
  | { type: 'map_event_start'; title: string; color: number }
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
