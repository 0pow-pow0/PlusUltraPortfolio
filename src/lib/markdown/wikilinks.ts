/**
 * LINK INTERNI DI OBSIDIAN:  [[#Sezione]]  /  [[#Sezione|testo]]  /  [[Nota#Sezione|testo]]
 *
 * - Un link con "#Sezione" diventa un link alla sezione di QUESTA pagina.
 * - Un link a un'altra nota (senza #) non esiste sul sito: diventa testo semplice.
 *
 * Come troviamo la sezione giusta: leggiamo tutti i titoli della pagina e calcoliamo
 * il loro id con la stessa regola di Astro. Poi confrontiamo il testo del link con i
 * titoli ignorando i caratteri che Obsidian toglie dai link (es. "|", ":", "#", "^").
 */
import type { Root, PhrasingContent, Text } from 'mdast';
import { visit, SKIP } from 'unist-util-visit';
import { toString } from 'mdast-util-to-string';
import GithubSlugger, { slug } from 'github-slugger';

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

export function remarkObsidianWikilinks() {
  return (tree: Root) => {
    const headingIds = collectHeadingIds(tree);

    visit(tree, 'text', (node: Text, index, parent) => {
      if (!parent || index === undefined || !node.value.includes('[[')) return;

      const parts: PhrasingContent[] = [];
      let last = 0;
      for (const match of node.value.matchAll(WIKILINK)) {
        const [whole, target, heading, alias] = match;
        const start = match.index ?? 0;
        if (start > last) parts.push({ type: 'text', value: node.value.slice(last, start) });
        last = start + whole.length;

        const label = (alias ?? heading ?? target).trim();
        if (heading) {
          const id = headingIds.get(normalize(heading)) ?? slug(heading.trim());
          parts.push({
            type: 'link',
            url: `#${id}`,
            children: [{ type: 'text', value: label }],
          });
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
