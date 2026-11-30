/**
 * CONTROLLO DEI PERCORSI DELLE IMMAGINI (gira da solo prima di ogni `npm run build`)
 *
 * Windows non distingue maiuscole e minuscole nei nomi dei file ("foto.png" = "Foto.PNG"),
 * Linux sì. GitHub Pages compila il sito su Linux: un percorso scritto con le maiuscole
 * sbagliate funziona sul tuo PC ma fa fallire la build online.
 *
 * Questo script controlla che le immagini di `images` in ogni meta.yaml esistano
 * con il nome ESATTO, così l'errore lo vedi subito anche su Windows.
 * Uso manuale:  npm run check:images
 */
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

const PROJECTS_DIR = path.resolve('src/content/projects');

/** Controlla ogni pezzo del percorso con il nome esatto letto dalla cartella. */
function checkExact(baseDir, relativePath) {
  let current = baseDir;
  for (const part of relativePath.split(/[\\/]/).filter((p) => p && p !== '.')) {
    if (part === '..') {
      current = path.dirname(current);
      continue;
    }
    const entries = fs.existsSync(current) ? fs.readdirSync(current) : [];
    if (entries.includes(part)) {
      current = path.join(current, part);
      continue;
    }
    const sameIgnoringCase = entries.find((e) => e.toLowerCase() === part.toLowerCase());
    return sameIgnoringCase
      ? `maiuscole/minuscole diverse: "${part}" → sul disco si chiama "${sameIgnoringCase}"`
      : `"${part}" non esiste in ${path.relative(process.cwd(), current) || '.'}`;
  }
  return null;
}

const problems = [];
for (const slug of fs.readdirSync(PROJECTS_DIR)) {
  const metaPath = path.join(PROJECTS_DIR, slug, 'meta.yaml');
  if (!fs.existsSync(metaPath)) continue;

  const meta = parse(fs.readFileSync(metaPath, 'utf8')) ?? {};
  for (const [key, value] of Object.entries(meta.images ?? {})) {
    if (typeof value !== 'string') continue;
    const problem = checkExact(path.dirname(metaPath), value);
    if (problem) problems.push(`  ${slug}/meta.yaml → images.${key}: ${value}\n    ${problem}`);
  }
}

if (problems.length > 0) {
  console.error('\n✗ Percorsi delle immagini da correggere (fallirebbero su GitHub/Linux):\n');
  console.error(problems.join('\n\n'));
  console.error('\nScrivi il nome del file esattamente come appare nella cartella, maiuscole comprese.\n');
  process.exit(1);
}
console.log('✓ Percorsi delle immagini in meta.yaml corretti');
