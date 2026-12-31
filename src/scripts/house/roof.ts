// The tiled roof: eaves, deck, about a thousand tiles, ridges, small gables and a chimney.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh,
  MeshDepthMaterial, Quaternion, RGBADepthPacking, Shape, Vector3,
} from 'three';
import { all, bake, box, jitter, lowering, OUT, std, type Part } from './kit';
import { brickMaterial, palette, patchDepth, type BuildUniform } from './materials';
import { BLOCKS, EAVE, FACE, HIPS, hipHeight, layTiles, PITCH, ROOF, run, TILE_ROW, type Block, type Facing } from './plan';

const white = std(palette.white, 0.6);
const slate = std(palette.tile, 0.75);

/** Stepped white mouldings that carry the roof edge out past the wall. */
function eaves(): Group {
  const g = new Group();
  const bands: readonly (readonly [number, number, number])[] = [[0.12, -0.2, 0.1], [0.14, -0.07, 0.24], [0.13, 0.065, 0.4]];
  BLOCKS.forEach((b) => bands.forEach(([h, y, out]) => {
    const o = FACE + out;
    g.add(box(b.x1 - b.x0 + o * 2, h, b.z1 - b.z0 + o * 2, white, (b.x0 + b.x1) / 2, ROOF + y, (b.z0 + b.z1) / 2));
  }));
  // Gutter board directly under the first row of tiles. Each follows its roof, except where the wing takes over.
  HIPS.forEach((h, i) => { const x1 = i ? h.x1 : 2.6; g.add(box(x1 - h.x0 - 0.06, 0.17, h.z1 - h.z0 - 0.06, white, (h.x0 + x1) / 2, EAVE - 0.09, (h.z0 + h.z1) / 2)); });
  return bake(g);
}

const ridgeEnds = (h: Block): [Vector3, Vector3] => {
  const r = run(h), y = EAVE + r * Math.tan(PITCH);
  return h.x1 - h.x0 > h.z1 - h.z0
    ? [new Vector3(h.x0 + r, y, (h.z0 + h.z1) / 2), new Vector3(h.x1 - r, y, (h.z0 + h.z1) / 2)]
    : [new Vector3((h.x0 + h.x1) / 2, y, h.z0 + r), new Vector3((h.x0 + h.x1) / 2, y, h.z1 - r)];
};

/** The boarding under the tiles, one hip roof. */
function deck(h: Block): Mesh {
  const [a, b] = ridgeEnds(h);
  const c = (x: number, z: number): Vector3 => new Vector3(x, EAVE, z);
  const nw = c(h.x0, h.z0), ne = c(h.x1, h.z0), sw = c(h.x0, h.z1), se = c(h.x1, h.z1);
  const wide = h.x1 - h.x0 > h.z1 - h.z0;
  const tris = wide
    ? [sw, se, b, sw, b, a, ne, nw, a, ne, a, b, nw, sw, a, se, ne, b]
    : [sw, se, b, ne, nw, a, nw, sw, b, nw, b, a, se, ne, a, se, a, b];
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(tris.flatMap((v) => [v.x, v.y - 0.05, v.z])), 3));
  geo.computeVertexNormals();
  const m = new Mesh(geo, std('#8a6a4c', 0.9));
  m.castShadow = m.receiveShadow = true;
  return m;
}

function tiles(uBuild: BuildUniform): InstancedMesh {
  const list = layTiles();
  const mat = brickMaterial(uBuild);
  mat.roughness = 0.62;
  const geo = new BoxGeometry(1, 0.05, TILE_ROW * 1.3);
  const mesh = new InstancedMesh(geo, mat, list.length);
  const start = new Float32Array(list.length);
  const m = new Matrix4(), yaw = new Quaternion(), tilt = new Quaternion(), pos = new Vector3(), scl = new Vector3();
  const c = new Color(), up = new Vector3(0, 1, 0), side = new Vector3(1, 0, 0);
  list.forEach((t, i) => {
    // Slightly flatter than the slope, so each row rides on the one below and throws a shadow line.
    tilt.setFromAxisAngle(side, PITCH - 0.09);
    const q = yaw.setFromAxisAngle(up, OUT[t.facing]).multiply(tilt);
    mesh.setMatrixAt(i, m.compose(pos.set(t.x, t.y + 0.03, t.z), q, scl.set(t.len - 0.018, 1, 1)));
    const r = jitter(i + 7);
    mesh.setColorAt(i, c.setHSL(0.62, 0.1 + r * 0.05, 0.13 + r * 0.065));
    start[i] = 0.775 + t.rise * 0.052 + r * 0.012;
  });
  geo.setAttribute('aStart', new InstancedBufferAttribute(start, 1));
  mesh.customDepthMaterial = patchDepth(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }), mat);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

