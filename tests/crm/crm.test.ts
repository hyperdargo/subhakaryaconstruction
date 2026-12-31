// Needs a site copy served by PHP and an empty database. Set CRM_URL, CRM_SITE and CRM_DB_* (see README). Skipped otherwise.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright-core';

const { CRM_URL: base = '', CRM_SITE: root = '', CRM_DB_PORT: port = '3306', CRM_DB_NAME: db = 'crm', CRM_DB_USER: dbUser = 'crm', CRM_DB_PASS: dbPass = '' } = process.env;
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const PASS = 'correct-horse-9';
const html = (dir: string): string[] => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && (f.name.endsWith('.html') || f.name === 'llms.txt')).map((f) => join(f.parentPath, f.name)).filter((f) => !relative(dir, f).startsWith('crm'));

let browser: Browser, admin: BrowserContext, engineer: BrowserContext;
const errors: string[] = [];
const watch = (c: BrowserContext): BrowserContext => { c.on('page', (p) => { p.on('pageerror', (e) => errors.push(String(e))); p.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d|tile\.openstreetmap/.test(m.text())) errors.push(m.text()); }); }); return c; };
const newContext = async (o = {}): Promise<BrowserContext> => { const c = watch(await browser.newContext({ viewport: { width: 1280, height: 850 }, ...o })); c.setDefaultTimeout(8000); await c.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ status: 200, contentType: 'image/png', body: readFileSync(join(root, 'icon-192.png')) })); return c; };
async function signIn(c: BrowserContext, login: string, pass = PASS): Promise<Page> {
  const p = await c.newPage();
  await p.goto(`${base}/crm/?p=login`);
  await p.fill('[name=login]', login); await p.fill('[name=password]', pass);
  await Promise.all([p.waitForNavigation(), p.click('.btn')]);
  return p;
}
const press = (p: Page, name: string) => Promise.all([p.waitForNavigation(), p.getByRole('button', { name, exact: true }).click()]);

