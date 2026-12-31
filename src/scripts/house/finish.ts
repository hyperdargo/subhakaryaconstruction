// What people see from the street: windows, doors, mouldings, balcony, boundary wall and garden.
import { Color, CylinderGeometry, ExtrudeGeometry, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, Shape, SphereGeometry, type Material } from 'three';
import { all, bake, box, jitter, lowering, OUT, std, type Part, type Update } from './kit';
import { palette } from './materials';
import { BLOCKS, FACE, FLOOR, PLINTH, WALLS, type Opening, type Wall } from './plan';
import { along } from './structure';
import { easeOut, span } from './timeline';

const white = std(palette.white, 0.55);
const trim = std(palette.trim, 0.7);
const wood = std('#5b2c1a', 0.5);
const iron = std('#161a2a', 0.45, { metalness: 0.6 });
const SLAB_GAP = 0.18;

/** A shallow arch moulding: the band between two arcs. */
function arch(w: number, rise: number, thick: number, depth: number, mat: Material): Mesh {
  const r = (w * w) / 4 / (2 * rise) + rise / 2;
  const a = Math.asin(w / 2 / r);
  const s = new Shape();
  s.absarc(0, rise - r, r + thick, Math.PI / 2 - a, Math.PI / 2 + a, false);
  s.absarc(0, rise - r, r, Math.PI / 2 + a, Math.PI / 2 - a, true);
  return new Mesh(new ExtrudeGeometry(s.closePath(), { depth, bevelEnabled: false, curveSegments: 14 }), mat);
}

/** One window or door with its frame, surround, sill and hood. +z faces the street. */
function unit(o: Opening, glass: Material): Group {
  const g = new Group();
  const w = o.u1 - o.u0, h = o.y1 - o.y0;
  const add = (bw: number, bh: number, bd: number, m: Material, x: number, y: number, z: number): void => { g.add(box(bw, bh, bd, m, x, y, z)); };
  const leaves = o.door === 'entrance' ? 2 : w > 1.8 ? 3 : 2;
  if (o.door === 'entrance') {
    [-1, 1].forEach((s) => {
      add(w / 2 - 0.05, h - 0.08, 0.07, wood, (s * w) / 4, h / 2 - 0.04, 0.1);
      [0.28, 0.72].forEach((k) => add(w / 2 - 0.3, h * 0.34, 0.03, std('#6d3820', 0.5), (s * w) / 4, h * k - 0.02, 0.145));
      add(0.04, 0.34, 0.07, std('#d9b46a', 0.3, { metalness: 0.7 }), s * 0.08, h * 0.48, 0.17);
    });
  } else {
    add(w, h, 0.03, glass, 0, h / 2, 0.08);
    for (let i = 1; i < leaves; i += 1) add(0.07, h, 0.08, white, -w / 2 + (w * i) / leaves, h / 2, 0.1);
    if (!o.door) add(w, 0.06, 0.08, white, 0, h * 0.72, 0.1);
  }
  // Frame, set back in the wall.
  add(w, 0.07, 0.12, white, 0, h - 0.035, 0.12);
  if (!o.door) add(w, 0.07, 0.12, white, 0, 0.035, 0.12);
  [-1, 1].forEach((s) => add(0.07, h, 0.12, white, s * (w / 2 - 0.035), h / 2, 0.12));
  // Raised surround on the plaster face.
  const f = FACE + 0.02;
  [-1, 1].forEach((s) => add(0.13, h + (o.door ? 0 : 0.1), 0.07, trim, s * (w / 2 + 0.07), h / 2, f));
  add(w + 0.27, 0.12, 0.07, trim, 0, h + 0.06, f);
  if (!o.door) add(w + 0.46, 0.09, 0.24, white, 0, -0.05, f + 0.06);
  const hood = arch(w + 0.5, 0.2, 0.12, 0.2, trim);
  hood.position.set(0, h + 0.13, FACE - 0.03);
  const fill = arch(w + 0.72, 0.24, 0.05, 0.27, white);
  fill.position.set(0, h + 0.22, FACE - 0.03);
  g.add(hood, fill);
  return g;
}

