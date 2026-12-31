# Subhakarya Construction

[![Subhakarya Construction](public/share.jpg)](https://subhakaryaconstruction.com/)

**Live site: [subhakaryaconstruction.com](https://subhakaryaconstruction.com/)** · [नेपाली](https://subhakaryaconstruction.com/ne/)

Website and office system for Subhakarya Construction, a building, waterproofing and renovation company in New Baneshwor, Kathmandu, Nepal.

## What is inside

- **Public website**: a static Astro site. English at `/`, Nepali home page at `/ne/`.
- **3D house**: a Three.js house that is built stage by stage as you scroll. Still images take its place when 3D or motion is not available.
- **Service pages**: [ten services](https://subhakaryaconstruction.com/services/), from house construction to seepage inspection.
- **Enquiry form**: sends to the office system or opens WhatsApp.
- **Office system** at `/crm/`: customers, visits, trips, staff and website content.
- **Trip app** at `/crm/track/`: engineers record site trips from their phone.

## Built with

| Part | Technology |
| --- | --- |
| Website | Astro 7, TypeScript, CSS |
| 3D house | Three.js |
| Office system | PHP 8.1+, MySQL or MariaDB, Leaflet maps |
| Tests | Node test runner, Playwright, axe-core |

## Project layout

```
src/pages/        website pages
src/components/   page sections
src/data/         text, services and business details
src/scripts/      enquiry form and 3D house
public/crm/       office system (PHP)
tests/            unit, browser and office system tests
tools/            build and image scripts
```

## Run it

```
npm install
npm run dev        # http://localhost:4321
npm run build      # writes the finished site to dist/
npm test           # unit tests
npm run test:e2e   # builds, then checks every page in Microsoft Edge
npm run check      # type check
```

## Put it online (cPanel)

Needs PHP 8.1 or newer with `pdo_mysql`, and one MySQL or MariaDB database.

1. Run `npm run build`.
2. Zip everything **inside** `dist/` (including the hidden `.htaccess` files), upload the zip to `public_html` and extract it there. If `public_html/.htaccess` has blocks marked "cPanel-generated", copy them to the end of the new file first: they choose the PHP version.
3. The domain must point to the server and have an SSL certificate. DNS is on Cloudflare. Its proxy (orange cloud) is fine: `visitorIp()` in `crm/app/core.php` reads the real visitor address, but only from Cloudflare's own address ranges.
4. In cPanel open **Database Wizard**: make a database and a user with ALL PRIVILEGES.
5. Open `/crm/`. Enter the database details, the first admin and the setup code from `crm/app/setup-code.php`. This runs once and the code file is then removed.
6. Submit `https://subhakaryaconstruction.com/sitemap.xml` in Google Search Console.

**Uploading a new version later:** never delete `crm/app/config.php`, it holds the database login. After extracting, sign in and press **Website > Save and publish** once, because the upload brings back the starting contacts, team and numbers.

Using another domain? Change it in `astro.config.mjs`, `src/data/site.ts`, `public/robots.txt` and `public/llms.txt`.

## Office system (`/crm/`)

| Who | Can open |
| --- | --- |
| Admin | Everything: customers, visits, map, trips, website content, staff, settings, activity log, CSV download |
| Office | Customers, visits, live map, trips |
| Engineer | Own visits, reports and trips, and the trip app at `/crm/track/` |

Website enquiries arrive under Customers. Engineers open `/crm/track/` on their phone, choose "Add to Home screen", and press Start and Stop. A web app can only read GPS while it is open with the screen on. Positions recorded without internet are kept on the phone and sent later. Trips are deleted after the number of days in Settings.

Code is in `public/crm/` (PHP, no framework). `tools/postbuild.mjs` turns the built pages into the templates that **Save and publish** fills in.

### Test the office system

Serve a copy of `dist/` with PHP and use an empty database:

```
php -S 127.0.0.1:4399 -t <copy of dist> tests/crm/router.php
CRM_URL=http://127.0.0.1:4399 CRM_SITE=<copy of dist> CRM_DB_PORT=3306 CRM_DB_NAME=crm CRM_DB_USER=crm CRM_DB_PASS=... node --test tests/crm/crm.test.ts
```

## Change the content

| What | Where |
| --- | --- |
| Phone, email, PAN, registration number, complaint contact, tile numbers, team, recent sites | `/crm/` > Website (starting values: `src/data/site.ts`) |
| Home page text, English and Nepali | `src/data/home.ts` |
| Service pages | `src/data/services.ts` |
| Photos | `src/assets/work/` |
| Colours, type and spacing | `src/styles/base.css` |

Registration number, PAN and complaint contact are blank. They appear in the footer once filled in. Tile numbers stay hidden until real totals are entered.

## The 3D house

`src/scripts/house/` draws it in code, with no model files. `timeline.ts` decides what happens at each scroll position. If you change the house, run `npx astro preview --port 4391` and then `node tools/posters.mjs` and `node tools/share.mjs` to refresh the still images and the link-preview picture (`public/share.jpg`), and build again.
