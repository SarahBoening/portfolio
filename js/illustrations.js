// Animierte Illustrationen: Sarah winkt im Hero und krault im „Über mich“-Bild den Hund.
// data-motion="load" spielt einmal nach dem Laden, data-motion="view" einmal beim ersten Sichtbarwerden,
// danach jeweils bei Hover und beim Antippen. Die Bewegung selbst steckt in CSS (.is-playing)
// und ist dort an prefers-reduced-motion gebunden; data-motion-driver markiert die Ebene, deren Ende zählt.

const LOAD_DELAY = 700
const VIEW_DELAY = 700

export function installIllustrations(root = document) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  for (const art of root.querySelectorAll('[data-motion]')) {
    const driver = art.querySelector('[data-motion-driver]')
    if (!driver) continue
    const stop = () => art.classList.remove('is-playing')
    const play = () => {
      if (reduced.matches || art.classList.contains('is-playing')) return
      art.classList.add('is-playing')
    }
    driver.addEventListener('animationend', (event) => {
      if (event.target === driver) stop()
    })
    art.addEventListener('pointerenter', play)
    art.addEventListener('click', play)
    reduced.addEventListener('change', () => {
      if (reduced.matches) stop()
    })
    if (art.dataset.motion === 'load') playAfterLoad(art, play)
    if (art.dataset.motion === 'view') playWhenSeen(art, play)
  }
}

// Erst winken, wenn alle Ebenen dekodiert sind und der Hero-Einstieg fast durch ist
function playAfterLoad(art, play) {
  const layers = [...art.querySelectorAll('img')].map((img) => img.decode().catch(() => {}))
  Promise.all(layers).then(() => setTimeout(play, LOAD_DELAY))
}

function playWhenSeen(art, play) {
  if (typeof IntersectionObserver !== 'function') return
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observer.disconnect()
      setTimeout(play, VIEW_DELAY)
    },
    { threshold: 0.6 },
  )
  observer.observe(art)
}
