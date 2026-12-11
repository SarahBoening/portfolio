// Einmalige Scroll-Reveals (rise, media) und die Wave-Linie des Werdegangs.
// CSS lässt alles sichtbar; nur Elemente unterhalb des Viewports werden vorbereitet.

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
const EASE_IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)'
const MAX_DELAY = 240

const keyframesFor = (type) => {
  const from = type === 'media' ? 'scale(1.04)' : type === 'slide' ? 'translateX(-12px)' : 'translateY(16px)'
  return [
    { opacity: 0, transform: from },
    { opacity: 1, transform: 'none' },
  ]
}

export function installReferenceReveals(root = document) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const animations = new Map()
  let active = true
  const elements = [...root.querySelectorAll('[data-reveal]')]
  const finish = (element) => {
    element.dataset.revealPlayed = 'true'
    animations.get(element)?.cancel()
    animations.delete(element)
  }
  const observer =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (entries) => {
            if (!active) return
            for (const entry of entries) {
              if (!entry.isIntersecting) continue
              const element = entry.target
              observer.unobserve(element)
              element.dataset.revealPlayed = 'true'
              if (reduced.matches || document.visibilityState === 'hidden' || entry.boundingClientRect.bottom <= 0)
                finish(element)
              else animations.get(element)?.play()
            }
          },
          { threshold: 0, rootMargin: '0px 0px 96px 0px' },
        )
      : undefined
  const stop = () => {
    observer?.disconnect()
    elements.forEach(finish)
  }
  const onPreference = () => {
    if (reduced.matches) stop()
  }
  reduced.addEventListener('change', onPreference)
  for (const element of elements) {
    if (element.dataset.revealPlayed === 'true') continue
    const rect = element.getBoundingClientRect()
    if (reduced.matches || !observer || !element.animate || rect.top < innerHeight || document.visibilityState === 'hidden') {
      finish(element)
      continue
    }
    const type = element.dataset.reveal
    const delay = Math.min(Number(element.dataset.revealDelay || 0), MAX_DELAY)
    const animation = element.animate(keyframesFor(type), {
      duration: type === 'media' ? 680 : 560,
      delay,
      easing: EASE,
      fill: 'backwards',
    })
    animation.pause()
    animation.onfinish = () => finish(element)
    animations.set(element, animation)
    observer.observe(element)
  }
  return () => {
    active = false
    observer?.disconnect()
    for (const animation of animations.values()) {
      animation.onfinish = null
      animation.cancel()
    }
    animations.clear()
    reduced.removeEventListener('change', onPreference)
  }
}

// Wave-Reveal: Die Akzentlinie der Zeitleiste zeichnet sich einmal von der Vergangenheit zur Gegenwart.
export function installTimelineWave(root = document) {
  const timeline = root.querySelector('[data-timeline]')
  if (!timeline || typeof IntersectionObserver !== 'function') return () => {}
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const paths = [...timeline.querySelectorAll('.timeline__line path')]
  if (reduced.matches || timeline.getBoundingClientRect().top < innerHeight) return () => {}

  const animations = paths.map((path) => {
    const animation = path.animate(
      [
        { strokeDasharray: '1 1', strokeDashoffset: 1 },
        { strokeDasharray: '1 1', strokeDashoffset: 0 },
      ],
      { duration: 780, easing: EASE_IN_OUT, fill: 'backwards' },
    )
    animation.pause()
    return animation
  })
  const cancelAll = () => animations.forEach((animation) => animation.cancel())
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observer.disconnect()
      if (reduced.matches) cancelAll()
      else animations.forEach((animation) => animation.play())
    },
    { threshold: 0, rootMargin: '0px 0px 96px 0px' },
  )
  observer.observe(timeline)
  const onPreference = () => {
    if (reduced.matches) {
      observer.disconnect()
      cancelAll()
    }
  }
  reduced.addEventListener('change', onPreference)
  return () => {
    observer.disconnect()
    cancelAll()
    reduced.removeEventListener('change', onPreference)
  }
}
