/**
 * État local de l’application (mode démo / en attendant le backend) :
 * abonnements, j’aime, favoris, réglages, messages envoyés… conservés dans le navigateur.
 * Chaque valeur est rangée sous une clé ; les composants s’y abonnent avec useStored / useFlag.
 */
import { useCallback, useSyncExternalStore } from 'react'
import { prefStorage } from './consent'

const STORAGE_KEY = 'brainet-etat-v1'
type State = Record<string, unknown>

function load(): State {
  try {
    const raw = prefStorage.get(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as State) : {}
  } catch {
    return {}
  }
}

let state: State = load()
const listeners = new Set<() => void>()

function emit() {
  try {
    prefStorage.set(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* stockage indisponible : l’état reste en mémoire */
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function readStored<T>(key: string, initial: T): T {
  return key in state ? (state[key] as T) : initial
}

export function writeStored<T>(key: string, value: T) {
  state = { ...state, [key]: value }
  emit()
}

/** Valeur persistante partagée entre tous les écrans. */
export function useStored<T>(key: string, initial: T): [T, (next: T | ((prev: T) => T)) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => (key in state ? (state[key] as T) : initial),
    () => initial,
  )
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = readStored(key, initial)
      writeStored(key, typeof next === 'function' ? (next as (p: T) => T)(prev) : next)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  )
  return [value, set]
}

/** Interrupteur persistant (suivre, aimer, enregistrer…) : [actif, basculer]. */
export function useFlag(key: string, initial = false): [boolean, () => void, (v: boolean) => void] {
  const [value, set] = useStored<boolean>(key, initial)
  const toggle = useCallback(() => set((v) => !v), [set])
  return [value, toggle, set]
}

/** Liste persistante (commentaires, messages envoyés, personnes bloquées…). */
export function useList<T>(key: string, initial: T[] = []) {
  const [items, set] = useStored<T[]>(key, initial)
  const add = useCallback((item: T) => set((l) => [...l, item]), [set])
  const remove = useCallback((pred: (item: T) => boolean) => set((l) => l.filter((i) => !pred(i))), [set])
  return { items, set, add, remove }
}

/* ───────── Notifications éphémères (toasts) ───────── */

export type Toast = { id: number; text: string }
let toasts: Toast[] = []
const toastListeners = new Set<() => void>()
let nextId = 1

export function toast(text: string) {
  const id = nextId++
  toasts = [...toasts, { id, text }]
  toastListeners.forEach((l) => l())
  window.setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id)
    toastListeners.forEach((l) => l())
  }, 2600)
}

export function useToasts(): Toast[] {
  return useSyncExternalStore(
    (l) => {
      toastListeners.add(l)
      return () => toastListeners.delete(l)
    },
    () => toasts,
    () => toasts,
  )
}

/** Copie dans le presse-papiers avec confirmation. */
export async function copyText(text: string, done = 'Lien copié') {
  try {
    await navigator.clipboard.writeText(text)
    toast(done)
  } catch {
    toast('Copie impossible dans ce navigateur')
  }
}

export function appUrl(path: string) {
  return `${window.location.origin}${path}`
}

/* ───────── Raccourcis métier ───────── */

/** Abonnement à une personne (clé partagée par tous les écrans : fil, profils, recherche, Reels…). */
export function useFollow(personId: string, initial = false) {
  return useFlag(`suivi:${personId}`, initial)
}

/** Publications masquées depuis le menu « Masquer cette publication ». */
export function useHidden() {
  return useList<string>('masques')
}
