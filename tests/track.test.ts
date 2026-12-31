import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addPoint, BATCH, clock, clockOffset, confirm, metres, newTrip, nextBatch, tooOld, WEEK } from '../public/crm/track/logic.js';

const at = (t: number, lat: number, acc = 10) => ({ t, lat, lng: 85.3, acc });

test('a phone lying still adds no distance', () => {
  const t = Array.from({ length: 60 }, (_, i) => at(i * 5000, 27.7 + (i % 2) * 0.00005)).reduce(addPoint, newTrip('a', null, 'x', 0));
  assert.equal(t.distance, 0);
  assert.ok(t.points.length <= 6, 'only the once-a-minute sign of life');
});

test('a real walk is measured', () => {
  const t = Array.from({ length: 11 }, (_, i) => at(i * 10000, 27.7 + i * 0.001)).reduce(addPoint, newTrip('a', null, 'x', 0));
  assert.ok(Math.abs(t.distance - metres(at(0, 27.7), at(0, 27.71))) < 1);
});

test('poor fixes are kept but never counted as distance', () => {
  const t = [at(0, 27.7), at(60000, 27.8, 900), at(120000, 27.7)].reduce(addPoint, newTrip('a', null, 'x', 0));
  assert.equal(t.points.length, 3); assert.equal(t.distance, 0);
});

test('a long offline trip goes out in batches and ends only with the last one', () => {
  let trip: any = { ...newTrip('a', 1, '', 0), ended: 9e6, points: Array.from({ length: BATCH + 5 }, (_, i) => at(i * 5000, 27.7)) };
  const first = nextBatch(trip)!;
  assert.equal(first.points.length, BATCH); assert.equal('ended' in first.trip, false);
  trip = confirm(trip, first);
  const second = nextBatch(trip)!;
  assert.equal(second.points.length, 5); assert.equal(confirm(trip, second), null);
});

test('points that arrive while a batch is on its way are not dropped', () => {
  const trip = [at(0, 27.7), at(10000, 27.701)].reduce(addPoint, newTrip('a', null, 'x', 0));
  const batch = nextBatch(trip)!;
  const later = confirm(addPoint(trip, at(20000, 27.702)), batch)!;
  assert.deepEqual(later.points.map((p: any) => p.t), [20000]);
  assert.equal(nextBatch(confirm(later, nextBatch(later)!)!), null);
});

test('clock and age limits', () => {
  assert.equal(clock(59 * 60000), '59 min'); assert.equal(clock(125 * 60000), '2 h 5 min');
  assert.ok(tooOld(newTrip('a', null, 'x', 0), WEEK)); assert.ok(!tooOld(newTrip('a', null, 'x', 0), 1000));
});

test('points the server could not take yet stay on the phone, even after Stop', () => {
  const trip: any = { ...newTrip('a', null, 'x', 0), ended: 9000, points: [at(0, 27.7), at(5000, 27.71)] };
  const left = confirm(trip, nextBatch(trip)!, [5000])!;
  assert.deepEqual(left.points.map((p: any) => p.t), [5000]);
  assert.equal(left.ended, 9000);
});

test('a phone clock that jumps back does not stop the recording', () => {
  const trip = [at(3600000, 27.7), at(5000, 27.701), at(15000, 27.702)].reduce(addPoint, newTrip('a', null, 'x', 0));
  assert.equal(trip.points.length, 3);
});

test('only a clearly wrong clock is corrected', () => {
  assert.equal(clockOffset(100000, 98000), 0); assert.equal(clockOffset(0, 720000), -720000);
});
