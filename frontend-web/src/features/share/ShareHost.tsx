/**
 * « Partager via » : WhatsApp, X, Facebook, Telegram, LinkedIn, Messenger, Reddit, e-mail, SMS,
 * copie du lien et partage du système. Icônes monochromes, sans couleur, dans une fenêtre centrée.
 */
import { Check, Copy, Mail, MessageSquareText, Share2, X as Close } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { copyText } from '../../lib/store'
import type { ShareRequest } from './share'
import './share.css'

const svg = (d: string) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor"><path d={d} /></svg>
)
const ICONS = {
  whatsapp: svg('M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24a8.2 8.2 0 0 1 8.24 8.25c0 4.54-3.7 8.23-8.24 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.43-.06-.13-.56-1.35-.76-1.84-.2-.49-.41-.42-.56-.43h-.48a.92.92 0 0 0-.66.31c-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.13.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.48-.28Z'),
  x: svg('M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.41l-5.8-7.59-6.64 7.59H.47l8.6-9.83L0 1.15h7.59l5.24 6.93Zm-1.29 19.5h2.04L6.49 3.24H4.3Z'),
  facebook: svg('M9.1 23.69v-7.98H6.63v-3.67H9.1v-1.58c0-4.09 1.85-5.98 5.86-5.98.4 0 .96.04 1.47.1.39.05.77.12 1.14.2v3.32l-.65-.03-.73-.01c-.71 0-1.26.1-1.68.31-.28.14-.52.36-.68.62-.26.42-.37 1-.37 1.75v1.3h3.92l-.39 2.1-.29 1.57h-3.25v8.24C19.4 23.24 24 18.18 24 12.04 24 5.42 18.63.04 12 .04S0 5.42 0 12.04c0 5.63 3.87 10.35 9.1 11.65Z'),
  telegram: svg('M23.91 3.79 20.3 20.84c-.25 1.21-.98 1.5-2 .94l-5.5-4.07-2.66 2.57c-.3.3-.55.56-1.1.56-.72 0-.6-.27-.84-.95L6.3 13.7l-5.45-1.7c-1.18-.35-1.19-1.16.26-1.75L22.37 2.05c.97-.43 1.9.24 1.54 1.74Z'),
  linkedin: svg('M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z'),
  messenger: svg('M12 0C5.24 0 0 4.95 0 11.64c0 3.5 1.43 6.52 3.77 8.61.2.18.31.42.32.68l.06 2.13a.96.96 0 0 0 1.35.85l2.38-1.05a.96.96 0 0 1 .64-.05c1.09.3 2.26.46 3.48.46 6.76 0 12-4.95 12-11.64S18.76 0 12 0Zm7.2 8.96-3.52 5.59a1.8 1.8 0 0 1-2.6.48l-2.8-2.1a.72.72 0 0 0-.87 0l-3.79 2.88c-.5.38-1.17-.22-.83-.76l3.52-5.59a1.8 1.8 0 0 1 2.6-.48l2.8 2.1c.26.2.61.2.87 0l3.79-2.88c.5-.38 1.17.22.83.76Z'),
  reddit: svg('M24 11.78a2.65 2.65 0 0 0-4.5-1.86 12.9 12.9 0 0 0-6.97-2.2l1.2-5.6 3.9.83a1.87 1.87 0 1 0 .19-.92l-4.36-.93a.47.47 0 0 0-.55.36l-1.33 6.25a12.95 12.95 0 0 0-7.06 2.2 2.65 2.65 0 1 0-2.92 4.33 5.2 5.2 0 0 0-.06.8c0 4.04 4.71 7.32 10.52 7.32 5.8 0 10.51-3.28 10.51-7.32 0-.27-.02-.53-.06-.8A2.65 2.65 0 0 0 24 11.78ZM6 13.65a1.87 1.87 0 1 1 3.74 0 1.87 1.87 0 0 1-3.74 0Zm10.47 4.96c-1.28 1.28-3.73 1.38-4.45 1.38-.72 0-3.18-.1-4.45-1.38a.49.49 0 0 1 .69-.69c.8.8 2.52 1.09 3.76 1.09 1.24 0 2.95-.29 3.76-1.09a.49.49 0 1 1 .69.69Zm-.33-3.09a1.87 1.87 0 1 1 0-3.74 1.87 1.87 0 0 1 0 3.74Z'),
}

