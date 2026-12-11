// Kopfzeile: Hintergrund nach dem Scrollen, Menü-Panel und aktiver Ankerlink.

export function installHeader() {
  const header = document.querySelector('[data-header]')
  if (!header) return
  const update = () => header.classList.toggle('is-scrolled', scrollY > 24)
  addEventListener('scroll', update, { passive: true })
  update()
}

export function installMenu() {
  const toggle = document.querySelector('[data-menu-toggle]')
  const panel = document.querySelector('[data-menu-panel]')
  if (!toggle || !panel) return

  const setOpen = (open, { focusToggle = false } = {}) => {
    toggle.setAttribute('aria-expanded', String(open))
    panel.hidden = !open
    if (!open && focusToggle) toggle.focus()
  }

  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'))
  panel.addEventListener('click', (event) => {
    if (event.target.closest('a:not([data-lang])')) setOpen(false)
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) setOpen(false, { focusToggle: true })
  })
  matchMedia('(min-width: 1100px)').addEventListener('change', (event) => {
    if (event.matches) setOpen(false)
  })
}

export function installActiveSection() {
  const links = [...document.querySelectorAll('a[data-nav]')]
  if (!links.length || typeof IntersectionObserver !== 'function') return
  const byId = new Map(links.map((link) => [link.getAttribute('href').slice(1), link]))
  const sections = [...byId.keys()].map((id) => document.getElementById(id)).filter(Boolean)
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        for (const link of links) link.removeAttribute('aria-current')
        byId.get(entry.target.id)?.setAttribute('aria-current', 'true')
      }
    },
    { rootMargin: '-45% 0px -50% 0px', threshold: 0 },
  )
  sections.forEach((section) => observer.observe(section))
}
