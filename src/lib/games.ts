/**
 * BUILD WEB DEI GIOCHI (campo `play` in meta.yaml)
 *
 * `play.src` può essere:
 *   ./WebBuild            → cartella DENTRO il progetto (src/content/projects/<slug>/WebBuild)
 *   games/puyotetris      → cartella dentro public/
 *   https://…             → gioco ospitato altrove (es. l'embed di itch.io)
 *
 * Le build nella cartella del progetto vengono pubblicate all'indirizzo
 * <BASE>/games/<slug>/ (vedi src/integrations/content-games.ts).
 * Questo file non usa nulla di Astro, così lo possono usare sia le pagine sia l'integrazione.
 */
import path from 'node:path';
import { withBase } from '../../site.config.mjs';

/** Cartella dei giochi nel sito finale (dist/games/<slug>/). */
export const GAMES_PATH = '/games/';

export type PlaySource =
  | { kind: 'project'; dir: string; page: string } // cartella del progetto, percorso relativo
  | { kind: 'public'; path: string } // cartella in public/
  | { kind: 'url'; url: string }; // indirizzo esterno

/** Capisce che tipo di sorgente è scritta in play.src. */
export function parsePlaySrc(src: string): PlaySource {
  if (/^https?:\/\//.test(src)) return { kind: 'url', url: src };
  if (src.startsWith('./') || src.startsWith('../')) {
    const clean = src.replace(/\/+$/, '');
    return clean.endsWith('.html')
      ? { kind: 'project', dir: path.posix.dirname(clean), page: path.posix.basename(clean) }
      : { kind: 'project', dir: clean, page: 'index.html' };
  }
  const clean = src.replace(/^\/+|\/+$/g, '').replace(/^public\//, '');
  return { kind: 'public', path: clean.endsWith('.html') ? clean : `${clean}/index.html` };
}

/** Indirizzo da mettere nell'iframe della pagina "gioca". */
export function gameUrl(src: string, slug: string) {
  const source = parsePlaySrc(src);
  if (source.kind === 'url') return source.url;
  if (source.kind === 'public') return withBase(`/${source.path}`);
  return withBase(`${GAMES_PATH}${slug}/${source.page}`);
}
