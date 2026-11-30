/**
 * INDICE DEI PROGETTI per i link tra un progetto e l'altro.
 * Serve al plugin dei link ([[Rumble Smash]]) per capire a quale progetto
 * corrisponde il nome scritto in Obsidian e quali titoli ha la sua pagina.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { gfm } from 'micromark-extension-gfm';
import type { Root } from 'mdast';
import { PROJECTS_DIR } from './project-files';

export type IndexedProject = {
  slug: string;
  status: string;
  /** Titoli per lingua, presi dalla parte tra --- di en.md / it.md */
  titles: Record<string, string>;
};

/**
 * Chiave per confrontare nomi scritti in modi diversi:
 * "Rumble Smash", "rumble-smash", "RumbleSmash" → "rumblesmash"
 */
export function nameKey(text: string) {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

/** Legge il frontmatter (la parte tra --- in cima) di un file .md. */
function readFrontmatter(file: string): Record<string, unknown> {
  const text = fs.readFileSync(file, 'utf8');
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!match) return {};
  try {
    return (parse(match[1]) as Record<string, unknown>) ?? {};
  } catch {
    return {};
  }
}

/** Tutti i progetti al primo livello di src/content/projects (quelli che il sito pubblica). */
export function listProjects(): IndexedProject[] {
  const out: IndexedProject[] = [];
  for (const slug of fs.readdirSync(PROJECTS_DIR)) {
    const dir = path.join(PROJECTS_DIR, slug);
    const metaFile = path.join(dir, 'meta.yaml');
    if (!fs.existsSync(metaFile)) continue;

    let status = 'published';
    try {
      status = (parse(fs.readFileSync(metaFile, 'utf8')) as { status?: string })?.status ?? 'published';
    } catch {
      /* meta.yaml non valido: ci penserà lo schema a segnalarlo */
    }

    const titles: Record<string, string> = {};
    for (const lang of ['en', 'it']) {
      const md = path.join(dir, `${lang}.md`);
      if (!fs.existsSync(md)) continue;
      const title = readFrontmatter(md).title;
      if (typeof title === 'string') titles[lang] = title;
    }
    out.push({ slug, status, titles });
  }
  return out;
}

/**
 * Trova il progetto che corrisponde a un nome scritto in [[...]]:
 *   - nome della cartella o titolo:  [[rumble-smash]], [[Rumble Smash]]
 *   - percorso scritto da Obsidian:  [[projects/rumble-smash/en]]  (quando più note si chiamano "en",
 *     Obsidian scrive il percorso per distinguerle; qui si riconosce la cartella del progetto)
 */
export function findProject(name: string, projects = listProjects()) {
  const bySlugOrTitle = (text: string) => {
    const key = nameKey(text);
    if (!key) return undefined;
    return projects.find((p) => nameKey(p.slug) === key || Object.values(p.titles).some((t) => nameKey(t) === key));
  };
  if (!name.includes('/')) return bySlugOrTitle(name);

  // Percorso: cerca il primo pezzo che è il nome di una cartella di progetto
  const parts = name.replace(/\.md$/i, '').split('/').filter(Boolean);
  for (const part of parts) {
    const found = projects.find((p) => p.slug === part);
    if (found) return found;
  }
  return bySlugOrTitle(parts[parts.length - 1] ?? '');
}

/** Albero Markdown del testo di un progetto in una lingua (o in inglese se manca). */
export function readProjectTree(slug: string, lang: string): Root | undefined {
  for (const l of [lang, 'en']) {
    const file = path.join(PROJECTS_DIR, slug, `${l}.md`);
    if (!fs.existsSync(file)) continue;
    const body = fs.readFileSync(file, 'utf8').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
    return fromMarkdown(body, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  }
  return undefined;
}