/** Half-round caps along every ridge and hip that can be seen. */
function caps(): Group {
  const g = new Group();
  const up = new Vector3(0, 1, 0);
  const bar = (a: Vector3, b: Vector3): void => {
    const d = b.clone().sub(a);
    const m = new Mesh(new CylinderGeometry(0.1, 0.1, d.length() + 0.1, 8), slate);
    m.position.copy(a).add(b).multiplyScalar(0.5).setY((a.y + b.y) / 2 + 0.05);
    m.quaternion.setFromUnitVectors(up, d.normalize());
    g.add(m);
  };
  HIPS.forEach((h) => {
    const [a, b] = ridgeEnds(h);
    bar(a, b);
    [[h.x0, h.z0], [h.x0, h.z1], [h.x1, h.z0], [h.x1, h.z1]].forEach(([x, z]) => {
      const corner = new Vector3(x, EAVE, z);
      bar(corner, corner.distanceTo(a) < corner.distanceTo(b) ? a : b);
    });
  });
  return bake(g);
}

/** A small white gable with its own two slopes, sitting on the main roof. */
function gable(x: number, z: number, facing: Facing, on: Block, size = 1): Group {
  const g = new Group();
  const w = 0.72 * size, h = 0.62 * size, deep = 1.5 * size;
  const tri = new Shape().moveTo(-w, 0).lineTo(w, 0).lineTo(0, h).closePath();
  const face = new Mesh(new ExtrudeGeometry(tri, { depth: deep, bevelEnabled: false }), white);
  face.position.z = -deep;
  const inner = new Mesh(new ExtrudeGeometry(new Shape().moveTo(-w * 0.5, 0.1).lineTo(w * 0.5, 0.1).lineTo(0, h * 0.68).closePath(), { depth: 0.03, bevelEnabled: false }), std(palette.trim, 0.7));
  const slope = Math.atan2(h, w), len = Math.hypot(h, w) + 0.2;
  [-1, 1].forEach((s) => {
    const p = box(len, 0.07, deep + 0.24, slate, (s * w) / 2 + s * 0.05, h / 2 + 0.02, -deep / 2 + 0.06);
    p.rotation.z = -s * slope;
    g.add(p);
  });
  g.add(face, inner);
  g.position.set(x, EAVE + hipHeight(on, x, z), z);
  g.rotation.y = OUT[facing];
  return g;
}

function chimney(): Group {
  const g = new Group();
  const [x, z] = [-3.7, -1.6];
  g.add(box(0.75, 2, 0.75, std(palette.plaster, 0.85), x, EAVE + 1.45, z), box(0.95, 0.12, 0.95, white, x, EAVE + 2.42, z), box(0.6, 0.2, 0.6, slate, x, EAVE + 2.57, z));
  return bake(g);
}

export function roof(uBuild: BuildUniform): Part {
  const g = new Group();
  const edge = eaves(), boards = new Group(), ridge = caps(), stack = chimney();
  HIPS.forEach((h) => boards.add(deck(h)));
  const set = new Group();
  set.add(gable(-2.4, 2.35, 'front', HIPS[0]), gable(3.8, 3.85, 'front', HIPS[1]), gable(5.45, 0.75, 'right', HIPS[1]));
  const gables = bake(set);
  g.add(edge, boards, tiles(uBuild), ridge, gables, stack);
  return { object: g, update: all(lowering(edge, 0.742, 0.765, 1.6, 0.97), lowering(boards, 0.756, 0.778, 2.5, 0.97), lowering(ridge, 0.848, 0.866, 1.4, 0.98), lowering(gables, 0.852, 0.872, 2, 1), lowering(stack, 0.846, 0.868, 2.5, 1)) };
}
