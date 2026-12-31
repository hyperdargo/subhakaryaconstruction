// Pure timing for the build. Every visual state is a function of scroll progress,
// so scrolling backwards un-builds the house exactly.

export const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
export const span = (x: number, a: number, b: number): number => clamp01((x - a) / (b - a));
export const smooth = (x: number): number => x * x * (3 - 2 * x);
export const easeOut = (x: number): number => 1 - (1 - x) ** 3;
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Scroll share spent taking the finished house back to bare ground. */
export const REWIND_END = 0.14;

/** Build progress at which each captioned stage begins. */
export const STAGES = [0, 0.05, 0.17, 0.37, 0.57, 0.73] as const;

/** Page scroll 0..1 -> build 0..1. Starts finished, rewinds, then builds. */
export function buildFromScroll(p: number): number {
  if (p <= REWIND_END) return 1 - smooth(span(p, 0.015, REWIND_END));
  return span(p, REWIND_END + 0.03, 0.97);
}

/** Which caption to show: -1 while the headline is up. */
export function stageFromScroll(p: number): number {
  if (p < REWIND_END * 0.72) return -1;
  if (p <= REWIND_END + 0.03) return 0;
  const b = buildFromScroll(p);
  let stage = 0;
  STAGES.forEach((start, i) => { if (b >= start) stage = i; });
  return stage;
}

const HEIGHTS: readonly (readonly [number, number])[] = [[0, 0], [0.14, 0], [0.17, 0.45], [0.235, 3.45], [0.335, 6.45], [0.755, 6.45], [0.86, 9.13]];

/** Finished height of the structure in metres, for the levelling staff. */
export function heightAt(b: number): number {
  const i = HEIGHTS.findIndex(([at]) => b < at);
  if (i === -1) return HEIGHTS[HEIGHTS.length - 1][1];
  if (i === 0) return 0;
  const [a, ha] = HEIGHTS[i - 1], [z, hz] = HEIGHTS[i];
  return lerp(ha, hz, span(b, a, z));
}
export const FULL_HEIGHT = 9.13;

/** Evening light: on at the finished end only. */
export const duskAt = (b: number): number => smooth(span(b, 0.88, 1));

/** Rain falls while the roof slab is being sealed. */
export const rainAt = (b: number): number => smooth(span(b, 0.575, 0.62)) * (1 - smooth(span(b, 0.72, 0.765)));
