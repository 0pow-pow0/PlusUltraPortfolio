/**
 * RICERCA DEI FILE DI UN PROGETTO
 * Obsidian trova un allegato solo dal nome (![[foto.png]]), ovunque si trovi.
 * Qui facciamo lo stesso, cercando nella cartella del progetto e nelle sue sottocartelle.
 */
import fs from 'node:fs';
import path from 'node:path';
import { withBase } from '../../../site.config.mjs';

/** Cartella che contiene tutti i progetti. */
export const PROJECTS_DIR = path.resolve('src/content/projects');

/** Cartella dei video dei progetti dentro il sito finale (dist/media/projects/...). */
export const MEDIA_PATH = '/media/projects/';

/** Indirizzo pubblico dei video, con la sottocartella del sito (es. /PlusUltraPortfolio/media/projects/). */
export const MEDIA_URL_PREFIX = withBase(MEDIA_PATH);

export const VIDEO_EXTENSIONS = /\.(mp4|webm|mov|m4v|ogv)$/i;
export const IMAGE_EXTENSIONS = /\.(png|jpe?g|gif|webp|avif|svg)$/i;

/** Elenca tutti i file di una cartella e delle sue sottocartelle (percorsi relativi, con "/"). */
function listFiles(dir: string, base = dir): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, base));
    else out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out;
}

/** Cartella del progetto a cui appartiene un file .md (es. .../projects/rumble-smash). */
export function projectDirOf(markdownPath: string) {
  const rel = path.relative(PROJECTS_DIR, markdownPath);
  const slug = rel.split(path.sep)[0];
  return path.join(PROJECTS_DIR, slug);
}

/**
 * Crea una funzione che, dato il nome scritto in ![[...]], restituisce il percorso
 * del file relativo alla cartella del progetto (oppure undefined se non esiste).
 */
export function createFileFinder(projectDir: string) {
  let files: string[] | undefined;
  return (name: string): string | undefined => {
    files ??= fs.existsSync(projectDir) ? listFiles(projectDir) : [];
    const wanted = name.trim().replace(/\\/g, '/').replace(/^\.?\//, '');
    const lower = wanted.toLowerCase();
    return (
      files.find((f) => f === wanted || f.endsWith(`/${wanted}`)) ??
      files.find((f) => f.toLowerCase() === lower || f.toLowerCase().endsWith(`/${lower}`))
    );
  };
}

/** Indirizzo pubblico di un video: /media/projects/<slug>/<percorso>, con i caratteri speciali codificati. */
export function mediaUrl(projectDir: string, relativeFile: string) {
  const fromProjects = path.relative(PROJECTS_DIR, path.join(projectDir, relativeFile));
  return MEDIA_URL_PREFIX + fromProjects.split(path.sep).map(encodeURIComponent).join('/');
}
