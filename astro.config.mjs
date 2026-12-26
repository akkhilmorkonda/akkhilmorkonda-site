import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
export default defineConfig({
  site: 'https://akkhilmorkonda.com',
  integrations: [sitemap({ filter: p => !p.includes('/projects/amp-head') && !p.includes('/lab/') })],   // hidden project and /lab prototypes: pages kept, not listed or indexed
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },   // pages load on hover or touch, so clicks open at once
  build: { inlineStylesheets: 'auto', assets: 'assets' },
});
