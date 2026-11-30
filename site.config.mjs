/**
 * INDIRIZZO DEL SITO ONLINE
 * Usato da astro.config.mjs e da tutto il codice che costruisce link e percorsi.
 *
 * SITE → dominio dove è pubblicato il sito
 * BASE → sottocartella dentro quel dominio. Su GitHub Pages è il nome del repository:
 *        https://0pow-pow0.github.io/PlusUltraPortfolio/
 *        Se un giorno il sito avrà un dominio tutto suo, metti BASE = ''.
 */
export const SITE = 'https://0pow-pow0.github.io';
export const BASE = '/PlusUltraPortfolio';

/**
 * Aggiunge BASE davanti a un percorso interno del sito.
 *   withBase('/projects/axioverse/') → '/PlusUltraPortfolio/projects/axioverse/'
 */
export function withBase(path) {
  const base = BASE.replace(/\/+$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}
