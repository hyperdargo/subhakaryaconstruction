import { addPoint, clock, clockOffset, confirm, newTrip, nextBatch, tooOld } from './logic.js';

const $ = (id) => document.getElementById(id);
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

let me = read('skc-me', null);
// Trips are kept per person, so a shared phone never sends one person's trip as another's.
const tripsKey = () => `skc-trips-${me.user}`;
let trips = me ? read(tripsKey(), []) : [];
let mine = false; // True once this tab is the one that records.
let watch = null, lock = null, sending = false, message = '', bad = false;

const active = () => trips.find((t) => !t.ended);
const say = (text, isBad = false) => { message = text; bad = isBad; render(); };
// Server time as this phone knows it, so a wrong phone clock does not spoil the trip.
const now = () => Date.now() + (me?.offset ?? 0);
const learnClock = (server) => { const offset = clockOffset(server, Date.now()); if (offset !== me.offset) { me = { ...me, offset }; write('skc-me', me); } };
let saved = true;
const keep = (next) => { trips = next; saved = write(tripsKey(), trips); };
const FULL = 'This phone is out of storage. Free some space, or the trip will not be saved.';
const online = (url, options = {}) => fetch(url, { ...options, signal: AbortSignal.timeout(12000) });
const replace = (id, next) => keep(trips.flatMap((t) => (t.id !== id ? [t] : next ? [next] : [])));

function visitRow(v, first) {
  const li = document.createElement('li');
  const label = document.createElement('label');
  const radio = Object.assign(document.createElement('input'), { type: 'radio', name: 'visit', value: String(v.id), checked: first });
  const body = document.createElement('span');
  const name = Object.assign(document.createElement('b'), { textContent: v.title });
  const info = Object.assign(document.createElement('small'), { textContent: [v.when, v.customer, v.address].filter(Boolean).join(', ') });
  body.append(name, info);
  label.append(radio, body);
  li.append(label);
  const links = document.createElement('p');
  const link = (href, text) => links.append(Object.assign(document.createElement('a'), { href, textContent: text, ...(href.startsWith('https') ? { target: '_blank', rel: 'noopener' } : {}) }));
  if (v.to) link(`https://www.google.com/maps/dir/?api=1&destination=${v.to.join(',')}`, 'Directions');
  if (v.phone) link(`tel:${v.phone}`, 'Call');
  link(`/crm/?p=visit&id=${v.id}`, 'Details and report');
  li.append(links);
  return li;
}

function renderVisits() {
  const chosen = document.querySelector('[name=visit]:checked')?.value;
  const other = Object.assign(document.createElement('li'), {});
  const label = document.createElement('label');
  label.append(Object.assign(document.createElement('input'), { type: 'radio', name: 'visit', value: '', checked: !me.visits.length }), 'Somewhere else');
  other.append(label);
  $('visits').replaceChildren(...me.visits.map((v, i) => visitRow(v, i === 0)), other);
  const again = [...document.querySelectorAll('[name=visit]')].find((r) => r.value === chosen);
  if (again) again.checked = true;
}

function render() {
  const t = active();
  const agreed = me && read(`skc-agreed-${me.user}`, false);
  const waiting = trips.reduce((n, x) => n + x.points.length, 0);
  $('who').textContent = me ? me.name : '';
  $('days').textContent = me ? me.keepDays : 90;
  $('consent').hidden = !me || agreed;
  $('choose').hidden = Boolean(t);
  $('title').textContent = t ? (me.visits.find((v) => v.id === t.visit)?.title ?? (t.purpose || 'On the way')) : 'Where are you going?';
  $('signin').hidden = !me?.signedOut;
  $('go').disabled = !mine || !me || !agreed || (me.signedOut && !t);
  $('go').textContent = t ? 'Stop' : 'Start';
  $('go').classList.toggle('on', Boolean(t));
  $('readout').hidden = !t;
  if (t) {
    $('km').textContent = `${(t.distance / 1000).toFixed(1)} km`;
    $('time').textContent = clock(now() - t.started);
  }
  const queue = waiting && !navigator.onLine ? ` No internet: ${waiting} positions are saved on this phone and will be sent later.` : '';
  $('state').textContent = message + queue;
  $('state').classList.toggle('bad', bad);
}

async function stayAwake() {
  if (!active() || document.hidden || lock) return;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { lock = null; });
  } catch { say('Keep the screen on yourself: this phone does not let the app do it.'); }
}

const onFix = ({ coords }) => {
  const t = active();
  if (!t) return;
  const next = addPoint(t, { t: now(), lat: coords.latitude, lng: coords.longitude, acc: Math.round(coords.accuracy) });
  if (next !== t) replace(t.id, next);
  if (!saved) say(FULL, true);
  else say(coords.accuracy > 100 ? 'The GPS signal is weak. Move into the open.' : 'Tracking. Keep this screen open.');
};
const onFixError = (e) => {
  if (e.code === 1) stopWatch(); // Tried again when the person comes back from the phone settings.
  say(e.code === 1 ? 'Location is blocked, so nothing is being recorded. Allow location for this site in your phone settings, then come back here.' : 'No GPS signal yet. Still trying.', true);
};

