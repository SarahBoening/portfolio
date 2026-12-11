// Zerlegt Illustrationen in deckungsgleiche, animierbare Ebenen (alle 1024 × 1024).
// Pro Illustration entstehen in assets/images/<out>/:
//   base.webp, base-512.webp  Bild ohne die ausgeschnittenen Teile, Lücken aus der Umgebung aufgefüllt
//   <cut>.webp                ausgeschnittene Teile mit Transparenz (werden in CSS bewegt)
//   <eyes>.webp               geschlossene Augen als Flicken, die in CSS eingeblendet werden
// Koordinaten beziehen sich auf das Quellbild in Pixeln. Bei einem neuen Bild müssen sie neu vermessen werden.

import path from 'node:path'
import { mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const sharp = require('sharp')

const SIZE = 1024
const RAW = { raw: { width: SIZE, height: SIZE, channels: 4 } }

const ILLUSTRATIONS = [
  {
    // „Über mich“: Sarah krault den gestromten Hund, beide schließen die Augen
    src: 'avatar-about.png',
    out: 'about',
    cuts: [
      {
        name: 'hand',
        polygon: [
          [695, 584], [705, 577], [718, 579], [730, 590], [740, 600], [748, 610], [753, 622],
          [750, 633], [740, 638], [730, 634], [722, 622], [712, 612], [707, 600], [700, 594],
        ],
      },
    ],
    eyes: [
      {
        name: 'sarah-eyes',
        color: '#232838',
        width: 3.6,
        shapes: [
          { cx: 486, cy: 253, rx: 9, ry: 12, arc: 'M478 258 Q486 247 494 258' },
          { cx: 559, cy: 267, rx: 9, ry: 12, arc: 'M551 272 Q559 261 567 272' },
        ],
      },
      {
        name: 'dog-eyes',
        color: '#1F1813',
        width: 3.6,
        shapes: [
          { cx: 571, cy: 600, rx: 9, ry: 11, arc: 'M563 599 Q571 607 579 599' },
          { cx: 622, cy: 626, rx: 9, ry: 11, arc: 'M614 625 Q622 633 630 625' },
        ],
      },
    ],
  },
  {
    // Hero: Sarah winkt. Unterarm und Hand drehen sich im Bündchen, das als eigene Ebene darüber liegt.
    src: 'avatar-hero.png',
    out: 'hero',
    cuts: [
      {
        name: 'arm',
        polygon: [
          [744, 340], [790, 268], [805, 262], [843, 250], [855, 256], [872, 260], [884, 268],
          [905, 305], [917, 316], [886, 382], [876, 426], [856, 456], [856, 516], [784, 516],
          [788, 456], [762, 422], [744, 360],
        ],
        // Unterarm unter das Bündchen verlängern, damit beim Drehen keine Lücke entsteht
        extend: { fromY: 500, rows: 50 },
        // helle Kanten an den oberen Ecken des Bündchens mit Hintergrund auffüllen
        extraHoles: [
          [[777, 486], [792, 486], [792, 506], [777, 506]],
          [[850, 486], [865, 486], [865, 506], [850, 506]],
        ],
      },
      {
        name: 'cuff',
        polygon: [[770, 505], [790, 512], [822, 516], [856, 512], [868, 505], [870, 566], [768, 566]],
        hole: false,
      },
    ],
    eyes: [
      {
        name: 'eyes',
        color: '#2B3542',
        width: 6,
        shapes: [
          { cx: 430, cy: 342, rx: 13, ry: 18, arc: 'M417 349 Q430 332 443 349' },
          { cx: 548, cy: 312, rx: 13, ry: 18, arc: 'M535 319 Q548 302 561 319' },
        ],
      },
    ],
  },
]

const svg = (body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">${body}</svg>`)
const points = (list) => list.map(([x, y]) => `${x},${y}`).join(' ')
const polygonMask = (polygon, grow, blur = 0) =>
  mask(`<polygon points="${points(polygon)}" fill="#fff" stroke="#fff" stroke-width="${grow * 2}" stroke-linejoin="round"/>`, blur)

async function mask(body, blur = 0) {
  let image = sharp(svg(`<rect width="${SIZE}" height="${SIZE}" fill="#000"/>${body}`))
  if (blur) image = image.blur(blur)
  const { data } = await image.removeAlpha().extractChannel(0).raw().toBuffer({ resolveWithObject: true })
  return data
}

function combine(...masks) {
  const out = Buffer.alloc(SIZE * SIZE)
  for (const m of masks) for (let i = 0; i < out.length; i++) out[i] = Math.max(out[i], m[i])
  return out
}

function withAlpha(rgba, alpha) {
  const out = Buffer.from(rgba)
  for (let i = 0; i < SIZE * SIZE; i++) out[i * 4 + 3] = alpha[i]
  return out
}

// Füllt Lücken (hole > 0) aus den umliegenden Farben: Pull-Push-Pyramide plus Glättung.
// Pixel in `ignore` zählen nicht als Farbquelle (z. B. ein Bündchen, das später darüber liegt).
function fillHoles(rgba, hole, ignore = null) {
  const levels = []
  let w = SIZE
  let h = SIZE
  let color = new Float32Array(w * h * 3)
  let weight = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) {
    const known = hole[i] > 0 || (ignore && ignore[i] > 0) ? 0 : 1
    weight[i] = known
    for (let k = 0; k < 3; k++) color[i * 3 + k] = rgba[i * 4 + k] * known
  }
  levels.push({ w, h, color, weight })
  while (w > 1 || h > 1) {
    const w2 = Math.ceil(w / 2)
    const h2 = Math.ceil(h / 2)
    const c2 = new Float32Array(w2 * h2 * 3)
    const a2 = new Float32Array(w2 * h2)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const s = y * w + x
        const d = (y >> 1) * w2 + (x >> 1)
        a2[d] += weight[s]
        for (let k = 0; k < 3; k++) c2[d * 3 + k] += color[s * 3 + k]
      }
    w = w2
    h = h2
    color = c2
    weight = a2
    levels.push({ w, h, color, weight })
  }
  let filled = null
  for (let l = levels.length - 1; l >= 0; l--) {
    const { w: lw, h: lh, color: c, weight: a } = levels[l]
    const out = new Float32Array(lw * lh * 3)
    for (let y = 0; y < lh; y++)
      for (let x = 0; x < lw; x++) {
        const i = y * lw + x
        if (a[i] > 0) for (let k = 0; k < 3; k++) out[i * 3 + k] = c[i * 3 + k] / a[i]
        else if (filled) {
          const up = levels[l + 1]
          const j = Math.min(y >> 1, up.h - 1) * up.w + Math.min(x >> 1, up.w - 1)
          for (let k = 0; k < 3; k++) out[i * 3 + k] = filled[j * 3 + k]
        }
      }
    filled = out
  }
  // Glätten: nur Lückenpixel mitteln, bekannte Pixel bleiben unverändert
  const result = Float32Array.from(filled)
  const holes = []
  for (let i = 0; i < SIZE * SIZE; i++) if (hole[i] > 0) holes.push(i)
  for (let pass = 0; pass < 160; pass++)
    for (const i of holes) {
      const x = i % SIZE
      const y = (i / SIZE) | 0
      const n = [x > 0 ? i - 1 : i, x < SIZE - 1 ? i + 1 : i, y > 0 ? i - SIZE : i, y < SIZE - 1 ? i + SIZE : i]
      for (let k = 0; k < 3; k++) result[i * 3 + k] = (result[n[0] * 3 + k] + result[n[1] * 3 + k] + result[n[2] * 3 + k] + result[n[3] * 3 + k]) / 4
    }
  const out = Buffer.from(rgba)
  for (const i of holes) for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.round(result[i * 3 + k])
  return out
}

