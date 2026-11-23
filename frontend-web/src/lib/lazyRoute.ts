import { lazy, type ComponentType } from 'react'

type Loader = () => Promise<{ default: ComponentType<never> }>
const loaders: Loader[] = []

/** `React.lazy` + préchargement : les écrans sont téléchargés en tâche de fond après le premier affichage. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyRoute<T extends ComponentType<any>>(load: () => Promise<{ default: T }>, preload = true) {
  if (preload) loaders.push(load as unknown as Loader)
  return lazy(load)
}

let started = false
export function preloadRoutes() {
  if (started || typeof window === 'undefined') return
  started = true
  const run = () => loaders.reduce((p, l) => p.then(() => l().then(() => undefined, () => undefined)), Promise.resolve())
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback
  const start = () => (idle ? idle(run, { timeout: 2000 }) : setTimeout(run, 600))
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
}
