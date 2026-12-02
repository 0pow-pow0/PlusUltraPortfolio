/**
 * DATA DELL'ULTIMO AGGIORNAMENTO DEL SITO (mostrata nel footer)
 * È la data dell'ultimo commit Git, letta automaticamente durante la build:
 * su GitHub coincide con il commit che ha pubblicato il sito, quindi non va mai aggiornata a mano.
 * Se Git non è disponibile (es. cartella senza repository) si usa la data della build.
 */
import { execSync } from 'node:child_process';
import { locales, type Lang } from '../i18n';

function readLastUpdate(): Date {
  try {
    const iso = execSync('git log -1 --format=%cI', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const date = new Date(iso);
    if (!Number.isNaN(date.getTime())) return date;
  } catch {
    /* niente Git: si usa la data della build */
  }
  return new Date();
}

export const lastUpdate = readLastUpdate();

/** "2 dic 2026" / "2 Dec 2026" */
export function formatLastUpdate(lang: Lang) {
  return new Intl.DateTimeFormat(locales[lang], { day: 'numeric', month: 'short', year: 'numeric' }).format(lastUpdate);
}
