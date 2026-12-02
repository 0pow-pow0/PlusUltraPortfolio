/**
 * LINGUE E INDIRIZZI
 * - L'inglese è la lingua predefinita e non ha prefisso:  /  e  /projects/<slug>/
 * - L'italiano ha il prefisso /it:                         /it/  e  /it/progetti/<slug>/
 *
 * Per aggiungere una lingua: crea il suo file JSON qui accanto, aggiungila
 * a `languages`, `dictionaries` e `projectsSegment`, poi crea le sue pagine in src/pages/.
 */
import en from './en.json';
import it from './it.json';
import { withBase } from '../../site.config.mjs';

export const languages = {
  en: 'English',
  it: 'Italiano',
} as const;

export type Lang = keyof typeof languages;

export const defaultLang: Lang = 'en';

/** Formato data/ora per ogni lingua (usato dall'orologio). */
export const locales: Record<Lang, string> = {
  en: 'en-GB',
  it: 'it-IT',
};

/** Il dizionario italiano deve avere esattamente le stesse chiavi di quello inglese. */
const dictionaries: Record<Lang, typeof en> = { en, it };

/** Testi dell'interfaccia per una lingua. Uso: const t = useTranslations(lang); t.nav.home */
export function useTranslations(lang: Lang) {
  return dictionaries[lang];
}

/** Nome della cartella "progetti" nell'URL, per lingua. */
const projectsSegment: Record<Lang, string> = {
  en: 'projects',
  it: 'progetti',
};

function prefix(lang: Lang) {
  return lang === defaultLang ? '' : `/${lang}`;
}

/**
 * Tutti gli indirizzi passano da withBase, che aggiunge la sottocartella del sito
 * (es. /PlusUltraPortfolio su GitHub Pages, vedi site.config.mjs).
 */

/** Indirizzo della home in una lingua. */
export function homeUrl(lang: Lang) {
  return withBase(`${prefix(lang)}/`);
}

/** Indirizzo della pagina di un progetto in una lingua. */
export function projectUrl(lang: Lang, slug: string) {
  return withBase(`${prefix(lang)}/${projectsSegment[lang]}/${slug}/`);
}

/** Nome della pagina "gioca" nell'URL, per lingua. */
const playSegment: Record<Lang, string> = {
  en: 'play',
  it: 'gioca',
};

/** Indirizzo della pagina dove si gioca alla build web di un progetto. */
export function playUrl(lang: Lang, slug: string) {
  return `${projectUrl(lang, slug)}${playSegment[lang]}/`;
}

/** L'altra lingua rispetto a quella data (con due lingue serve al pulsante EN/IT). */
export function otherLang(lang: Lang): Lang {
  return lang === 'en' ? 'it' : 'en';
}
