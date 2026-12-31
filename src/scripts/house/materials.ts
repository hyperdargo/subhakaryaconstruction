import { ROOF } from './plan';
import { Color, MeshStandardMaterial, type WebGLProgramParametersWithUniforms } from 'three';

export const palette = {
  blue: new Color('#0a2ab8'),
  night: new Color('#081044'),
  concrete: '#b4b9c9',
  concreteDark: '#8d94aa',
  plaster: '#b4c8dc',
  trim: '#5b7796',
  white: '#f4f7fc',
  tile: '#3b404c',
  membrane: '#1238e0',
  steel: '#d7dbe8',
  frame: '#1b2247',
  lamp: '#ffc774',
} as const;

export interface BuildUniform { value: number }

/** Instanced bricks drop into place in the vertex shader; the CPU only sends one number. */
export function brickMaterial(uBuild: BuildUniform): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({ roughness: 0.9 });
  mat.onBeforeCompile = (s: WebGLProgramParametersWithUniforms) => {
    s.uniforms.uBuild = uBuild;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aStart;
        uniform float uBuild;`)
      .replace('#include <begin_vertex>', `
        float t = clamp((uBuild - aStart) / 0.028, 0.0, 1.0);
        float e = 1.0 - pow(1.0 - t, 3.0);
        vec3 transformed = position * step(0.0001, t);
        transformed.y += (1.0 - e) * 9.0;`);
  };
  return mat;
}

/** Depth pass needs the same motion or shadows would arrive before the bricks. */
export function patchDepth<T extends { onBeforeCompile: MeshStandardMaterial['onBeforeCompile'] }>(mat: T, source: MeshStandardMaterial): T {
  mat.onBeforeCompile = source.onBeforeCompile;
  return mat;
}

/** Plaster climbs the wall: anything above uLevel is not there yet. */
export function plasterMaterial(uLevel: BuildUniform, color: string): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({ color, roughness: 0.82 });
  mat.onBeforeCompile = (s: WebGLProgramParametersWithUniforms) => {
    s.uniforms.uLevel = uLevel;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorldP = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldP;\nuniform float uLevel;')
      .replace('void main() {', `void main() {
        float edge = uLevel + 0.07 * sin(vWorldP.x * 5.0 + vWorldP.z * 4.0) + 0.05 * sin(vWorldP.x * 13.0 - vWorldP.z * 11.0);
        if (vWorldP.y > edge) discard;`)
      // Hand-floated unevenness, plus the soft shade that gathers under eaves and near the ground.
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 fp = vec2(vWorldP.x + vWorldP.z, vWorldP.y);
        float mottle = sin(fp.x * 2.3 + sin(fp.y * 3.1)) * sin(fp.y * 2.7 + sin(fp.x * 1.9)) + 0.5 * sin(fp.x * 9.1 + fp.y * 4.3) * sin(fp.y * 8.3);
        diffuseColor.rgb *= 1.0 + 0.022 * mottle;
        diffuseColor.rgb *= mix(1.0, 0.62, smoothstep(${(ROOF - 1).toFixed(2)}, ${ROOF.toFixed(2)}, vWorldP.y));
        diffuseColor.rgb *= mix(0.78, 1.0, smoothstep(0.2, 1.3, vWorldP.y));`);
  };
  return mat;
}
