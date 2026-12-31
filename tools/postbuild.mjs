// Runs after `astro build`. Prepares dist/ for the admin page:
//  - dist/crm/app/site/pages/**   page templates with %%tokens%% where the admin can edit
//  - dist/crm/app/site/content.json   the starting values
//  - the public pages, with the template-only rows taken out
import { randomBytes } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { home } from '../src/data/home.ts';
import { jobs, site, team, tiles } from '../src/data/site.ts';

const DIST = 'dist', OUT = join(DIST, 'crm/app/site');
const digits = (s) => s.replace(/\D/g, '');
const TOKENS = [
  [digits(site.phoneIntl), '%%phone1_intl%%'], [site.phoneDisplay, '%%phone1%%'],
  [digits(site.phone2Intl), '%%phone2_intl%%'], [site.phone2Display, '%%phone2%%'],
  [site.email, '%%email%%'],
];
const files = readdirSync(DIST, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && (f.name.endsWith('.html') || f.name === 'llms.txt'))
  .map((f) => join(f.parentPath, f.name)).filter((f) => !relative(DIST, f).startsWith('crm'));

for (const file of files) {
  const built = readFileSync(file, 'utf8');
  const region = /<!--r:(\w+)-->([\s\S]*?)<!--p-->([\s\S]*?)<!--\/r-->/g;
  const template = TOKENS.reduce((h, [from, to]) => h.replaceAll(from, to), built.replace(region, '<!--r:$1-->$2<!--/r-->'));
  const target = join(OUT, 'pages', relative(DIST, file));
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, template);
  writeFileSync(file, built.replace(region, '<!--r:$1-->$3<!--/r-->'));
}

const content = {
  phone1: site.phone, phone2: digits(site.phone2Intl).slice(3), email: site.email,
  registrationNo: site.registrationNo, panNo: site.panNo, complaint: site.complaintContact,
  tiles: Object.fromEntries(tiles.map((t) => [t.key, t.count])),
  tileLabels: Object.fromEntries(tiles.map((t) => [t.key, t.label])),
  team, jobs,
  // Wording the admin page needs to write the job list in both languages.
  words: Object.fromEntries(['en', 'ne'].map((l) => [l, {
    status: home[l].register.status,
    months: Array.from({ length: 12 }, (_, m) => new Intl.DateTimeFormat(l === 'ne' ? 'ne-NP' : 'en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(2026, m, 1)).replace(/2026|२०२६/, '%Y')),
  }])),
};
writeFileSync(join(OUT, 'content.json'), JSON.stringify(content, null, 2));

// One-time code that proves whoever runs the installer also has the uploaded files.
const KEY = 'setup-code.txt';
if (!existsSync(KEY)) writeFileSync(KEY, randomBytes(6).toString('hex'));
// As PHP, so opening its address shows nothing even on a server that ignores .htaccess.
writeFileSync(join(DIST, 'crm/app/setup-code.php'), `<?php return '${readFileSync(KEY, 'utf8').trim()}';\n`);

mkdirSync(join(DIST, 'crm/assets/leaflet'), { recursive: true });
for (const f of ['leaflet.js', 'leaflet.css', 'images']) cpSync(join('node_modules/leaflet/dist', f), join(DIST, 'crm/assets/leaflet', f), { recursive: true });
for (const f of ['anek-latin.woff2', 'anek-devanagari.woff2']) cpSync(join('src/assets/fonts', f), join(DIST, 'crm/assets', f));

// People and search tools look for /sitemap.xml first; Astro only writes sitemap-index.xml and sitemap-0.xml.
cpSync(join(DIST, 'sitemap-0.xml'), join(DIST, 'sitemap.xml'));
