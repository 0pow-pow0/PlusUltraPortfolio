/**
 * VIDEO DEI PROGETTI
 * Astro ottimizza le immagini scritte nel Markdown, ma non i video. Questa integrazione
 * permette di tenere i video nella cartella del progetto (come in Obsidian) e di
 * renderli disponibili all'indirizzo <BASE>/media/projects/<slug>/<percorso>.
 *
 * - npm run dev   → li legge direttamente da src/content/projects/
 * - npm run build → copia in dist/media/projects/ SOLO i video usati davvero dalle pagine
 */
import type { AstroIntegration } from 'astro';
import type { IncomingMessage, ServerResponse } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROJECTS_DIR, MEDIA_PATH, MEDIA_URL_PREFIX } from '../lib/markdown/project-files';

const CONTENT_TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.ogv': 'video/ogg',
};

/**
 * Dal percorso dell'URL (con o senza la sottocartella del sito) al file sul disco.
 * Restituisce null se non è un video dei progetti o se il percorso esce dalla cartella.
 */
function resolveMediaPath(urlPath: string) {
  const prefix = [MEDIA_URL_PREFIX, MEDIA_PATH].find((p) => urlPath.startsWith(p));
  if (!prefix) return null;
  const rel = decodeURIComponent(urlPath.slice(prefix.length));
  const abs = path.resolve(PROJECTS_DIR, rel);
  return abs.startsWith(PROJECTS_DIR + path.sep) ? abs : null;
}

/** Invia un file video, anche a pezzi (Range), così nel player si può andare avanti e indietro. */
function sendVideo(req: IncomingMessage, res: ServerResponse, file: string) {
  const { size } = fs.statSync(file);
  const type = CONTENT_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');

  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    res.writeHead(206, {
      'Content-Type': type,
      'Content-Length': end - start + 1,
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Accept-Ranges': 'bytes',
    });
    fs.createReadStream(file, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes' });
    fs.createReadStream(file).pipe(res);
  }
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
        server.middlewares.use((req, res, next) => {
          const file = req.url ? resolveMediaPath(req.url.split('?')[0]) : null;
          if (file && fs.existsSync(file)) return sendVideo(req, res, file);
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
          // dist/ viene pubblicata DENTRO la sottocartella del sito, quindi qui il prefisso non va
          const rel = path.relative(PROJECTS_DIR, source);
          const target = path.join(outDir, ...MEDIA_PATH.split('/').filter(Boolean), rel);
          fs.mkdirSync(path.dirname(target), { recursive: true });
          fs.copyFileSync(source, target);
        }
        logger.info(`${used.size} video copiati in dist${MEDIA_PATH}`);
      },
    },
  };
}
