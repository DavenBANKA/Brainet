import { Heart, MessageCircle, Send } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../../ui/Icon'

export type ReelsStatus = 'ready' | 'loading' | 'empty' | 'uptodate' | 'error' | 'unavailable' | 'offline'

type Action = { label: string; width: number; onClick: () => void }

/** W-036 — chargement, liste vide et erreurs : bloc 620 × 340 (titre 26/38, texte 16/23, boutons à contour 44 px). */
export function ReelsStateBlock({ status, onRetry, onNext, onReplay }: { status: Exclude<ReelsStatus, 'ready'>; onRetry: () => void; onNext: () => void; onReplay: () => void }) {
  const navigate = useNavigate()

  if (status === 'loading') {
    return (
      <div className="bn-reels-loading" role="status" aria-live="polite">
        <p className="bn-reels-loading__title">Chargement des Reels…</p>
        <span className="bn-reels-loading__bar" style={{ top: 220, width: 280 }} />
        <span className="bn-reels-loading__bar" style={{ top: 268, width: 230 }} />
        <span className="bn-reels-loading__bar" style={{ top: 316, width: 180 }} />
        <p className="bn-reels-loading__label">Chargement…</p>
      </div>
    )
  }

  const content: Record<typeof status, { title: string; text?: string; actions: Action[] }> = {
    empty: {
      title: 'Aucun Reel pour le moment',
      text: 'Suivez des personnes ou explorez de nouveaux contenus pour découvrir des Reels.',
      actions: [
        { label: 'Explorer', width: 240, onClick: () => navigate('/explore') },
        { label: 'Créer un Reel', width: 308, onClick: () => navigate('/create?format=reel') },
      ],
    },
    uptodate: {
      title: 'Vous êtes à jour',
      text: 'Revenez plus tard pour découvrir de nouveaux Reels.',
      actions: [
        { label: 'Revoir les Reels précédents', width: 284, onClick: onReplay },
        { label: 'Explorer', width: 266, onClick: () => navigate('/explore') },
      ],
    },
    error: {
      title: 'Impossible de charger les Reels',
      text: 'Vérifiez votre connexion puis réessayez.',
      actions: [
        { label: 'Réessayer', width: 240, onClick: onRetry },
        { label: 'Retour à l’accueil', width: 308, onClick: () => navigate('/home') },
      ],
    },
    unavailable: {
      title: 'Ce Reel n’est plus disponible',
      actions: [{ label: 'Reel suivant', width: 240, onClick: onNext }],
    },
    offline: {
      title: 'Vous êtes hors connexion',
      text: 'Cette action nécessite une connexion.',
      actions: [{ label: 'Réessayer', width: 240, onClick: onRetry }],
    },
  }
  const c = content[status]

  return (
    <section className="bn-reels-state" role={status === 'error' || status === 'offline' ? 'alert' : 'status'} aria-labelledby="reels-state-title">
      <h2 id="reels-state-title" className="bn-reels-state__title">
        {c.title}
      </h2>
      {c.text ? <p className="bn-reels-state__text">{c.text}</p> : null}
      <div className="bn-reels-state__actions">
        {c.actions.map((a) => (
          <button key={a.label} type="button" className="bn-reels-state__button" style={{ width: a.width }} onClick={a.onClick}>
            {a.label}
          </button>
        ))}
      </div>
      {status === 'offline' ? (
        <div className="bn-reels-state__disabled" aria-label="Actions indisponibles hors connexion">
          {[
            { label: 'J’aime', icon: Heart, width: 120 },
            { label: 'Partager', icon: Send, width: 140 },
            { label: 'Commenter', icon: MessageCircle, width: 170 },
          ].map((d) => (
            <button key={d.label} type="button" disabled className="bn-reels-state__off" style={{ width: d.width }}>
              <Icon icon={d.icon} size={22} tight />
              <span>{d.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </section>
  )
}