type Target = { key: string; label: string; icon: ReactNode; href?: (u: string, t: string) => string; run?: () => void }

export function ShareHost() {
  const [req, setReq] = useState<ShareRequest | null>(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    const on = (e: Event) => { setCopied(false); setReq((e as CustomEvent<ShareRequest>).detail) }
    window.addEventListener('brainet:share', on)
    return () => window.removeEventListener('brainet:share', on)
  }, [])
  useEffect(() => {
    if (!req) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setReq(null) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [req])
  if (!req) return null
  const url = req.url
  const text = req.text || req.title || 'Sur Brainet'
  const e = encodeURIComponent
  const targets: Target[] = [
    { key: 'whatsapp', label: 'WhatsApp', icon: ICONS.whatsapp, href: (u, t) => `https://wa.me/?text=${e(`${t} ${u}`)}` },
    { key: 'x', label: 'X', icon: ICONS.x, href: (u, t) => `https://twitter.com/intent/tweet?url=${e(u)}&text=${e(t)}` },
    { key: 'facebook', label: 'Facebook', icon: ICONS.facebook, href: (u) => `https://www.facebook.com/sharer/sharer.php?u=${e(u)}` },
    { key: 'messenger', label: 'Messenger', icon: ICONS.messenger, href: (u) => `https://www.facebook.com/dialog/send?link=${e(u)}&app_id=966242223397117&redirect_uri=${e(u)}` },
    { key: 'telegram', label: 'Telegram', icon: ICONS.telegram, href: (u, t) => `https://t.me/share/url?url=${e(u)}&text=${e(t)}` },
    { key: 'linkedin', label: 'LinkedIn', icon: ICONS.linkedin, href: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${e(u)}` },
    { key: 'reddit', label: 'Reddit', icon: ICONS.reddit, href: (u, t) => `https://www.reddit.com/submit?url=${e(u)}&title=${e(t)}` },
    { key: 'email', label: 'E-mail', icon: <Mail size={22} />, href: (u, t) => `mailto:?subject=${e(t)}&body=${e(`${t}\n${u}`)}` },
    { key: 'sms', label: 'SMS', icon: <MessageSquareText size={22} />, href: (u, t) => `sms:?&body=${e(`${t} ${u}`)}` },
  ]
  if (typeof navigator.share === 'function') {
    targets.push({ key: 'more', label: 'Plus…', icon: <Share2 size={22} />, run: () => void navigator.share({ title: req.title || 'Brainet', text, url }).catch(() => undefined) })
  }
  const copy = () => { void copyText(url, 'Lien copié'); setCopied(true) }
  return (
    <div className="bn-sharevia" role="dialog" aria-modal="true" aria-labelledby="bn-sharevia-title" onClick={(ev) => { if (ev.target === ev.currentTarget) setReq(null) }}>
      <div className="bn-sharevia__card">
        <header className="bn-sharevia__head">
          <h2 id="bn-sharevia-title">Partager via</h2>
          <button type="button" className="bn-sharevia__close" aria-label="Fermer" onClick={() => setReq(null)}><Close size={20} /></button>
        </header>
        <div className="bn-sharevia__grid">
          {targets.map((t) => t.href ? (
            <a key={t.key} className="bn-sharevia__item" href={t.href(url, text)} target="_blank" rel="noopener noreferrer" onClick={() => window.setTimeout(() => setReq(null), 150)}>
              <span className="bn-sharevia__icon">{t.icon}</span><span>{t.label}</span>
            </a>
          ) : (
            <button key={t.key} type="button" className="bn-sharevia__item" onClick={() => { t.run?.(); setReq(null) }}>
              <span className="bn-sharevia__icon">{t.icon}</span><span>{t.label}</span>
            </button>
          ))}
        </div>
        <div className="bn-sharevia__link">
          <span className="bn-sharevia__url" title={url}>{url.replace(/^https?:\/\//, '')}</span>
          <button type="button" className="bn-sharevia__copy" onClick={copy}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? 'Copié' : 'Copier'}</button>
        </div>
      </div>
    </div>
  )
}
