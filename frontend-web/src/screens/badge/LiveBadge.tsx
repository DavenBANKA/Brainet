/** Badge Brainet réel : statut, offres, remise de parrainage, paiement (prestataire externe), gestion du renouvellement. */
import { PageLoader } from '../../ui/PageLoader'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { useApi, invalidate } from '../../lib/useApi'
import { longDate } from '../../lib/brainet'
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
type Status = { active: boolean; subscription: Sub | null; endsAt: string | null; autoRenew: boolean }
type Reward = { id: string; discount_percent: number; state: string; expires_at: string; reserved_until?: string | null }

const money = (n: number, c = 'XOF') => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(n)
const err = (e: unknown, f: string) => (e instanceof Error && e.message ? e.message : f)
const titles: Record<BadgeView, string> = { home: 'Badge Brainet', offers: 'Choisir une offre', discount: 'Choisir une offre', payment: 'Choisir une offre', result: 'Résultat du paiement', manage: 'Gérer le badge' }

function useStatus() { return useApi('badge:status', () => api<Status>('/member/badge/status')) }

function Home() {
  const { person } = useMe()
  const st = useStatus()
  return (
    <div className="bn-badge">
      <div className="bn-badge-hero">
        <Avatar person={person} size={120} />
        <div>
          <p className="bn-badge-hero__name">{person.name}{st.data?.active ? <span className="bn-pro-id__badge"><VerifiedBadge /></span> : null}</p>
          <p className="bn-pro-account__handle">@{person.handle}</p>
        </div>
      </div>
      <h2 className="bn-badge-xl">Un badge près de votre nom.</h2>
      <p className="bn-acc-lead">Affichez le badge Brainet sur votre profil. Un repère visuel, simplement.</p>
      {st.loading ? <PageLoader compact label="Chargement du statut…" /> : st.data?.active ? (
        <>
          <p className="bn-acc-lead">Badge actif jusqu’au {st.data.endsAt ? longDate(st.data.endsAt) : '—'}{st.data.autoRenew ? ' · renouvellement automatique' : ' · sans renouvellement'}.</p>
          <div className="bn-set-actions"><Btn primary width={180} to="/settings/badge/gerer">Gérer le badge</Btn></div>
        </>
      ) : (
        <div className="bn-set-actions"><Btn primary width={200} to="/settings/badge/offres">Obtenir le badge</Btn></div>
      )}
      <p className="bn-pro-note">Le badge ne certifie ni l’identité ni les compétences et ne garantit pas la visibilité.</p>
    </div>
  )
}

function Checkout() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const offers = useApi('badge:offers', () => api<Offers>('/member/badge/offers'))
  const rewards = useApi('referral:rewards', () => api<Reward[]>('/referrals/rewards'))
  const [code, setCode] = useState('')
  const [rewardId, setRewardId] = useState(params.get('remise') || '')
  const [busy, setBusy] = useState(false)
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
      {!offers.data.providerConfigured ? <p className="bn-pro-note">Le paiement en ligne n’est pas encore ouvert. Il sera proposé ici dès son activation.</p> : <p className="bn-pro-note">Vous serez redirigé vers le prestataire de paiement sécurisé. Aucune donnée bancaire ne transite par Brainet.</p>}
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
  if (!st.data?.active || !sub) return (<><p className="bn-acc-lead">Vous n’avez pas de badge actif.</p><div className="bn-set-actions"><Btn primary width={200} to="/settings/badge/offres">Obtenir le badge</Btn></div></>)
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

export function LiveBadge({ view }: { view: BadgeView }) {
  const body = view === 'home' ? <Home /> : view === 'result' ? <Result /> : view === 'manage' ? <Manage /> : <Checkout />
  return (
    <SettingsShell category="Badge Brainet" title={titles[view]} aside="Le badge est un signe visuel lié à un abonnement payant. Les paiements sont traités par un prestataire sécurisé.">
      {body}
    </SettingsShell>
  )
}
