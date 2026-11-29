/**
 * CARD AFFIANCATE:  blocchi ```horizontal
 *
 *   ```horizontal
 *   #### Prima card
 *   ![[foto-1.webp]]
 *   ---
 *   #### Seconda card
 *   ![[foto-2.webp]]
 *   ```
 *
 * Ogni parte separata da una riga "---" diventa una card; tutte le card del blocco
 * stanno sulla stessa riga (su schermi stretti vanno una sotto l'altra).
 * Il contenuto di ogni card è Markdown normale: titoli, elenchi, immagini ![[...]], link…
 *
 * Questo plugin deve girare PRIMA degli altri: così immagini, link e commenti
 * dentro le card vengono elaborati come nel resto della pagina.
 */
import type { Root, RootContent } from 'mdast';
import { visit, SKIP } from 'unist-util-visit';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { gfm } from 'micromark-extension-gfm';

/** Una riga fatta solo di trattini (almeno 3) separa due card. */
const SEPARATOR = /^\s*-{3,}\s*$/;

/** Divide il testo del blocco nelle singole card, scartando quelle vuote. */
function splitCards(source: string): string[] {
  const cards: string[][] = [[]];
  for (const line of source.split(/\r?\n/)) {
    if (SEPARATOR.test(line)) cards.push([]);
    else cards[cards.length - 1].push(line);
  }
  return cards.map((lines) => lines.join('\n').trim()).filter(Boolean);
}

/** Nodo Markdown "personalizzato" che diventa direttamente un <div class="…">. */
function container(className: string, children: RootContent[], style?: string) {
  return {
    type: 'mdContainer',
    data: { hName: 'div', hProperties: { className: [className], ...(style && { style }) } },
    children,
  } as unknown as RootContent;
}

export function remarkHorizontalCards() {
  return (tree: Root) => {
    visit(tree, 'code', (node, index, parent) => {
      if (node.lang?.toLowerCase() !== 'horizontal' || !parent || index === undefined) return;

      const cards = splitCards(node.value).map((markdown) => {
        // Il testo dentro il blocco viene letto come Markdown vero e proprio
        // (le separazioni "---" sono già state tolte, quindi non diventano titoli)
        const parsed = fromMarkdown(markdown, {
          extensions: [gfm()],
          mdastExtensions: [gfmFromMarkdown()],
        });
        return container('md-card', parsed.children);
      });
      if (cards.length === 0) {
        parent.children.splice(index, 1);
        return [SKIP, index];
      }

      parent.children[index] = container('md-cards', cards, `--cards:${cards.length}`) as typeof node;
      return [SKIP, index + 1];
    });
  };
}
