import { CircleCheck, CircleDot, Circle, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { people } from '../../data/people'
import { Btn, SettingRow, VerifiedBadge } from '../../features/profile/ProfileParts'
import '../../features/account/account.css'
import '../../features/badge/badge.css'
import { toast, useStored } from '../../lib/store'
import { Avatar } from '../../ui/Avatar'
import { SettingsShell } from '../settings/Settings'
import { figStates } from '../../data/figStates'
import { FigStateBlock } from '../../features/states/FigState'
import { askConfirm } from '../../lib/confirm'

export type BadgeView = 'home' | 'offers' | 'discount' | 'payment' | 'result' | 'manage'

const titles: Record<BadgeView, string> = {
  home: 'Badge Brainet',
  offers: 'Choisir une offre',
  discount: 'Utiliser une remise',
  payment: 'Paiement',
  result: 'Résultat du paiement',
  manage: 'Gérer le badge',
}

const asides: Record<BadgeView, string> = {
  home: 'Le badge est un signe visuel lié à un abonnement payant. Il ne certifie ni l’identité ni les compétences et ne garantit pas la visibilité.',
  offers: 'Choisissez une offre avant de continuer. Les prix, taxes et conditions de renouvellement sont ceux de l’offre officielle.',
  discount: 'La remise est temporairement réservée pour ce paiement. Elle n’est utilisée qu’après confirmation du paiement.',
  payment: 'Aucun paiement n’est effectué avant votre confirmation. Les données bancaires sont gérées par le prestataire sécurisé.',
  result: 'Le badge est activé uniquement lorsque le prestataire et Brainet confirment le paiement.',
  manage: 'Vous gardez votre badge jusqu’à la fin de la période payée si le renouvellement est annulé.',
}

type Offer = 'mensuelle' | 'annuelle'

function AccountId() {
  return (
    <div className="bn-pro-account">
      <img src="/media/profile/camille-48.webp" alt="" width={48} height={48} />
      <div>
        <p className="bn-pro-account__name">Camille Laurent<span className="bn-pro-id__badge"><VerifiedBadge /></span></p>
        <p className="bn-pro-account__handle">@camille.l</p>
      </div>
    </div>
  )
}

/** W-111 — Présentation du badge. */
function Home({ inactive }: { inactive?: boolean }) {
  return (
    <div className="bn-badge">
      <div className="bn-badge-hero">
        <Avatar person={people.camille} size={120} />
        <div>
          <p className="bn-badge-hero__name">Camille Laurent<span className="bn-pro-id__badge"><VerifiedBadge /></span></p>
          <p className="bn-pro-account__handle">@camille.l</p>
        </div>
      </div>
      <h2 className="bn-badge-xl">Un badge près de votre nom.</h2>
      <p className="bn-acc-lead">Affichez le badge Brainet sur votre profil. Un repère visuel, simplement.</p>
      <div className="bn-badge-list">
        <h2 className="bn-acc-h">Les offres</h2>
        <p className="bn-acc-lead">[PRIX_MENSUEL_OFFICIEL] [DEVISE]</p>
        <p className="bn-acc-lead">[PRIX_ANNUEL_OFFICIEL] [DEVISE]</p>
        <p className="bn-pro-note">[TAXES_APPLICABLES]</p>
      </div>
      <div className="bn-set-actions">
        {inactive ? null : <Btn width={171} to="/settings/badge/gerer">Gérer l’abonnement</Btn>}
        <Btn primary width={149} to="/settings/badge/offres">Voir les offres</Btn>
      </div>
    </div>
  )
}

/** W-112 — Choix de l’offre (aucune présélection). */
function Offers({ preset }: { preset?: Offer }) {
  const navigate = useNavigate()
  const [stored, setOffer] = useStored<Offer | null>('badge-offre', null)
  const offer = preset ?? stored
  const card = (id: Offer, title: string, price: string, label: string, w: number) => (
    <section className={'bn-badge-offer' + (offer === id ? ' is-selected' : '')} aria-label={`Offre ${title}`}>
      <h3 className="bn-acc-h">{title}</h3>
      <p className="bn-acc-lead">{price}</p>
      <p className="bn-pro-note">Total · [TOTAL_OFFICIEL] · [TAXES_APPLICABLES]</p>
      <p className="bn-pro-note">Renouvellement : [CONDITIONS_OFFICIELLES]</p>
      <Btn width={w} onClick={() => (setOffer(id), toast(`Offre ${title.toLowerCase()} choisie`))}>{label}</Btn>
    </section>
  )
  return (
    <div className="bn-badge">
      <h2 className="bn-badge-lg">Le badge, à votre rythme.</h2>
      <p className="bn-badge-sub">Offres présentées à titre d’exemple de configuration. Aucun choix n’est présélectionné.</p>
      <div className="bn-badge-offers">
        {card('mensuelle', 'Mensuelle', '[PRIX_MENSUEL_OFFICIEL] [DEVISE]', 'Choisir l’offre mensuelle', 224)}
        {card('annuelle', 'Annuelle', '[PRIX_ANNUEL_OFFICIEL] [DEVISE]', 'Choisir l’offre annuelle', 216)}
      </div>
      <Btn primary width={120} disabled={!offer} onClick={() => navigate('/settings/badge/remise')}>Continuer</Btn>
    </div>
  )
}

/** W-113 — Choix d’une remise de parrainage. */
function Discount({ firstUnavailable }: { firstUnavailable?: string }) {
  const navigate = useNavigate()
  const [choice, setChoice] = useState(firstUnavailable ? -1 : 0)
  const [, setUse] = useStored('badge-remise', true)
  const items = [0, 1]
  return (
    <div className="bn-badge is-discount">
      <p className="bn-acc-lead">Une seule remise de 10 % peut être appliquée à un paiement.</p>
      <div className="bn-badge-radios" role="radiogroup" aria-label="Remises disponibles">
        {items.map((i) =>
          i === 0 && firstUnavailable ? (
            <div key={i} className="bn-badge-radio is-unavailable" aria-disabled="true">
              <span className="bn-badge-radio__text">
                <span className="bn-badge-radio__title">10 % sur le badge Brainet</span>
                <span className="bn-badge-radio__sub">Filleul validé · Expire le [DATE_EXPIRATION]</span>
                <span className="bn-badge-radio__state">{firstUnavailable}</span>
              </span>
            </div>
          ) : (
            <button key={i} type="button" role="radio" aria-checked={choice === i} className={'bn-badge-radio' + (choice === i ? ' is-selected' : '')} onClick={() => setChoice(i)}>
              {choice === i ? <CircleDot size={22} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" /> : <Circle size={22} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />}
              <span className="bn-badge-radio__text">
                <span className="bn-badge-radio__title">10 % sur le badge Brainet</span>
                <span className="bn-badge-radio__sub">Filleul validé · Expire le [DATE_EXPIRATION]</span>
                <span className="bn-badge-radio__state">{choice === i ? 'Sélectionnée' : 'Disponible'}</span>
              </span>
            </button>
          ),
        )}
      </div>
      <div className="bn-badge-recap">
      <div className="bn-badge-recap">
        <h2 className="bn-acc-h">Votre récapitulatif</h2>
        <SettingRow label="Prix initial" value="[PRIX_OFFICIEL]" onClick={() => navigate('/settings/badge/offres')} />
        <SettingRow label="Remise unique" value="−10 %" onClick={() => navigate('/settings/parrainage/remises')} />
      </div>
      <p className="bn-badge-amount">Nouveau montant : [PRIX_OFFICIEL × 0,90]</p>
      <p className="bn-badge-calc">Calcul définitif lorsque le prix officiel est disponible.</p>
      </div>
      <div className="bn-set-actions">
        <Btn width={194} onClick={() => (setUse(false), navigate('/settings/badge/paiement'))}>Continuer sans remise</Btn>
        <Btn primary width={179} disabled={choice < 0} onClick={() => (setUse(true), navigate('/settings/badge/paiement'))}>Utiliser une remise</Btn>
      </div>
    </div>
  )
}

/** W-114 — Récapitulatif et confirmation du paiement (démonstration : aucun débit). */
function Payment() {
  const navigate = useNavigate()
  const [useDiscount] = useStored('badge-remise', true)
  const [, setActive] = useStored('badge-actif', false)
  const [busy, setBusy] = useState(false)
  const pay = () => {
    setBusy(true)
    window.setTimeout(() => {
      setActive(true)
      navigate('/settings/badge/resultat')
    }, 1200)
  }
  return (
    <div className="bn-badge">
      <div className="bn-badge-recap">
      <div className="bn-badge-recap">
        <h2 className="bn-acc-h">Votre offre</h2>
        <SettingRow label="Badge Brainet" value="[PÉRIODICITÉ_OFFICIELLE]" onClick={() => navigate('/settings/badge/offres')} />
        <SettingRow label="Prix de l’offre" value="[PRIX_OFFICIEL]" onClick={() => navigate('/settings/badge/offres')} />
        <SettingRow label="Remise" value={useDiscount ? '−10 %' : 'Aucune'} onClick={() => navigate('/settings/badge/remise')} />
        <SettingRow label="Sous-total" value="[SOUS_TOTAL_OFFICIEL]" onClick={() => toast('Sous-total calculé après remise')} />
        <SettingRow label="Taxes" value="[TAXES_APPLICABLES]" onClick={() => toast('Taxes applicables selon votre pays')} />
      </div>
      <p className="bn-badge-total">Total · [MONTANT_OFFICIEL] [DEVISE]</p>
      <p className="bn-pro-note bn-badge-note">Renouvellement · [RENOUVELLEMENT_OFFICIEL]</p>
      </div>
      <section className="bn-badge-secure">
        <LockKeyhole size={22} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
        <p className="bn-badge-secure__title">Moyen de paiement sécurisé</p>
        <p className="bn-badge-secure__text">[COMPOSANT_SÉCURISÉ_DU_PRESTATAIRE]</p>
        <p className="bn-badge-secure__note">Aucune donnée bancaire réelle dans cette maquette.</p>
      </section>
      <p className="bn-badge-consent">En confirmant, vous acceptez les conditions du badge et le renouvellement indiqué.</p>
      <p className="bn-pro-note bn-badge-links">
        <button type="button" onClick={() => navigate('/help/conditions')}>Conditions du badge</button> · <button type="button" onClick={() => navigate('/help/conditions')}>Conditions d’utilisation</button>
      </p>
      <Btn primary width={216} disabled={busy} onClick={pay}>{busy ? 'Confirmation…' : 'Payer [MONTANT_OFFICIEL]'}</Btn>
    </div>
  )
}

/** W-115 — Résultat (badge actif). */
function Result() {
  const navigate = useNavigate()
  const [useDiscount] = useStored('badge-remise', true)
  const rows: [string, string][] = [
    ['Offre', '[OFFRE_OFFICIELLE]'],
    ['Montant', '[MONTANT_OFFICIEL] [DEVISE]'],
    ['Remise appliquée', useDiscount ? '10 %' : 'Aucune'],
    ['Date', '[DATE_OFFICIELLE]'],
    ['Renouvellement', '[DATE_RENOUVELLEMENT]'],
    ['Référence', '[RÉFÉRENCE_OFFICIELLE]'],
  ]
  return (
    <div className="bn-badge">
      <AccountId />
      <div className="bn-badge-success">
        <CircleCheck size={36} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
        <h2 className="bn-badge-lg bn-badge-lg--xl">Votre badge Brainet est actif</h2>
        <p className="bn-badge-sub">Le paiement a été confirmé.</p>
      </div>
      <div className="bn-badge-recap">
        <h2 className="bn-acc-h">Votre confirmation</h2>
        {rows.map(([l, v]) => (
          <SettingRow key={l} label={l} value={v} onClick={() => (l === 'Référence' ? toast('Référence copiée') : navigate('/settings/badge/gerer'))} />
        ))}
      </div>
      <div className="bn-set-actions">
        <Btn width={171} to="/settings/badge/gerer">Gérer l’abonnement</Btn>
        <Btn primary width={141} to="/profile">Voir le profil</Btn>
      </div>
    </div>
  )
}

/** W-116 — Gestion de l’abonnement. */
function Manage() {
  const navigate = useNavigate()
  const [cancelled, setCancelled] = useStored('badge-renouvellement-annule', false)
  const rows: [string, string][] = [
    ['Offre', '[OFFRE_OFFICIELLE]'],
    ['Prix', '[PRIX_OFFICIEL] [DEVISE]'],
    ['Périodicité', '[PÉRIODICITÉ_OFFICIELLE]'],
    ['Début', '[DATE_DE_DÉBUT]'],
    ['Renouvellement', cancelled ? 'Annulé · fin le [DATE_RENOUVELLEMENT]' : '[DATE_RENOUVELLEMENT]'],
    ['Moyen de paiement', '[MOYEN_MASQUÉ]'],
  ]
  return (
    <div className="bn-badge">
      <h2 className="bn-badge-status">Badge actif</h2>
      <div className="bn-badge-recap">
        <h2 className="bn-acc-h">Votre abonnement</h2>
        {rows.map(([l, v]) => (
          <SettingRow key={l} label={l} value={v} onClick={() => (l === 'Offre' || l === 'Prix' || l === 'Périodicité' ? navigate('/settings/badge/offres') : toast(`${l} : ${v}`))} />
        ))}
      </div>
      <div className="bn-set-actions">
        <Btn
          width={224}
          onClick={async () => {
            if (cancelled) {
              setCancelled(false)
              return toast('Renouvellement réactivé')
            }
            if (!(await askConfirm({ title: 'Annuler le renouvellement ?', text: 'Vous gardez votre badge jusqu’à la fin de la période payée.', confirm: 'Annuler le renouvellement', cancel: 'Garder' }))) return
            setCancelled(true)
            toast('Renouvellement annulé')
          }}
        >
          {cancelled ? 'Réactiver le renouvellement' : 'Annuler le renouvellement'}
        </Btn>
        <Btn primary width={254} onClick={() => toast('Le formulaire sécurisé du prestataire de paiement s’ouvrira ici')}>Modifier le moyen de paiement</Btn>
      </div>
      <div className="bn-badge-history">
        <h2 className="bn-acc-h">Historique des paiements</h2>
        <p className="bn-pro-note">[DATE_OFFICIELLE] · [MONTANT_OFFICIEL] [DEVISE]</p>
        <p className="bn-badge-history__line">Confirmé · remise de 10 % · [RÉFÉRENCE_OFFICIELLE]</p>
        <SettingRow label="Voir le justificatif officiel" to="/settings/badge/resultat" />
      </div>
    </div>
  )
}

/** Badge & paiement (W-111 → W-116). */
const badgeScreen: Record<BadgeView, number> = { home: 111, offers: 112, discount: 113, payment: 114, result: 115, manage: 116 }

export function Badge({ view, state }: { view: BadgeView; state?: string }) {
  const fs = state ? figStates[badgeScreen[view]]?.[state] : undefined
  if (fs?.only)
    return (
      <SettingsShell category="Badge Brainet" title={titles[view]} aside={asides[view]}>
        <FigStateBlock s={fs} slug={state!} />
      </SettingsShell>
    )
  return (
    <SettingsShell category="Badge Brainet" title={titles[view]} aside={asides[view]}>
      {fs && state ? <FigStateBlock s={fs} slug={state} /> : null}
      {view === 'home' ? <Home inactive={state === 'badge-non-actif'} /> : null}
      {view === 'offers' ? <Offers preset={state === 'offre-mensuelle' ? 'mensuelle' : state === 'offre-annuelle' ? 'annuelle' : undefined} /> : null}
      {view === 'discount' ? <Discount firstUnavailable={state === 'reservee-ailleurs' ? 'Réservée ailleurs' : state === 'expiree-pendant-le-parcours' ? 'Expirée' : undefined} /> : null}
      {view === 'payment' ? <Payment /> : null}
      {view === 'result' ? <Result /> : null}
      {view === 'manage' ? <Manage /> : null}
    </SettingsShell>
  )
}
