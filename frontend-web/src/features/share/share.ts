/** Ouvre la fenêtre « Partager via » (montée une seule fois par <ShareHost />). */
export type ShareRequest = { url: string; title?: string; text?: string }

export function shareVia(req: ShareRequest) {
  window.dispatchEvent(new CustomEvent<ShareRequest>('brainet:share', { detail: req }))
}

export function absoluteUrl(path: string) {
  return /^https?:/.test(path) ? path : `${window.location.origin}${path.startsWith('/') ? '' : '/'}${path}`
}
