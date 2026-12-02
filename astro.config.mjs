// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import contentMedia from './src/integrations/content-media';
import contentGames from './src/integrations/content-games';
import { remarkPlugins, rehypePlugins, shikiTransformers } from './src/lib/markdown';
import { SITE, BASE } from './site.config.mjs';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  // Indirizzo del sito online: si modifica in site.config.mjs
  site: SITE,
  base: BASE,

  integrations: [contentMedia(), contentGames()],

  markdown: {
    // Pipeline remark/rehype con i plugin per la sintassi di Obsidian e Code Styler
    // (vedi src/lib/markdown/index.ts)
    processor: unified({ remarkPlugins, rehypePlugins }),
    shikiConfig: {
      theme: 'github-dark',
      transformers: shikiTransformers,
    },
  },
});
