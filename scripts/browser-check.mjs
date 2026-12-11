// Browser-Prüfung mit lokalem Edge/Chrome: node scripts/browser-check.mjs [browserPfad]
// Prüft Schriften, Überlauf, Klickflächen, externe Requests, Cookies, Sprache, Theme und Motion.
import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
const executablePath =
  process.argv[2] || process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const port = 4179
const base = `http://localhost:${port}/`
const out = path.join(root, '.taste', 'screens')
await mkdir(out, { recursive: true })

const server = spawn(process.execPath, [path.join(root, 'scripts/serve.mjs'), String(port)], { stdio: 'pipe' })
await new Promise((resolve) => server.stdout.once('data', resolve))

const results = []
const record = (name, ok, detail = '') => results.push({ name, ok, detail })
// Mit BROWSER_URL (z. B. http://127.0.0.1:9333) an einen laufenden Headless-Browser anbinden
const browser = process.env.BROWSER_URL
  ? await puppeteer.connect({ browserURL: process.env.BROWSER_URL, defaultViewport: null })
  : await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox'] })

async function open(url, viewport, { reduced = false, scheme = 'light' } = {}) {
  const page = await browser.newPage()
  await page.setViewport(viewport)
  await page.emulateMediaFeatures([
    { name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' },
    { name: 'prefers-color-scheme', value: scheme },
  ])
  const external = []
  page.on('request', (request) => {
    if (!request.url().startsWith(base)) external.push(request.url())
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(url, { waitUntil: 'networkidle0' })
  return { page, external, errors }
}

const layoutAudit = (page) =>
  page.evaluate(() => {
    const overflow = document.documentElement.scrollWidth - innerWidth
    const small = []
    for (const el of document.querySelectorAll('a, button')) {
      const style = getComputedStyle(el)
      if (style.visibility === 'hidden' || el.closest('[hidden]') || el.offsetParent === null) continue
      if (el.classList.contains('skip-link')) continue
      const r = el.getBoundingClientRect()
      if (r.width < 44 || r.height < 44) small.push(`${el.textContent.trim().slice(0, 30) || el.getAttribute('aria-label')} ${Math.round(r.width)}x${Math.round(r.height)}`)
    }
    return { overflow, small }
  })

// Desktop und Mobil, alle Seiten
for (const [label, viewport] of [
  ['desktop', { width: 1440, height: 900 }],
  ['mobile', { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
]) {
  for (const route of ['', 'projekte/', 'pfotenfinder/', 'impressum/', 'datenschutz/']) {
    const { page, external, errors } = await open(base + route, viewport, { reduced: true })
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready
      const loaded = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, ''))
      return {
        loaded: [...new Set(loaded)],
        quicksand: document.fonts.check('600 16px "Quicksand"'),
        caveat: document.fonts.check('700 32px "Caveat"'),
      }
    })
    const audit = await layoutAudit(page)
    const name = `${label} /${route}`
    record(`${name} fonts`, fonts.quicksand && fonts.caveat && fonts.loaded.includes('Quicksand'), JSON.stringify(fonts))
    record(`${name} no horizontal overflow`, audit.overflow <= 0, `${audit.overflow}px`)
    record(`${name} targets >= 44px`, audit.small.length === 0, audit.small.join(', '))
    record(`${name} no external requests`, external.length === 0, external.join(', '))
    record(`${name} no script errors`, errors.length === 0, errors.join(' | '))
    record(`${name} no cookies`, (await page.cookies()).length === 0)
    // Einmal durchscrollen, damit lazy geladene Bilder im Ganzseiten-Screenshot erscheinen
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) {
        scrollTo(0, y)
        await new Promise((r) => setTimeout(r, 60))
      }
      scrollTo(0, 0)
    })
    await page.waitForNetworkIdle({ idleTime: 300 })
    const broken = await page.evaluate(() =>
      [...document.images].filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.currentSrc || img.src),
    )
    record(`${name} all images loaded`, broken.length === 0, broken.join(', '))
    const file = `${label}-${route.replace(/\//g, '') || 'home'}.png`
    await page.screenshot({ path: path.join(out, file), fullPage: true })
    if (route === '') {
      const firstView = await page.evaluate(() => {
        const visible = (el) => {
          const r = el.getBoundingClientRect()
          return r.bottom <= innerHeight && r.top >= 0
        }
        return {
          name: visible(document.querySelector('#hero-name')),
          role: visible(document.querySelector('.hero__role')),
          cta: visible(document.querySelector('.hero__content .btn--primary')),
        }
      })
      record(`${name} hero essentials in first viewport`, firstView.name && firstView.role && firstView.cta, JSON.stringify(firstView))
      await page.screenshot({ path: path.join(out, `${label}-home-first.png`) })
    }
    await page.close()
  }
}

