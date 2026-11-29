/**
 * Anti-robot Cloudflare Turnstile (connexion, inscription, mot de passe oublié).
 * Le jeton obtenu est envoyé à l'API dans l'en-tête `CF-Turnstile-Response`.
 * Sans clé publique (développement), le composant n'affiche rien.
 */
import { useEffect, useRef, useState } from 'react'
import { setTurnstileToken as setCurrent } from '../lib/turnstile'

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string
      reset: (id?: string) => void
      remove: (id?: string) => void
    }
  }
}

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
let scriptPromise: Promise<void> | null = null

function loadScript() {
  if (window.turnstile) return Promise.resolve()
  scriptPromise ||= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('turnstile'))
    document.head.appendChild(s)
  })
  return scriptPromise
}

export function TurnstileBox({ field }: { field?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [token, setToken] = useState('')
  useEffect(() => {
    if (!SITE_KEY || !box.current) return
    let id: string | undefined
    let cancelled = false
    loadScript()
      .then(() => {
        if (cancelled || !box.current || !window.turnstile) return
        id = window.turnstile.render(box.current, {
          sitekey: SITE_KEY,
          theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
          language: 'fr',
          size: 'flexible',
          callback: (t: string) => { setCurrent(t); setToken(t) },
          'expired-callback': () => { setCurrent(''); setToken('') },
          'error-callback': () => { setCurrent(''); setToken('') },
        })
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
      if (id && window.turnstile) window.turnstile.remove(id)
      setCurrent('')
    }
  }, [])
  if (!SITE_KEY) return null
  return (
    <div className="auth-turnstile" style={{ margin: '12px 0', minHeight: 65 }}>
      <div ref={box} />
      {field ? <input type="hidden" name={field} value={token} /> : null}
    </div>
  )
}
