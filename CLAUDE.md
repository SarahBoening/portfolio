# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Bilingual (DE/EN) portfolio site for Sarah Böning: plain HTML, one CSS file, and a small vanilla JS file. There is **no build step, package manager, linter, or test suite**. To preview, open `index.html` directly or serve the directory statically (e.g. `python3 -m http.server`). The README and site copy are in German; keep that language for German pages and comments.

## Deployment

A push to `main` triggers `.github/workflows/deploy_strato.yml`, which uploads `./*` over SFTP to `/portfolio/` on Strato (credentials come from GitHub secrets). Pushing to `main` is therefore publishing to production. Before the upload, the workflow deletes all `*.md` files from the checkout, so `README.md` and `CLAUDE.md` do not reach the server; other non-site files in `./*` still do.

## Page structure: every page exists twice

The 7 German pages at the root and in `projekte/` each have an English twin under `en/`, and the DE/EN switch in each header links the pair:

| DE | EN |
|---|---|
| `index.html` | `en/index.html` |
| `projekte.html` | `en/projects.html` |
| `projekte/pfotenfinder.html` | `en/projects/pfotenfinder.html` |
| `projekte/portfolio.html` | `en/projects/portfolio.html` |
| `lebenslauf.html` | `en/cv.html` |
| `impressum.html` | `en/legal-notice.html` |
| `datenschutz.html` | `en/privacy.html` |

- Content changes must be mirrored in both languages. Header and footer are duplicated by hand in all fourteen files, so a change to either goes into all fourteen (there are no includes or templates).
- Asset paths are relative and depend on depth: `assets/...` at the root, `../assets/...` in `projekte/` and `en/`, and `../../assets/...` in `en/projects/`. Check this when copying markup between pages.
- `impressum.html` and `datenschutz.html` (and their EN twins) are legally relevant. The privacy page is a draft with open `TODO` comments about STRATO details.

## Styling and JS

- All styles are in `assets/css/style.css`, which is organized into numbered sections (fonts, tokens, base, layout, components, page sections, motion, responsive) listed in the header comment.
- Fonts: Atkinson Hyperlegible Next for text and headings (`--font-site`/`--font-display`/`--font-body`), IBM Plex Mono (`--font-mono`) for eyebrows, `.meta`, `.chips`, `.facts dt` and numbers. Kalam only via `.hand`. Deliberately no pills, blobs, glass, soft drop shadows, tilted cards or blur-in on scroll: these read as generic template/AI look (redesign Dec 2026). Pages with `<body class="case">` (the two Pfotenfinder case studies) switch `--font-display` to Kalam, matching the app. `.brand` and the mobile menu use `--font-site` so the header looks the same everywhere.
- Homepage order is hero, case studies (`#projekte` / `#work`), Werdegang, skills, about, contact. In every header nav "Projekte"/"Work" comes first and links to the overview page (`projekte.html` / `en/projects.html`), not to a homepage anchor.
- Case studies: the overview page lists **all** of them as `.project-card` entries; the homepage shows only the two best as large `.project` cards, followed by the "Alle Projekte ansehen" / "View all projects" button. A new case study therefore needs a detail page pair, a card on the overview page (DE + EN), and, if it is one of the two best, a `.project` article on the homepage (DE + EN).
- Below the case study cards, the overview page (DE + EN) has a section of earlier work from research and development (`.work-list` with `.work` rows: year/type, title, one sentence, meta line, external links as `.work-link`). It is a deliberate selection of four items (OntoHuman, A-Match, CityLens, BERT training), plus links to GitHub and ORCID; only links, nothing embedded.
- Case study pages have one jump nav `nav.case-toc` (direct child of `main`, after `.case-top`): sticky under the header, one row that scrolls sideways when too narrow, same height docked and undocked. `main.js` measures `--header-h`/`--toc-h` (used for `scroll-padding-top`), sets `aria-current="true"` on the chip of the section in view and toggles `.is-stuck` and the edge fade classes. A new section that should be jumpable needs a chip there (DE + EN).
- Only the "Case Study lesen" button in a card is a link (with a `.visually-hidden` project name); the card itself is deliberately not clickable (accessibility test feedback). The homepage card's key insight is `.key-insight`: an `h4` label before the text, not a `<dl>`.
- Accessibility rules from the screen-reader test, keep them: no `text-transform: uppercase`; key/value facts (`.facts`) are `<dl>` with `dt` first (value shown on top via CSS `order`); bulleted lists (`.list`, `.legal ul`) use an empty `::before` instead of `::marker` and carry `role="list"`; the focus ring uses the `--focus` token, which switches to `--on-ink` on ink surfaces. In the language switch the current language is a real link to the page itself with `aria-current="page"`, and `lang` sits on the spoken `.visually-hidden` text, not on the `<a>`.
- Accessibility check (Dec 2026), keep it: links that sit side by side in a `<nav>` (header `.nav`, `.mobile-nav`, footer) and `.work__links` are `<ul role="list"><li>` lists, never bare `<a>` siblings; the flex layout lives on the `ul`, not the `nav`. Mark language changes (WCAG 3.1.2): English phrases on German pages get `<span lang="en">` (e.g. Affinity Mapping, How-might-we, Data Science, English certificate/degree titles), German names on English pages get `lang="de"` (Ein Herz für Streuner e.V., Bauhaus-Universität Weimar, Digitale Leute School, Abitur, Impressum). Established loanwords and product names (Design, Feedback, Workshop, Case Study, UX Research, Figma, Pfotenfinder) stay unmarked. `lang` cannot go into `alt`/`aria-label`/`<meta>`.
- The hero avatar is a pixel-art SVG (`assets/img/sarah-pixel.svg`, 32×44 grid, `crispEdges`). The "Über mich"/"About me" card shows `assets/img/sarah-garten.svg` (68×51 grid: Sarah with gardener hat and her two dogs), decorative with `alt=""`. The three "Mein Weg"/"Journey" cards each show Sarah in another outfit (`sarah-weg-forschung.svg`, `-entwicklung.svg`, `-design.svg`, 32×44 grid) next to the number, inside `.card-top`, also `alt=""`. The big "KI-gestützte Arbeit" card shows `sarah-denken.svg` (thinking pose, replaces the old sparkle icon) and the contact panel shows `sarah-winken.svg` above the heading; both `alt=""`.
- Design tokens are CSS variables in `:root`. Dark mode overrides the same variables, so add new colors as tokens rather than hard-coded values.
- Cards use a double border: `.shell` (outer) wraps `.core` (inner), with radius variants `.shell--b` and `.shell--c`.
- Buttons are `.btn` plus a modifier (`--primary`, `--ink`, `--soft`, `--light`, `--outline-ink`). `.btn--icon` adds an icon island via `<span class="btn__icon">`.
- Elements with `.reveal` fade in on scroll (disabled under reduced motion).
- Theme handling is split on purpose. `theme-init.js` runs synchronously in `<head>` to set `data-theme` from `localStorage` before first paint and avoid a flash. `main.js` is `defer`red and handles the theme toggle, mobile menu, and scroll reveal.

## Privacy constraints (deliberate, don't break)

No cookies, tracking, or external requests: fonts are self-hosted, and no third-party scripts, images, or embeds. The only stored value is `localStorage["theme"]`, written when the user clicks the theme toggle. The SiteLock badge is intentionally a plain text link, because the badge image would load from a third-party server.

## Open items

The `TODO` markers in the HTML are the work list: the Pfotenfinder case study's open item (results of the HiFi-v3 usability round).
