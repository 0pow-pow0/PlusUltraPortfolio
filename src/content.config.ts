/**
 * SCHEMA DEI CONTENUTI
 * Definisce COSA deve contenere ogni file di contenuto.
 * Se un file ha un campo mancante o un valore sbagliato, `npm run dev`
 * e `npm run build` si fermano con un errore che indica file e campo.
 */
import { defineCollection, reference } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';
import { parse } from 'yaml';

const PROJECTS_DIR = './src/content/projects';

/**
 * Legge una lista YAML e ricorda la posizione di ogni elemento nel file (campo `position`),
 * così categorie e competenze appaiono nell'ordine in cui le scrivi.
 */
const yamlList = (text: string) =>
  (parse(text) as Array<Record<string, unknown>>).map((item, position) => ({ ...item, position }));

/** Dati del progetto che NON dipendono dalla lingua: src/content/projects/<slug>/meta.yaml */
const projects = defineCollection({
  loader: glob({
    pattern: '*/meta.yaml',
    base: PROJECTS_DIR,
    // id = nome della cartella, es. "space-puzzle"
    generateId: ({ entry }) => entry.split(/[\\/]/)[0],
  }),
  schema: ({ image }) =>
    z.object({
      /** Posizione nella libreria: i numeri più bassi vengono prima. */
      order: z.number().int(),
      /**
       * published → visibile nella libreria, pagina online
       * hidden    → NON visibile nella libreria, pagina raggiungibile solo col link diretto
       * draft     → non viene generato nulla, ma i dati restano qui
       */
      status: z.enum(['published', 'hidden', 'draft']).default('published'),
      /** Deve essere un id presente in src/data/categories.yaml */
      category: reference('categories'),
      /** Colore della card e della pagina, es. "#e60012" */
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Usa un colore esadecimale come "#e60012"'),
      /**
       * Immagini del progetto, percorsi relativi a meta.yaml (es. ./Assets/card.webp).
       *   card   → OBBLIGATORIA: copertina della card nella libreria in homepage (formato verticale 3:4)
       *   header → facoltativa: immagine accanto alla sinossi nella pagina del progetto;
       *            se manca viene usata quella della card
       */
      images: z.object({
        card: image(),
        header: image().optional(),
      }),
      /** Tag liberi: strumenti, linguaggi, engine… Non vengono tradotti. */
      tags: z.array(z.string()).default([]),
      year: z.number().int().optional(),
      /**
       * Durata dello sviluppo, es. { value: 3, unit: months }.
       * Viene scritta in automatico nella lingua della pagina ("3 months" / "3 mesi").
       */
      duration: z
        .object({
          value: z.number().positive(),
          unit: z.enum(['days', 'weeks', 'months', 'years']),
        })
        .optional(),
      /** Numero di persone nel team (1 = progetto in solitaria). */
      team: z.number().int().positive().optional(),
      /** Pulsanti nell'intestazione della pagina: compaiono solo quelli compilati. */
      links: z
        .object({
          youtube: z.url().optional(),
          github: z.url().optional(),
          demo: z.url().optional(),
        })
        .default({}),
    }),
});

/** Testi tradotti del progetto: src/content/projects/<slug>/en.md e it.md */
const projectTexts = defineCollection({
  loader: glob({
    pattern: '*/{en,it}.md',
    base: PROJECTS_DIR,
    // id = "<slug>/<lingua>", es. "space-puzzle/en"
    generateId: ({ entry }) => entry.replace(/\\/g, '/').replace(/\.md$/, ''),
  }),
  schema: z.object({
    /** Titolo sulla card e sulla pagina. */
    title: z.string(),
    /** Una o due frasi: sulla card e sotto il titolo della pagina. */
    summary: z.string(),
  }),
});

/** Categorie della libreria (le tab): src/data/categories.yaml */
const categories = defineCollection({
  loader: file('./src/data/categories.yaml', { parser: yamlList }),
  schema: z.object({
    en: z.string(),
    it: z.string(),
    position: z.number(),
  }),
});

/** Sezione Competenze: src/data/skills.yaml */
const skills = defineCollection({
  loader: file('./src/data/skills.yaml', { parser: yamlList }),
  schema: z.object({
    label: z.string(),
    position: z.number(),
  }),
});

export const collections = { projects, projectTexts, categories, skills };
