/**
 * UNISCE meta.yaml + testo nella lingua giusta in un unico oggetto "progetto".
 * Tutte le pagine leggono i progetti da qui: la regola su cosa è visibile
 * (published / hidden / draft) e sul ripiego all'inglese vive solo in questo file.
 */
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { defaultLang, type Lang } from '../i18n';

export type Project = {
  slug: string;
  meta: CollectionEntry<'projects'>['data'];
  /** Testo nella lingua richiesta, oppure in inglese se manca la traduzione. */
  text: CollectionEntry<'projectTexts'>;
  /** true se il testo è in inglese perché manca la traduzione richiesta. */
  isFallback: boolean;
  /** Nome della categoria già tradotto. */
  categoryLabel: string;
};

async function buildProject(entry: CollectionEntry<'projects'>, lang: Lang): Promise<Project> {
  const slug = entry.id;
  const texts = await getCollection('projectTexts', (t) => t.id.startsWith(`${slug}/`));
  const translated = texts.find((t) => t.id === `${slug}/${lang}`);
  const fallback = translated ?? texts.find((t) => t.id === `${slug}/${defaultLang}`);

  if (!fallback) {
    throw new Error(
      `Il progetto "${slug}" non ha il file ${defaultLang}.md: ` +
        `aggiungi src/content/projects/${slug}/${defaultLang}.md`,
    );
  }

  const category = await getEntry(entry.data.category);
  return {
    slug,
    meta: entry.data,
    text: fallback,
    isFallback: !translated,
    categoryLabel: category?.data[lang] ?? entry.data.category.id,
  };
}

async function getAll(lang: Lang, statuses: Array<'published' | 'hidden' | 'draft'>) {
  const entries = await getCollection('projects', (p) => statuses.includes(p.data.status));
  const list = await Promise.all(entries.map((e) => buildProject(e, lang)));
  return list.sort((a, b) => a.meta.order - b.meta.order);
}

/** Progetti da mostrare nella libreria: solo quelli "published". */
export function getLibraryProjects(lang: Lang) {
  return getAll(lang, ['published']);
}

/** Progetti che hanno una pagina: "published" e "hidden" (i "draft" no). */
export function getProjectsWithPage(lang: Lang) {
  return getAll(lang, ['published', 'hidden']);
}

/** Per le pagine [slug].astro: un percorso per ogni progetto con pagina. */
export async function getProjectPaths(lang: Lang) {
  const list = await getProjectsWithPage(lang);
  return list.map((project) => ({ params: { slug: project.slug }, props: { project } }));
}

/** Per le pagine "gioca": solo i progetti con una build web (campo `play` in meta.yaml). */
export async function getPlayPaths(lang: Lang) {
  const list = await getProjectsWithPage(lang);
  return list
    .filter((project) => project.meta.play)
    .map((project) => ({ params: { slug: project.slug }, props: { project } }));
}

/** Categorie nell'ordine di src/data/categories.yaml, già tradotte. */
export async function getCategories(lang: Lang) {
  const cats = await getCollection('categories');
  return cats
    .sort((a, b) => a.data.position - b.data.position)
    .map((c) => ({ id: c.id, label: c.data[lang] }));
}
