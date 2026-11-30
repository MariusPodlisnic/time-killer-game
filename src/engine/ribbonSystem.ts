import type { Vec2 } from '../core/types';

export function segmentsIntersect(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const ccw = (p1: Vec2, p2: Vec2, p3: Vec2) =>
    (p3.y - p1.y) * (p2.x - p1.x) > (p2.y - p1.y) * (p3.x - p1.x);
  return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
}

export function pointInPolygon(px: number, py: number, poly: readonly Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const crosses =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-6) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

export function polygonCentroid(poly: readonly Vec2[]): { x: number; y: number; radius: number } {
  if (poly.length === 0) return { x: 0, y: 0, radius: 60 };
  let sx = 0;
  let sy = 0;
  for (const p of poly) {
    sx += p.x;
    sy += p.y;
  }
  const cx = sx / poly.length;
  const cy = sy / poly.length;
  let maxDist = 48;
  for (const p of poly) {
    const d = Math.hypot(p.x - cx, p.y - cy);
    if (d > maxDist) maxDist = d;
  }
  return { x: cx, y: cy, radius: Math.min(220, maxDist) };
}

/**
 * Checks whether the newest ribbon segment crosses an earlier segment to form a closed loop.
 * Returns the closed polygon vertices when a snap occurs, or null otherwise.
 */
export function detectRibbonLoop(ribbon: readonly Vec2[], minGapPoints = 10): Vec2[] | null {
  const n = ribbon.length;
  if (n < minGapPoints + 3) return null;

  const a = ribbon[n - 2];
  const b = ribbon[n - 1];
  for (let i = 0; i < n - minGapPoints - 1; i++) {
    if (segmentsIntersect(a, b, ribbon[i], ribbon[i + 1])) {
      return ribbon.slice(i + 1);
    }
  }
  return null;
}

/**
 * Finds the nearest candidate almost-closed ribbon polygon when the player curves back
 * within `maxCloseDist` of an earlier silk point, enabling a live Loop-Snap preview!
 */
export function findLoopPreviewPolygon(
  ribbon: readonly Vec2[],
  maxCloseDist = 175,
  minGapPoints = 8,
): { poly: Vec2[]; anchor: Vec2 } | null {
  const n = ribbon.length;
  if (n < minGapPoints + 3) return null;

  const head = ribbon[n - 1];
  let bestIdx = -1;
  let bestDist = maxCloseDist;
  for (let i = 0; i < n - minGapPoints; i++) {
    const d = Math.hypot(head.x - ribbon[i].x, head.y - ribbon[i].y);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  if (bestIdx < 0) return null;
  return {
    poly: ribbon.slice(bestIdx),
    anchor: ribbon[bestIdx],
  };
}
