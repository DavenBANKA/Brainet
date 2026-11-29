/**
 * Petit cache de requêtes pour les écrans : chargement, erreur, rafraîchissement.
 * Les réponses sont gardées en mémoire par clé (navigation instantanée au retour
 * sur un écran), puis rafraîchies en arrière-plan.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'

type Entry = { data?: unknown; error?: Error; at: number; promise?: Promise<unknown> }
const cache = new Map<string, Entry>()
const listeners = new Map<string, Set<() => void>>()
/** Dernier chargeur connu par clé : permet de rafraîchir sans écran monté (temps réel). */
const fetchers = new Map<string, () => Promise<unknown>>()

function emit(key: string) {
  listeners.get(key)?.forEach((l) => l())
}

/** Invalide une ou plusieurs entrées (préfixe) puis relance les écrans concernés. */
export function invalidate(prefix: string) {
  for (const key of [...cache.keys()]) {
    if (key === prefix || key.startsWith(prefix)) {
      cache.delete(key)
      emit(key)
    }
  }
}

/**
 * Recharge en arrière-plan les entrées dont la clé commence par le préfixe, en gardant
 * l'affichage actuel (pas de squelette) : utilisé par les événements temps réel.
 */
export function revalidate(prefix: string) {
  for (const [key, e] of cache) {
    if (key !== prefix && !key.startsWith(prefix)) continue
    const run = fetchers.get(key)
    if (!run || e.promise) { e.at = 0; continue }
    const promise = run()
      .then((data) => cache.set(key, { data, at: Date.now() }))
      .catch(() => { const cur = cache.get(key); if (cur) { cur.at = 0; cur.promise = undefined } })
      .finally(() => { const cur = cache.get(key); if (cur) cur.promise = undefined; emit(key) })
    cache.set(key, { ...e, promise })
  }
}

/** Applique une mise à jour à toutes les entrées dont la clé commence par l'un des préfixes. */
export function mutateMatching(prefixes: string[], update: (data: unknown) => unknown) {
  for (const [key, e] of cache) {
    if (!prefixes.some((p) => key.startsWith(p)) || e.data === undefined) continue
    cache.set(key, { ...e, data: update(e.data) })
    emit(key)
  }
}

/** Modifie une entrée en mémoire (mise à jour optimiste). */
export function mutateCache<T>(key: string, update: (prev: T | undefined) => T | undefined) {
  const e = cache.get(key) || { at: Date.now() }
  cache.set(key, { ...e, data: update(e.data as T | undefined) })
  emit(key)
}

export type ApiState<T> = {
  data: T | undefined
  error: Error | undefined
  loading: boolean
  refresh: () => void
  setData: (update: (prev: T | undefined) => T | undefined) => void
}

/**
 * `key` null = pas de requête (paramètre manquant).
 * `staleMs` : au-delà, la donnée en cache est rechargée en arrière-plan.
 */
export function useApi<T>(key: string | null, fetcher: () => Promise<T>, staleMs = 30_000): ApiState<T> {
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher
  if (key) fetchers.set(key, () => fetcherRef.current())
  const [, force] = useState(0)

  const subscribe = useCallback(
    (l: () => void) => {
      if (!key) return () => undefined
      if (!listeners.has(key)) listeners.set(key, new Set())
      listeners.get(key)!.add(l)
      return () => listeners.get(key)?.delete(l)
    },
    [key],
  )
  const entry = useSyncExternalStore(subscribe, () => (key ? cache.get(key) : undefined))

  const load = useCallback(() => {
    if (!key) return
    const current = cache.get(key)
    if (current?.promise) return
    const promise = fetcherRef
      .current()
      .then((data) => cache.set(key, { data, at: Date.now() }))
      .catch((error: Error) => cache.set(key, { ...cache.get(key), error, at: Date.now(), promise: undefined }))
      .finally(() => {
        const e = cache.get(key)
        if (e) e.promise = undefined
        emit(key)
        force((n) => n + 1)
      })
    cache.set(key, { ...(current || { at: 0 }), promise, error: undefined })
    emit(key)
  }, [key])

  useEffect(() => {
    if (!key) return
    const e = cache.get(key)
    if (!e || (!e.promise && Date.now() - e.at > staleMs)) load()
  }, [key, load, staleMs])

  return {
    data: entry?.data as T | undefined,
    error: entry?.data === undefined ? entry?.error : undefined,
    loading: Boolean(key) && entry?.data === undefined && !entry?.error,
    refresh: () => {
      if (!key) return
      const e = cache.get(key)
      if (e) e.at = 0
      load()
    },
    setData: (update) => key && mutateCache<T>(key, update),
  }
}
