/** Badge Yann réel : statut, offres, remise de parrainage, paiement (prestataire externe), gestion du renouvellement. */
import { PageLoader } from '../../ui/PageLoader'
import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { BadgeCheck, Bell, BellRing, HeartHandshake, Sparkles } from 'lucide-react'
import { api } from '../../lib/api'
import { useApi, invalidate } from '../../lib/useApi'
import { longDate } from '../../lib/yann'
import { useMe } from '../../lib/session'
import { toast } from '../../lib/store'
import { Btn, SettingRow, VerifiedBadge } from '../../features/profile/ProfileParts'
import '../../features/account/account.css'
import '../../features/badge/badge.css'
import { Avatar } from '../../ui/Avatar'
import { SettingsShell } from '../settings/Settings'
import type { BadgeView } from './Badge'

type Offer = { code: string; label: string; months: number; amount: number }
type Offers = { currency: string; offers: Offer[]; providerConfigured?: boolean }
type Sub = { id: string; offer_code: string; status: string; amount: number; currency: string; started_at?: string | null; ends_at?: string | null; auto_renew?: boolean; discount_percent?: number }
type Status = { active: boolean; source?: 'subscription' | 'grant' | null; subscription: Sub | null; endsAt: string | null; autoRenew: boolean; salesOpen?: boolean }
type Reward = { id: string; discount_percent: number; state: string; expires_at: string; reserved_until?: string | null }

const money = (n: number, c = 'XOF') => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(n)
const err = (e: unknown, f: string) => (e instanceof Error && e.message ? e.message : f)
const titles: Record<BadgeView, string> = { home: 'Badge Yann', offers: 'Choisir une offre', discount: 'Choisir une offre', payment: 'Choisir une offre', result: 'Résultat du paiement', manage: 'Gérer le badge' }

function useStatus() { return useApi('badge:status', () => api<Status>('/member/badge/status')) }

function Home() {
  const { person } = useMe()
  const st = useStatus()
  const active = Boolean(st.data?.active)
  return (
    <div className="bn-badge">
      <div className="bn-badge-hero">
        <Avatar person={person} size={120} />
        <div>
          <p className="bn-badge-hero__name">{person.name}{active || person.verified ? <span className="bn-pro-id__badge"><VerifiedBadge /></span> : null}</p>
          <p className="bn-pro-account__handle">@{person.handle}</p>
        </div>
      </div>
      {st.loading ? <PageLoader compact label="Chargement du statut…" /> : active ? (
        <>
          <p className="bn-badge-soon__pill is-on"><BadgeCheck size={15} aria-hidden="true" /> Badge actif</p>
          <h2 className="bn-badge-xl">Votre badge est actif.</h2>
          <p className="bn-acc-lead">
            {st.data?.source === 'grant' ? 'Il vous a été attribué par l’équipe Yann. ' : ''}
            Il s’affiche près de votre nom partout sur Yann{st.data?.endsAt ? `, jusqu’au ${longDate(st.data.endsAt)}` : ''}.
          </p>
          {st.data?.source === 'subscription' ? <div className="bn-set-actions"><Btn primary width={180} to="/settings/badge/gerer">Gérer le badge</Btn></div> : null}
        </>
      ) : <ComingSoon />}
      <p className="bn-pro-note">Le badge ne certifie ni l’identité ni les compétences et ne garantit pas la visibilité.</p>
    </div>
  )
}

const PERKS = [
  { icon: BadgeCheck, title: 'Un repère près de votre nom', text: 'Visible sur votre profil, vos publications, vos commentaires et vos messages.' },
  { icon: Sparkles, title: 'Une présence qui se remarque', text: 'Une touche distinctive pour les membres qui font vivre Yann au quotidien.' },
  { icon: HeartHandshake, title: 'Soutenir Yann', text: 'Votre badge contribuera directement au développement de la plateforme.' },
]

/** Le badge n’est pas encore en vente : présentation et liste d’attente du lancement. */
function ComingSoon() {
  const wl = useApi('badge:waitlist', () => api<{ joined: boolean }>('/member/badge/waitlist'))
  const [busy, setBusy] = useState(false)
  const joined = Boolean(wl.data?.joined)
  const toggle = async () => {
    setBusy(true)
    try {
      const r = await api<{ joined: boolean }>('/member/badge/waitlist', { method: joined ? 'DELETE' : 'POST', body: '{}' })
      wl.setData(() => r)
      toast(r.joined ? 'C’est noté : nous vous préviendrons au lancement' : 'Vous ne serez plus prévenu du lancement')
    } catch (e) { toast(err(e, 'Action impossible pour le moment')) } finally { setBusy(false) }
  }
  return (
    <section className="bn-badge-soon" aria-labelledby="bn-badge-soon-title">
      <p className="bn-badge-soon__pill">Bientôt disponible</p>
      <h2 id="bn-badge-soon-title" className="bn-badge-xl">Le badge Yann arrive bientôt.</h2>
      <p className="bn-acc-lead">Nous préparons son lancement avec soin. Il sera bientôt proposé à tous les membres, directement depuis cette page.</p>
      <ul className="bn-badge-soon__perks">
        {PERKS.map((p) => (
          <li key={p.title}><span className="bn-badge-soon__icon" aria-hidden="true"><p.icon size={20} /></span><span><strong>{p.title}</strong><small>{p.text}</small></span></li>
        ))}
      </ul>
      <div className="bn-set-actions">
        <Btn primary={!joined} width={260} disabled={busy || wl.loading} onClick={() => void toggle()}>
          <span className="bn-badge-soon__btn">{joined ? <BellRing size={17} aria-hidden="true" /> : <Bell size={17} aria-hidden="true" />}{joined ? 'Vous serez prévenu' : 'Me prévenir au lancement'}</span>
        </Btn>
      </div>
      {joined ? <p className="bn-pro-note">Vous recevrez une notification dès l’ouverture. Cliquez à nouveau pour annuler.</p> : null}
    </section>
  )
}

