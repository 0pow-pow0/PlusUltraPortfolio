/**
 * LINK INTERNI DI OBSIDIAN
 *
 *   [[#Sezione]] / [[#Sezione|testo]]       → sezione di QUESTA pagina
 *   [[Rumble Smash]] / [[rumble-smash|testo]] → pagina di un ALTRO progetto
 *   [[Rumble Smash#La palla]]               → sezione della pagina di un altro progetto
 *   [[Nota qualunque]]                      → testo semplice (la nota non esiste sul sito)
 *
 * Un progetto viene riconosciuto dal nome della sua cartella o dal suo titolo
 * (maiuscole, spazi e trattini non contano: "Rumble Smash" = "rumble-smash" = "RumbleSmash").
 * Il link porta alla pagina nella stessa lingua del testo che stai scrivendo.
 * I progetti in "draft" non hanno pagina, quindi il link diventa testo semplice.
 *
 * Come troviamo la sezione giusta: leggiamo i titoli della pagina di arrivo e calcoliamo
 * il loro id con la stessa regola di Astro. Poi confrontiamo il testo del link con i
 * titoli ignorando i caratteri che Obsidian toglie dai link (es. "|", ":", "#", "^").
 */
import path from 'node:path';
import type { Root, PhrasingContent, Text } from 'mdast';
import type { VFile } from 'vfile';
import { visit, SKIP } from 'unist-util-visit';
import { toString } from 'mdast-util-to-string';
import GithubSlugger, { slug } from 'github-slugger';
import { projectUrl, type Lang } from '../../i18n';
import { BASE, withBase } from '../../../site.config.mjs';
import { projectDirOf } from './project-files';
import { listProjects, findProject, readProjectTree } from './project-index';

const WIKILINK = /(?<!!)\[\[([^\]|#]*)(?:#([^\]|]*))?(?:\|([^\]]*))?\]\]/g;

/** Rende confrontabili il testo di un titolo e quello di un link Obsidian. */
function normalize(text: string) {
  return text
    .replace(/[|#^:\\[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Mappa "testo normalizzato del titolo" → id che Astro darà a quel titolo. */
function collectHeadingIds(tree: Root) {
  const slugger = new GithubSlugger(); // come Astro: titoli uguali ricevono -1, -2…
  const ids = new Map<string, string>();
  visit(tree, 'heading', (heading) => {
    const text = toString(heading);
    const id = slugger.slug(text);
    const key = normalize(text);
    if (!ids.has(key)) ids.set(key, id);
  });
  return ids;
}

/** Lingua del file che stiamo elaborando: en.md / play-en.md → en, it.md / play-it.md → it. */
function langOf(file: VFile): Lang {
  const name = file.path ? path.basename(file.path, '.md') : 'en';
  return /(^|-)it$/.test(name) ? 'it' : 'en';
}

export function remarkObsidianWikilinks() {
  return (tree: Root, file: VFile) => {
    const headingIds = collectHeadingIds(tree);
    const lang = langOf(file);
    const currentSlug = file.path ? path.basename(projectDirOf(file.path)) : '';
    // L'elenco dei progetti viene letto solo se nella pagina c'è un link ad altre note
    let projects: ReturnType<typeof listProjects> | undefined;
    const otherPageIds = new Map<string, Map<string, string>>();

    // Link Markdown normali che iniziano con "/" (es. [Rumble Smash](/projects/rumble-smash/)):
    // aggiunge la sottocartella del sito, altrimenti online porterebbero a una pagina inesistente
    const base = BASE.replace(/\/+$/, '');
    visit(tree, 'link', (link) => {
      if (link.url.startsWith('/') && !link.url.startsWith('//') && !(base && link.url.startsWith(`${base}/`))) {
        link.url = withBase(link.url);
      }
    });

    visit(tree, 'text', (node: Text, index, parent) => {
      if (!parent || index === undefined || !node.value.includes('[[')) return;

      const parts: PhrasingContent[] = [];
      let last = 0;
      for (const match of node.value.matchAll(WIKILINK)) {
        const [whole, rawTarget, heading, alias] = match;
        const target = rawTarget.trim();
        const start = match.index ?? 0;
        if (start > last) parts.push({ type: 'text', value: node.value.slice(last, start) });
        last = start + whole.length;

        // C'è il nome di una nota: è un altro progetto?
        projects ??= target ? listProjects() : undefined;
        const project = target ? findProject(target, projects) : undefined;
        const isOtherProject = project && project.slug !== currentSlug;

        if (isOtherProject && project.status !== 'draft') {
          let url = projectUrl(lang, project.slug);
          if (heading) {
            if (!otherPageIds.has(project.slug)) {
              const other = readProjectTree(project.slug, lang);
              otherPageIds.set(project.slug, other ? collectHeadingIds(other) : new Map());
            }
            url += `#${otherPageIds.get(project.slug)!.get(normalize(heading)) ?? slug(heading.trim())}`;
          }
          const label = (alias ?? (heading ? heading : project.titles[lang] ?? project.titles.en ?? target)).trim();
          parts.push({ type: 'link', url, children: [{ type: 'text', value: label }] });
          continue;
        }

        const label = (alias ?? heading ?? target).trim();
        if (heading) {
          // Sezione di questa pagina (anche se davanti c'è il nome della nota stessa)
          const id = headingIds.get(normalize(heading)) ?? slug(heading.trim());
          parts.push({ type: 'link', url: `#${id}`, children: [{ type: 'text', value: label }] });
        } else {
          parts.push({ type: 'text', value: label });
        }
      }
      if (parts.length === 0) return;
      if (last < node.value.length) parts.push({ type: 'text', value: node.value.slice(last) });

      parent.children.splice(index, 1, ...(parts as typeof parent.children));
      return [SKIP, index + parts.length];
    });
  };
}
