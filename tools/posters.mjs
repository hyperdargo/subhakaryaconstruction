// Renders the still images from the real 3D scene (needs a running preview server):
//   npx astro preview --port 4391   then   node tools/posters.mjs
import { chromium } from 'playwright-core';
import sharp from 'sharp';
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const shot = async (w, h) => {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.goto('http://127.0.0.1:4391/', { waitUntil: 'load' });
  await page.waitForSelector('.is-running');
  await page.addStyleTag({ content: '.copy,.staff,.pass,header,.dock{display:none!important}' });
  await page.waitForTimeout(700);
  const png = await page.screenshot();
  await page.close();
  return png;
};
const [wide, tall, tablet] = await Promise.all([shot(1920, 1080), shot(820, 1640), shot(1024, 1366)]);
const mark = (size, pad) => sharp('public/favicon.svg', { density: 300 }).resize(size - pad * 2).extend({ top: pad, bottom: pad, left: pad, right: pad, background: '#fff' }).flatten({ background: '#fff' }).png();
await Promise.all([
  sharp(wide).webp({ quality: 80 }).toFile('public/house.webp'),
  sharp(tall).webp({ quality: 78 }).toFile('public/house-mobile.webp'),
  sharp(tablet).webp({ quality: 78 }).toFile('public/house-tablet.webp'),
  mark(180, 14).toFile('public/apple-touch-icon.png'),
  mark(192, 14).toFile('public/icon-192.png'),
  mark(512, 40).toFile('public/icon-512.png'),
]);
await browser.close();
