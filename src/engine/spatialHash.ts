export interface SpatialItem {
  x: number;
  y: number;
}

/**
 * Lightweight 2D Spatial Hash Grid for fast O(1) neighbor queries with 200+ enemies.
 */
export class SpatialHash<T extends SpatialItem> {
  private readonly cellSize: number;
  private readonly buckets = new Map<string, T[]>();

  constructor(cellSize = 96) {
    this.cellSize = cellSize;
  }

  public clear(): void {
    this.buckets.clear();
  }

  public insert(item: T): void {
    const cx = Math.floor(item.x / this.cellSize);
    const cy = Math.floor(item.y / this.cellSize);
    const key = `${cx},${cy}`;
    let list = this.buckets.get(key);
    if (!list) {
      list = [];
      this.buckets.set(key, list);
    }
    list.push(item);
  }

  public queryRadius(x: number, y: number, radius: number): T[] {
    const minX = Math.floor((x - radius) / this.cellSize);
    const maxX = Math.floor((x + radius) / this.cellSize);
    const minY = Math.floor((y - radius) / this.cellSize);
    const maxY = Math.floor((y + radius) / this.cellSize);
    const r2 = radius * radius;
    const out: T[] = [];

    for (let cx = minX; cx <= maxX; cx++) {
      for (let cy = minY; cy <= maxY; cy++) {
        const list = this.buckets.get(`${cx},${cy}`);
        if (!list) continue;
        for (const item of list) {
          const dx = item.x - x;
          const dy = item.y - y;
          if (dx * dx + dy * dy <= r2) {
            out.push(item);
          }
        }
      }
    }
    return out;
  }
}
