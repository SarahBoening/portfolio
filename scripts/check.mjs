// Statische Qualitätsprüfung ohne Abhängigkeiten.
// Prüft Übersetzungen, Gedankenstriche, externe Requests, lokale Pfade, Speicher-APIs und Schriftfamilien.
import { readFile, readdir, access } from 'node:fs/promises'
import path from 'node:path'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
// Externe Ziele sind nur als Link erlaubt (kein Laden von Inhalten): LinkedIn, Strato-Datenschutz, Quelle des Rechtstexts, SiteLock-Prüfseite
const externalLinks = ['https://www.linkedin.com/', 'https://www.strato.de/datenschutz/', 'https://www.e-recht24.de', 'https://secure.sitelock.com/public/verify/sarahboening.de']
const pages = ['index.html', 'projekte/index.html', 'pfotenfinder/index.html', 'impressum/index.html', 'datenschutz/index.html']
const errors = []
const fail = (message) => errors.push(message)
const exists = (file) => access(file).then(() => true, () => false)

const en = JSON.parse(await readFile(path.join(root, 'i18n/en.json'), 'utf8'))
const usedKeys = new Set()

for (const page of pages) {
  const file = path.join(root, page)
  const html = await readFile(file, 'utf8')
  const dir = path.dirname(file)

  for (const [, key] of html.matchAll(/data-i18n="([^"]+)"/g)) usedKeys.add(key)
  for (const [, spec] of html.matchAll(/data-i18n-attr="([^"]+)"/g))
    for (const pair of spec.split(';')) usedKeys.add(pair.split(':')[1].trim())

  if (/[–—]/.test(html)) fail(`${page}: enthält einen Gedankenstrich`)
  if (/sarah\.boening@web\.de|sarahboening@mail\.online-impressum\.de/.test(html)) fail(`${page}: E-Mail-Adresse steht als Klartext im HTML`)
  if (/\sstyle="(?![^"]*--i:)[^"]*"/.test(html)) fail(`${page}: Inline-Style außerhalb des Animationsindex`)
  // Regeln aus dem Screenreader-Test
  for (const [tag] of html.matchAll(/<(?:ul|ol)\b[^>]*>/g)) if (!/\brole="list"/.test(tag)) fail(`${page}: Liste ohne role="list": ${tag}`)
  if (/data-lang="[^"]+"[^>]*aria-pressed|aria-pressed[^>]*data-lang=/.test(html)) fail(`${page}: Sprachumschalter als Button statt Link`)
  for (const [img] of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt="/.test(img)) fail(`${page}: Bild ohne alt-Attribut`)

  for (const [, src] of html.matchAll(/\ssrc="(https?:[^"]+)"/g)) fail(`${page}: externe Quelle ${src}`)
  const refs = [
    ...[...html.matchAll(/\s(?:src|href)="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/srcset="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().split(/\s+/)[0])),
  ]
  for (const ref of refs) {
    if (/^https?:/.test(ref)) {
      if (!externalLinks.some((allowed) => ref.startsWith(allowed))) fail(`${page}: externer Verweis ${ref}`)
      continue
    }
    if (ref.startsWith('#') || ref.startsWith('mailto:')) continue
    const clean = ref.split('#')[0].split('?')[0]
    if (!clean) continue
    let target = path.join(dir, clean)
    if (clean.endsWith('/')) target = path.join(target, 'index.html')
    if (!(await exists(target))) fail(`${page}: Datei fehlt ${ref}`)
  }
}

for (const key of usedKeys) if (!(key in en)) fail(`en.json: Schlüssel fehlt ${key}`)
for (const key of Object.keys(en)) if (!usedKeys.has(key)) fail(`en.json: ungenutzter Schlüssel ${key}`)
for (const [key, value] of Object.entries(en)) if (/[–—]/.test(value)) fail(`en.json: Gedankenstrich in ${key}`)

for (const file of await readdir(path.join(root, 'js'))) {
  const source = await readFile(path.join(root, 'js', file), 'utf8')
  if (/localStorage|sessionStorage|document\.cookie|indexedDB/.test(source)) fail(`js/${file}: nutzt Browserspeicher`)
  if (/https?:\/\//.test(source)) fail(`js/${file}: externe URL`)
}

for (const file of await readdir(path.join(root, 'css'))) {
  const css = await readFile(path.join(root, 'css', file), 'utf8')
  if (/transition:\s*all/.test(css)) fail(`css/${file}: transition: all`)
  if (/text-transform:\s*uppercase/.test(css)) fail(`css/${file}: Versalien per CSS (Screenreader-Test)`)
  if (/::marker\s*\{/.test(css)) fail(`css/${file}: ::marker statt ::before (Screenreader-Test)`)
  if (/@import|https?:\/\//.test(css)) fail(`css/${file}: externer Import`)
  for (const [, family] of css.matchAll(/font-family:\s*([^;]+);/g)) {
    if (/var\(--font-(primary|secondary)\)/.test(family)) continue
    if (!/^"(Quicksand|Caveat)"$/.test(family.trim())) fail(`css/${file}: unerlaubte Schrift ${family}`)
  }
  for (const [, ref] of css.matchAll(/url\("([^"]+)"\)/g)) {
    if (!(await exists(path.join(root, 'css', ref)))) fail(`css/${file}: Datei fehlt ${ref}`)
  }
  if (file === 'main.css' && /#[0-9a-fA-F]{3,8}\b/.test(css)) fail('css/main.css: Farbwert außerhalb der Tokens')
}

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log(`check ok: ${pages.length} Seiten, ${usedKeys.size} Übersetzungsschlüssel, keine externen Requests`)
