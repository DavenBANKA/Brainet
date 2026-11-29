/**
 * Temps réel de la console : flux SSE /admin/realtime/stream (signalements,
 * inscriptions, demandes d'assistance, activité de l'équipe, publications).
 * Reconnexion automatique ; `useRealtime` abonne un écran à des types d'événements.
 */
import { useEffect, useRef } from 'react'
import { authToken } from './api'

const BASE_URL = (import.meta.env.VITE_YANN_API_URL || import.meta.env.VITE_BRAINET_API_URL || 'http://localhost:3000/api').replace(/\/$/, '')
export type RealtimeEvent = { type: string; data: Record<string, unknown> }
type Handler = (e: RealtimeEvent) => void
const handlers = new Set<Handler>()
let controller: AbortController | null = null
let retry = 1000

async function connect() {
  const token = authToken()
  if (!token || controller) return
  const ctrl = new AbortController()
  controller = ctrl
  try {
    const res = await fetch(`${BASE_URL}/admin/realtime/stream`, { headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' }, signal: ctrl.signal, cache: 'no-store' })
    if (res.status === 401 || res.status === 403) { controller = null; return }
    if (!res.ok || !res.body) throw new Error(String(res.status))
    retry = 1000
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
    let buffer = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += value
      let i: number
      while ((i = buffer.indexOf('\n\n')) >= 0) {
        const block = buffer.slice(0, i)
        buffer = buffer.slice(i + 2)
        let type = 'message'
        const data: string[] = []
        for (const line of block.split('\n')) {
          if (line.startsWith('event:')) type = line.slice(6).trim()
          else if (line.startsWith('data:')) data.push(line.slice(5).trimStart())
        }
        if (!data.length) continue
        let parsed: Record<string, unknown> = {}
        try { parsed = JSON.parse(data.join('\n')) } catch { /* ignoré */ }
        for (const h of handlers) { try { h({ type, data: parsed }) } catch { /* isolé */ } }
      }
    }
  } catch {
    if (ctrl.signal.aborted) return
  } finally {
    if (controller === ctrl) controller = null
  }
  if (!ctrl.signal.aborted) {
    window.setTimeout(connect, retry)
    retry = Math.min(retry * 2, 30_000)
  }
}

export function stopRealtime() {
  controller?.abort()
  controller = null
}

/**
 * Abonne l'écran aux événements dont le type commence par l'un des préfixes ;
 * `debounceMs` regroupe les rafales (ex. tableau de bord).
 */
export function useRealtime(prefixes: string[], handler: Handler, debounceMs = 0) {
  const ref = useRef(handler)
  ref.current = handler
  const key = prefixes.join('|')
  useEffect(() => {
    let t: number | undefined
    const h: Handler = (e) => {
      if (!key.split('|').some((p) => e.type.startsWith(p))) return
      if (!debounceMs) return ref.current(e)
      window.clearTimeout(t)
      t = window.setTimeout(() => ref.current(e), debounceMs)
    }
    handlers.add(h)
    connect()
    return () => { handlers.delete(h); window.clearTimeout(t) }
  }, [key, debounceMs])
}
