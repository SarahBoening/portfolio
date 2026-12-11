// Setzt die E-Mail-Adresse erst im Browser zusammen, damit sie nicht als Klartext im HTML steht.

export function installMailLinks() {
  for (const link of document.querySelectorAll('a[data-mail]')) {
    const { user, domain } = link.dataset
    if (user && domain) link.href = `mailto:${user}@${domain}`
  }
  for (const target of document.querySelectorAll('[data-mail-text]')) {
    const { user, domain } = target.dataset
    if (user && domain) target.textContent = `${user}@${domain}`
  }
}
