/**
 * BLOCCHI DI CODICE IN STILE "CODE STYLER" (plugin di Obsidian)
 *
 * Legge i parametri scritti sulla riga d'apertura del blocco, per esempio
 *   ```cs title:"Ball.cs" fold ln:10 hl:3-5,Jump info:7 wrap
 * e li riproduce sul sito. Parametri supportati:
 *
 *   title:x / title:"con spazi"  → intestazione cliccabile che piega/apre il blocco
 *   fold / fold:"Testo"           → il blocco parte chiuso (Testo = etichetta se manca il titolo)
 *   ln:true / ln:false / ln:27    → numeri di riga sì / no / a partire da 27
 *   hl:1,3-5,parola,'due parole',/regex/   → righe evidenziate
 *   {1,3-5}                       → come hl, forma breve
 *   info:2 warn:4-6 error:8       → evidenziazioni colorate con nome (colori in markdown.css)
 *   wrap / unwrap                 → righe lunghe che vanno a capo / scorrono
 *   ignore                        → blocco lasciato normale
 *
 * Il lavoro è diviso in tre passaggi:
 *   1. remarkCodeStylerInfo    → sistema i blocchi senza linguaggio (```` ``` fold title:x ````)
 *   2. codeStylerTransformer   → durante la colorazione (Shiki): numeri, evidenziazioni, dati del blocco
 *   3. rehypeCodeStylerFrame   → costruisce la cornice: intestazione pieghevole e pulsante copia
 */
import type { Root as MdastRoot } from 'mdast';
import type { Element, ElementContent, Root as HastRoot } from 'hast';
import type { ShikiTransformer } from 'shiki';
import { visit } from 'unist-util-visit';

/* ------------------------------------------------------------------ */
/* Lettura dei parametri                                               */
/* ------------------------------------------------------------------ */

type LineMatcher = (lineNumber: number, text: string) => boolean;

export type CodeStylerOptions = {
  title?: string;
  fold: boolean;
  foldPlaceholder?: string;
  lineNumbers: boolean;
  lineStart: number;
  wrap: boolean;
  ignore: boolean;
  /** "hl" per l'evidenziazione normale, altrimenti il nome (info, warn, error…) */
  highlights: Array<{ name: string; matches: LineMatcher }>;
};

const KNOWN_FLAGS = ['title', 'fold', 'ln', 'hl', 'wrap', 'unwrap', 'ignore', 'ref', 'reference'];

/** Toglie le virgolette esterne: "abc" → abc */
function unquote(value: string) {
  const first = value[0];
  if ((first === '"' || first === "'") && value.endsWith(first) && value.length >= 2) {
    return value.slice(1, -1);
  }
  return value;
}

/**
 * Legge un valore fino al primo spazio, rispettando virgolette e /regex/.
 * Ritorna il valore letto e la posizione successiva.
 */
function readValue(source: string, start: number): [string, number] {
  let out = '';
  let quote: string | null = null;
  let inRegex = false;
  let segmentStart = true;
  let i = start;
  for (; i < source.length; i++) {
    const c = source[i];
    if (quote) {
      out += c;
      if (c === quote) quote = null;
      continue;
    }
    if (inRegex) {
      out += c;
      if (c === '/' && source[i - 1] !== '\\') inRegex = false;
      continue;
    }
    if (/\s/.test(c)) break;
    if (c === '"' || c === "'") quote = c;
    else if (c === '/' && segmentStart) inRegex = true;
    segmentStart = c === ',';
    out += c;
  }
  return [out, i];
}

/** Divide "1,3-5,'a, b',/x,y/" sulle virgole che non sono dentro virgolette o regex. */
function splitList(value: string): string[] {
  const parts: string[] = [];
  let current = '';
  let quote: string | null = null;
  let inRegex = false;
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (quote) {
      current += c;
      if (c === quote) quote = null;
    } else if (inRegex) {
      current += c;
      if (c === '/' && value[i - 1] !== '\\') inRegex = false;
    } else if (c === ',') {
      parts.push(current);
      current = '';
    } else {
      if (c === '"' || c === "'") quote = c;
      else if (c === '/' && current === '') inRegex = true;
      current += c;
    }
  }
  if (current) parts.push(current);
  return parts.map((p) => p.trim()).filter(Boolean);
}

