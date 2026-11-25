export type NodeType = 'circle' | 'diamond' | 'square';

export interface GridNode {
  id: string;
  row: number;
  col: number;
  type: NodeType;
  level: number;
}

export interface GhostHop {
  /** Timestamp in milliseconds relative to the start of the loop (0 .. loopDurationMs) */
  timeMs: number;
  nodeId: string;
}

export interface GhostLoop {
  id: string;
  slotIndex: number;
  color: string;
  /** Duration of this ghost's loop in milliseconds */
  durationMs: number;
  hops: GhostHop[];
}

export type CollisionKind = 'sync' | 'paradox';

export interface CollisionEvent {
  kind: CollisionKind;
  timeMs: number;
  x: number;
  y: number;
  multiplier: number;
  energyAwarded: number;
  ghostIds: string[];
}

export interface GameState {
  energy: number;
  energyPerSec: number;
  loopDurationMs: number;
  currentLoopTimeMs: number;
  maxGhostSlots: number;
  paradoxCharge: number; // 0..1
  gridSize: number;
  nodes: GridNode[];
  ghosts: GhostLoop[];
  recordingSlotIndex: number | null;
}
