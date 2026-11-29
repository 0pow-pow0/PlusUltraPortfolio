/**
 * VIDEO DEI PROGETTI
 * Astro ottimizza le immagini scritte nel Markdown, ma non i video. Questa integrazione
 * permette di tenere i video nella cartella del progetto (come in Obsidian) e di
 * renderli disponibili all'indirizzo /media/projects/<slug>/<percorso>.
 *
 * - npm run dev   → li legge direttamente da src/content/projects/
 * - npm run build → copia in dist/ SOLO i video usati davvero dalle pagine
 */
import type { AstroIntegration } from 'astro';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROJECTS_DIR, MEDIA_URL_PREFIX } from '../lib/markdown/project-files';

/** Da /media/projects/a/b%20c.mp4 al percorso del file sul disco (o null se esce dalla cartella). */
function resolveMediaPath(urlPath: string) {
  const rel = decodeURIComponent(urlPath.slice(MEDIA_URL_PREFIX.length));
  const abs = path.resolve(PROJECTS_DIR, rel);
  return abs.startsWith(PROJECTS_DIR + path.sep) ? abs : null;
}

function listHtmlFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listHtmlFiles(full);
    return entry.name.endsWith('.html') ? [full] : [];
  });
}

export default function contentMedia(): AstroIntegration {
  return {
    name: 'content-media',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use((req, _res, next) => {
          if (req.url?.startsWith(MEDIA_URL_PREFIX)) {
            const abs = resolveMediaPath(req.url.split('?')[0]);
            if (abs && fs.existsSync(abs)) {
              // Lascia che sia Vite a servire il file (gestisce anche l'avanzamento nel video)
              req.url = encodeURI('/@fs/' + abs.split(path.sep).join('/'));
            }
          }
          next();
        });
      },

      'astro:build:done': ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const used = new Set<string>();
        // Fino alla fine dell'attributo HTML (le parentesi fanno parte dei nomi, es. "clip (2).mp4")
        const pattern = new RegExp(`${MEDIA_URL_PREFIX}[^"'\\s<>]+`, 'g');

        for (const htmlFile of listHtmlFiles(outDir)) {
          const html = fs.readFileSync(htmlFile, 'utf8');
          for (const match of html.matchAll(pattern)) used.add(match[0].replace(/&amp;/g, '&'));
        }

        for (const url of used) {
          const source = resolveMediaPath(url);
          if (!source || !fs.existsSync(source)) {
            logger.warn(`Video non trovato: ${url}`);
            continue;
          }
          const target = path.join(outDir, ...decodeURIComponent(url).split('/').filter(Boolean));
          fs.mkdirSync(path.dirname(target), { recursive: true });
          fs.copyFileSync(source, target);
        }
        logger.info(`${used.size} video copiati in ${MEDIA_URL_PREFIX}`);
      },
    },
  };
}
