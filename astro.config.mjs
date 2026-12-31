import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://subhakaryaconstruction.com',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (page) => !/\/(thank-you|404)\//.test(page),
      i18n: { defaultLocale: 'en', locales: { en: 'en', ne: 'ne-NP' } },
    }),
  ],
  build: { inlineStylesheets: 'never' },
  vite: { build: { sourcemap: false, assetsInlineLimit: 0 } },
});
