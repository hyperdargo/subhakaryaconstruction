// The house as measurements (metres). No three.js here, so it can be tested.
// Two blocks: the main house, and a wing on the right that steps forward.

export const FLOOR = 3;      // storey height
export const SLAB = 0.18;
export const PLINTH = 0.45;
export const COL = 0.34;
export const ROOF = PLINTH + FLOOR * 2;
export const FACE = COL / 2 + 0.095; // from column centre line to the plastered face

export interface Block { x0: number; x1: number; z0: number; z1: number }
export const MAIN: Block = { x0: -5, x1: 2, z0: -3.5, z1: 2.5 };
export const WING: Block = { x0: 2, x1: 5.6, z0: -2.5, z1: 4 };
export const BLOCKS = [MAIN, WING] as const;

export const COLUMNS: readonly (readonly [number, number])[] = [
  ...[-5, -1.5, 2].flatMap((x) => [-3.5, -0.5, 2.5].map((z) => [x, z] as const)),
  [2, 4], [5.6, -2.5], [5.6, 0.75], [5.6, 4],
];

export type Facing = 'front' | 'back' | 'left' | 'right';
export interface Opening { u0: number; u1: number; y0: number; y1: number; door?: 'entrance' | 'balcony' }
/** A wall is centred on (x, z). u runs along it: with x for front and back, with z for the sides. */
export interface Wall { facing: Facing; x: number; z: number; length: number; floor: number; columns: readonly number[]; openings: readonly Opening[] }

const win = (u0: number, u1: number, y0 = 0.85, y1 = 2.25): Opening => ({ u0, u1, y0, y1 });
const both = (w: Omit<Wall, 'floor' | 'openings'>, ground: readonly Opening[], first: readonly Opening[] = ground): Wall[] =>
  [{ ...w, floor: 0, openings: ground }, { ...w, floor: 1, openings: first }];

export const WALLS: readonly Wall[] = [
  ...both({ facing: 'front', x: -1.5, z: 2.5, length: 7, columns: [-3.5, 0, 3.5] },
    [win(-2.85, -0.75), { u0: 0.95, u1: 2.45, y0: 0, y1: 2.35, door: 'entrance' }],
    [win(-2.85, -0.75), { u0: 0.75, u1: 2.65, y0: 0, y1: 2.3, door: 'balcony' }]),
  ...both({ facing: 'front', x: 3.8, z: 4, length: 3.6, columns: [-1.8, 1.8] }, [win(-1.05, 1.05)]),
  ...both({ facing: 'right', x: 5.6, z: 0.75, length: 6.5, columns: [-3.25, 0, 3.25] }, [win(-2.45, -0.85), win(0.85, 2.45)]),
  ...both({ facing: 'left', x: -5, z: -0.5, length: 6, columns: [-3, 0, 3] }, [win(-2.3, -0.75), win(0.75, 2.3)]),
  ...both({ facing: 'left', x: 2, z: 3.25, length: 1.5, columns: [-0.75, 0.75] }, []),
  ...both({ facing: 'right', x: 2, z: -3, length: 1, columns: [-0.5] }, []),
  ...both({ facing: 'back', x: -1.5, z: -3.5, length: 7, columns: [-3.5, 0, 3.5] }, []),
  ...both({ facing: 'back', x: 3.8, z: -2.5, length: 3.6, columns: [1.8] }, []),
];

export const BRICK_L = 0.46;
export const BRICK_H = 0.2;
export const BRICK_D = 0.22;

export interface Brick { u: number; y: number; len: number }

type Interval = readonly [number, number];

const subtract = (segs: readonly Interval[], [a, b]: Interval): Interval[] =>
  segs.flatMap(([s, e]): Interval[] => {
    if (b <= s || a >= e) return [[s, e]];
    return ([[s, a], [b, e]] as Interval[]).filter(([x, y]) => y - x > 0.04);
  });

