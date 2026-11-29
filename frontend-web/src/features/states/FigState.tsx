import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { FigItem, FigState } from '../../data/figStates'
import { toast } from '../../lib/store'
import '../profile/profile.css'
import './figstate.css'

/** Destination des actions des blocs d’état (sinon : confirmation et retour à l’écran normal). */
const targets: [RegExp, string][] = [
  [/assistance/i, '/help/assistance'],
  [/^Retour aux paramètres|^Retour aux réglages/i, '/settings'],
  [/^Retour à l’aide|^Centre d’aide/i, '/help'],
  [/connexion$|^Se connecter/i, '/login'],
  [/^Voir les offres|^Choisir une offre|^Changer d’offre/i, '/settings/badge/offres'],
  [/^Gérer|abonnement/i, '/settings/badge/gerer'],
  [/^Voir le profil/i, '/profile'],
  [/remise/i, '/settings/badge/remise'],
  [/paiement/i, '/settings/badge/paiement'],
  [/badge/i, '/settings/badge'],
]

function Item({ it, first, onAction, danger, disabled }: { it: FigItem; first: boolean; onAction: (label: string) => void; danger: boolean; disabled: boolean }) {
  const [value, setValue] = useState(it[0] === 'f' ? it[2] : '')
  switch (it[0]) {
    case 't':
      return <p className="bn-vb__title">{it[1]}</p>
    case 'h':
      return <p className="bn-fs__h">{it[1]}</p>
    case 'h18':
      return <p className="bn-fs__h18">{it[1]}</p>
    case 'p':
      return <p className={first ? 'bn-vb__text' : 'bn-fs__p'}>{it[1]}</p>
    case 's':
      return <p className="bn-fs__s">{it[1]}</p>
    case 'bar':
      return <span className="bn-pro-state__bar" aria-hidden="true" />
    case 'a':
      return (
        <button type="button" className={'bn-vb__action' + (danger ? ' is-danger' : '')} disabled={disabled} onClick={() => onAction(it[1])}>
          {it[1]}
        </button>
      )
    case 'o':
      return (
        <button type="button" className="bn-vb__opt" onClick={() => onAction(it[1])}>
          {it[1]}
        </button>
      )
    case 'f':
      return (
        <label className="bn-vb__field">
          <span>{it[1]}</span>
          <input className="bn-vb__input" value={value} onChange={(e) => setValue(e.target.value)} />
        </label>
      )
    default:
      return null
  }
}

/** Bloc « État · … » du Figma (chargement, vide, erreur, variantes G) rendu d’après `data/figStates`. */
export function FigStateBlock({ s, slug }: { s: FigState; slug: string }) {
  const navigate = useNavigate()
  const onAction = (label: string) => {
    if (/^Réessayer|^Actualiser|^Recharger/i.test(label)) return window.location.assign(window.location.pathname)
    if (/^Annuler|^Retour$|^Fermer|^Conserver|^Revenir/i.test(label)) return window.location.assign(window.location.pathname)
    const t = targets.find(([re]) => re.test(label))
    if (t) return navigate(t[1])
    toast(`${label} : c’est fait`)
  }
  /** Paragraphes secondaires jusqu’au premier sous-titre (chapô, méta, sommaire), principaux ensuite. */
  const firstH = s.i.findIndex((x) => x[0] === 'h' || x[0] === 'h18')
  const disabledDanger = /confirmation-finale|saisie-incorrecte/.test(slug)
  return (
    <section className={'bn-vb bn-fs' + (s.box ? ' is-confirm' : '') + (s.err ? ' is-error' : '')} role={s.err ? 'alert' : 'status'} aria-live="polite">
      {s.i.map((it, i) => (
        <Item
          key={i}
          it={it}
          first={firstH < 0 || i < firstH}
          onAction={onAction}
          danger={it[0] === 'a' && /^Supprimer définitivement|^Confirmer la suppression/.test(it[1])}
          disabled={it[0] === 'a' && disabledDanger && /^Supprimer/.test(it[1])}
        />
      ))}
    </section>
  )
}