// Motion: Hero-Entrance, Reveal nach Scrollen, Stabilität, reduzierte Bewegung
{
  const { page } = await open(base, { width: 1440, height: 900 })
  const hero = await page.evaluate(() =>
    document.getAnimations().filter((a) => a.animationName?.startsWith('hero')).length,
  )
  record('motion hero entrance runs on load', hero >= 5, `${hero} animations`)
  await new Promise((r) => setTimeout(r, 900))
  const prepared = await page.evaluate(() => {
    const el = document.querySelector('#werdegang [data-reveal]')
    return { played: el.dataset.revealPlayed ?? null, opacity: getComputedStyle(el).opacity }
  })
  record('motion below-fold reveal prepared hidden', prepared.played === null && Number(prepared.opacity) < 0.05, JSON.stringify(prepared))
  await page.evaluate(() => document.querySelector('#werdegang').scrollIntoView())
  await new Promise((r) => setTimeout(r, 1000))
  const revealed = await page.evaluate(() => {
    const el = document.querySelector('#werdegang [data-reveal]')
    return { played: el.dataset.revealPlayed, opacity: getComputedStyle(el).opacity }
  })
  record('motion reveal plays after scroll', revealed.played === 'true' && Number(revealed.opacity) === 1, JSON.stringify(revealed))
  // Schnell hoch und runter scrollen, zweimal
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
    await new Promise((r) => setTimeout(r, 120))
    await page.evaluate(() => scrollTo(0, 0))
    await new Promise((r) => setTimeout(r, 120))
  }
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  await new Promise((r) => setTimeout(r, 1200))
  await page.setViewport({ width: 1000, height: 800 })
  await new Promise((r) => setTimeout(r, 300))
  const stable = await page.evaluate(() =>
    [...document.querySelectorAll('[data-reveal]')].filter((el) => Number(getComputedStyle(el).opacity) < 0.99).length,
  )
  record('motion all reveals visible after rapid scroll and resize', stable === 0, `${stable} hidden`)
  await page.close()
}
{
  const { page } = await open(base, { width: 1440, height: 900 })
  await page.evaluate(() => scrollTo(0, 2600))
  await page.reload({ waitUntil: 'networkidle0' })
  await new Promise((r) => setTimeout(r, 300))
  const midReload = await page.evaluate(() => {
    const hidden = []
    for (const el of document.querySelectorAll('[data-reveal]')) {
      const r = el.getBoundingClientRect()
      if (r.top < innerHeight && r.bottom > 0 && Number(getComputedStyle(el).opacity) < 0.99) hidden.push(el.className)
    }
    return { y: scrollY, hidden }
  })
  record('motion reload at mid scroll keeps visible content visible', midReload.hidden.length === 0, JSON.stringify(midReload))
  await page.close()
}
{
  const { page } = await open(base, { width: 1440, height: 900 }, { reduced: true })
  const state = await page.evaluate(() => ({
    running: document.getAnimations().length,
    hidden: [...document.querySelectorAll('[data-reveal], [data-hero]')].filter((el) => Number(getComputedStyle(el).opacity) < 0.99).length,
  }))
  record('motion reduced: no animations, all visible', state.running === 0 && state.hidden === 0, JSON.stringify(state))
  await page.close()
}
{
  // Hero: Winken einmal nach dem Laden, danach bei Hover
  const { page } = await open(base, { width: 1440, height: 900 })
  await new Promise((r) => setTimeout(r, 400))
  const onLoad = await page.evaluate(() => {
    const art = document.querySelector('[data-motion="load"]')
    return { playing: art.classList.contains('is-playing'), wave: getComputedStyle(art.querySelector('.art__wave')).animationName }
  })
  record('hero wave plays after page load', onLoad.playing && onLoad.wave === 'art-wave', JSON.stringify(onLoad))
  await new Promise((r) => setTimeout(r, 2200))
  const waveRest = await page.evaluate(() => document.querySelector('[data-motion="load"]').classList.contains('is-playing'))
  record('hero wave returns to rest', waveRest === false)
  const heroBox = await page.evaluate(() => {
    const r = document.querySelector('[data-motion="load"]').getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  })
  await page.mouse.move(heroBox.x, heroBox.y)
  await new Promise((r) => setTimeout(r, 150))
  const waveHover = await page.evaluate(() => document.querySelector('[data-motion="load"]').classList.contains('is-playing'))
  record('hero wave plays on hover', waveHover)
  await page.close()
}
{
  // „Über mich“: Streicheln beim ersten Sichtbarwerden und bei Hover, danach Ruhezustand
  const { page } = await open(base, { width: 1440, height: 900 })
  await page.evaluate(() => document.querySelector('[data-motion="view"]').scrollIntoView({ block: 'center' }))
  await new Promise((r) => setTimeout(r, 1600))
  const onView = await page.evaluate(() => {
    const art = document.querySelector('[data-motion="view"]')
    return { playing: art.classList.contains('is-playing'), arm: getComputedStyle(art.querySelector('.art__pet')).animationName }
  })
  record('pet animation plays once when illustration enters view', onView.playing && onView.arm === 'art-pet', JSON.stringify(onView))
  await page.screenshot({ path: path.join(out, 'desktop-about-petting.png') })
  await new Promise((r) => setTimeout(r, 3200))
  const rest = await page.evaluate(() => document.querySelector('[data-motion="view"]').classList.contains('is-playing'))
  record('pet animation returns to rest', rest === false)
  const box = await page.evaluate(() => {
    const r = document.querySelector('[data-motion="view"]').getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  })
  await page.mouse.move(box.x, box.y)
  await new Promise((r) => setTimeout(r, 150))
  const onHover = await page.evaluate(() => document.querySelector('[data-motion="view"]').classList.contains('is-playing'))
  record('pet animation plays on hover', onHover)
  await page.close()
}
{
  // Reduzierte Bewegung während der Wiedergabe umschalten
  const { page } = await open(base, { width: 1440, height: 900 })
  await page.evaluate(() => document.querySelector('#werdegang').scrollIntoView())
  await new Promise((r) => setTimeout(r, 100))
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await new Promise((r) => setTimeout(r, 200))
  const hidden = await page.evaluate(() =>
    [...document.querySelectorAll('[data-reveal]')].filter((el) => Number(getComputedStyle(el).opacity) < 0.99).length,
  )
  record('motion reduced toggled during playback restores visibility', hidden === 0, `${hidden} hidden`)
  await page.close()
}