/** Trasforma "1,3-5,parola,/regex/" in una funzione che dice se una riga va evidenziata. */
function buildMatcher(value: string): LineMatcher {
  const tests: LineMatcher[] = splitList(value).map((part) => {
    const range = /^(\d+)(?:-(\d+))?$/.exec(part);
    if (range) {
      const from = Number(range[1]);
      const to = Number(range[2] ?? range[1]);
      return (n) => n >= from && n <= to;
    }
    const regex = /^\/(.*)\/([a-z]*)$/.exec(part);
    if (regex) {
      try {
        const re = new RegExp(regex[1], regex[2]);
        return (_n, text) => re.test(text);
      } catch {
        return () => false;
      }
    }
    const word = unquote(part);
    return (_n, text) => text.includes(word);
  });
  return (n, text) => tests.some((test) => test(n, text));
}

/** Legge la riga d'apertura (senza il linguaggio) e restituisce le opzioni del blocco. */
export function parseCodeStylerMeta(meta: string | undefined | null): CodeStylerOptions {
  const options: CodeStylerOptions = {
    fold: false,
    lineNumbers: true,
    lineStart: 1,
    wrap: false,
    ignore: false,
    highlights: [],
  };
  const source = meta ?? '';
  let i = 0;

  while (i < source.length) {
    while (i < source.length && /\s/.test(source[i])) i++;
    if (i >= source.length) break;

    // Forma breve {1,3-5}
    if (source[i] === '{') {
      const end = source.indexOf('}', i);
      const inner = source.slice(i + 1, end === -1 ? undefined : end);
      options.highlights.push({ name: 'hl', matches: buildMatcher(inner) });
      i = end === -1 ? source.length : end + 1;
      continue;
    }

    const keyMatch = /^[\w-]+/.exec(source.slice(i));
    if (!keyMatch) {
      i++;
      continue;
    }
    const key = keyMatch[0].toLowerCase();
    i += key.length;

    let value: string | undefined;
    if (source[i] === ':' || source[i] === '=') {
      [value, i] = readValue(source, i + 1);
    }

    switch (key) {
      case 'title':
        if (value) options.title = unquote(value);
        break;
      case 'fold':
        options.fold = true;
        if (value) options.foldPlaceholder = unquote(value);
        break;
      case 'ln':
        if (value === 'false') options.lineNumbers = false;
        else if (value && /^\d+$/.test(value)) options.lineStart = Number(value);
        break;
      case 'hl':
        if (value) options.highlights.push({ name: 'hl', matches: buildMatcher(value) });
        break;
      case 'wrap':
        options.wrap = true;
        break;
      case 'unwrap':
        options.wrap = value === 'false';
        break;
      case 'ignore':
        options.ignore = true;
        break;
      default:
        // ref/reference non sono supportati; qualunque altra chiave con valore è
        // un'evidenziazione con nome (info:2, warn:4-6…)
        if (value && !KNOWN_FLAGS.includes(key)) {
          options.highlights.push({ name: key, matches: buildMatcher(value) });
        }
    }
  }
  return options;
}

/* ------------------------------------------------------------------ */
/* 1. remark: blocchi senza linguaggio                                 */
/* ------------------------------------------------------------------ */

/**
 * In Markdown la prima parola dopo ``` è il linguaggio. Con Code Styler però si può
 * scrivere ```` ``` fold title:x ```` senza linguaggio: in quel caso "fold" non è un
 * linguaggio ma un parametro, quindi lo rimettiamo tra i parametri.
 */
export function remarkCodeStylerInfo() {
  return (tree: MdastRoot) => {
    visit(tree, 'code', (node) => {
      if (!node.lang) return;
      const looksLikeParam = /[:=]/.test(node.lang) || KNOWN_FLAGS.includes(node.lang.toLowerCase());
      if (looksLikeParam) {
        node.meta = [node.lang, node.meta].filter(Boolean).join(' ');
        node.lang = null;
      }
    });
  };
}

/* ------------------------------------------------------------------ */
/* 2. Shiki: numeri di riga, evidenziazioni, dati per la cornice       */
/* ------------------------------------------------------------------ */

const PLAIN_LANGS = new Set(['plaintext', 'text', 'txt', 'plain', '']);

