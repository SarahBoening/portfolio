// Sprachwechsel DE/EN ohne Cookies und ohne Speicher: Deutsch steht im HTML,
// Englisch kommt aus i18n/en.json. Die Wahl lebt nur in der URL (?lang=en).

const originals = new WeakMap()
let english = null

const root = () => document.documentElement.dataset.root || ''

export const currentLang = () => (new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'de')

async function loadEnglish() {
  if (english) return english
  const response = await fetch(`${root()}i18n/en.json`)
  if (!response.ok) throw new Error(`en.json: ${response.status}`)
  english = await response.json()
  return english
}

function remember(element) {
  if (originals.has(element)) return originals.get(element)
  const record = { text: element.dataset.i18n ? element.textContent : null, attrs: {} }
  for (const [attr] of parseAttrs(element)) record.attrs[attr] = element.getAttribute(attr)
  originals.set(element, record)
  return record
}

function parseAttrs(element) {
  const spec = element.dataset.i18nAttr
  if (!spec) return []
  return spec.split(';').map((pair) => pair.split(':').map((part) => part.trim()))
}

function applyStrings(dictionary) {
  for (const element of document.querySelectorAll('[data-i18n], [data-i18n-attr]')) {
    const record = remember(element)
    if (element.dataset.i18n) {
      const value = dictionary ? dictionary[element.dataset.i18n] : record.text
      if (typeof value === 'string') element.textContent = value
    }
    for (const [attr, key] of parseAttrs(element)) {
      const value = dictionary ? dictionary[key] : record.attrs[attr]
      if (typeof value === 'string') element.setAttribute(attr, value)
    }
  }
}

// Lange Rechtstexte stehen als ganzer Block je Sprache im HTML (data-lang-block), nicht in en.json.
function updateBlocks(lang) {
  for (const block of document.querySelectorAll('[data-lang-block]')) block.hidden = block.dataset.langBlock !== lang
}

function updateLinks(lang) {
  for (const link of document.querySelectorAll('a[data-internal]')) {
    const base = link.dataset.href ?? link.getAttribute('href')
    link.dataset.href = base
    if (base.startsWith('#')) continue
    const [path, hash] = base.split('#')
    const query = lang === 'en' ? '?lang=en' : ''
    link.setAttribute('href', `${path}${query}${hash ? `#${hash}` : ''}`)
  }
}

function updateToggles(lang) {
  for (const group of document.querySelectorAll('[data-lang-toggle]')) {
    group.dataset.active = lang === 'en' ? '1' : '0'
    // Die aktuelle Sprache bleibt ein fokussierbarer Link auf die Seite selbst (Ergebnis Screenreader-Test)
    for (const link of group.querySelectorAll('[data-lang]')) {
      if (link.dataset.lang === lang) link.setAttribute('aria-current', 'page')
      else link.removeAttribute('aria-current')
    }
  }
}

export async function setLanguage(lang, { updateUrl = true } = {}) {
  let dictionary = null
  if (lang === 'en') {
    try {
      dictionary = await loadEnglish()
    } catch (error) {
      console.warn('Englische Texte konnten nicht geladen werden.', error)
      lang = 'de'
    }
  }
  applyStrings(dictionary)
  document.documentElement.lang = lang
  updateBlocks(lang)
  updateToggles(lang)
  updateLinks(lang)
  if (updateUrl) {
    const url = new URL(location.href)
    if (lang === 'en') url.searchParams.set('lang', 'en')
    else url.searchParams.delete('lang')
    history.replaceState(history.state, '', url)
  }
}

export function installLanguage() {
  for (const link of document.querySelectorAll('[data-lang]')) {
    link.addEventListener('click', (event) => {
      event.preventDefault()
      setLanguage(link.dataset.lang)
    })
  }
  return setLanguage(currentLang(), { updateUrl: false })
}
