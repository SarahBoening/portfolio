// Erzeugt die ausgelieferten Assets aus den Quelldateien:
// - WebP-Varianten der generierten Illustrationen
// - animierbare Ebenen der Hero- und „Über mich“-Illustration (scripts/illustration-layers.mjs)
// - WOFF2 aus den variablen Google-Fonts-TTFs (OFL)
// - Lucide-Icons (ISC) als lokale SVG-Dateien mit 1.75px Strich
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
// sharp über require laden (Node 20.6 kennt keine Import-Attribute)
import ttf2woff2 from 'ttf2woff2'
import { buildIllustrationLayers } from './illustration-layers.mjs'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
const require = createRequire(import.meta.url)
const at = (...p) => path.join(root, ...p)
const sharp = require('sharp')

const images = [
  { src: 'pfotenfinder-pets.png', widths: [384, 768] },
  { src: 'journey-research.png', widths: [768, 1536] },
  { src: 'journey-code.png', widths: [768, 1536] },
  { src: 'journey-design.png', widths: [768, 1536] },
]

const fonts = [
  { src: 'quicksand/Quicksand-VariableFont_wght.ttf', out: 'quicksand/Quicksand-Variable.woff2' },
  { src: 'caveat/Caveat-VariableFont_wght.ttf', out: 'caveat/Caveat-Variable.woff2' },
]

const icons = [
  'mail', 'external-link', 'sun', 'moon', 'menu', 'x', 'satellite', 'workflow',
  'monitor-smartphone', 'search', 'mouse-pointer-click', 'sparkles', 'arrow-right',
  'arrow-left', 'paw-print', 'check', 'heart',
]

async function buildImages() {
  for (const { src, widths } of images) {
    const input = at('assets/images', src)
    for (const width of widths) {
      const name = src.replace(/\.png$/, `-${width}.webp`)
      await sharp(input).resize({ width }).webp({ quality: 82 }).toFile(at('assets/images', name))
      console.log('image', name)
    }
  }
}

async function buildFonts() {
  for (const { src, out } of fonts) {
    const ttf = await readFile(at('assets/fonts', src))
    await writeFile(at('assets/fonts', out), ttf2woff2(ttf))
    console.log('font', out)
  }
}

async function buildIcons() {
  const dir = path.dirname(require.resolve('lucide-static/package.json'))
  await mkdir(at('assets/icons'), { recursive: true })
  for (const name of icons) {
    const svg = await readFile(path.join(dir, 'icons', `${name}.svg`), 'utf8')
    await writeFile(at('assets/icons', `${name}.svg`), svg.replace('stroke-width="2"', 'stroke-width="1.75"'))
  }
  console.log('icons', icons.length)
}

await buildImages()
for (const layer of await buildIllustrationLayers(root)) console.log('layer', layer)
await buildFonts()
await buildIcons()
