import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';

const site = 'https://browserqr.online';

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    preact(),
    tailwind(),
    sitemap({
      filter: (page) => !page.endsWith('/404.html') && !page.endsWith('/privacy') && !page.endsWith('/privacy/') && !page.endsWith('/terms-of-service') && !page.endsWith('/terms-of-service/'),
    }),
  ],
  build: { inlineStylesheets: 'always' },
  vite: {
    build: { cssCodeSplit: false },
  },
});
