import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRICK_L, COL, HIPS, hipHeight, EAVE, layBricks, layTiles, TILE_W, WALLS } from '../src/scripts/house/plan.ts';

test('no brick overlaps a column or an opening', () => {
  for (const wall of WALLS) {
    for (const b of layBricks(wall)) {
      const [a, z] = [b.u - b.len / 2, b.u + b.len / 2];
      for (const c of wall.columns) assert.ok(z <= c - COL / 2 + 1e-6 || a >= c + COL / 2 - 1e-6, `${wall.facing} column ${c}`);
      for (const o of wall.openings)
        if (b.y > o.y0 && b.y < o.y1) assert.ok(z <= o.u0 + 1e-6 || a >= o.u1 - 1e-6, `${wall.facing} opening`);
    }
  }
});

test('bricks are sane sizes and the total stays within the GPU budget', () => {
  const all = WALLS.flatMap((w) => layBricks(w));
  assert.ok(all.every((b) => b.len > 0 && b.len <= BRICK_L + 1e-6));
  assert.ok(all.length > 1000 && all.length < 5000, String(all.length));
});

test('every roof tile lies on a slope, none is oversized or buried', () => {
  const tiles = layTiles();
  assert.ok(tiles.length > 500 && tiles.length < 2000, String(tiles.length));
  for (const t of tiles) {
    assert.ok(t.len > 0 && t.len <= TILE_W + 1e-6);
    const heights = HIPS.map((h) => hipHeight(h, t.x, t.z));
    assert.ok(heights.some((h) => Math.abs(h - (t.y - EAVE)) < 1e-6), 'on its own slope');
    assert.ok(Math.max(...heights) < t.y - EAVE + 0.25 + 1e-6, 'not under the other roof');
  }
});
