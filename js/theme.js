// Hell/Dunkel: Standard aus prefers-color-scheme, manueller Wechsel nur für diese Sitzung (keine Speicherung).

const media = matchMedia('(prefers-color-scheme: dark)')

const activeTheme = () => document.documentElement.dataset.theme || (media.matches ? 'dark' : 'light')

function sync() {
  const theme = activeTheme()
  for (const group of document.querySelectorAll('[data-theme-toggle]')) {
    group.dataset.active = theme === 'dark' ? '1' : '0'
    for (const button of group.querySelectorAll('[data-theme-value]')) {
      button.setAttribute('aria-pressed', String(button.dataset.themeValue === theme))
    }
  }
}

export function installTheme() {
  for (const button of document.querySelectorAll('[data-theme-value]')) {
    button.addEventListener('click', () => {
      document.documentElement.dataset.theme = button.dataset.themeValue
      sync()
    })
  }
  media.addEventListener('change', () => {
    if (!document.documentElement.dataset.theme) sync()
  })
  sync()
}
