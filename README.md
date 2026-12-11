# Portfolio Sarah Böning

Statische, zweisprachige Website (DE/EN) ohne Cookies, ohne Tracking, ohne externe Requests.

## Struktur

- `index.html`: Startseite (Hero, Kurzprofil, neueste Case Study, Werdegang, AI, Lebenslauf, Über mich, Kontakt)
- `projekte/`: Übersicht aller Case Studies (neueste oben) und weiterer Projekte
- `pfotenfinder/`, `impressum/`, `datenschutz/`: Unterseiten
- `css/tokens.css`: Design Tokens (Farben, Schriften, Typo-Skala, Radien, Abstände, Hell/Dunkel)
- `css/main.css`: Seitenstile, lesen nur Tokens
- `js/`: Sprache (`i18n.js`), Theme, Navigation, E-Mail-Verschleierung, einmalige Scroll-Reveals, animierte Illustrationen (`illustrations.js`: Hero winkt, „Über mich“ krault)
- `i18n/en.json`: englische Texte; Deutsch steht direkt im HTML (`data-i18n`-Schlüssel)
- `assets/`: selbst gehostete Schriften (OFL), Lucide-Icons (ISC), generierte Illustrationen

## Befehle

- `npm run assets`: WebP, WOFF2 und Icons aus den Quelldateien erzeugen; zerlegt außerdem `avatar-hero.png` und `avatar-about.png` in animierbare Ebenen (`scripts/illustration-layers.mjs`, dort stehen die Koordinaten von Arm, Hand und Augen)
- `npm run check`: Übersetzungen, Gedankenstriche, externe Verweise, Pfade, Speicher-APIs und Schriften prüfen
- `npm run serve`: lokale Vorschau auf http://localhost:4173/
- `npm run dist`: Upload-Ordner `dist/` mit genau den Dateien für den Webserver erzeugen
- `node scripts/browser-check.mjs`: Browser-Prüfung (Edge/Chrome; alternativ `BROWSER_URL=http://127.0.0.1:9333` für einen laufenden Headless-Browser)

## Veröffentlichen

Ein Push auf `main` startet `.github/workflows/deploy_strato.yml`: erst `npm run check`, dann `dist/` bauen, dann per SFTP nach `/portfolio/` auf Strato hochladen. Der Upload löscht keine alten Dateien auf dem Server; was entfällt, dort von Hand entfernen. Generierte Assets (WebP, WOFF2, Ebenen) werden lokal mit `npm run assets` erzeugt und mit committet.

## Vor dem Veröffentlichen

- Impressum: ladungsfähige Anschrift eintragen (markiertes Feld)
- Datenschutz: Hosting-Anbieter und Auftragsverarbeitung eintragen (markiertes Feld)
