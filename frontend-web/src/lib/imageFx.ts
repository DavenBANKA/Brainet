/**
 * Chargement des images : tant qu’une photo n’est pas téléchargée, son cadre affiche un fond
 * « squelette » pulsé ; elle apparaît ensuite en fondu. Désactivé pour la recette visuelle (/screen).
 */
export function watchImages() {
  if (location.pathname.startsWith('/screen')) return
  const root = document.documentElement
  root.classList.add('bn-imgfx')
  const mark = (img: HTMLImageElement) => img.classList.add('is-loaded')
  const onDone = (e: Event) => {
    if (e.target instanceof HTMLImageElement) mark(e.target)
  }
  document.addEventListener('load', onDone, true)
  document.addEventListener('error', onDone, true)
  const scan = (node: Node) => {
    if (node instanceof HTMLImageElement) {
      if (node.complete) mark(node)
    } else if (node instanceof Element) {
      node.querySelectorAll('img').forEach((img) => img.complete && mark(img))
    }
  }
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'attributes' && m.target instanceof HTMLImageElement) {
        // Nouvelle source : on réaffiche le squelette jusqu’au chargement.
        if (!m.target.complete) m.target.classList.remove('is-loaded')
        else mark(m.target)
      } else m.addedNodes.forEach(scan)
    }
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] })
}
