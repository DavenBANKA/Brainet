/**
 * Page de garde : le logo statique d’index.html (#bn-boot) reste affiché, sans être remplacé,
 * tant qu’un écran d’attente (page de lancement, chargement d’une route) est monté.
 * Il n’est retiré qu’une fois la vraie page peinte : le logo ne « clignote » plus.
 */
let holds = 0
let timer = 0
let released = false

function release() {
  if (released) return
  released = true
  document.documentElement.classList.remove('bn-booting')
  document.getElementById('bn-boot')?.remove()
}

export function scheduleBootRelease(delay = 60) {
  if (released) return
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    if (holds === 0) release()
  }, delay)
}

/** À appeler dans un `useEffect` : renvoie la fonction de libération. */
export function holdBoot() {
  holds += 1
  window.clearTimeout(timer)
  return () => {
    holds = Math.max(0, holds - 1)
    scheduleBootRelease()
  }
}

/** Filet de sécurité : jamais plus de 10 s de page de garde. */
export function bootSafety() {
  window.setTimeout(release, 10000)
}