function Checkout() {
  const st = useStatus()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const offers = useApi('badge:offers', () => api<Offers>('/member/badge/offers'))
  const rewards = useApi('referral:rewards', () => api<Reward[]>('/referrals/rewards'))
  const [code, setCode] = useState('')
  const [rewardId, setRewardId] = useState(params.get('remise') || '')
  const [busy, setBusy] = useState(false)
  if (st.data && !st.data.salesOpen) return <Navigate to="/settings/badge" replace />
  if (offers.loading) return <PageLoader label="Chargement des offres…" />
  if (offers.error || !offers.data) return <p className="bn-pro-note">Les offres n’ont pas pu être chargées. <button type="button" className="bn-ref-retry" onClick={offers.refresh}>Réessayer</button></p>
  const now = Date.now()
  const usable = (rewards.data || []).filter((r) => new Date(r.expires_at).getTime() > now && (r.state === 'available' || r.state === 'reserved'))
  const offer = offers.data.offers.find((o) => o.code === code)
  const reward = usable.find((r) => r.id === rewardId)
  const total = offer ? Math.round(offer.amount * (100 - (reward?.discount_percent || 0)) / 100) : 0
  const pay = async () => {
    if (!offer) return
    setBusy(true)
    try {
      const r = await api<{ checkoutUrl: string | null; subscription: Sub }>('/member/badge/checkout', { method: 'POST', body: JSON.stringify({ offerCode: offer.code, rewardId: reward?.id }) })
      if (r.checkoutUrl && /^https:\/\//.test(r.checkoutUrl)) window.location.assign(r.checkoutUrl)
      else navigate('/settings/badge/resultat')
    } catch (e) { toast(err(e, 'Paiement indisponible')) } finally { setBusy(false) }
  }
  return (
    <>
      <div role="radiogroup" aria-label="Offres">
        {offers.data.offers.map((o) => (
          <button key={o.code} type="button" role="radio" aria-checked={code === o.code} className={'bn-badge-radio' + (code === o.code ? ' is-selected' : '')} onClick={() => setCode(o.code)} style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 8 }}>
            <strong>{o.label}</strong> · {money(o.amount, offers.data!.currency)} {o.months === 12 ? '/ an (2 mois offerts)' : '/ mois'}
          </button>
        ))}
      </div>
      {usable.length ? (
        <>
          <h2 className="bn-set-group__title">Remise de parrainage</h2>
          <button type="button" role="radio" aria-checked={!rewardId} className={'bn-badge-radio' + (!rewardId ? ' is-selected' : '')} onClick={() => setRewardId('')} style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 8 }}>Sans remise</button>
          {usable.map((r) => (
            <button key={r.id} type="button" role="radio" aria-checked={rewardId === r.id} className={'bn-badge-radio' + (rewardId === r.id ? ' is-selected' : '')} onClick={() => setRewardId(r.id)} style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 8 }}>
              −{r.discount_percent} % · expire le {longDate(r.expires_at)}
            </button>
          ))}
        </>
      ) : null}
      {offer ? (
        <>
          <SettingRow label="Prix de l’offre" value={money(offer.amount, offers.data.currency)} />
          {reward ? <SettingRow label="Remise" value={`−${reward.discount_percent} %`} /> : null}
          <SettingRow label="Total" value={money(total, offers.data.currency)} />
        </>
      ) : null}
      {!offers.data.providerConfigured ? <p className="bn-pro-note">Le paiement en ligne n’est pas encore ouvert. Il sera proposé ici dès son activation.</p> : <p className="bn-pro-note">Vous serez redirigé vers le prestataire de paiement sécurisé. Aucune donnée bancaire ne transite par Yann.</p>}
      <div className="bn-set-actions">
        <Btn width={120} onClick={() => navigate('/settings/badge')}>Retour</Btn>
        <Btn primary width={216} disabled={!offer || busy || !offers.data.providerConfigured} onClick={() => void pay()}>{offer ? `Payer ${money(total, offers.data.currency)}` : 'Choisir une offre'}</Btn>
      </div>
    </>
  )
}

