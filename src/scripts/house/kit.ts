// Small helpers shared by every part of the house.
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, type BufferGeometry, type Material, type Object3D } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Facing } from './plan';
import { easeOut, lerp, span } from './timeline';

export type Update = (build: number) => void;
export interface Part { object: Object3D; update?: Update }

export const std = (color: string, roughness = 0.85, extra: object = {}): MeshStandardMaterial => new MeshStandardMaterial({ color, roughness, ...extra });

export function box(w: number, h: number, d: number, mat: Material, x: number, y: number, z: number): Mesh {
  const m = new Mesh(new BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Joins everything in a group into one mesh per material, so detail costs almost nothing to draw. */
export function bake(source: Group): Group {
  source.updateMatrixWorld(true);
  const byMaterial = new Map<Material, BufferGeometry[]>();
  source.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()) as BufferGeometry;
    g.applyMatrix4(o.matrixWorld);
    byMaterial.set(o.material as Material, [...(byMaterial.get(o.material as Material) ?? []), g]);
  });
  const out = new Group();
  byMaterial.forEach((parts, mat) => {
    const m = new Mesh(mergeGeometries(parts), mat);
    m.castShadow = m.receiveShadow = true;
    out.add(m);
  });
  return out;
}

/** Turns a group so its +z points out of a wall. */
export const OUT: Record<Facing, number> = { front: 0, back: Math.PI, right: Math.PI / 2, left: -Math.PI / 2 };

/** Grows an object up from its base between two build values. */
export function rising(mesh: Object3D, height: number, baseY: number, a: number, b: number): Update {
  return (build) => {
    const t = easeOut(span(build, a, b));
    mesh.visible = t > 0.001;
    mesh.scale.y = Math.max(t, 0.001);
    mesh.position.y = baseY + (height * t) / 2;
  };
}

/** Lowers an object into place, like a crane or a pour. */
export function lowering(obj: Object3D, a: number, b: number, from = 2.5, shrink = 0.9): Update {
  const y = obj.position.y;
  return (build) => {
    const t = easeOut(span(build, a, b));
    obj.visible = t > 0.001;
    obj.position.y = y + (1 - t) * from;
    const s = lerp(shrink, 1, t);
    obj.scale.set(s, 1, s);
  };
}

export const all = (...u: readonly Update[]): Update => (b) => u.forEach((f) => f(b));
/** Repeatable "random" 0..1, so nothing changes between two visits. */
export const jitter = (i: number): number => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
