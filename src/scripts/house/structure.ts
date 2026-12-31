// Everything that holds the house up: plot, foundation, frame, bricks, waterproofing, plaster.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedMesh, LineBasicMaterial,
  LineSegments, Matrix4, Mesh, MeshDepthMaterial, Path, Quaternion, RGBADepthPacking, Shape, Vector3, type Material,
} from 'three';
import { all, box, jitter, lowering, OUT, rising, std, type Part, type Update } from './kit';
import { brickMaterial, palette, patchDepth, plasterMaterial, type BuildUniform } from './materials';
import { BLOCKS, BRICK_D, BRICK_H, COL, COLUMNS, FLOOR, layBricks, MAIN, PLINTH, ROOF, SLAB, WALLS, WING, type Block, type Wall } from './plan';
import { easeOut, lerp, smooth, span } from './timeline';

const conc = std(palette.concrete);
/** One slab per block, `out` metres past the column lines. */
const pour = (b: Block, h: number, y: number, out: number, mat: Material): Mesh =>
  box(b.x1 - b.x0 + out * 2, h, b.z1 - b.z0 + out * 2, mat, (b.x0 + b.x1) / 2, y, (b.z0 + b.z1) / 2);
const slabs = (h: number, y: number, out: number): Group => { const g = new Group(); BLOCKS.forEach((b) => g.add(pour(b, h, y, out, conc))); return g; };

export function site(): Part {
  const g = new Group();
  const blue = new Color('#3355dd'), lawn = new Color('#4c7d3e');
  const soil = std('#3355dd', 1);
  const plot = new Mesh(new BoxGeometry(15.4, 0.12, 14), soil);
  plot.position.set(0.1, -0.06, 0.9);
  plot.receiveShadow = true;
  // Chalk lines marking the column grid on the plot.
  const pts = [
    ...[-5, -1.5, 2, 5.6].flatMap((x) => [x, 0.02, -5, x, 0.02, 5.6]),
    ...[-3.5, -0.5, 2.5, 4].flatMap((z) => [-6.6, 0.02, z, 7.2, 0.02, z]),
  ];
  const lines = new BufferGeometry();
  lines.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
  const chalk = new LineBasicMaterial({ color: '#ffffff', transparent: true });
  g.add(plot, new LineSegments(lines, chalk));
  return { object: g, update: (b) => { chalk.opacity = 0.95 * (1 - span(b, 0.4, 0.75)); soil.color.lerpColors(blue, lawn, smooth(span(b, 0.84, 0.92))); } };
}

export function foundation(): Part {
  const g = new Group();
  const pads = COLUMNS.map(([x, z]) => box(1.15, 0.3, 1.15, conc, x, 0.15, z));
  const updates: Update[] = pads.map((p, i) => lowering(p, 0.05 + i * 0.003, 0.09 + i * 0.003));
  // Backfilled: the footings end up under the plot, as they should.
  updates.push((b) => { const t = span(b, 0.13, 0.15); if (t > 0) pads.forEach((p) => { p.position.y = 0.15 - 0.36 * t; }); });
  const beams = new Group();
  BLOCKS.forEach((k) => {
    const w = k.x1 - k.x0, d = k.z1 - k.z0;
    [k.z0, (k.z0 + k.z1) / 2, k.z1].forEach((z) => beams.add(box(w, 0.3, 0.3, conc, (k.x0 + k.x1) / 2, 0.3, z)));
    [k.x0, k.x1].forEach((x) => beams.add(box(0.3, 0.3, d, conc, x, 0.3, (k.z0 + k.z1) / 2)));
  });
  updates.push(lowering(beams, 0.115, 0.145));
  const base = new Group();
  BLOCKS.forEach((k) => base.add(pour(k, PLINTH, 0, 0.32, conc)));
  updates.push(rising(base, PLINTH, 0, 0.14, 0.17));
  const steps = new Group();
  [0, 1, 2].forEach((i) => steps.add(box(2.5 - i * 0.02, 0.15, 0.4 + (2 - i) * 0.36, conc, 0.18, 0.075 + i * 0.15, 2.82 + (0.4 + (2 - i) * 0.36) / 2)));
  updates.push(lowering(steps, 0.36, 0.38, 1));
  g.add(...pads, beams, base, steps);
  return { object: g, update: all(...updates) };
}

