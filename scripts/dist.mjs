// Stellt im Ordner dist/ genau die Dateien zusammen, die auf den Webserver gehören.
// Ohne Abhängigkeiten, läuft lokal und in der GitHub Action (.github/workflows/deploy_strato.yml).
// Nicht ausgeliefert werden Entwicklungsdateien sowie die Avatar-PNGs: Das sind reine Quellen,
// ausgeliefert werden ihre Ebenen in assets/images/hero/ und assets/images/about/.
import { cp, rm, mkdir, readdir, access } from 'node:fs/promises'
import path from 'node:path'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
const out = path.join(root, 'dist')

const INCLUDE = ['index.html', 'robots.txt', 'projekte', 'pfotenfinder', 'impressum', 'datenschutz', 'css', 'js', 'i18n', 'assets']
const EXCLUDE = [/[\\/]assets[\\/]images[\\/]avatar-[^\\/]+\.png$/i]

const keep = (source) => !EXCLUDE.some((pattern) => pattern.test(source))

await rm(out, { recursive: true, force: true })
await mkdir(out)
for (const entry of INCLUDE) {
  const source = path.join(root, entry)
  if (!(await access(source).then(() => true, () => false))) continue
  await cp(source, path.join(out, entry), { recursive: true, filter: keep })
}

async function count(dir) {
  let files = 0
  for (const entry of await readdir(dir, { withFileTypes: true }))
    files += entry.isDirectory() ? await count(path.join(dir, entry.name)) : 1
  return files
}
console.log(`dist ok: ${await count(out)} Dateien`)
