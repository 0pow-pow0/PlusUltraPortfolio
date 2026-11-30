// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import contentMedia from './src/integrations/content-media';
import { remarkPlugins, rehypePlugins, shikiTransformers } from './src/lib/markdown';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  // Quando il sito va online, metti qui il suo indirizzo definitivo
  // (serve per i link canonici e la sitemap).
  // site: 'https://your-domain.com',
  site: 'https://0pow-pow0.github.io',
  base: "/PlusUltraPortfolio",

  integrations: [contentMedia()],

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
