import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFromScroll, duskAt, FULL_HEIGHT, heightAt, rainAt, stageFromScroll, STAGES, REWIND_END } from '../src/scripts/house/timeline.ts';

const steps = Array.from({ length: 1001 }, (_, i) => i / 1000);

test('starts finished, reaches bare ground, ends finished', () => {
  assert.equal(buildFromScroll(0), 1);
  assert.equal(buildFromScroll(REWIND_END), 0);
  assert.equal(buildFromScroll(1), 1);
});

test('build value stays in range and has no jumps', () => {
  steps.slice(1).forEach((p, i) => {
    const b = buildFromScroll(p);
    assert.ok(b >= 0 && b <= 1);
    assert.ok(Math.abs(b - buildFromScroll(steps[i])) < 0.02, `jump at ${p}`);
  });
});

test('captions only move forward and all six appear', () => {
  const seq = steps.map(stageFromScroll);
  seq.slice(1).forEach((s, i) => assert.ok(s >= seq[i], `caption went back at ${steps[i + 1]}`));
  assert.deepEqual([...new Set(seq)], [-1, ...STAGES.map((_, i) => i)]);
});

test('it rains only during waterproofing and lights come on only at the end', () => {
  assert.equal(rainAt(0.5), 0);
  assert.equal(rainAt(0.66), 1);
  assert.equal(rainAt(0.8), 0);
  assert.equal(duskAt(0.8), 0);
  assert.equal(duskAt(1), 1);
});

test('the staff reads zero through the footings, then only climbs', () => {
  assert.equal(heightAt(0.1), 0);
  assert.equal(heightAt(1), FULL_HEIGHT);
  steps.slice(1).forEach((b, i) => assert.ok(heightAt(b) >= heightAt(steps[i])));
});
