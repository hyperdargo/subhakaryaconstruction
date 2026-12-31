import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DirectionalLight, HemisphereLight, LineSegments, NeutralToneMapping, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, Mesh, PMREMGenerator, PointLight, Scene, ShaderMaterial, ShadowMaterial, WebGLRenderer,
} from 'three';
import { palette } from './materials';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mouldings, openings, street } from './finish';
import type { Part } from './kit';
import { roof } from './roof';
import { brickwork, foundation, frame, plaster, site, waterproofing } from './structure';
import { buildFromScroll, clamp01, duskAt, heightAt, lerp, rainAt, smooth, span, stageFromScroll } from './timeline';

export interface HouseFrame { scroll: number; build: number; stage: number; background: string; height: number }
export interface House { setScroll(p: number, immediate?: boolean): void; dispose(): void }

const DROPS = 700;

function rain(): { object: LineSegments; material: ShaderMaterial } {
  const pos = new Float32Array(DROPS * 6);
  const end = new Float32Array(DROPS * 2);
  const rnd = (n: number): number => Math.abs(Math.sin(n * 78.233) * 43758.5453) % 1;
  for (let i = 0; i < DROPS; i += 1) {
    const x = (rnd(i) - 0.5) * 19, y = rnd(i + 0.31) * 16, z = (rnd(i + 0.67) - 0.5) * 16;
    pos.set([x, y, z, x, y, z], i * 6);
    end.set([0, 1], i * 2);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('aEnd', new BufferAttribute(end, 1));
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uAmount: { value: 0 } },
    vertexShader: `attribute float aEnd; uniform float uTime; varying float vA;
      void main() {
        vec3 p = position;
        p.y = mod(p.y - uTime * 15.0, 16.0);
        p.y += aEnd * 0.55; p.x += aEnd * 0.06; vA = 1.0 - aEnd;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: 'uniform float uAmount; varying float vA; void main() { gl_FragColor = vec4(0.75, 0.85, 1.0, uAmount * (0.25 + 0.5 * vA)); }',
  });
  const object = new LineSegments(geo, material);
  object.frustumCulled = false;
  return { object, material };
}

export function mountHouse(canvas: HTMLCanvasElement, onFrame: (f: HouseFrame) => void, onLost: () => void): House {
  const small = window.matchMedia('(max-width: 820px)').matches;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 5, 140);
  const uBuild = { value: 0 }, uLevel = { value: 0 };

  const hemi = new HemisphereLight('#ffffff', '#3c5be8', 1.5);
  const sun = new DirectionalLight('#fff4e4', 3);
  sun.position.set(-9, 17, 15);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -11, near: 5, far: 48 });
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.0004;
  const porch = new PointLight(palette.lamp, 0, 11, 1.6);
  porch.position.set(0.3, 2.7, 4.6);
  const upper = new PointLight(palette.lamp, 0, 10, 1.7);
  upper.position.set(0.4, 5.6, 4.1);
  const wing = new PointLight(palette.lamp, 0, 9, 1.8);
  wing.position.set(5, 1.6, 6.4);
  scene.add(hemi, sun, porch, upper, wing);

  // A soft studio surrounding, so glass and metal have something to reflect.
  const surround = (): void => {
    const pmrem = new PMREMGenerator(renderer);
    scene.environment?.dispose();
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  };
  surround();

  const ground = new Mesh(new PlaneGeometry(90, 90), new ShadowMaterial({ color: '#030b3a', opacity: 0.4 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.09;
  ground.receiveShadow = true;
  scene.add(ground);

  const { part: windows, glass } = openings();
  const { part: outside, lamp } = street();
  const parts: readonly Part[] = [site(), foundation(), frame(), brickwork(uBuild), waterproofing(), roof(uBuild), plaster(uLevel), windows, mouldings(), outside];
  parts.forEach((p) => scene.add(p.object));
  const wet = rain();
  scene.add(wet.object);

  const sunDay = new Color('#fff4e4'), sunNight = new Color('#7f9bff');
  const bg = new Color();
  let target = 0, current = 0, raf = 0, visible = true, lost = false, dirty = true, last = 0;

  const pose = (b: number): void => {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    const aspect = w / Math.max(h, 1);
    const wide = aspect > 1.05;
    const roof = smooth(span(b, 0.55, 0.62)) * (1 - smooth(span(b, 0.73, 0.83)));
    const low = 1 - smooth(span(b, 0.1, 0.36));
    const az = lerp(-0.72, 0.56, smooth(b));
    const el = lerp(lerp(0.2, 0.5, low), 0.66, roof);
    const visibleH = 2 * Math.tan((camera.fov * Math.PI) / 360);
    // Upright screens: the house gets whatever height is left below the headline and buttons.
    const share = Math.min(0.5, Math.max(0.33, (h - 435) / h));
    const r = Math.max(wide ? 33 : 11.8 / (visibleH * share), (wide ? 23.5 : 15.6) / (visibleH * aspect));
    const ty = lerp(4.6, 2.2, low);
    camera.position.set(Math.sin(az) * Math.cos(el) * r, ty + Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r);
    camera.lookAt(0, ty, 0);
    camera.aspect = aspect;
    camera.setViewOffset(w, h, wide ? -w * 0.205 : 0, wide ? h * 0.01 : -h * (0.44 - share / 2), w, h);
    camera.updateProjectionMatrix();
  };

  const render = (now: number): void => {
    raf = 0;
    if (!visible || lost) return;
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
    last = now;
    const gap = target - current;
    current = Math.abs(gap) < 0.0002 ? target : current + gap * (1 - Math.exp(-dt * 9));
    const b = buildFromScroll(current);
    const wetness = rainAt(b);
    if (dirty || gap !== 0 || wetness > 0) {
      dirty = false;
      const dusk = duskAt(b);
      uBuild.value = b;
      parts.forEach((p) => p.update?.(b));
      wet.object.visible = wetness > 0;
      wet.material.uniforms.uAmount.value = wetness;
      wet.material.uniforms.uTime.value = now / 1000;
      const overcast = wetness * 0.5;
      sun.intensity = lerp(2.9 * (1 - overcast), 0.75, dusk);
      sun.color.lerpColors(sunDay, sunNight, dusk);
      hemi.intensity = lerp(1.05, 0.5, dusk);
      glass.forEach((g) => { g.emissiveIntensity = dusk * 1.35; });
      lamp.emissiveIntensity = dusk * 2.2;
      wing.intensity = dusk * 9;
      scene.environmentIntensity = lerp(0.42 * (1 - overcast), 0.2, dusk);
      porch.intensity = dusk * 20;
      upper.intensity = dusk * 15;
      pose(b);
      renderer.render(scene, camera);
      bg.lerpColors(palette.blue, palette.night, Math.max(dusk, wetness * 0.45));
      onFrame({ scroll: current, build: b, stage: stageFromScroll(current), height: heightAt(b), background: `#${bg.getHexString()}` });
      raf = requestAnimationFrame(render);
    }
  };
  const wake = (): void => { if (!raf && visible && !lost) { last = performance.now(); raf = requestAnimationFrame(render); } };

  const resize = (): void => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.6 : 1.75));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    dirty = true;
    wake();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; dirty = true; wake(); });
  io.observe(canvas);

  // A phone may take the GPU back from a background tab: show the poster until it returns.
  const onLoss = (e: Event): void => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0; onLost(); };
  const onRestore = (): void => { lost = false; surround(); dirty = true; wake(); };
  canvas.addEventListener('webglcontextlost', onLoss);
  canvas.addEventListener('webglcontextrestored', onRestore);

  return {
    setScroll(p, immediate = false) {
      target = clamp01(p);
      if (immediate) { current = target; dirty = true; }
      wake();
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('webglcontextlost', onLoss);
      canvas.removeEventListener('webglcontextrestored', onRestore);
      renderer.dispose();
    },
  };
}