describe('office system', { skip: !base, concurrency: 1 }, () => {
  before(async () => { browser = await chromium.launch({ channel: 'msedge' }); admin = await newContext(); });
  after(async () => { await browser?.close(); });

  test('installs once, only with the setup code', async () => {
    const p = await admin.newPage();
    const code = /'(\w+)'/.exec(readFileSync(join(root, 'crm/app/setup-code.php'), 'utf8'))![1];
    const fill = async (c: string) => { for (const [k, v] of Object.entries({ code: c, db, dbuser: dbUser, dbpass: dbPass, host: '127.0.0.1', port, name: 'Test Admin', login: 'admin', password: PASS })) await p.fill(`[name=${k}]`, v); await press(p, 'Set up'); };
    await p.goto(`${base}/crm/`);
    assert.match(p.url(), /install\.php/);
    await fill('wrong');
    assert.match(await p.innerText('[role=alert]'), /setup code/i);
    assert.ok(!existsSync(join(root, 'crm/app/config.php')));
    await fill(code);
    assert.match(p.url(), /p=login&ok=installed/);
    assert.ok(!existsSync(join(root, 'crm/app/setup-code.php')));
    await p.goto(`${base}/crm/install.php`);
    assert.match(p.url(), /p=login/);
    for (const f of ['app/config.php', 'app/core.php', 'app/site/content.json']) assert.equal((await p.request.get(`${base}/crm/${f}`)).status(), 403);
    await p.close();
  });

  test('admin signs in and adds an engineer and an office person', async () => {
    const p = await signIn(admin, 'admin');
    assert.match(p.url(), /p=home/);
    for (const [name, login, role] of [['Test Engineer', 'eng', 'engineer'], ['Other Engineer', 'eng2', 'engineer'], ['Test Office', 'office', 'office']]) {
      await p.goto(`${base}/crm/?p=staff`);
      const f = p.locator('form', { has: p.locator('[name=do][value=add]') });
      await f.locator('[name=name]').fill(name); await f.locator('[name=login]').fill(login); await f.locator('[name=role]').selectOption(role); await f.locator('[name=password]').fill(PASS);
      await press(p, 'Add');
      assert.match(p.url(), /ok=added/);
    }
    await p.close();
  });

  test('the website form reaches the office, a repeat joins the same record', async () => {
    const p = await admin.newPage();
    const form = { name: '=Ram <b>Test</b>', phone: '९८४११२३४५६', email: '', area: 'Baneshwor', work: 'Painting', message: 'Two rooms', consent: 'yes' };
    const send = (f: object) => p.request.post(`${base}/crm/enquiry.php`, { form: f as Record<string, string> });
    assert.equal((await send(form)).status(), 200);
    assert.equal((await send({ ...form, message: 'Again', email: 'ram@example.com' })).status(), 200);
    assert.equal((await send({ ...form, phone: '12' })).status(), 422);
    assert.equal((await send({ ...form, email: 'ram@' })).status(), 422);
    assert.equal((await send({ ...form, consent: '' })).status(), 422);
    await send({ ...form, phone: '9841999999', website: 'spam' });
    assert.equal((await p.request.post(`${base}/crm/enquiry.php`, { form, headers: { Origin: 'https://evil.example' } })).status(), 403);
    await p.goto(`${base}/crm/?p=leads`);
    assert.equal(await p.locator('tbody tr').count(), 1);
    assert.equal(await p.locator('tbody b').count(), 0, 'markup from a visitor must stay text');
    assert.match(await p.innerText('tbody'), /ram@example\.com/);
    await p.click('tbody a');
    assert.equal(await p.inputValue('[name=email]'), 'ram@example.com', 'a repeat fills in a missing email');
    assert.match(await p.innerText('.notes'), /Again/);
    const csv = await (await p.request.get(`${base}/crm/?p=export`)).text();
    assert.ok(csv.includes("'=Ram") && csv.includes('ram@example.com'));
    await p.close();
  });

  test('stage changes are noted, visits are planned on the map', async () => {
    const p = await admin.newPage();
    await p.goto(`${base}/crm/?p=leads`); await p.click('tbody a');
    await p.selectOption('[name=stage]', 'Contacted'); await press(p, 'Save');
    assert.match(await p.innerText('.notes'), /New to Contacted/);
    await p.click('text=Plan a site visit');
    await p.fill('[name=due_at]', await p.evaluate(() => new Date(Date.now() + 5.75 * 3600000).toISOString().slice(0, 16)));
    await p.selectOption('[name=engineer_id]', { label: 'Test Engineer' });
    await p.locator('[data-pick]').click({ position: { x: 200, y: 120 } });
    assert.match(await p.inputValue('[name=place]'), /^27\.\d+, 85\.\d+$/);
    await press(p, 'Save visit');
    assert.match(p.url(), /p=visit&id=\d+&ok=saved/);
    await p.close();
  });

  test('an engineer tracks a trip, offline for part of it, and nothing is lost', async () => {
    engineer = await newContext({ viewport: { width: 390, height: 844 }, geolocation: { latitude: 27.69, longitude: 85.34, accuracy: 10 }, permissions: ['geolocation'] });
    const p = await signIn(engineer, 'eng');
    assert.match(p.url(), /\/crm\/track\/$/);
    assert.ok(await p.locator('#go').isDisabled());
    await p.click('#agree');
    await p.waitForSelector('#visits [name=visit]:checked');
    await p.click('#go');
    await p.waitForFunction(() => document.getElementById('state')?.textContent?.startsWith('Tracking'));
    for (let i = 1; i <= 5; i += 1) {
      if (i === 2) await engineer.setOffline(true);
      if (i === 5) await engineer.setOffline(false);
      await p.waitForTimeout(4300);
      await engineer.setGeolocation({ latitude: 27.69 + i * 0.002, longitude: 85.34, accuracy: 10 });
    }
    await p.waitForTimeout(800);
    assert.ok(Number.parseFloat(await p.innerText('#km')) >= 0.8, await p.innerText('#km'));
    await p.reload();
    await p.waitForFunction(() => document.getElementById('go')?.textContent === 'Stop');
    const second = await engineer.newPage();
    await second.goto(`${base}/crm/track/`);
    await second.waitForFunction(() => document.getElementById('state')?.textContent?.startsWith('Already open'));
    assert.ok(await second.locator('#go').isDisabled(), 'a second tab must not record');
    await second.close();
    const a = await admin.newPage();
    await a.goto(`${base}/crm/?p=live`);
    await a.waitForSelector('[data-live-list] a');
    assert.match(await a.innerText('[data-live-list]'), /Test Engineer/);
    await p.waitForTimeout(500);
    await p.click('#go');
    await p.waitForFunction(() => localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('skc-trips-')) ?? '') === '[]');
    await a.goto(`${base}/crm/?p=trips`); await a.click('tbody a');
    assert.match(await a.innerText('.facts'), /1\.[01] km/);
    await a.waitForSelector('[data-route] path', { state: 'attached' });
    await a.close(); await p.close();
  });

  test('the staff app installs from the sign-in page and the trip page', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'skc-pwa-'));
    const phone = await chromium.launchPersistentContext(dir, { channel: 'msedge', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' });
    try {
      for (const path of ['/crm/?p=login', '/crm/track/']) {
        const p = await phone.newPage();
        await p.goto(base + path);
        const c = await phone.newCDPSession(p);
        await p.locator('#install').waitFor();
        assert.deepEqual((await c.send('Page.getInstallabilityErrors')).installabilityErrors, [], path);
        await p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); Object.assign(e, { prompt: async () => { document.title = 'asked'; } }); dispatchEvent(e); });
        await p.locator('#install button').click();
        assert.equal(await p.title(), 'asked');
        assert.match(await p.innerText('#install'), /Add to Home screen/);
        await p.close();
      }
    } finally { await phone.close(); rmSync(dir, { recursive: true, force: true }); }
  });

  test('sending the same batch twice changes nothing, bad data is refused', async () => {
    const p = await engineer.newPage();
    const me = await (await p.request.get(`${base}/crm/api.php?do=me`)).json();
    const t = Date.now() - 600000;
    const data = { trip: { id: '11111111-2222-3333-4444-555555555555', visit: null, purpose: 'Shop', started: t, ended: t + 300000 }, points: [0, 1, 2].map((i) => ({ t: t + i * 60000, lat: 27.7 + i * 0.001, lng: 85.3, acc: 8 })) };
    const send = (d: object, token = me.csrf) => p.request.post(`${base}/crm/api.php?do=sync`, { data: d, headers: { 'X-CSRF': token } });
    const one = await (await send(data)).json(), two = await (await send(data)).json();
    assert.equal(one.stored, 3); assert.equal(two.stored, 3); assert.equal(one.distance, two.distance);
    const ahead = { ...data, trip: { ...data.trip, id: '11111111-2222-3333-4444-666666666666' }, points: [{ t: Date.now() + 720000, lat: 27.7, lng: 85.3, acc: 8 }] };
    assert.deepEqual((await (await send(ahead)).json()).early, [ahead.points[0].t], 'fast clock: reported, not swallowed');
    assert.equal((await send(data, 'x')).status(), 403);
    assert.equal((await send({ trip: { id: 'x' } })).status(), 422);
    assert.equal((await send({ ...data, trip: { ...data.trip, started: 5 } })).status(), 422);
    await p.close();
  });

  test('people only reach what their role allows', async () => {
    const status = async (c: BrowserContext, q: string) => (await c.request.get(`${base}/crm/?p=${q}`)).status();
    for (const q of ['leads', 'lead&id=1', 'export', 'live', 'website', 'staff', 'settings', 'log']) assert.equal(await status(engineer, q), 403, q);
    const other = await newContext(); await signIn(other, 'eng2');
    assert.equal(await status(other, 'visit&id=1'), 404); assert.equal(await status(other, 'trip&id=1'), 404);
    const office = await newContext(); const p = await signIn(office, 'office');
    assert.equal(await status(office, 'leads'), 200);
    for (const q of ['export', 'website', 'staff', 'settings', 'log']) assert.equal(await status(office, q), 403, q);
    await p.goto(`${base}/crm/?p=lead&id=1`);
    const token = await p.locator('[name=csrf]').first().inputValue();
    assert.equal((await office.request.post(`${base}/crm/?p=lead&id=1`, { form: { csrf: token, do: 'delete' } })).status(), 403);
    assert.equal((await admin.request.post(`${base}/crm/?p=lead&id=1`, { form: { do: 'delete' } })).status(), 403, 'no token');
    const out = await newContext();
    assert.match((await out.request.get(`${base}/crm/?p=leads`)).url(), /p=login/);
    assert.equal((await out.request.get(`${base}/crm/api.php?do=me`)).status(), 401);
    await Promise.all([other, office, out].map((c) => c.close()));
  });

  test('stages can be renamed, one in use cannot be removed, the last admin stays', async () => {
    const p = await admin.newPage();
    await p.goto(`${base}/crm/?p=settings`);
    await p.fill('[name="stages[1][name]"]', 'Spoken to'); await press(p, 'Save settings');
    await p.goto(`${base}/crm/?p=lead&id=1`);
    assert.equal(await p.inputValue('[name=stage]'), 'Spoken to');
    await p.goto(`${base}/crm/?p=settings`);
    await p.fill('[name="stages[1][name]"]', ''); await press(p, 'Save settings');
    assert.match(await p.innerText('[role=alert]'), /Move them first/);
    await p.goto(`${base}/crm/?p=staff`);
    const mine = p.locator('.people li', { hasText: 'Test Admin' });
    await mine.locator('summary').first().click(); await mine.locator('[name=active]').uncheck();
    await Promise.all([p.waitForNavigation(), mine.getByRole('button', { name: 'Save' }).click()]);
    assert.match(await p.innerText('[role=alert]'), /at least one active admin/);
    await p.close();
  });

  test('publishing unchanged content reproduces the built site exactly, edits show up in both languages', async () => {
    const p = await admin.newPage();
    const read = () => new Map(html(root).map((f) => [relative(root, f), readFileSync(f, 'utf8')]));
    const built = read();
    await p.goto(`${base}/crm/?p=website`); await press(p, 'Save and publish');
    assert.match(p.url(), /ok=published/);
    for (const [f, text] of read()) assert.ok(text === built.get(f), `${f} changed`);
    await p.fill('[name=panNo]', '609<1'); await p.fill('[name="tiles[painting]"]', '120+');
    await p.locator('[data-add]').first().click();
    await p.locator('[name="team[new1][name]"]').fill('New Person'); await p.locator('[name="team[new1][role]"]').fill('Mason');
    await press(p, 'Save and publish');
    for (const f of ['index.html', join('ne', 'index.html')]) { const t = read().get(f) ?? ''; assert.ok(t.includes('PAN 609&lt;1'), f); assert.ok(t.includes('120+'), f); assert.ok(t.includes('New Person'), f); }
    assert.ok(![...read().values()].some((t) => t.includes('%%')), 'no unfilled token');
    await p.fill('[name="tiles[painting]"]', 'lots'); await press(p, 'Save and publish');
    assert.match(await p.innerText('[role=alert]'), /digits only/);
    await p.close();
  });

  test('a Google Maps link saves the pin, not the middle of the view; someone who left stays on old visits', async () => {
    const p = await admin.newPage();
    await p.goto(`${base}/crm/?p=visit&id=1`);
    await p.fill('[name=place]', 'https://www.google.com/maps/place/X/@27.7000,85.3000,15z/data=!3m1!4b1!3d27.6915!4d85.3420');
    await press(p, 'Save visit');
    assert.match(await p.inputValue('[name=place]'), /^27\.691500, 85\.342000$/);
    const active = async (on: boolean) => {
      await p.goto(`${base}/crm/?p=staff`);
      const row = p.locator('.people li', { hasText: 'Test Engineer' });
      await row.locator('summary').first().click(); await row.locator('[name=active]').setChecked(on);
      await Promise.all([p.waitForNavigation(), row.getByRole('button', { name: 'Save' }).click()]);
    };
    const who = () => p.locator('[name=engineer_id] option:checked').innerText();
    await active(false);
    await p.goto(`${base}/crm/?p=visit&id=1`);
    await press(p, 'Save visit');
    assert.match(await who(), /Test Engineer \(left\)/);
    const t = await engineer.newPage(); await t.goto(`${base}/crm/track/`);
    await t.waitForSelector('#signin:not([hidden])');
    assert.equal(await t.getByText('Painting').count(), 0, 'customer details leave the phone');
    await t.close();
    await active(true);
    await (await signIn(engineer, 'eng')).close();
    await p.close();
  });

  test('every office page is accessible and fits a phone', async () => {
    for (const q of ['login', 'home', 'leads', 'lead&id=1', 'lead', 'visits', 'visit&id=1', 'live', 'trips', 'trip&id=1', 'website', 'staff', 'settings', 'log', 'password', '../track/']) {
      const p = await (q === 'login' ? await newContext() : admin).newPage();
      await p.setViewportSize({ width: 360, height: 780 });
      await p.goto(q.startsWith('..') ? `${base}/crm/track/` : `${base}/crm/?p=${q}`);
      await p.waitForTimeout(300);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${q} scrolls sideways`);
      await p.evaluate(axe);
      const found = await p.evaluate(async () => (await (window as any).axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map((v: any) => `${v.id}: ${v.nodes.slice(0, 3).map((n: any) => n.target).join(' | ')}`));
      assert.deepEqual(found, [], q);
      await p.close();
    }
    assert.deepEqual(errors, []);
  });

  test('guessing passwords gets blocked, a switched-off person is signed out', async () => {
    const c = await newContext();
    let last = 0;
    for (let i = 0; i < 10; i += 1) last = (await c.request.post(`${base}/crm/?p=login`, { form: { login: 'eng2', password: `bad${i}` } })).status();
    assert.equal(last, 429);
    const p = await admin.newPage(); await p.goto(`${base}/crm/?p=staff`);
    const row = p.locator('.people li', { hasText: 'Test Engineer' });
    await row.locator('summary').first().click(); await row.locator('[name=active]').uncheck();
    await Promise.all([p.waitForNavigation(), row.getByRole('button', { name: 'Save' }).click()]);
    assert.equal((await engineer.request.get(`${base}/crm/api.php?do=me`)).status(), 401);
  });

  test('an admin can delete someone: visits and notes stay, trips go, nobody deletes themselves', async () => {
    const office = await newContext();
    const o = await signIn(office, 'office');
    assert.match(o.url(), /p=home/);
    await o.goto(`${base}/crm/?p=lead&id=1`);
    await o.fill('[name=body]', 'Called them back'); await press(o, 'Add note');
    const p = await admin.newPage();
    await p.goto(`${base}/crm/?p=staff`);
    const csrf = await p.locator('[name=csrf]').first().inputValue();
    const people = p.locator('.people > li');
    const before = await people.count();
    const mine = people.filter({ hasText: 'Test Admin' });
    assert.equal(await mine.locator('.danger').count(), 0);
    const myId = await mine.locator('[name=id]').first().inputValue();
    const self = await p.request.post(`${base}/crm/?p=staff`, { form: { csrf, do: 'delete', id: myId } });
    assert.match(await self.text(), /cannot delete your own account/);
    assert.equal((await office.request.post(`${base}/crm/?p=staff`, { form: { do: 'delete', id: myId } })).status(), 403);
    for (const name of ['Test Office', 'Test Engineer']) {
      const row = people.filter({ hasText: name });
      await row.locator('summary').first().click();
      if (name === 'Test Engineer') assert.match(await row.locator('.danger').textContent() ?? '', /with its \d+ recorded trip/);
      await row.locator('.danger summary').click();
      await Promise.all([p.waitForNavigation(), row.getByRole('button', { name: 'Delete for good' }).click()]);
      assert.match(p.url(), /ok=deleted/);
    }
    assert.equal(await people.count(), before - 2);
    await o.goto(`${base}/crm/?p=home`);
    assert.match(o.url(), /p=login/, 'signed out at once');
    await p.goto(`${base}/crm/?p=lead&id=1`);
    assert.match(await p.innerText('.notes'), /Called them back\s+\(Written by Test Office\)\s+Former staff/);
    assert.ok(await p.locator('table tbody tr').count() > 0, 'the visit stays');
    await p.goto(`${base}/crm/?p=log`);
    assert.match(await p.innerText('.list'), /Deleted staff member Test Engineer/);
    await p.close(); await office.close();
  });
});
