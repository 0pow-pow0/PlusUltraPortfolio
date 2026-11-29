/**
 * COMMENTI DI OBSIDIAN:  %% testo nascosto %%
 *
 * Tutto ciò che sta tra due %% (anche su più righe o paragrafi) viene tolto dalla pagina.
 * Utile per note di lavoro e TODO: li vedi in Obsidian, non sul sito.
 * Dentro i blocchi di codice i %% vengono lasciati stare.
 */
import type { Root, Parent, Text } from 'mdast';
import type { Node } from 'unist';
import { visit } from 'unist-util-visit';

const MARKER = '%%';

export function remarkObsidianComments() {
  return (tree: Root) => {
    let inComment = false;
    const toRemove = new Set<Node>();

    // 1. Percorre il documento in ordine, accendendo/spegnendo "inComment" a ogni %%
    visit(tree, (node) => {
      if (node.type === 'code' || node.type === 'inlineCode') {
        if (inComment) toRemove.add(node);
        return 'skip';
      }
      if (node.type === 'text') {
        const textNode = node as Text;
        const pieces = textNode.value.split(MARKER);
        let kept = '';
        pieces.forEach((piece, i) => {
          if (i > 0) inComment = !inComment;
          if (!inComment) kept += piece;
        });
        if (pieces.length > 1 || inComment) {
          textNode.value = kept;
          if (kept === '') toRemove.add(node);
        }
        return;
      }
      // Immagini, html e altri elementi "foglia" dentro un commento
      if (inComment && !('children' in node)) toRemove.add(node);
    });

    if (toRemove.size === 0) return;

    // 2. Rimuove i nodi segnati e i contenitori che sono rimasti vuoti PER COLPA del commento
    //    (paragrafi, voci di elenco…). Celle di tabella e simili non vengono mai rimosse.
    const PRUNABLE = new Set(['paragraph', 'listItem', 'list', 'blockquote', 'emphasis', 'strong', 'delete', 'link', 'heading']);
    const prune = (parent: Parent): boolean => {
      let changed = false;
      parent.children = parent.children.filter((child) => {
        if (toRemove.has(child)) {
          changed = true;
          return false;
        }
        if ('children' in child) {
          const container = child as Parent;
          const childChanged = prune(container);
          if (childChanged && container.children.length === 0 && PRUNABLE.has(container.type)) {
            changed = true;
            return false;
          }
        }
        return true;
      }) as Parent['children'];
      return changed;
    };
    prune(tree);
  };
}
