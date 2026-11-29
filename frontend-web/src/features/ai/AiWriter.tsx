/**
 * Assistant d'écriture (IA Ollama du backend) sous un champ de texte :
 * améliorer, corriger, raccourcir, développer, changer de ton, traduire, ou
 * rédiger un premier jet à partir d'une idée. La proposition s'affiche avant
 * de remplacer le texte (le texte d'origine est conservé tant qu'on n'accepte pas).
 */
import { useEffect, useRef, useState } from 'react'
import { Check, Loader2, RotateCcw, Sparkles, X } from 'lucide-react'
import { api } from '../../lib/api'
import './ai.css'

const MODES: [string, string][] = [
  ['ameliorer', 'Améliorer'], ['corriger', 'Corriger'], ['raccourcir', 'Raccourcir'], ['developper', 'Développer'],
  ['accrocheur', 'Plus accrocheur'], ['pro', 'Ton professionnel'], ['fun', 'Ton chaleureux'], ['anglais', 'Traduire en anglais'],
]

export function AiWriter({ value, onChange, kind = 'post', compact = false }: {
  value: string
  onChange: (text: string) => void
  kind?: 'post' | 'moment' | 'reel' | 'bio' | 'combine'
  compact?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [proposal, setProposal] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [idea, setIdea] = useState('')
  const last = useRef<{ mode?: string; idea?: string } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const out = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', out)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc) }
  }, [open])

  const run = async (req: { mode?: string; idea?: string }) => {
    last.current = req
    setBusy(req.mode || 'idee'); setError(null); setProposal(null)
    try {
      const r = req.mode
        ? await api<{ text: string }>('/ai/ollama/rewrite', { method: 'POST', body: JSON.stringify({ text: value, mode: req.mode }) })
        : await api<{ text: string }>('/ai/ollama/generate', { method: 'POST', body: JSON.stringify({ topic: req.idea, kind }) })
      setProposal(r.text)
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'L’assistant est indisponible pour le moment.')
    } finally { setBusy(null) }
  }
  const empty = !value.trim()
  return (
    <div className={'bn-ai' + (compact ? ' is-compact' : '')} ref={box}>
      <button type="button" className="bn-ai__toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Sparkles size={16} aria-hidden="true" /> Écrire avec l’IA
      </button>
      {open ? (
        <div className="bn-ai__panel" role="dialog" aria-label="Assistant d’écriture">
          <header className="bn-ai__head">
            <span><Sparkles size={16} aria-hidden="true" /> Assistant Yann</span>
            <button type="button" aria-label="Fermer l’assistant" onClick={() => setOpen(false)}><X size={16} /></button>
          </header>
          {empty ? (
            <form className="bn-ai__idea" onSubmit={(e) => { e.preventDefault(); if (idea.trim()) void run({ idea }) }}>
              <label htmlFor="bn-ai-idea">Décrivez votre idée, l’IA rédige un premier jet</label>
              <div>
                <input id="bn-ai-idea" value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="Ex. : mon premier jour de stage à Lomé" maxLength={600} />
                <button type="submit" disabled={!idea.trim() || !!busy}>{busy ? <Loader2 size={16} className="bn-ai__spin" aria-hidden="true" /> : 'Rédiger'}</button>
              </div>
            </form>
          ) : (
            <div className="bn-ai__modes" role="group" aria-label="Que faire de votre texte ?">
              {MODES.map(([m, label]) => (
                <button key={m} type="button" disabled={!!busy} aria-busy={busy === m} onClick={() => void run({ mode: m })}>
                  {busy === m ? <Loader2 size={14} className="bn-ai__spin" aria-hidden="true" /> : null}{label}
                </button>
              ))}
            </div>
          )}
          <div aria-live="polite">
            {error ? <p className="bn-ai__error" role="alert">{error}</p> : null}
            {proposal ? (
              <div className="bn-ai__proposal">
                <p className="bn-ai__label">Proposition</p>
                <p className="bn-ai__text">{proposal}</p>
                <div className="bn-ai__actions">
                  <button type="button" className="is-primary" onClick={() => { onChange(proposal); setProposal(null); setOpen(false) }}><Check size={16} aria-hidden="true" /> {empty ? 'Utiliser' : 'Remplacer'}</button>
                  {!empty ? <button type="button" onClick={() => { onChange(`${value.trimEnd()}\n\n${proposal}`); setProposal(null); setOpen(false) }}>Ajouter à la suite</button> : null}
                  <button type="button" onClick={() => last.current && void run(last.current)} disabled={!!busy}><RotateCcw size={15} aria-hidden="true" /> Autre proposition</button>
                </div>
                <p className="bn-ai__note">Relisez la proposition avant de publier.</p>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
