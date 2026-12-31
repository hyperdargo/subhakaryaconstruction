// Screenshots of the pinned build at given scroll shares.
// node tools/shots.mjs <outDir> <width> <height> <home|ne|work|...> <share,share,...|full>
import { chromium } from 'playwright-core';
const [out, w, h, path = 'home', at = '0,0.14,0.3,0.5,0.7,0.85,1'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
const problems = [];
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()));
page.on('pageerror', (e) => problems.push(String(e)));
await page.goto(`http://127.0.0.1:4391/${path === 'home' ? '' : path + '/'}`, { waitUntil: 'load' });
await page.waitForTimeout(1200);
const live = await page.evaluate(() => [document.documentElement.classList.contains('live'), !!document.querySelector('.is-running'), document.documentElement.scrollWidth - innerWidth]);
for (const s of at.split(',')) {
  if (s.startsWith('#')) await page.evaluate((q) => { const e = document.querySelector(q) ?? document.querySelector(`.${q.slice(1)}`); window.scrollTo(0, e.getBoundingClientRect().top + scrollY); }, s);
  else await page.evaluate((p) => { const e = document.querySelector('[data-build]'); window.scrollTo(0, e ? (e.offsetHeight - innerHeight) * p : (document.body.scrollHeight - innerHeight) * p); }, +s);
  await page.waitForTimeout(950);
  await page.screenshot({ path: `${out}/${w}-${s.replace('#', '')}.jpg`, type: 'jpeg', quality: 82 });
}
console.log(JSON.stringify({ live, problems: [...new Set(problems)].slice(0, 8) }));
await browser.close();
