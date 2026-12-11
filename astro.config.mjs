import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://browserqr.online',
  output: 'static',
  integrations: [preact(), tailwind(), sitemap()],
  build: { inlineStylesheets: 'always' },
  vite: {
    build: { cssCodeSplit: false },
  },
});
