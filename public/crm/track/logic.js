// Rules for the trip app with no browser in them, so they can be tested.
export const BATCH = 400;
export const WEEK = 7 * 86400000;

export function metres(a, b) {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Keep a fix when it moved, or once a minute so the office sees the phone is still alive. */
export const worthKeeping = (last, p) => !last || p.t < last.t || p.t - last.t >= 60000 || (p.t - last.t >= 4000 && metres(last, p) > Math.max(12, Math.min(40, p.acc)));

export const newTrip = (id, visit, purpose, now) => ({ id, visit, purpose, started: now, ended: null, distance: 0, last: null, anchor: null, points: [] });

/** Distance on screen uses the same jitter rule as the server. */
export function addPoint(trip, p) {
  if (!worthKeeping(trip.last, p)) return trip;
  const good = p.acc <= 100;
  const moved = good && trip.anchor ? metres(trip.anchor, p) : 0;
  const counts = good && (!trip.anchor || moved > Math.max(15, Math.min(40, p.acc)));
  return { ...trip, last: p, points: [...trip.points, p], anchor: counts ? p : trip.anchor, distance: trip.distance + (counts ? moved : 0) };
}

/** What to send next for a trip, or null when the server has everything. */
export function nextBatch(trip) {
  if (!trip.points.length && !trip.ended && trip.announced) return null;
  const points = trip.points.slice(0, BATCH);
  const finished = trip.ended && trip.points.length <= BATCH;
  return { trip: { id: trip.id, visit: trip.visit, purpose: trip.purpose, started: trip.started, ...(finished ? { ended: trip.ended } : {}) }, points };
}

/** After the server confirms a batch: drop those points, except any it could not take yet. Returns null when the trip is finished and fully sent. */
export function confirm(trip, batch, early = []) {
  if (batch.trip.ended && !early.length) return null;
  const sent = new Set(batch.points.map((p) => p.t).filter((t) => !early.includes(t)));
  return { ...trip, announced: true, points: trip.points.filter((p) => !sent.has(p.t)) };
}

export const tooOld = (trip, now) => Math.abs(now - trip.started) > WEEK - 3600000;

/** How far the phone clock is from the server's. Small differences are just network delay. */
export const clockOffset = (server, phone) => (Math.abs(server - phone) > 30000 ? server - phone : 0);

export function clock(ms) {
  const m = Math.floor(ms / 60000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}
