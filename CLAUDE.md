# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Bilingual (DE/EN) portfolio site for Sarah Böning: static HTML, two CSS files, small vanilla ES modules. No framework. Site copy, README and code comments are in German; keep that.

## Commands

- `npm run serve`: local preview on http://localhost:4173/
- `npm run check`: static checks (translations, dashes, external requests, paths, storage APIs, fonts, screen-reader rules). Must pass; the deploy runs it first.
- `npm run assets`: regenerates WebP images, WOFF2 fonts, Lucide icons and the animation layers. Needs the devDependencies (`npm install`). Generated files are committed.
- `npm run dist`: builds `dist/` with exactly the files that go on the server.
- `node scripts/browser-check.mjs`: Puppeteer checks (Edge/Chrome, or `BROWSER_URL=http://127.0.0.1:9333` for a running headless browser). Screenshots go to `.taste/screens/`.

## Deployment

A push to `main` triggers `.github/workflows/deploy_strato.yml`: `scripts/check.mjs`, then `scripts/dist.mjs`, then SFTP upload of `dist/*` to `/portfolio/` on Strato (secrets `STRATO_HOST`, `STRATO_USERNAME`, `STRATO_PASSWORD`). Pushing to `main` is publishing. The upload never deletes files on the server; removed pages must be deleted there by hand.

## Structure

- Pages are folders with `index.html`: `/`, `projekte/`, `pfotenfinder/`, `impressum/`, `datenschutz/`. `html[data-root]` holds the relative root (`""` or `"../"`); all paths are relative.
- `css/tokens.css` holds all design tokens (light and dark). `css/main.css` reads only tokens; colour literals there fail the check.
- Home page order: hero, Kurzprofil, newest case study, Werdegang, AI, Lebenslauf, Über mich, Kontakt. `projekte/` lists all case studies (newest first, add a new `li.study-card` on top) plus further projects.

## Language

German lives in the HTML with `data-i18n="key"` / `data-i18n-attr="attr:key"`; English comes from `i18n/en.json` (`js/i18n.js`). The language lives only in the URL (`?lang=en`); internal links carry `data-internal`. Every key must exist and be used, the check enforces both. Long legal text (the privacy page, generated with e-recht24) is not in `en.json`: each language is a whole block `[data-lang-block="de|en"]`, and `js/i18n.js` hides the other one. Replace a block as a whole when the generator text changes; keep it free of dashes and capitals-only paragraphs (Art. 21 sits in `.legal-notice`).

## Animated illustrations

Hero (waving) and Über mich (petting the dog) are AI illustrations split into stacked layers by `scripts/illustration-layers.mjs` (source PNGs `assets/images/avatar-*.png`, coordinates of arm, hand and eyes in that file). `js/illustrations.js` adds `.is-playing`: hero on load and hover, Über mich once when seen and on hover. Motion lives in CSS and is off under `prefers-reduced-motion`. The illustrations are decorative (`aria-hidden`).

## Privacy constraints (deliberate, don't break)

No cookies, no tracking, no web storage, no external requests (fonts and icons self-hosted). External links are allowed only for the targets listed in `scripts/check.mjs` (`externalLinks`). The theme choice lasts only until reload. The email address is assembled in JS (`data-user`/`data-domain`), never plain text in HTML. No phone number, home address or birth date outside the Impressum.

## Accessibility rules from the screen-reader test (keep them)

- No `text-transform: uppercase`.
- Every `ul`/`ol` has `role="list"`; bullets are an empty `::before`, never `::marker`.
- Key/value facts are a `<dl>` with the term (`dt`) first in the DOM; the value (`dd`) is shown on top via CSS `order`.
- Language switch: links, the current language is a focusable link with `aria-current="page"`; `lang` sits on the spoken visually hidden text.
- In cards only the "Case Study lesen" button is a link, with the project name as visually hidden text.
- Focus ring via token `--color-focus-ring`: dark on light surfaces, light on dark ones (at least 14:1).
- Images without important content get `alt=""`.

The check enforces the uppercase, marker, list-role, language-link and alt rules.

## Before going live

Empty `/portfolio/` on the server once before the first deploy (the upload never deletes). `robots.txt` blocks all crawlers on purpose (owner decision, keep it).
