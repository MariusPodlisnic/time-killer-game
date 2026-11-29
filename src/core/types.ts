export type SpiritId = 'kori' | 'mizu' | 'volt';

export type SkillId =
  | 'petals'
  | 'silkLightning'
  | 'echoPulse'
  | 'starfall'
  | 'spiritLanterns'
  | 'swiftHarmony';

export type SanctuaryUpgradeId =
  | 'vitality'
  | 'silkReach'
  | 'astralMight'
  | 'magnetPull'
  | 'essenceGreed'
  | 'shrineRate';

export type EnemyKind = 'moth' | 'crow' | 'beetle' | 'boss';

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
  signatureAttackName: string;
  signatureAttackDesc: string;
  loopFinisherName: string;
  loopFinisherDesc: string;
}

export interface SkillDefinition {
  id: SkillId;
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
  id: string;
  name: string;
  startSec: number;
  bgCenter: number;
  bgEdge: number;
  gridColor: number;
  ambientColor: number;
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
}

export interface GemEntity {
  id: number;
  x: number;
  y: number;
  kind: 'xp' | 'essence';
  value: number;
  magnetized: boolean;
}

export interface ActiveZone {
  id: number;
  kind: 'vortex' | 'thunderCage';
  x: number;
  y: number;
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
}

export interface DraftChoice {
  skillId: SkillId;
  currentLevel: number;
  nextLevel: number;
  isEvolution: boolean;
}

export interface SaveData {
  version: number;
  essence: number;
  bestSec: number;
  bestSnap: number;
  selectedSpirit: SpiritId;
  unlockedSpirits: SpiritId[];
  upgrades: Record<SanctuaryUpgradeId, number>;
  lastShrineClaimMs: number;
  removeAds: boolean;
}

export type GamePhase = 'menu' | 'playing' | 'draft' | 'gameover';

export interface RunState {
  phase: GamePhase;
  spiritId: SpiritId;
  runSec: number;
  biomeIndex: number;
  kills: number;
  bestSnap: number;
  flowCombo: number;
  flowTimerSec: number;
  runEssence: number;
  level: number;
  xp: number;
  xpNeed: number;
  reviveUsed: boolean;
  rerollsLeft: number;
  player: PlayerEntity;
  ribbon: Vec2[];
  enemies: EnemyEntity[];
  projectiles: ProjectileEntity[];
  gems: GemEntity[];
  zones: ActiveZone[];
  arcs: LightningArc[];
  skills: Record<SkillId, number>;
  evolvedSkills: SkillId[];
  bladeAngle: number;
  draftChoices: DraftChoice[];
}

export type GameEvent =
  | { type: 'loop_snap'; x: number; y: number; poly: Vec2[]; hits: number; combo: number; color: number; finisher: string }
  | { type: 'enemy_cleansed'; x: number; y: number; color: number; isBoss: boolean }
  | { type: 'shockwave'; x: number; y: number; maxR: number; color: number }
  | { type: 'player_hit'; x: number; y: number }
  | { type: 'gem_pickup'; kind: 'xp' | 'essence' }
  | { type: 'level_up'; level: number }
  | { type: 'biome_shift'; biomeName: string }
  | { type: 'boss_spawn'; name: string }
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