/** Pieces of a fixed length laid end to end, every other row shifted by half, trimmed to the clear stretches. */
function bond(row: number, length: number, piece: number, clear: readonly Interval[]): Interval[] {
  const start = -length / 2 - (row % 2 ? piece / 2 : 0);
  return Array.from({ length: Math.ceil(length / piece) + 1 }, (_, i): Interval => [start + i * piece, start + (i + 1) * piece])
    .flatMap(([s, e]) => clear.map(([a, b]): Interval => [Math.max(a, s), Math.min(b, e)]).filter(([a, b]) => b - a > 0.05));
}

/** Running-bond bricks for one wall, trimmed at columns and openings. y is from floor level. */
export function layBricks(wall: Wall, height = FLOOR - SLAB): Brick[] {
  const half = wall.length / 2;
  return Array.from({ length: Math.floor(height / BRICK_H + 1e-6) }, (_, c) => {
    const y = (c + 0.5) * BRICK_H;
    const blocked: Interval[] = [
      ...wall.columns.map((x): Interval => [x - COL / 2, x + COL / 2]),
      ...wall.openings.filter((o) => y > o.y0 && y < o.y1).map((o): Interval => [o.u0, o.u1]),
    ];
    const clear = blocked.reduce<Interval[]>((segs, b) => subtract(segs, b), [[-half, half]]);
    return bond(c, wall.length, BRICK_L, clear).map(([a, b]): Brick => ({ u: (a + b) / 2, y, len: b - a }));
  }).flat();
}

// ---- Roof ---------------------------------------------------------------

export const PITCH = Math.atan(0.625);
export const EAVE = ROOF + 0.3;
/** Hip roofs, overhang included. The main one runs on under the wing's roof so the two meet in clean valleys. */
export const HIPS: readonly Block[] = [{ x0: -5.8, x1: 5, z0: -4.3, z1: 3.3 }, { x0: 1.2, x1: 6.4, z0: -3.3, z1: 4.8 }];
export const run = (h: Block): number => Math.min(h.x1 - h.x0, h.z1 - h.z0) / 2;
/** Height of a hip roof's surface above its eave at a point, or -1 outside it. */
export function hipHeight(h: Block, x: number, z: number): number {
  const inside = Math.min(x - h.x0, h.x1 - x, z - h.z0, h.z1 - z);
  return inside < 0 ? -1 : inside * Math.tan(PITCH);
}

export const TILE_W = 0.44;
export const TILE_ROW = 0.36;
export interface Tile { x: number; y: number; z: number; len: number; facing: Facing; rise: number }

/** Overlapping rows from eave to ridge on all four slopes. Tiles buried under the other roof are left out. */
export function layTiles(): Tile[] {
  return HIPS.flatMap((h, n) => {
    const other = HIPS[1 - n];
    const top = run(h);
    const cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2;
    const step = TILE_ROW * Math.cos(PITCH);
    return (['front', 'back', 'left', 'right'] as const).flatMap((facing) => {
      const across = facing === 'front' || facing === 'back';
      const length = across ? h.x1 - h.x0 : h.z1 - h.z0;
      return Array.from({ length: Math.ceil(top / step) }, (_, row) => {
        const r = Math.min((row + 0.5) * step, top - 0.02);
        const half = length / 2 - r;
        if (half < 0.05) return [];
        return bond(row, length, TILE_W, [[-half, half]]).map(([a, b]): Tile => {
          const u = (a + b) / 2;
          const x = across ? cx + u : facing === 'left' ? h.x0 + r : h.x1 - r;
          const z = across ? (facing === 'front' ? h.z1 - r : h.z0 + r) : cz + u;
          return { x, z, y: EAVE + r * Math.tan(PITCH), len: b - a, facing, rise: r / top };
        });
      }).flat();
    }).filter((t) => hipHeight(other, t.x, t.z) < t.y - EAVE + 0.25);
  });
}
