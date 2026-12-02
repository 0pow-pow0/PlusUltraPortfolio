# Portfolio · Plus Ultra

Sito portfolio costruito con [Astro](https://docs.astro.build/). Tu scrivi componenti e file di
contenuto, Astro genera l'HTML finale nella cartella `dist/`, che **non va mai modificata a mano**.

## Comandi

Esegui i comandi nella cartella del progetto:

| Comando           | Cosa fa                                                              |
| ----------------- | -------------------------------------------------------------------- |
| `npm install`     | Installa le dipendenze (solo la prima volta o dopo un `git clone`)   |
| `npm run dev`     | Avvia il sito in locale su http://localhost:4321, si aggiorna da solo a ogni salvataggio |
| `npm run dev:fresh` | Come `dev`, ma prima svuota la cache dei contenuti (usalo dopo aver modificato un file in `src/lib/markdown/`) |
| `npm run build`   | Genera il sito definitivo in `dist/` (è la cartella da pubblicare)   |
| `npm run preview` | Mostra in locale il contenuto di `dist/`, per un controllo finale    |

Se scrivi un campo sbagliato in un file di contenuto, `dev` e `build` si fermano con un errore
che indica **il file e il campo**.

## Mappa delle cartelle

```
src/
├── content/projects/      ← I PROGETTI: una cartella per progetto
│   └── <slug>/
│       ├── meta.yaml      dati comuni (colore, immagini, tag, categoria, stato…)
│       ├── en.md          titolo, sommario e testo in inglese (obbligatorio)
│       ├── it.md          titolo, sommario e testo in italiano (facoltativo)
│       └── Assets/        immagini e video del progetto (il nome della cartella è libero)
│   └── placeholders-tests/   progetti di esempio e pagina di collaudo (NON caricati dal sito:
│                             il sito legge solo le cartelle al primo livello)
├── data/
│   ├── categories.yaml    categorie della libreria (le tab) + traduzioni
│   └── skills.yaml        sezione Competenze
├── i18n/
│   ├── en.json, it.json   tutti i testi dell'interfaccia (menu, pulsanti, hero, chi sono, email…)
│   └── index.ts           lingue e indirizzi delle pagine
├── components/            pezzi di interfaccia: un file = un pezzo
│   ├── Header.astro, LanguageSwitch.astro, Footer.astro
│   ├── home/              sezioni della home (Hero, About, Skills, Contact)
│   └── projects/          libreria progetti e card
├── views/                 contenuto completo di una pagina, uguale in tutte le lingue
│   ├── HomeView.astro     ordine delle sezioni della home
│   └── ProjectView.astro  template della pagina progetto
├── layouts/BaseLayout.astro   <head>, header e footer comuni
├── pages/                 GLI INDIRIZZI DEL SITO: file brevissimi che richiamano una view
│   ├── index.astro                 →  /
│   ├── projects/[slug].astro       →  /projects/<slug>/
│   ├── it/index.astro              →  /it/
│   └── it/progetti/[slug].astro    →  /it/progetti/<slug>/
├── lib/
│   ├── projects.ts        regole su quali progetti mostrare e ripiego all'inglese
│   └── markdown/          supporto alla sintassi di Obsidian e Code Styler (vedi sotto)
├── integrations/
│   └── content-media.ts   rende disponibili i video dei progetti su /media/projects/…
├── scripts/prose.ts       pulsante "copia" del codice e avvio automatico dei video
├── styles/
│   ├── tokens.css         colori e misure del brand
│   ├── global.css         stili che valgono per tutto il sito
│   └── markdown.css       stile del testo dei progetti: codice, callout, tabelle, video
├── assets/                immagini del sito (hero, logo di sfondo)
└── content.config.ts      schema: quali campi deve avere ogni file di contenuto

design/        file sorgente grafici (non usati dal sito)
_originale/    la vecchia pagina singola, tenuta come riferimento
public/        (da creare se serve) file copiati così come sono: favicon, CV in pdf…
```

## Operazioni comuni

### Aggiungere un progetto

1. Copia la cartella `src/content/projects/placeholders-tests/project-01/` in `src/content/projects/`
   e rinominala con lo slug che vuoi nell'indirizzo, in minuscolo e con i trattini (es. `space-puzzle`).
2. Modifica `meta.yaml`: `order`, `category`, `color`, `images`, `tags`, e se vuoi `duration`, `team`
   e `links` (`project-01/meta.yaml` ha tutti i campi commentati).
3. Scrivi `en.md`, che è obbligatorio, e se vuoi anche `it.md`. Entrambi devono avere `title` e
   `summary` nella parte tra `---` in cima.
4. Metti immagini e video in una sottocartella (es. `Assets/`) e richiamali nel testo con `![[nome.png]]`.

### Aggiungere una build web giocabile

Se un progetto ha una build web, nella sua pagina compare il pulsante verde **Gioca** che porta a
`/projects/<slug>/play/` (in italiano `/it/progetti/<slug>/gioca/`). Lì il gioco parte quando si
preme "Avvia il gioco", con il pulsante per lo schermo intero.

1. **Esporta da Unity** (File → Build Settings → WebGL). In *Player Settings → Publishing Settings*
   imposta **Compression Format: Disabled** oppure attiva **Decompression Fallback**: GitHub Pages
   non invia le intestazioni che servono ai file compressi `.br`/`.gz`, e senza una di queste due
   opzioni il gioco online non parte.
2. **Copia la cartella esportata** (quella con `index.html`, `Build/`, `TemplateData/`) **dentro la
   cartella del progetto**, per esempio `src/content/projects/puyotetris/WebBuild/`.
3. **Aggiungi a `meta.yaml`:**

   ```yaml
   play:
     src: ./WebBuild   # cartella relativa a meta.yaml
     aspect: 16/9      # proporzioni del gioco, facoltativo (default 16/9)
   ```

   Il gioco viene pubblicato all'indirizzo `/PlusUltraPortfolio/games/<slug>/`. In alternativa `src`
   può essere una cartella dentro `public/` (`games/puyotetris`) o un indirizzo esterno, come
   l'embed di itch.io.
4. **Aggiungi la build a Git** (`git add src/content/projects/<slug>/WebBuild`), altrimenti su GitHub
   mancherebbe.

**Testo sotto il gioco** (comandi, istruzioni…): crea nella cartella del progetto `play-it.md` e
`play-en.md`. Sono Markdown normali, come `it.md`/`en.md`, con un `title` facoltativo in cima:

```markdown
---
title: Come si gioca
---

- **Muoversi:** frecce o stick sinistro
- **Colpire la palla:** Spazio o tasto A
```

Se manca `play-it.md` si usa `play-en.md`. Se mancano entrambi, sotto il gioco compare l'avviso
generico di `src/i18n/*.json` (`project.playDesktop`). Anche "Il gioco può impiegare qualche secondo
a caricarsi" si modifica lì (`project.playLoading`).

`npm run build` controlla che `index.html` esista con le maiuscole giuste e che sia nel repository.
Su GitHub ogni file può pesare al massimo 100 MB: se la build è più grande, pubblicala su itch.io e
metti in `src` l'indirizzo "embed".

### Immagini della card e della sinossi

In `meta.yaml`, con percorsi relativi al file stesso:

```yaml
images:
  card: ./Assets/card.png      # OBBLIGATORIA: copertina della card in homepage
  header: ./Assets/hero.png    # facoltativa: immagine accanto alla sinossi; se manca si usa "card"
```

Entrambe vengono mostrate in formato verticale **3:4** e ritagliate al centro se hanno proporzioni
diverse. Se manca `images.card`, la build si ferma con un errore che indica il progetto.

### Nascondere un progetto senza perdere i dati

In `meta.yaml` cambia `status`:

- `published`: compare nella libreria e ha la sua pagina
- `hidden`: non compare nella libreria, ma la pagina resta raggiungibile col link diretto
- `draft`: non viene generato nulla, ma i file restano dove sono

### Tag e categorie

- **Tag:** si scrivono nella lista `tags: [Unity, C#]` di `meta.yaml`. Sono liberi e non si traducono.
- **Nuova categoria:** aggiungi un blocco in `src/data/categories.yaml` con `id`, `en` e `it`, poi
  usa quell'`id` nel campo `category` dei progetti. Le tab seguono l'ordine del file.

### Testi dell'interfaccia (hero, chi sono, email, pulsanti…)

Si trovano in `src/i18n/en.json` e `src/i18n/it.json`. I due file devono avere **le stesse chiavi**.

### Colori

Si cambiano in `src/styles/tokens.css`. Il colore di ogni singolo progetto è invece in `meta.yaml`.

## Traduzioni

- L'inglese è la lingua predefinita e i suoi indirizzi non hanno prefisso: `/`, `/projects/…`.
- L'italiano ha gli indirizzi con il prefisso `/it`: `/it/`, `/it/progetti/…`.
- Se un progetto non ha `it.md`, la pagina italiana mostra il testo inglese con un avviso.
- Il pulsante **EN / IT** nell'header porta alla stessa pagina nell'altra lingua.

## Scrivere i progetti con Obsidian

I file `en.md` / `it.md` si possono scrivere direttamente in Obsidian. Il sito capisce questa sintassi:

| Sintassi | Risultato sul sito |
| --- | --- |
| `![[foto.webp]]`, `![[foto.webp\|300]]`, `![[foto.webp\|300x200]]` | Immagine ottimizzata. Il file viene cercato **per nome** in tutte le sottocartelle del progetto |
| `![[clip.mp4]]` | Video muto in loop, che parte quando entra nello schermo |
| `[[#Sezione]]`, `[[#Sezione\|testo]]`, `[[Nota#Sezione\|testo]]` | Link alla sezione della stessa pagina |
| `[[Rumble Smash]]`, `[[rumble-smash\|testo]]`, `[[projects/rumble-smash/en]]` | Link alla pagina di **un altro progetto**, nella stessa lingua del testo. Il progetto si riconosce dal nome della cartella o dal titolo; maiuscole, spazi e trattini non contano |
| `[[Rumble Smash#La palla]]` | Link a una sezione della pagina di un altro progetto (scrivi il titolo nella lingua di quella pagina) |
| `[[Altra nota]]` | Testo semplice, se non corrisponde a nessun progetto (o se il progetto è `draft`) |
| `[testo](/projects/rumble-smash/)` | Link Markdown normale: se inizia con `/`, il prefisso del sito (`/PlusUltraPortfolio`) viene aggiunto da solo. Porta sempre all'indirizzo scritto, quindi per i progetti è meglio `[[...]]`, che sceglie la lingua giusta |
| `> [!NOTE] Titolo`, `> [!WARNING]`… | Callout colorato come in Obsidian |
| `> [!TIP]-` / `> [!TIP]+` | Callout pieghevole, chiuso o aperto |
| `%% testo %%` | Commento: visibile in Obsidian, **non** sul sito. Ideale per i TODO |
| `<mark>`, `<span style="…">` | HTML normale, funziona così com'è |

**Blocchi di codice (plugin Code Styler).** I parametri vanno sulla riga d'apertura:

````
```cs title:"Player Controller.cs" fold ln:10 hl:2-4,Jump info:6 warn:7 error:8 wrap
````

| Parametro | Effetto |
| --- | --- |
| `title:x` / `title:"con spazi"` | Intestazione: cliccandola il blocco si chiude o si apre |
| `fold` / `fold:"Testo"` | Il blocco parte chiuso; "Testo" è l'etichetta se non c'è un titolo |
| `ln:false` / `ln:27` | Senza numeri di riga / numeri a partire da 27 |
| `hl:1,3-5,parola,'due parole',/regex/` oppure `{1,3-5}` | Righe evidenziate |
| `info:` `warn:` `error:` `success:` | Evidenziazioni colorate (i colori sono in `src/styles/markdown.css`) |
| `wrap` / `unwrap` | Le righe lunghe vanno a capo / scorrono in orizzontale |
| `ignore` | Blocco normale, senza cornice |

**Card affiancate.** Un blocco `horizontal` diventa una fila di card; ogni parte separata da `---` è una card.
Dentro puoi scrivere Markdown normale: titoli (diventano il titolo della card), elenchi, `![[immagini]]`, link.
Su schermi stretti le card vanno una sotto l'altra.

````
```horizontal
#### Prima card
![[foto-1.webp]]
---
#### Seconda card
Testo della seconda card.
```
````

**Non ancora supportati:** il codice inline colorato `` `{python} …` `` e i blocchi `reference` di Code Styler.

**Pagina di collaudo:** `placeholders-tests/markdown-test/` contiene ogni sintassi almeno una volta.
Per usarla, spostala temporaneamente in `src/content/projects/` e apri `/projects/markdown-test/`
(è `hidden`, quindi non compare nella libreria). Se qualcosa si rompe, aprila per capire cosa.

**File non trovati:** se un `![[...]]` punta a un file che non esiste nella cartella del progetto, sulla
pagina compare un riquadro rosso `⚠ nome-file` e nel terminale un avviso `[embeds]`.

**Video:** nella build vengono copiati in `dist/` solo i video usati davvero dalle pagine. Le altre
cartelle del progetto (es. esportazioni HTML) non finiscono online.

**Se modifichi un plugin** in `src/lib/markdown/`, avvia con `npm run dev:fresh`: Astro tiene in
cache le pagine già elaborate e senza svuotarla non vedresti la modifica.

## Attenzione alle maiuscole nei nomi dei file

Windows non distingue `Foto.PNG` da `foto.png`, ma GitHub Pages compila il sito su Linux, che li
considera file diversi. In `meta.yaml` scrivi i percorsi delle immagini **esattamente** come il nome
del file, maiuscole ed estensione comprese. `npm run build` esegue prima `npm run check:images`, che
controlla tutti i percorsi di `images` e si ferma indicando quale correggere.

## Attenzione alla sintassi YAML

Se un testo nella parte tra `---` (o in un file `.yaml`) contiene i due punti `:`, **mettilo tra virgolette**:

```yaml
summary: "Un gioco: piccolo ma intenso"
```

## Pubblicare il sito

Il risultato di `npm run build` è un sito statico in `dist/`. Funziona su GitHub Pages, Netlify,
Cloudflare Pages o Vercel, tutti gratuiti per un portfolio. Quando avrai il dominio, impostalo
in `astro.config.mjs` alla voce `site`.