// Sprache und Theme
{
  const { page } = await open(base + '?lang=en', { width: 1440, height: 900 }, { reduced: true })
  await new Promise((r) => setTimeout(r, 300))
  const en = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    role: document.querySelector('.hero__role').textContent,
    link: document.querySelector('a[href^="pfotenfinder/"]').getAttribute('href'),
    projects: document.querySelector('#case-study a[href^="projekte/"]').getAttribute('href'),
    mail: document.querySelector('a[data-mail]').href.startsWith('mailto:'),
  }))
  record('i18n ?lang=en sets lang and English text', en.lang === 'en' && en.role.startsWith('Product designer') && en.link.includes('lang=en') && en.projects.includes('lang=en'), JSON.stringify(en))
  record('mail link assembled in browser', en.mail)
  const langLinks = await page.evaluate(() =>
    [...document.querySelectorAll('.site-header__inner [data-lang]')].map((a) => ({ tag: a.tagName, lang: a.dataset.lang, current: a.getAttribute('aria-current') })),
  )
  record('language switch: links, current language marked with aria-current', langLinks.every((l) => l.tag === 'A') && langLinks.find((l) => l.lang === 'en').current === 'page' && langLinks.find((l) => l.lang === 'de').current === null, JSON.stringify(langLinks))
  await page.click('.site-header__inner [data-lang="de"]')
  await new Promise((r) => setTimeout(r, 200))
  const de = await page.evaluate(() => ({ lang: document.documentElement.lang, url: location.search, role: document.querySelector('.hero__role').textContent }))
  record('i18n switch back to German', de.lang === 'de' && de.url === '' && de.role.startsWith('Product Designerin'), JSON.stringify(de))
  await page.click('.site-header__inner [data-theme-value="dark"]')
  const dark = await page.evaluate(() => ({ theme: document.documentElement.dataset.theme, bg: getComputedStyle(document.body).backgroundColor }))
  record('theme toggle switches to dark', dark.theme === 'dark', JSON.stringify(dark))
  await new Promise((r) => setTimeout(r, 300))
  await page.screenshot({ path: path.join(out, 'desktop-home-dark.png'), fullPage: true })
  const storage = await page.evaluate(() => localStorage.length + sessionStorage.length)
  record('no web storage used', storage === 0)
  await page.close()
}