export function openings(): { part: Part; glass: readonly MeshStandardMaterial[] } {
  const g = new Group();
  // Three glass tones: in a real house the same light is never on in every room.
  const glass = [1, 0.62, 0.3].map((k) => new MeshStandardMaterial({ color: '#27364f', roughness: 0.06, metalness: 0.35, emissive: new Color(palette.lamp).multiplyScalar(k), emissiveIntensity: 0 }));
  const updates: Update[] = [];
  let n = 0;
  WALLS.forEach((wall: Wall) => wall.openings.forEach((o) => {
    const holder = bake(unit(o, glass[[0, 1, 0, 2, 0, 1, 1][n % 7]]));
    const [x, z] = along(wall, (o.u0 + o.u1) / 2);
    holder.position.set(x, PLINTH + wall.floor * FLOOR + o.y0, z);
    holder.rotation.y = OUT[wall.facing];
    const a = 0.838 + n * 0.0022;
    n += 1;
    updates.push((b) => { const t = easeOut(span(b, a, a + 0.022)); holder.visible = t > 0.001; holder.scale.setScalar(Math.max(t, 0.001)); });
    g.add(holder);
  }));
  return { part: { object: g, update: all(...updates) }, glass };
}

/** Belt course between the floors, corner strips and the balcony. */
export function mouldings(): Part {
  const g = new Group();
  const belt = new Group();
  const y = PLINTH + FLOOR;
  BLOCKS.forEach((b) => [[0.1, 0.03, trim], [0.07, 0.09, white]].forEach(([h, out, mat], i) => {
    const o = FACE + (out as number);
    belt.add(box(b.x1 - b.x0 + o * 2, h as number, b.z1 - b.z0 + o * 2, mat as Material, (b.x0 + b.x1) / 2, y - 0.13 + i * 0.085, (b.z0 + b.z1) / 2));
  }));
  const strip = (x: number, z: number, sx: number, sz: number): void => {
    [0, 1].forEach((f) => {
      belt.add(box(0.13, 2.45, 0.05, trim, x + sx * -0.2, PLINTH + f * FLOOR + 1.35, z + sz * (FACE + 0.015)));
      belt.add(box(0.05, 2.45, 0.13, trim, x + sx * (FACE + 0.015), PLINTH + f * FLOOR + 1.35, z - sz * 0.2));
    });
  };
  strip(-5, 2.5, -1, 1); strip(5.6, 4, 1, 1); strip(2, 4, -1, 1); strip(5.6, -2.5, 1, -1);
  const joined = bake(belt);

  const deck = new Group();
  const zf = 3.96, xl = -0.86, xr = 1.7;
  deck.add(box(2.85, 0.1, 1.42, white, 0.42, y + 0.02, 3.34));
  Array.from({ length: 15 }, (_, i) => xl + (i * (xr - xl)) / 14).forEach((x) => deck.add(box(0.03, 0.85, 0.03, iron, x, y + 0.5, zf)));
  Array.from({ length: 6 }, (_, i) => 2.85 + i * 0.2).forEach((z) => deck.add(box(0.03, 0.85, 0.03, iron, xl, y + 0.5, z)));
  deck.add(box(xr - xl + 0.08, 0.07, 0.08, white, (xl + xr) / 2, y + 0.95, zf), box(0.08, 0.07, 1.25, white, xl, y + 0.95, 3.38));
  // Two slim posts carry the balcony over the front door.
  [xl + 0.1].forEach((x) => { const c = new Mesh(new CylinderGeometry(0.12, 0.14, FLOOR - SLAB_GAP, 16), white); c.position.set(x, PLINTH + (FLOOR - SLAB_GAP) / 2 - 0.02, zf - 0.08); deck.add(c, box(0.4, 0.12, 0.4, white, x, PLINTH + 0.06, zf - 0.08)); });
  const balcony = bake(deck);
  g.add(joined, balcony);
  return { object: g, update: all(lowering(joined, 0.84, 0.86, 0.5, 0.98), lowering(balcony, 0.862, 0.885, 1.5, 1)) };
}