export function codeStylerTransformer(): ShikiTransformer {
  // Le opzioni lette per il blocco in corso (Shiki colora un blocco alla volta)
  let current: CodeStylerOptions;
  let lines: string[] = [];

  return {
    name: 'code-styler',
    preprocess(code, options) {
      current = parseCodeStylerMeta(options.meta?.__raw);
      lines = code.split('\n');
    },
    pre(node) {
      const props = node.properties;
      const lang = this.options.lang ?? '';
      props.dataCs = '';
      if (current.ignore) {
        props.dataCsIgnore = '';
        return;
      }
      if (current.title) props.dataCsTitle = current.title;
      if (current.fold) props.dataCsFold = '';
      if (current.foldPlaceholder) props.dataCsPlaceholder = current.foldPlaceholder;
      if (!PLAIN_LANGS.has(lang)) props.dataCsLang = lang;

      const classes = [props.class, 'cs'];
      if (current.lineNumbers) classes.push('cs-ln');
      if (current.wrap) classes.push('cs-wrap');
      props.class = classes.filter(Boolean).join(' ');
    },
    code(node) {
      if (!current.ignore && current.lineNumbers && current.lineStart !== 1) {
        node.properties.style = `counter-reset: cs-line ${current.lineStart - 1}`;
      }
    },
    line(node, lineNumber) {
      if (current.ignore) return;
      const text = lines[lineNumber - 1] ?? '';
      for (const { name, matches } of current.highlights) {
        if (matches(lineNumber, text)) {
          this.addClassToHast(node, name === 'hl' ? 'cs-hl' : `cs-hl cs-hl-${name}`);
          break;
        }
      }
    },
  };
}

/* ------------------------------------------------------------------ */
/* 3. rehype: cornice con intestazione pieghevole e pulsante copia     */
/* ------------------------------------------------------------------ */

function el(tagName: string, properties: Element['properties'], children: ElementContent[] = []): Element {
  return { type: 'element', tagName, properties, children };
}
const text = (value: string) => ({ type: 'text' as const, value });

const COPY_ICON = el('svg', { viewBox: '0 0 24 24', width: 16, height: 16, ariaHidden: 'true' }, [
  el('rect', { x: 9, y: 9, width: 11, height: 11, rx: 2, fill: 'none', stroke: 'currentColor', strokeWidth: 2 }),
  el('path', { d: 'M5 15V5a2 2 0 0 1 2-2h10', fill: 'none', stroke: 'currentColor', strokeWidth: 2 }),
]);
const CHEVRON = el('svg', { viewBox: '0 0 24 24', width: 16, height: 16, ariaHidden: 'true' }, [
  el('path', { d: 'm9 6 6 6-6 6', fill: 'none', stroke: 'currentColor', strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
]);

export function rehypeCodeStylerFrame() {
  return (tree: HastRoot) => {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'pre' || !('dataCs' in node.properties) || !parent || index === undefined) return;
      const p = node.properties;
      if ('dataCsIgnore' in p) return;

      const title = p.dataCsTitle as string | undefined;
      const fold = 'dataCsFold' in p;
      const placeholder = p.dataCsPlaceholder as string | undefined;
      const lang = p.dataCsLang as string | undefined;

      // Il pulsante copia è nascosto finché lo script della pagina non lo attiva
      const copyButton = el('button', { type: 'button', className: ['cs-copy'], dataCopy: '', hidden: true }, [
        COPY_ICON,
      ]);
      const body = el('div', { className: ['cs-body'] }, [copyButton, node]);

      let frame: Element;
      if (title || fold) {
        const header = el('summary', { className: ['cs-header'] }, [
          el('span', { className: ['cs-fold-icon'] }, [CHEVRON]),
          el('span', { className: ['cs-title'] }, [text(title ?? placeholder ?? lang ?? 'Code')]),
          ...(lang ? [el('span', { className: ['cs-lang'] }, [text(lang)])] : []),
        ]);
        frame = el('details', { className: ['cs-block'], open: !fold }, [header, body]);
      } else {
        frame = el('div', { className: ['cs-block', 'cs-plain'] }, [body]);
      }

      parent.children[index] = frame;
      return 'skip';
    });
  };
}