// Rechtstext: je Sprache ein ganzer Block, der andere ist ausgeblendet
{
  const { page } = await open(base + 'datenschutz/?lang=en', { width: 1440, height: 900 }, { reduced: true })
  await new Promise((r) => setTimeout(r, 300))
  const blocks = () =>
    page.evaluate(() => ({
      de: document.querySelector('[data-lang-block="de"]').hidden,
      en: document.querySelector('[data-lang-block="en"]').hidden,
      mail: [...document.querySelectorAll('[data-lang-block] a[data-mail]')].every((a) => a.href.startsWith('mailto:')),
    }))
  const en = await blocks()
  record('privacy ?lang=en shows only the English legal text', en.de === true && en.en === false && en.mail, JSON.stringify(en))
  await page.click('.site-header__inner [data-lang="de"]')
  await new Promise((r) => setTimeout(r, 200))
  const de = await blocks()
  record('privacy switch to German shows only the German legal text', de.de === false && de.en === true, JSON.stringify(de))
  await page.close()
}
{
  const { page } = await open(base, { width: 390, height: 844, isMobile: true, hasTouch: true }, { reduced: true, scheme: 'dark' })
  await page.click('[data-menu-toggle]')
  const open1 = await page.evaluate(() => !document.querySelector('[data-menu-panel]').hidden)
  await page.keyboard.press('Escape')
  const closed = await page.evaluate(() => ({ hidden: document.querySelector('[data-menu-panel]').hidden, focus: document.activeElement.matches('[data-menu-toggle]') }))
  record('mobile menu opens and closes with Escape, focus returns', open1 && closed.hidden && closed.focus, JSON.stringify(closed))
  await page.screenshot({ path: path.join(out, 'mobile-home-dark-first.png') })
  await page.close()
}

if (process.env.BROWSER_URL) await browser.disconnect()
else await browser.close()
server.kill()

let failed = 0
for (const { name, ok, detail } of results) {
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail && !ok ? `  ${detail}` : ''}`)
}
console.log(`${results.length - failed}/${results.length} passed`)
process.exit(failed ? 1 : 0)
