/**
 * SUPPORTO MARKDOWN STILE OBSIDIAN
 * Qui si decide quali plugin girano e in che ordine. Vengono collegati ad Astro
 * in astro.config.mjs. Ogni plugin ha il suo file in questa cartella.
 */
import rehypeCallouts from 'rehype-callouts';
import { remarkHorizontalCards } from './horizontal';
import { remarkObsidianComments } from './comments';
import { remarkObsidianEmbeds } from './embeds';
import { remarkObsidianWikilinks } from './wikilinks';
import { remarkCodeStylerInfo, codeStylerTransformer, rehypeCodeStylerFrame } from './code-styler';

/** Lavorano sul Markdown, prima della conversione in HTML. L'ordine conta. */
export const remarkPlugins = [
  remarkHorizontalCards, //  1. ```horizontal → card affiancate (prima di tutto: il loro contenuto passa poi dagli altri plugin)
  remarkObsidianComments, // 2. via i %% commenti %%
  remarkObsidianEmbeds, //   3. ![[immagini]] e ![[video]]
  remarkObsidianWikilinks, // 4. [[#link a sezioni]]
  remarkCodeStylerInfo, //   5. blocchi di codice senza linguaggio
];

/** Lavorano sull'HTML, dopo la colorazione del codice. */
export const rehypePlugins = [
  // > [!NOTE] Titolo   → riquadri colorati; > [!NOTE]- → pieghevoli
  [rehypeCallouts, { theme: 'obsidian' }],
  rehypeCodeStylerFrame,
];

/** Lavorano durante la colorazione del codice (Shiki). */
export const shikiTransformers = [codeStylerTransformer()];