// Ausschnitt mit Transparenz; optional wird die Zeile `fromY` nach unten wiederholt (Unterarm verlängern)
async function cutLayer(rgba, cut) {
  const alpha = await polygonMask(cut.polygon, 1, 0.6)
  const layer = withAlpha(rgba, alpha)
  if (cut.extend) {
    const { fromY, rows } = cut.extend
    for (let y = fromY + 1; y <= fromY + rows && y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        const src = (fromY * SIZE + x) * 4
        if (layer[src + 3] < 128) continue
        const dst = (y * SIZE + x) * 4
        for (let k = 0; k < 4; k++) layer[dst + k] = layer[src + k]
      }
  }
  return layer
}

async function eyeLayer(filled, eyes) {
  const alpha = await mask(eyes.shapes.map((e) => `<ellipse cx="${e.cx}" cy="${e.cy}" rx="${e.rx + 2}" ry="${e.ry + 2}" fill="#fff"/>`).join(''), 1.2)
  const arcs = svg(eyes.shapes.map((e) => `<path d="${e.arc}" fill="none" stroke="${eyes.color}" stroke-width="${eyes.width}" stroke-linecap="round"/>`).join(''))
  return sharp(withAlpha(filled, alpha), RAW).composite([{ input: arcs }])
}

async function build(root, config) {
  const outDir = path.join(root, 'assets', 'images', config.out)
  const file = (name) => path.join(outDir, `${name}.webp`)
  await mkdir(outDir, { recursive: true })
  const { data } = await sharp(path.join(root, 'assets', 'images', config.src)).resize(SIZE, SIZE).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const rgba = Buffer.from(data)
  const written = []

  // Lücke etwas größer als der Ausschnitt, damit kein Rand im Hintergrund stehen bleibt
  const holePolygons = config.cuts.filter((c) => c.hole !== false).flatMap((c) => [c.polygon, ...(c.extraHoles ?? [])])
  const holes = await Promise.all(holePolygons.map((polygon) => polygonMask(polygon, 4)))
  const overlays = await Promise.all(config.cuts.filter((c) => c.hole === false).map((c) => polygonMask(c.polygon, 6)))
  const base = sharp(fillHoles(rgba, combine(...holes), overlays.length ? combine(...overlays) : null), RAW).removeAlpha()
  await base.clone().webp({ quality: 86 }).toFile(file('base'))
  await base.clone().resize(512).webp({ quality: 84 }).toFile(file('base-512'))
  written.push('base', 'base-512')

  for (const cut of config.cuts) {
    await sharp(await cutLayer(rgba, cut), RAW).webp({ quality: 90, alphaQuality: 100 }).toFile(file(cut.name))
    written.push(cut.name)
  }

  const eyeHoles = await mask(config.eyes.flatMap((e) => e.shapes).map((e) => `<ellipse cx="${e.cx}" cy="${e.cy}" rx="${e.rx}" ry="${e.ry}" fill="#fff"/>`).join(''))
  const eyesFilled = fillHoles(rgba, eyeHoles)
  for (const eyes of config.eyes) {
    await (await eyeLayer(eyesFilled, eyes)).webp({ quality: 90, alphaQuality: 100 }).toFile(file(eyes.name))
    written.push(eyes.name)
  }
  return written.map((name) => `${config.out}/${name}.webp`)
}

export async function buildIllustrationLayers(root) {
  const written = []
  for (const config of ILLUSTRATIONS) written.push(...(await build(root, config)))
  return written
}
