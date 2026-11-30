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
import { execSync } from 'node:child_process';
import { parse } from 'yaml';

const PROJECTS_DIR = path.resolve('src/content/projects');

/**
 * Nomi dei file come li conosce Git (cioè come arriveranno su GitHub).
 * Su Windows, rinominare un file cambiando solo le maiuscole NON viene registrato da Git:
 * sul disco vedi "foto.png", ma su GitHub resta "Foto.PNG".
 * Se Git non è disponibile (o non è un repository) questo controllo viene saltato.
 */
let gitFiles = null;
try {
  gitFiles = new Set(
    execSync('git ls-files -z src/content/projects', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .split('\0')
      .filter(Boolean),
  );
} catch {
  gitFiles = null;
}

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

  // Il file esiste sul disco: controlla che anche Git lo conosca con lo stesso nome
  if (gitFiles) {
    const repoPath = path.relative(process.cwd(), current).split(path.sep).join('/');
    if (!gitFiles.has(repoPath)) {
      const inGit = [...gitFiles].find((f) => f.toLowerCase() === repoPath.toLowerCase());
      if (inGit) {
        return (
          `su GitHub il file si chiama "${inGit.split('/').pop()}" (rinominato solo sul disco).\n` +
          `    Registra la rinomina in Git con due passaggi:\n` +
          `      git mv "${inGit}" "${repoPath}.tmp"\n` +
          `      git mv "${repoPath}.tmp" "${repoPath}"`
        );
      }
      return `il file non è ancora nel repository: aggiungilo con  git add "${repoPath}"`;
    }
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