function Result() {
  const st = useStatus()
  if (st.loading) return <p className="bn-pro-note">Vérification du paiement…</p>
  const ok = st.data?.active
  return (
    <>
      <h2 className="bn-set-group__title">{ok ? 'Votre badge est actif' : 'Paiement en attente de confirmation'}</h2>
      <p className="bn-acc-lead">{ok ? `Actif jusqu’au ${st.data?.endsAt ? longDate(st.data.endsAt) : '—'}.` : 'Le badge est activé dès que le prestataire confirme le paiement. Revenez dans quelques instants.'}</p>
      <div className="bn-set-actions">
        {ok ? <Btn primary width={180} to="/settings/badge/gerer">Gérer le badge</Btn> : <Btn primary width={180} onClick={st.refresh}>Actualiser</Btn>}
      </div>
    </>
  )
}

function Manage() {
  const st = useStatus()
  const [busy, setBusy] = useState(false)
  if (st.loading) return <PageLoader />
  const sub = st.data?.subscription
  if (!st.data?.active || !sub || st.data.source !== 'subscription') return <Navigate to="/settings/badge" replace />
  const act = async (what: 'cancel' | 'reactivate') => {
    setBusy(true)
    try { await api(`/member/badge/subscriptions/${sub.id}/${what}`, { method: 'POST', body: '{}' }); invalidate('badge:'); st.refresh(); toast(what === 'cancel' ? 'Renouvellement annulé : le badge reste actif jusqu’à la fin de la période' : 'Renouvellement réactivé') }
    catch (e) { toast(err(e, 'Action impossible')) } finally { setBusy(false) }
  }
  return (
    <>
      <SettingRow label="Offre" value={sub.offer_code === 'annual' ? 'Annuelle' : 'Mensuelle'} />
      <SettingRow label="Montant" value={money(sub.amount, sub.currency)} />
      <SettingRow label="Actif depuis" value={sub.started_at ? longDate(sub.started_at) : '—'} />
      <SettingRow label="Fin de période" value={st.data.endsAt ? longDate(st.data.endsAt) : '—'} />
      <SettingRow label="Renouvellement" value={st.data.autoRenew ? 'Automatique' : 'Désactivé'} />
      <div className="bn-set-actions">
        {st.data.autoRenew ? <Btn width={254} disabled={busy} onClick={() => void act('cancel')}>Annuler le renouvellement</Btn> : <Btn primary width={254} disabled={busy} onClick={() => void act('reactivate')}>Réactiver le renouvellement</Btn>}
      </div>
    </>
  )
}

/** Le badge n'est pas encore ouvert : toutes ses pages affichent « Bientôt disponible ». */
const BADGE_OUVERT = false

function BadgeSoon() {
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  return (
    <div className="bn-soon" role="region" aria-labelledby="bn-soon-title">
      <div className="bn-soon__mark" aria-hidden="true"><BadgeCheck size={44} strokeWidth={1.6} /></div>
      <p className="bn-badge-soon__pill"><Sparkles size={14} aria-hidden="true" /> Bientôt disponible</p>
      <h2 id="bn-soon-title" className="bn-soon__title">Le badge Yann arrive bientôt</h2>
      <p className="bn-soon__text">Un signe distinctif près de votre nom, la mise en avant de votre profil et des avantages réservés. Nous finalisons son ouverture à tous les membres.</p>
      <ul className="bn-soon__perks">
        <li><BadgeCheck size={18} aria-hidden="true" /> Badge certifié à côté de votre nom</li>
        <li><HeartHandshake size={18} aria-hidden="true" /> Profil mis en avant dans les suggestions</li>
        <li><Bell size={18} aria-hidden="true" /> Accès en avant-première aux nouveautés</li>
      </ul>
      <div className="bn-soon__actions">
        <Btn
          primary
          width={320}
          disabled={busy || done}
          onClick={async () => {
            setBusy(true)
            try { await api('/member/badge/waitlist', { method: 'POST', body: '{}' }); setDone(true); toast('Vous serez prévenu à l’ouverture.') } catch (e) { toast(err(e, 'Inscription impossible pour le moment')) } finally { setBusy(false) }
          }}
        >
          {done ? <><BellRing size={16} aria-hidden="true" /> Vous serez prévenu</> : 'Me prévenir à l’ouverture'}
        </Btn>
        <Btn width={320} onClick={() => navigate('/settings')}>Retour aux paramètres</Btn>
      </div>
    </div>
  )
}

export function LiveBadge({ view }: { view: BadgeView }) {
  if (!BADGE_OUVERT) {
    return (
      <SettingsShell category="Badge Yann" title="Badge Yann" aside="Le badge Yann ouvrira prochainement. Inscrivez-vous pour être prévenu.">
        <BadgeSoon />
      </SettingsShell>
    )
  }
  const body = view === 'home' ? <Home /> : view === 'result' ? <Result /> : view === 'manage' ? <Manage /> : <Checkout />
  return (
    <SettingsShell category="Badge Yann" title={titles[view]} aside="Le badge Yann est un signe visuel affiché près de votre nom. Son ouverture à tous les membres est en préparation.">
      {body}
    </SettingsShell>
  )
}
