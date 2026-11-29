/**
 * ALLEGATI DI OBSIDIAN:  ![[file]]  e  ![[file|300]]  /  ![[file|300x200]]  /  ![[file|testo alternativo]]
 *
 * - Immagini → diventano immagini Markdown normali, quindi Astro le ottimizza.
 * - Video    → diventano un player <video>, servito da /media/projects/...
 *              (vedi src/integrations/content-media.ts).
 * - File non trovati → un riquadro di avviso ben visibile, così te ne accorgi subito.
 */
import type { Root, PhrasingContent, Text } from 'mdast';
import type { VFile } from 'vfile';
import { visit, SKIP } from 'unist-util-visit';
import {
  createFileFinder,
  projectDirOf,
  mediaUrl,
  IMAGE_EXTENSIONS,
  VIDEO_EXTENSIONS,
} from './project-files';

const EMBED = /!\[\[([^\]|]+?)(?:\|([^\]]*))?\]\]/g;

/** "300" → {width:300}, "300x200" → {width:300,height:200}; altrimenti è testo alternativo. */
function parseOption(option: string | undefined) {
  if (!option) return {};
  const size = /^\s*(\d+)\s*(?:x\s*(\d+))?\s*$/.exec(option);
  if (size) return { width: Number(size[1]), height: size[2] ? Number(size[2]) : undefined };
  return { alt: option.trim() };
}

/** Nodo Markdown "personalizzato" che diventa direttamente un elemento HTML. */
function htmlNode(tagName: string, properties: Record<string, unknown>, children: PhrasingContent[] = []) {
  return {
    type: 'obsidianEmbed',
    data: { hName: tagName, hProperties: properties },
    children,
  } as unknown as PhrasingContent;
}

export function remarkObsidianEmbeds() {
  return (tree: Root, file: VFile) => {
    if (!file.path) return;
    const projectDir = projectDirOf(file.path);
    const find = createFileFinder(projectDir);

    visit(tree, 'text', (node: Text, index, parent) => {
      if (!parent || index === undefined || !node.value.includes('![[')) return;

      const parts: PhrasingContent[] = [];
      let last = 0;
      for (const match of node.value.matchAll(EMBED)) {
        const [whole, name, option] = match;
        const start = match.index ?? 0;
        if (start > last) parts.push({ type: 'text', value: node.value.slice(last, start) });
        last = start + whole.length;

        const found = find(name);
        const { width, height, alt } = parseOption(option);

        if (found && IMAGE_EXTENSIONS.test(found)) {
          // Percorso relativo al file .md, come in un'immagine Markdown normale
          const fromMarkdown = './' + found;
          parts.push({
            type: 'image',
            url: encodeURI(fromMarkdown),
            alt: alt ?? '',
            data: { hProperties: { ...(width && { width }), ...(height && { height }) } },
          });
        } else if (found && VIDEO_EXTENSIONS.test(found)) {
          parts.push(
            htmlNode('video', {
              src: mediaUrl(projectDir, found),
              className: ['md-video'],
              controls: true,
              muted: true,
              loop: true,
              playsInline: true,
              preload: 'metadata',
              dataAutoplay: '',
              ...(width && { style: `max-width:${width}px` }),
              ...(alt && { ariaLabel: alt }),
            }),
          );
        } else {
          const reason = found ? 'tipo di file non supportato' : 'file non trovato';
          console.warn(`[embeds] ${file.path}: ![[${name}]] → ${reason}`);
          parts.push(
            htmlNode('span', { className: ['md-missing'], title: reason }, [
              { type: 'text', value: `⚠ ${name}` },
            ]),
          );
        }
      }
      if (parts.length === 0) return;
      if (last < node.value.length) parts.push({ type: 'text', value: node.value.slice(last) });

      parent.children.splice(index, 1, ...(parts as typeof parent.children));
      return [SKIP, index + parts.length];
    });
  };
}