export function frame(): Part {
  const g = new Group();
  const n = COLUMNS.length;
  const cols = new InstancedMesh(new BoxGeometry(COL, 1, COL), conc, n * 2);
  const bars = new InstancedMesh(new CylinderGeometry(0.022, 0.022, 1, 5), std('#d90416', 0.6), n * 2 * 4);
  cols.castShadow = cols.receiveShadow = bars.castShadow = true;
  cols.frustumCulled = bars.frustumCulled = false;
  const m = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3();
  const place = (mesh: InstancedMesh, i: number, x: number, z: number, base: number, h: number): void => {
    const hh = Math.max(h, 0.0001);
    mesh.setMatrixAt(i, m.compose(p.set(x, base + hh / 2, z), q, s.set(h > 0 ? 1 : 0, hh, h > 0 ? 1 : 0)));
  };
  let drawn = -1;
  const grow: Update = (b) => {
    // Nothing here moves outside this range, so do not upload the same matrices every frame.
    const key = Math.min(Math.max(b, 0.16), 0.6);
    if (key === drawn) return;
    drawn = key;
    const cut = 1 - span(b, 0.555, 0.585);
    [0, 1].forEach((floor) => {
      const start = floor ? 0.265 : 0.165;
      const base = PLINTH + floor * FLOOR;
      COLUMNS.forEach(([x, z], i) => {
        const lag = i * 0.0015;
        place(cols, floor * n + i, x, z, base, (FLOOR - SLAB) * easeOut(span(b, start + 0.018 + lag, start + 0.052 + lag)));
        // Reinforcement goes up before the concrete and stands proud of the roof until the slab is sealed.
        const bar = lerp(FLOOR - SLAB, FLOOR + 0.55, floor ? cut : 1) * easeOut(span(b, start + lag, start + 0.03 + lag));
        [-1, 1].forEach((sx, a) => [-1, 1].forEach((sz, c) => place(bars, (floor * n + i) * 4 + a * 2 + c, x + sx * 0.11, z + sz * 0.11, base, bar)));
      });
    });
    cols.instanceMatrix.needsUpdate = bars.instanceMatrix.needsUpdate = true;
  };
  const first = slabs(SLAB, PLINTH + FLOOR - SLAB / 2, COL / 2), top = slabs(SLAB, ROOF - SLAB / 2, 0.34);
  const balcony = box(2.75, SLAB, 1.5, conc, 0.45, PLINTH + FLOOR - SLAB / 2, 3.25);
  g.add(cols, bars, first, top, balcony);
  return { object: g, update: all(grow, lowering(first, 0.235, 0.265), lowering(balcony, 0.24, 0.27), lowering(top, 0.335, 0.365)) };
}

/** Where a point u along a wall sits in the world. */
export const along = (w: Wall, u: number): readonly [number, number] => (w.facing === 'front' || w.facing === 'back' ? [w.x + u, w.z] : [w.x, w.z + u]);