function startWatch() {
  if (watch !== null) return;
  if (!navigator.geolocation) { say('This phone cannot share its location with the app.', true); return; }
  watch = navigator.geolocation.watchPosition(onFix, onFixError, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
  stayAwake();
}
function stopWatch() {
  if (watch !== null) navigator.geolocation.clearWatch(watch);
  watch = null;
  lock?.release().catch(() => {});
}

function start() {
  const visit = Number(document.querySelector('[name=visit]:checked')?.value) || null;
  const purpose = $('purpose').value.trim();
  if (!visit && !purpose) { say('Pick a visit, or say where you are going.', true); $('purpose').focus(); return; }
  const id = crypto.randomUUID();
  keep([...trips, newTrip(id, visit, purpose, now())]);
  $('report').hidden = true;
  if (saved) say('Waiting for the GPS.'); else say(FULL, true);
  startWatch();
  sync();
}
function stop() {
  const t = active();
  replace(t.id, { ...t, ended: Math.max(now(), t.started) });
  stopWatch();
  $('report').hidden = !t.visit;
  if (t.visit) $('report').firstElementChild.href = `/crm/?p=visit&id=${t.visit}`;
  say(`Stopped. ${(t.distance / 1000).toFixed(1)} km in ${clock(now() - t.started)}.`);
  sync();
}

async function post(batch) {
  return online('/crm/api.php?do=sync', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': me.csrf }, body: JSON.stringify(batch) });
}

async function sync() {
  if (!mine || sending || !me || !navigator.onLine) return;
  sending = true;
  try {
    for (const { id } of [...trips]) {
      for (;;) {
        const trip = trips.find((t) => t.id === id);
        if (!trip) break;
        if (tooOld(trip, now())) { replace(id, null); if (watch !== null && !active()) stopWatch(); say('A trip more than a week old could not be sent and has been removed.', true); break; }
        const batch = nextBatch(trip);
        if (!batch) break;
        const r = await post(batch);
        if (r.status === 401 || r.status === 403) { await loadMe(); return; }
        // This one trip is the problem: say so, and still send the others.
        if (r.status === 422) { say('One trip was refused by the office system. Check that the date and time on this phone are right.', true); break; }
        if (!r.ok) throw new Error(String(r.status));
        const { early, now: server } = await r.json();
        learnClock(server);
        const latest = trips.find((t) => t.id === id);
        replace(id, confirm(latest, batch, early));
        if (early.length) { say('The clock on this phone is fast. Set it to automatic. Your positions are kept and sent later.', true); break; }
        const stoppedMeanwhile = latest.ended && !batch.trip.ended;
        if (latest.points.length <= batch.points.length && !stoppedMeanwhile) break;
      }
    }
  } catch { /* Offline or the server is busy. Everything stays on the phone for the next try. */ } finally { sending = false; render(); }
}

async function loadMe() {
  try {
    const r = await online('/crm/api.php?do=me');
    if (r.status === 401) {
      // Customer details go; unsent trips stay until their owner signs in again.
      if (me) { me = { ...me, visits: [], signedOut: true }; write('skc-me', me); renderVisits(); } else $('signin').hidden = false;
      return;
    }
    if (!r.ok) return;
    const next = await r.json();
    if (me && next.user !== me.user) stopWatch();
    const changed = !me || next.user !== me.user;
    me = { ...next, offset: clockOffset(next.now, Date.now()) };
    write('skc-me', me);
    if (changed) trips = read(tripsKey(), []);
    renderVisits();
    if (active()) startWatch();
  } catch { /* Offline: carry on with what this phone already knows. */ } finally { render(); }
}

$('go').addEventListener('click', () => (active() ? stop() : start()));
$('agree').addEventListener('click', () => { write(`skc-agreed-${me.user}`, true); render(); $('go').focus(); });
$('purpose').addEventListener('input', () => { const other = document.querySelector('[name=visit][value=""]'); if (other) other.checked = true; });
document.addEventListener('visibilitychange', () => { if (!document.hidden && mine) { if (active()) startWatch(); stayAwake(); sync(); render(); } });
window.addEventListener('online', sync);
window.addEventListener('offline', render);
setInterval(sync, 20000);
setInterval(render, 15000);

async function begin() {
  mine = true;
  if (me) { trips = read(tripsKey(), []); renderVisits(); }
  if (active()) { say('Your trip is still running.'); startWatch(); } else say('');
  await loadMe();
  sync();
}
render();
// Two open tabs would overwrite each other's positions, so only one works at a time. The next takes over when it closes.
if (navigator.locks) {
  setTimeout(() => { if (!mine) say('Already open in another tab or in the app. Use that one, or close it.', true); }, 1500);
  navigator.locks.request('skc-track', () => { begin(); return new Promise(() => {}); });
} else begin();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/crm/track/sw.js').catch(() => {});
