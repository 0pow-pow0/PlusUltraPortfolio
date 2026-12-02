/**
 * BUILD WEB DEI GIOCHI DENTRO LA CARTELLA DEL PROGETTO
 * Se in meta.yaml c'è  play: { src: ./WebBuild }  la build resta nella cartella del progetto
 * (src/content/projects/<slug>/WebBuild) e viene pubblicata all'indirizzo <BASE>/games/<slug>/.
 *
 * - npm run dev   → i file vengono letti direttamente dalla cartella del progetto
 * - npm run build → la cartella viene copiata in dist/games/<slug>/
 */
import type { AstroIntegration } from 'astro';
import type { IncomingMessage, ServerResponse } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { PROJECTS_DIR } from '../lib/markdown/project-files';
import { GAMES_PATH, parsePlaySrc } from '../lib/games';
import { withBase } from '../../site.config.mjs';

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.mjs': 'application/javascript',
  '.wasm': 'application/wasm',
  '.json': 'application/json',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

/** Cartella della build di un progetto (o null se il progetto non ha una build nella sua cartella). */
function gameDirOf(slug: string): string | null {
  const metaFile = path.join(PROJECTS_DIR, slug, 'meta.yaml');
  if (!fs.existsSync(metaFile)) return null;
  let src: unknown;
  try {
    src = (parse(fs.readFileSync(metaFile, 'utf8')) as { play?: { src?: unknown } })?.play?.src;
  } catch {
    return null;
  }
  if (typeof src !== 'string') return null;
  const source = parsePlaySrc(src);
  if (source.kind !== 'project') return null;
  const dir = path.resolve(PROJECTS_DIR, slug, source.dir);
  return fs.existsSync(dir) ? dir : null;
}

/** Da /games/<slug>/Build/x.wasm (con o senza la sottocartella del sito) al file sul disco. */
function resolveGameFile(urlPath: string): string | null {
  const prefix = [withBase(GAMES_PATH), GAMES_PATH].find((p) => urlPath.startsWith(p));
  if (!prefix) return null;
  const [slug, ...rest] = decodeURIComponent(urlPath.slice(prefix.length)).split('/');
  const dir = slug ? gameDirOf(slug) : null;
  if (!dir) return null;
  const file = path.resolve(dir, rest.join('/') || 'index.html');
  if (!file.startsWith(dir)) return null; // niente percorsi che escono dalla cartella
  return fs.existsSync(file) && fs.statSync(file).isFile() ? file : null;
}

/** Invia un file della build, anche a pezzi (Range), con il tipo giusto (es. .wasm). */
function sendFile(req: IncomingMessage, res: ServerResponse, file: string) {
  const { size } = fs.statSync(file);
  const type = CONTENT_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    res.writeHead(206, { 'Content-Type': type, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Accept-Ranges': 'bytes' });
    fs.createReadStream(file, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes' });
    fs.createReadStream(file).pipe(res);
  }
}

export default function contentGames(): AstroIntegration {
  return {
    name: 'content-games',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use((req, res, next) => {
          const file = req.url ? resolveGameFile(req.url.split('?')[0]) : null;
          if (file) return sendFile(req, res, file);
          next();
        });
      },

      'astro:build:done': ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        let copied = 0;
        for (const slug of fs.readdirSync(PROJECTS_DIR)) {
          const gameDir = gameDirOf(slug);
          if (!gameDir) continue;
          const target = path.join(outDir, ...GAMES_PATH.split('/').filter(Boolean), slug);
          fs.cpSync(gameDir, target, { recursive: true });
          copied++;
        }
        if (copied) logger.info(`${copied} build web copiate in dist${GAMES_PATH}`);
      },
    },
  };
}
