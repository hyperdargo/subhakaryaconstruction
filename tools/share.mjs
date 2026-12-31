// Draws the picture shown when someone shares a link (needs a running preview server):
//   npx astro preview --port 4391   then   node tools/share.mjs
// WhatsApp may crop it to a square, so everything that matters sits in the middle 630 pixels.
import { chromium } from 'playwright-core';
import sharp from 'sharp';
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
await page.goto('http://127.0.0.1:4391/', { waitUntil: 'load' });
await page.waitForSelector('.is-running');
await page.addStyleTag({ content: '.copy,.staff,.pass,header,.dock{display:none!important}body{overflow:hidden}' });
await page.waitForTimeout(700);
const night = '#081044';
const house = await sharp(await page.screenshot()).resize(960).toBuffer({ resolveWithObject: true });
const logo = await page.evaluate(() => {
  const mark = document.querySelector('.logo').cloneNode(true);
  const box = document.createElement('div');
  box.id = 'card';
  box.style.cssText = 'position:fixed;inset:0;z-index:99;padding-top:34px;color:#fff;--logo-a:#fff;--logo-b:#fff;display:flex;flex-direction:column;align-items:center;text-align:center;background:#081044';
  mark.style.cssText = '--h:88px';
  box.innerHTML = '<p style="margin:16px 0 0;font-size:33px;line-height:1.1;font-weight:650">The dream is yours. The work is ours.</p>';
  box.prepend(mark);
  document.body.append(box);
  return true;
});
await page.waitForTimeout(200);
const words = await page.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 176 } });
await browser.close();
if (!logo) throw new Error('Logo not found on the page');
// The plot sits right of centre in the render: shift it so its middle lands on x = 600.
const shift = Math.round(600 - 792 * 0.8);
const left = Math.max(0, -shift);
const scene = await sharp(house.data).extract({ left, top: 70, width: 960 - left, height: house.info.height - 70 }).toBuffer({ resolveWithObject: true });
await sharp({ create: { width: 1200, height: 630, channels: 3, background: night } })
  .composite([
    { input: scene.data, left: Math.max(0, shift), top: 630 - scene.info.height },
    { input: await sharp(words).resize(1200).toBuffer(), left: 0, top: 0 },
  ])
  .jpeg({ quality: 86 }).toFile('public/share.jpg');