/** Boundary wall with panels and railing, and a gate between two lamp posts. */
function boundary(lamp: Material): Group {
  const g = new Group();
  const x0 = -6.7, x1 = 6.9, front = 7, back = -5.4, h = 0.95;
  const panels = (from: number, to: number, place: (u: number) => readonly [number, number], turn: number): void => {
    const count = Math.max(1, Math.round((to - from) / 1.55)), w = (to - from) / count;
    for (let i = 0; i < count; i += 1) {
      const [x, z] = place(from + (i + 0.5) * w);
      const p = new Group();
      p.add(box(w, h, 0.16, white, 0, h / 2, 0), box(w, 0.08, 0.26, white, 0, h, 0), box(0.2, h + 0.62, 0.24, white, -w / 2, (h + 0.62) / 2, 0));
      const pw = w - 0.5, ph = 0.46;
      [-1, 1].forEach((s) => p.add(box(pw, 0.05, 0.04, trim, 0, h / 2 + (s * ph) / 2, 0.09), box(0.05, ph, 0.04, trim, (s * pw) / 2, h / 2, 0.09)));
      for (let k = 1; k < 9; k += 1) p.add(box(0.025, 0.5, 0.025, iron, -w / 2 + (k * w) / 9, h + 0.28, 0));
      p.add(box(w, 0.03, 0.03, iron, 0, h + 0.46, 0));
      p.position.set(x, 0, z);
      p.rotation.y = turn;
      g.add(p);
    }
  };
  panels(x0, -1.2, (u) => [u, front], 0);
  panels(1.55, x1, (u) => [u, front], 0);
  panels(back, front, (u) => [x1, u], Math.PI / 2);
  panels(back, front, (u) => [x0, u], -Math.PI / 2);
  [-1.2, 1.55, x1].forEach((x) => g.add(box(0.42, 1.95, 0.42, white, x, 0.975, front), box(0.56, 0.1, 0.56, trim, x, 1.98, front)));
  [-1.2, 1.55].forEach((x) => { const b = new Mesh(new SphereGeometry(0.15, 16, 12), lamp); b.position.set(x, 2.2, front); g.add(b); });
  // Gate leaves, one standing open.
  const leaf = (px: number, dir: number, turn: number): void => {
    const p = new Group();
    for (let k = 0; k < 9; k += 1) p.add(box(0.03, 1.35 + 0.22 * Math.sin((k / 8) * Math.PI * 0.5), 0.03, iron, dir * (0.1 + k * 0.135), 0.82, 0));
    [0.2, 0.75, 1.45].forEach((y) => p.add(box(1.16, 0.05, 0.05, iron, dir * 0.64, y, 0)));
    p.position.set(px, 0, front);
    p.rotation.y = turn;
    g.add(p);
  };
  leaf(-0.99, 1, 0.12); leaf(1.34, -1, 1.15);
  return bake(g);
}

function garden(): Group {
  const g = new Group();
  const stone = std('#c9ccd4', 0.95), kerb = std('#9fa5b3', 0.95);
  for (let i = 0; i < 6; i += 1) g.add(box(2.3, 0.06, 0.52, stone, 0.18, 0.02, 4.3 + i * 0.58));
  g.add(box(0.1, 0.1, 3.4, kerb, -1.08, 0.03, 5.7), box(0.1, 0.1, 3.4, kerb, 1.44, 0.03, 5.7));
  const greens = ['#2f6b38', '#3f8145', '#27592f'].map((c) => std(c, 0.95, { flatShading: true }));
  const bloom = std('#e0428a', 0.8);
  const tuft = (x: number, y: number, z: number, r: number, i: number): void => {
    const m = new Mesh(new IcosahedronGeometry(r, 1), greens[i % 3]);
    m.position.set(x, y, z);
    m.rotation.set(i, i * 2, i * 3);
    m.scale.y = 0.82;
    g.add(m);
  };
  // Shrubs under the windows and along the wall.
  [-4.6, -3.9, -3.1, -2.3, -1.6, 2.6, 3.3, 4.1, 4.9].forEach((x, i) => {
    const z = x > 2 ? 4.95 : 3.35;
    tuft(x, 0.24, z, 0.32 + jitter(i) * 0.12, i);
    if (i % 2) for (let k = 0; k < 5; k += 1) { const b = new Mesh(new SphereGeometry(0.045, 6, 5), bloom); b.position.set(x + (jitter(i * 9 + k) - 0.5) * 0.5, 0.42 + jitter(k + i) * 0.12, z + 0.2 + jitter(i + k * 3) * 0.1); g.add(b); }
  });
  // Two small trees, clear of the front of the house.
  [[-5.7, 5.2, 1], [6.1, -4.2, 1.25]].forEach(([x, z, k], t) => {
    const trunk = new Mesh(new CylinderGeometry(0.07 * k, 0.12 * k, 1.7 * k, 7), std('#5a4030', 0.95));
    trunk.position.set(x, 0.85 * k, z);
    g.add(trunk);
    for (let i = 0; i < 9; i += 1) tuft(x + (jitter(i + t * 20) - 0.5) * 1.2 * k, (1.75 + jitter(i * 3 + t) * 0.95) * k, z + (jitter(i * 7 + t) - 0.5) * 1.2 * k, (0.42 + jitter(i * 5) * 0.2) * k, i);
  });
  return bake(g);
}

export function street(): { part: Part; lamp: MeshStandardMaterial } {
  const g = new Group();
  const lamp = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, emissive: new Color(palette.lamp), emissiveIntensity: 0 });
  const wall = boundary(lamp), plants = garden();
  g.add(wall, plants);
  return { part: { object: g, update: all(lowering(wall, 0.872, 0.9, 1.6, 1), (b) => { const t = easeOut(span(b, 0.885, 0.93)); plants.visible = t > 0.001; plants.scale.set(1, Math.max(t, 0.001), 1); }) }, lamp };
}
