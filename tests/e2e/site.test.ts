import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, describe, test } from 'node:test';
import { chromium, type Browser, type BrowserContextOptions, type Page } from 'playwright-core';
import { serve } from './server.ts';

const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const PAGES = ['/', '/ne/', '/services/', '/services/interior-design/', '/services/terrace-waterproofing/', '/services/painting/', '/services/plumbing/', '/services/house-construction-renovation/', '/services/terrace-remodeling/', '/services/bathroom-renovation/', '/services/structure-inspection/', '/services/seepage-inspection/', '/services/termite-inspection/', '/work/', '/about/', '/faq/', '/contact/', '/privacy/', '/terms/', '/thank-you/', '/404.html'];
let browser: Browser, base: string, stop: () => void;

before(async () => {
  const s = await serve();
  base = s.url; stop = () => s.server.close();
  browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
});
after(async () => { await browser.close(); stop(); });

async function open(path: string, opts: BrowserContextOptions = {}): Promise<{ page: Page; errors: string[] }> {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base + path, { waitUntil: 'load' });
  return { page, errors };
}

describe('every page', { concurrency: 4 }, () => {
  for (const path of PAGES) test(path, async () => {
    const { page, errors } = await open(path, { reducedMotion: 'reduce' });
    const m = await page.evaluate(() => ({
      title: document.title, h1: document.querySelectorAll('h1').length,
      desc: document.querySelector<HTMLMetaElement>('meta[name=description]')?.content.length ?? 0,
      noindex: !!document.querySelector('meta[name=robots]'), og: !!document.querySelector('meta[property="og:image"]'),
      noAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
      links: [...document.links].map((a) => a.href), ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent ?? ''),
    }));
    assert.equal(m.h1, 1); assert.equal(m.noAlt, 0); assert.ok(m.og);
    m.ld.forEach((j) => JSON.parse(j));
    if (!m.noindex) {
      assert.ok(m.title.length >= 35 && m.title.length <= 65, `title ${m.title.length}: ${m.title}`);
      assert.ok(m.desc >= 100 && m.desc <= 165, `description ${m.desc}`);
    }
    for (const href of new Set(m.links.filter((l) => l.startsWith(base)))) {
      const url = new URL(href);
      if (url.pathname === '/crm/') continue; // PHP: covered by tests/crm.
      const res = await page.request.get(url.origin + url.pathname);
      assert.equal(res.status(), 200, `broken link ${href}`);
      if (url.hash) assert.ok((await res.text()).includes(`id="${url.hash.slice(1)}"`), `missing anchor ${href}`);
    }
    await page.addScriptTag({ path: axe }).catch(() => page.evaluate(() => null));
    const hasAxe = await page.evaluate(() => 'axe' in window);
    if (!hasAxe) await page.evaluate(await import('node:fs').then((f) => f.readFileSync(axe, 'utf8')));
    const found = await page.evaluate(async () => (await (window as unknown as { axe: { run: (o: object) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> } }).axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target).join(' | ')}`));
    assert.deepEqual(found, []);
    assert.deepEqual(errors.filter((e) => !e.includes('Content Security Policy') || !e.includes('inline')), []);
    await page.context().close();
  });
});

describe('behaviour', { concurrency: 4 }, () => {
  test('no console or policy errors with the 3D build running', async () => {
    const { page, errors } = await open('/');
    await page.waitForSelector('.is-running');
    assert.deepEqual(errors, []);
    await page.context().close();
  });

  test('the build is a scrubber: same picture forwards and backwards', async () => {
    const { page } = await open('/');
    await page.waitForSelector('.is-running');
    const at = async (p: number): Promise<string> => {
      await page.evaluate((s) => { const e = document.querySelector<HTMLElement>('[data-build]')!; window.scrollTo(0, (e.offsetHeight - innerHeight) * s); }, p);
      await page.waitForTimeout(1300);
      return page.evaluate(() => `${document.querySelector('[data-metres]')?.textContent} ${[...document.querySelectorAll('[data-step]')].findIndex((s) => s.classList.contains('on'))}`);
    };
    const stops = [0, 0.3, 0.55, 0.9];
    const down: string[] = [], up: string[] = [];
    for (const s of stops) down.push(await at(s));
    for (const s of [...stops].reverse()) up.unshift(await at(s));
    assert.deepEqual(up, down);
    assert.equal(new Set(down).size, stops.length, down.join(" | "));
    await page.context().close();
  });

  test('without JavaScript all build stages and answers are readable', async () => {
    const { page } = await open('/', { javaScriptEnabled: false });
    assert.equal(await page.locator('[data-step]:visible').count(), 6);
    await page.locator('input[value=wall]').check();
    assert.ok(await page.locator('.a-wall').isVisible());
    assert.ok(!(await page.locator('.a-roof').isVisible()));
    await page.context().close();
  });

  test('phone: call bar returns once the hero buttons are gone', async () => {
    const { page } = await open('/', { viewport: { width: 390, height: 844 } });
    await page.waitForSelector('.is-running');
    const away = () => page.evaluate(() => document.querySelector('[data-dock]')!.classList.contains('away'));
    assert.equal(await away(), true);
    await page.evaluate(() => window.scrollTo(0, 2500));
    await page.waitForFunction(() => !document.querySelector('[data-dock]')!.classList.contains('away'));
    await page.context().close();
  });

  test('losing the graphics context shows the poster, regaining it resumes', async () => {
    const { page } = await open('/');
    await page.waitForSelector('.is-running');
    await page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('[data-canvas]')!; const x = c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!; (window as unknown as { x: typeof x }).x = x; x.loseContext(); });
    await page.waitForFunction(() => !document.querySelector('.is-running'));
    assert.ok(await page.locator('.poster img').isVisible());
    await page.evaluate(() => (window as unknown as { x: { restoreContext(): void } }).x.restoreContext());
    await page.waitForSelector('.is-running');
    await page.context().close();
  });

  test('a very short window gets the ordinary page', async () => {
    const { page } = await open('/', { viewport: { width: 320, height: 256 } });
    assert.ok(!(await page.evaluate(() => document.documentElement.classList.contains('live'))));
    await page.context().close();
  });

  test('reduced motion gets the still, not the pinned scroll', async () => {
    const { page } = await open('/', { reducedMotion: 'reduce' });
    assert.ok(!(await page.evaluate(() => document.documentElement.classList.contains('live'))));
    assert.ok(await page.locator('.poster img').isVisible());
    await page.context().close();
  });

  const fillForm = async (page: Page): Promise<void> => {
    await page.fill('#f-name', 'Sita <b>'); await page.fill('#f-phone', '९८४१२३४५६७'); await page.fill('#f-mail', 'sita@example.com'); await page.fill('#f-area', 'Kapan'); await page.check('#f-ok');
  };

  test('form: explains mistakes, sends to the office, then confirms', async () => {
    const { page } = await open('/contact/');
    const sent: string[] = [];
    await page.context().route('**/crm/enquiry.php', (r) => { sent.push(r.request().postData() ?? ''); return r.fulfill({ json: { ok: true } }); });
    assert.ok(!(await page.locator('[data-consent]').isChecked()));
    await page.fill('#f-mail', 'sita@');
    await page.locator('form button[type=submit]').click();
    assert.equal(await page.locator('.err:visible').count(), 5);
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'f-name');
    assert.equal(sent.length, 0);
    await fillForm(page);
    assert.equal(await page.locator('.err:visible').count(), 0);
    await page.locator('form button[type=submit]').click();
    await page.locator('[data-sent]').waitFor();
    assert.ok(await page.locator('[data-enquiry]').isHidden());
    assert.equal(page.context().pages().length, 1, 'nothing else opens');
    assert.equal(sent.length, 1);
    const form = new URLSearchParams(sent[0]);
    assert.equal(form.get('name'), 'Sita <b>'); assert.equal(form.get('email'), 'sita@example.com'); assert.equal(form.get('area'), 'Kapan'); assert.equal(form.get('website'), '');
    await page.context().close();
  });

  test('form: a failed send says so and keeps what was typed', async () => {
    const { page } = await open('/contact/');
    await page.context().route('**/crm/enquiry.php', (r) => r.fulfill({ status: 500, body: 'no' }));
    await fillForm(page);
    await page.locator('form button[type=submit]').click();
    await page.locator('[data-failed]:visible').waitFor();
    assert.ok(await page.locator('[data-sent]').isHidden());
    assert.equal(await page.inputValue('#f-name'), 'Sita <b>');
    assert.ok(await page.locator('form button[type=submit]').isEnabled());
    await page.context().close();
  });

  test('form: WhatsApp still works, with a copy to the office', async () => {
    const { page } = await open('/contact/');
    let copies = 0;
    await page.context().route(/wa\.me|whatsapp/, (r) => r.fulfill({ body: 'stub' }));
    await page.context().route('**/crm/enquiry.php', (r) => { copies++; return r.fulfill({ json: { ok: true } }); });
    await fillForm(page);
    const [popup] = await Promise.all([page.context().waitForEvent('page'), page.locator('[data-wa]').click()]);
    await popup.waitForURL(/wa\.me|whatsapp/);
    assert.match(decodeURIComponent(popup.url()), /9779813253810.*Kapan/s);
    await page.waitForURL('**/thank-you/');
    assert.equal(copies, 1);
    await page.context().close();
  });

  test('phone: menu works and nothing scrolls sideways from 320px', async () => {
    const { page } = await open('/', { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    await page.locator('header .burger').tap();
    await page.locator('#menu a[href="/work/"]').tap();
    await page.waitForURL('**/work/');
    await page.context().close();
  });
});
