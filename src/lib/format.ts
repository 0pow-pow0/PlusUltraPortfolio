/**
 * TESTI CALCOLATI DAI DATI DI meta.yaml
 * Usati sia dalle card della homepage sia dalla pagina del progetto,
 * così durata e team sono scritti allo stesso modo ovunque.
 */
import { useTranslations, locales, type Lang } from '../i18n';
import type { Project } from './projects';

type Duration = NonNullable<Project['meta']['duration']>;

const UNIT_NAME = { days: 'day', weeks: 'week', months: 'month', years: 'year' } as const;

/**
 * Durata dello sviluppo nella lingua della pagina (la traduzione la fa il browser, Intl):
 *   long  → "3 months" / "3 mesi"
 *   short → "3 mths"   / "3 mesi"   (per spazi piccoli come le card)
 */
export function formatDuration(duration: Duration, lang: Lang, display: 'long' | 'short' = 'long') {
  return new Intl.NumberFormat(locales[lang], {
    style: 'unit',
    unit: UNIT_NAME[duration.unit],
    unitDisplay: display,
  }).format(duration.value);
}

/** Team per esteso: "Solo project" / "4 people" (e in italiano "Progetto in solitaria" / "4 persone"). */
export function formatTeam(team: number, lang: Lang) {
  const t = useTranslations(lang);
  return team === 1 ? t.project.teamSolo : `${team} ${t.project.people}`;
}
