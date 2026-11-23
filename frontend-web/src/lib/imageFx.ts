/**
 * Chargement des images : tant qu’une photo n’est pas téléchargée, son cadre affiche un fond
 * « squelette » pulsé ; elle apparaît ensuite en fondu. Désactivé pour la recette visuelle (/screen).
 */
/** `/media/…/x.png|jpg` → `/media/…/x.webp` (médias convertis en WebP le 23/11). */
export function modernMedia(src: string) {
  return src.startsWith('/media/') ? src.replace(/\.(png|jpe?g)$/i, '.webp') : src
}

export function watchImages() {
  if (location.pathname.startsWith('/screen')) return
  const root = document.documentElement
  root.classList.add('bn-imgfx')
  const mark = (img: HTMLImageElement) => {
    if (!img.classList.contains('is-loaded')) img.classList.add('is-loaded')
  }
  const onDone = (e: Event) => {
    if (e.target instanceof HTMLImageElement) mark(e.target)
  }
  document.addEventListener('load', onDone, true)
  document.addEventListener('error', (e) => {
    const img = e.target
    if (!(img instanceof HTMLImageElement)) return
    // Anciennes adresses (.png/.jpg) gardées dans le navigateur : les médias sont passés en WebP le 23/11.
    const src = img.getAttribute('src') || ''
    const webp = modernMedia(src)
    if (webp !== src) img.setAttribute('src', webp)
    else mark(img)
  }, true)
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
        // `class` réécrit par React : la marque saute alors que l’image est prête → on la remet.
        if (m.attributeName === 'class') {
          if (m.target.complete && m.target.naturalWidth) mark(m.target)
        } else if (!m.target.complete) m.target.classList.remove('is-loaded')
        // Nouvelle source : on réaffiche le squelette jusqu’au chargement.
        else mark(m.target)
      } else m.addedNodes.forEach(scan)
    }
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['src', 'class'] })
}
