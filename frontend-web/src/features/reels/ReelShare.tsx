import { Check, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { shareRecipients, type Reel } from '../../data/reels'
import { Icon } from '../../ui/Icon'
import { PlusGlyph } from './ReelIcons'
import { ReelPanel } from './ReelPanel'

type ShareProps = {
  reel: Reel
  onClose: () => void
  reposted: boolean
  onRepost: () => void
  /** États W-034 : aucun résultat (« zzzz »), échec d’envoi. */
  state?: 'aucun-resultat' | 'echec'
}

/** W-034 — Partage du Reel (panneau 840 × 880) : conversations privées, message facultatif, lien, republication. */
export function ReelSharePanel({ reel, onClose, reposted, onRepost, state }: ShareProps) {
  const [query, setQuery] = useState(state === 'aucun-resultat' ? 'zzzz' : '')
  const [selected, setSelected] = useState<string[]>(state === 'echec' ? ['lea', 'malik'] : [])
  const [message, setMessage] = useState(state === 'echec' ? 'Regarde cette lumière !' : '')
  const [status, setStatus] = useState('')
  const list = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('fr')
    return q ? shareRecipients.filter((r) => r.name.toLocaleLowerCase('fr').includes(q)) : shareRecipients
  }, [query])
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  const send = () => {
    if (!selected.length) return
    setStatus(`Reel envoyé à ${selected.length} conversation${selected.length > 1 ? 's' : ''}.`)
    setSelected([])
    setMessage('')
  }
  const copy = async () => {
    const url = `${window.location.origin}/reels/${reel.id}`
    try {
      await navigator.clipboard.writeText(url)
      setStatus('Lien copié.')
    } catch {
      setStatus(`Copiez ce lien : ${url}`)
    }
  }
  const shareVia = async () => {
    const url = `${window.location.origin}/reels/${reel.id}`
    if (navigator.share) {
      try {
        await navigator.share({ title: reel.title, url })
      } catch {
        /* partage annulé par le membre */
      }
    } else {
      void copy()
    }
  }

  const hint = state === 'echec'
    ? 'Envoyé séparément à chaque conversation.'
    : selected.length
    ? `${selected.length} destinataire${selected.length > 1 ? 's' : ''} sélectionné${selected.length > 1 ? 's' : ''}`
    : 'Conversations récentes · sélectionnez des destinataires'

  return (
    <ReelPanel title="Partager" height={880} onClose={onClose} className="bn-reel-panel--share" bare>
      <img className="bn-share-reel__preview" src="/media/reels/share-preview.webp" width={54} height={96} alt="" />
      <p className="bn-share-reel__author">
        {reel.author.name} {reel.badge ? '✓ ' : ''}· @{reel.author.handle}
      </p>
      <p className="bn-share-reel__title">{reel.title}</p>

      <label className="bn-share-reel__search">
        <Icon icon={Search} size={22} tight />
        <span className="sr-only">Rechercher une conversation</span>
        <input type="search" placeholder="Rechercher une conversation" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>

      <ul className="bn-share-reel__list" aria-label="Conversations privées">
        {list.map((r) => {
          const on = selected.includes(r.id)
          return (
            <li key={r.id}>
              <button type="button" role="checkbox" aria-checked={on} className={'bn-share-reel__row' + (on ? ' is-on' : '')} onClick={() => toggle(r.id)}>
                <img className="bn-avatar" src={r.photo} width={36} height={36} alt="" />
                <span className="bn-share-reel__name">{r.name}</span>
                <span className="bn-share-reel__meta">{r.meta}</span>
                <span className="bn-share-reel__mark" aria-hidden="true">
                  {on ? <Icon icon={Check} size={22} tight /> : <PlusGlyph />}
                </span>
              </button>
            </li>
          )
        })}
        {!list.length ? (
          <li className="bn-share-reel__empty">
            <span className="bn-share-reel__empty-title">Aucun résultat</span>
            <span className="bn-share-reel__empty-text">Essayez un autre nom de conversation.</span>
          </li>
        ) : null}
      </ul>

      <p className="bn-share-reel__hint">{hint}</p>
      <label className="sr-only" htmlFor="reel-share-message">
        Message facultatif
      </label>
      <input
        id="reel-share-message"
        className="bn-share-reel__message"
        placeholder="Ajouter un message (facultatif)"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && send()}
      />
      <button type="button" className="bn-share-reel__send" disabled={!selected.length} onClick={send}>
        Envoyer
      </button>
      {state === 'echec' && !status ? (
        <p className="bn-share-reel__status is-error" role="alert">
          Échec de l’envoi. Sélection et message conservés. Réessayer.
        </p>
      ) : (
        <p className="bn-share-reel__status" role="status" aria-live="polite">
          {status}
        </p>
      )}
      <div className="bn-share-reel__actions">
        <button type="button" className="bn-share-reel__outline" onClick={copy}>
          Copier le lien
        </button>
        <button type="button" className="bn-share-reel__outline" onClick={shareVia}>
          Partager via…
        </button>
        <button type="button" className="bn-share-reel__outline" aria-pressed={reposted} onClick={onRepost}>
          {reposted ? 'Republié' : 'Republier'}
        </button>
      </div>
    </ReelPanel>
  )
}