export function brickwork(uBuild: BuildUniform): Part {
  const items = WALLS.flatMap((wall) => layBricks(wall).map((b) => ({ ...b, wall })));
  const mat = brickMaterial(uBuild);
  const geo = new BoxGeometry(1, BRICK_H * 0.9, BRICK_D);
  const mesh = new InstancedMesh(geo, mat, items.length);
  const start = new Float32Array(items.length);
  const m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), pos = new Vector3(), scl = new Vector3();
  const c = new Color();
  items.forEach(({ u, y, len, wall }, i) => {
    const [x, z] = along(wall, u);
    mesh.setMatrixAt(i, m.compose(pos.set(x, PLINTH + wall.floor * FLOOR + y, z), q.setFromAxisAngle(up, OUT[wall.facing]), scl.set(len - 0.025, 1, 1)));
    const r = jitter(i);
    mesh.setColorAt(i, c.setHSL(0.004 + r * 0.02, 0.62 + r * 0.12, 0.25 + r * 0.11));
    start[i] = 0.37 + ((wall.floor * FLOOR + y) / (FLOOR * 2)) * 0.155 + r * 0.014;
  });
  geo.setAttribute('aStart', new InstancedBufferAttribute(start, 1));
  mesh.customDepthMaterial = patchDepth(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }), mat);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return { object: mesh };
}

/** The membrane rolls out across both roofs. Once the tiles are on, nobody sees it again. */
export function waterproofing(): Part {
  const g = new Group();
  const mat = std(palette.membrane, 0.16, { metalness: 0.1 });
  const x0 = MAIN.x0 - 0.2, x1 = WING.x1 + 0.2;
  const sheets = BLOCKS.map((b, i) => {
    const from = i ? b.x0 + 0.34 : x0, to = i ? x1 : b.x1 + 0.34;
    const mesh = box(1, 0.05, b.z1 - b.z0 + 0.4, mat, 0, ROOF + 0.03, (b.z0 + b.z1) / 2);
    g.add(mesh);
    return { mesh, from, to };
  });
  const roll = new Mesh(new CylinderGeometry(0.2, 0.2, 6.4, 20), std('#0a1f8f', 0.4));
  roll.rotation.x = Math.PI / 2;
  roll.castShadow = true;
  g.add(roll);
  return {
    object: g,
    update: (b) => {
      const t = span(b, 0.59, 0.68);
      const x = lerp(x0, x1, t);
      sheets.forEach(({ mesh, from, to }) => {
        const end = Math.min(x, to);
        mesh.visible = end > from + 0.001;
        mesh.scale.x = Math.max(end - from, 0.001);
        mesh.position.x = (from + end) / 2;
      });
      roll.visible = t > 0 && t < 1;
      roll.position.set(x, ROOF + 0.24, x < 2 ? -0.5 : 0.75);
      roll.rotation.y = -t * 26;
    },
  };
}

function shell(wall: Wall, half: number, mat: Material): Mesh {
  // Side walls are turned, so what runs along +z in the plan runs along the shape's own axis reversed.
  const flip = wall.facing === 'right' || wall.facing === 'back' ? -1 : 1;
  const s = new Shape().moveTo(-half, 0).lineTo(half, 0).lineTo(half, FLOOR - 0.001).lineTo(-half, FLOOR - 0.001).closePath();
  wall.openings.forEach((o) => {
    const [a, b] = flip > 0 ? [o.u0, o.u1] : [-o.u1, -o.u0];
    const y0 = Math.max(o.y0, 0.001);
    s.holes.push(new Path().moveTo(a, y0).lineTo(a, o.y1).lineTo(b, o.y1).lineTo(b, y0).closePath());
  });
  const mesh = new Mesh(new ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false }), mat);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function plaster(uLevel: BuildUniform): Part {
  const g = new Group();
  const mat = plasterMaterial(uLevel, palette.plaster);
  WALLS.forEach((wall) => {
    const mesh = shell(wall, wall.length / 2 + COL / 2 + 0.09, mat);
    const holder = new Group();
    mesh.position.z = COL / 2 + 0.005;
    holder.add(mesh);
    holder.position.set(wall.x, PLINTH + wall.floor * FLOOR, wall.z);
    holder.rotation.y = OUT[wall.facing];
    g.add(holder);
  });
  return { object: g, update: (b) => { g.visible = b > 0.73; uLevel.value = lerp(PLINTH - 0.2, ROOF + 0.4, span(b, 0.735, 0.84)); } };
}
