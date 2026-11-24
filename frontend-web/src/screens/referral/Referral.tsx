import { Fragment, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { appUrl, copyText } from '../../lib/store'
import { useApi } from '../../lib/useApi'
import { api } from '../../lib/api'
import { longDate } from '../../lib/brainet'
import { howItWorks, refStates, type RefBlock, type RefState, referralAside, referrals, referralTabs, referralTitles, rewards, rewardTabs, type Referral as ReferralItem, type ReferralView, type Reward } from '../../data/referral'
import '../../features/profile/profile.css'
import { Btn, Field, SettingRow, Tabs } from '../../features/profile/ProfileParts'
import '../../features/favorites/favorites.css'
import '../../features/referral/referral.css'
import '../../features/settings/settings.css'
import { Group, SettingsShell } from '../settings/Settings'

const avatar = '/media/profile/camille-48.webp'

/** Filleul : avatar 48, identité 15 / 12 / 13 (interligne 1,5), statut 13 medium. */
function ReferralRow({ r }: { r: ReferralItem }) {
  return (
    <li className="bn-ref-row">
      <img src={avatar} alt="" width={48} height={48} />
      <div className="bn-ref-row__id">
        <span className="bn-ref-row__name">{r.name}</span>
        <span className="bn-ref-row__handle">{r.handle} · [DATE_INSCRIPTION]</span>
        <span className="bn-ref-row__sub">{r.sub}</span>
      </div>
      <span className="bn-ref-row__status">{r.status}</span>
    </li>
  )
}

/** Remise : titre 20, statut 13, dates 12, action principale. */
function RewardGroup({ r }: { r: Reward }) {
  return (
    <section className="bn-set-group bn-ref-reward">
      <h2 className="bn-set-group__title">{r.title}</h2>
      <p className="bn-ref-reward__status">{r.status}</p>
      <p className="bn-ref-reward__dates">{r.dates}</p>
      {r.action ? <Btn primary width={194} to="/settings/badge">{r.action}</Btn> : null}
    </section>
  )
}

/** Bloc d’état (C / D / E / G). */
function Block({ b }: { b: RefBlock }) {
  return (
    <section className={'bn-fav-state' + (b.error ? ' is-error' : '')} role={b.error ? 'alert' : 'status'}>
      <p className="bn-fav-state__title">{b.t}</p>
      <p className="bn-fav-state__text">{b.d}</p>
      {b.extra ? <p className="bn-ref-extra">{b.extra.map((l, i) => <span key={i}>{l}</span>)}</p> : null}
      {b.bar ? <span className="bn-fav-state__bar" aria-hidden="true" /> : null}
      {b.retry ? <button type="button" className="bn-ref-retry" onClick={() => window.location.assign(window.location.pathname)}>Réessayer</button> : null}
      {b.actions?.map((a) => <button key={a} type="button" className="bn-fav-state__action" onClick={() => window.location.assign('/settings/parrainage')}>{a}</button>)}
    </section>
  )
}

const referralFilter = [() => true, (r: ReferralItem) => r.status === 'En attente' || r.status === 'Validation en cours', (r: ReferralItem) => r.status === 'Validé']

function ReferralList({ st }: { st?: RefState }) {
  const [tab, setTab] = useState(st?.tab ?? 0)
  const [picked, setPicked] = useState(false)
  const list = picked ? referrals.filter(referralFilter[tab] ?? (() => true)) : referrals
  return (
    <>
      <Tabs items={referralTabs} active={tab} onChange={(i) => (setTab(i), setPicked(true))} />
      <p className="bn-pro-note">{!picked || tab === 0 ? '5 invitations · exemples fictifs' : `${list.length} invitation${list.length > 1 ? 's' : ''}`}</p>
      <ul className="bn-ref-list">{list.map((r) => <ReferralRow key={r.name} r={r} />)}</ul>
    </>
  )
}

const rewardStatus: { status: string; action?: string }[] = [
  { status: 'Disponible · Filleul validé', action: 'Utiliser cette remise' },
  { status: 'Réservée · Filleul validé', action: 'Reprendre le paiement' },
  { status: 'Utilisée · Filleul validé' },
  { status: 'Expirée · Filleul validé' },
]

function RewardList({ st }: { st?: RefState }) {
  const [tab, setTab] = useState(st?.tab ?? 0)
  const over = st?.reward ?? (tab ? rewardStatus[tab] : undefined)
  return (
    <>
      <Tabs items={rewardTabs} active={tab} onChange={setTab} />
      <p className="bn-ref-lead">Une seule remise de 10 % peut être appliquée à un paiement.</p>
      {rewards.map((r, i) => <RewardGroup key={i} r={over ? { ...r, ...over, action: over.action } : r} />)}
      <SettingRow label="Voir les filleuls" to="/settings/parrainage/filleuls" />
    </>
  )
}

function Body({ view, st }: { view: ReferralView; st?: RefState }) {
  const navigate = useNavigate()
  if (view === 'referrals') return <ReferralList st={st} />
  if (view === 'rewards') return <RewardList st={st} />
  const link = appUrl('/register?parrain=CAMILLE-EXEMPLE')
  return (
    <>
      <h2 className="bn-ref-title">Partagez Brainet avec vos proches.</h2>
      <p className="bn-ref-lead">Invitez vos proches sur Brainet et recevez une remise de 10 % sur le badge lorsqu’un filleul est validé.</p>
      <Group title="Votre invitation">
        <Field label="Code de parrainage · exemple fictif" value="CAMILLE-EXEMPLE" />
        <div className="bn-set-actions"><Btn primary width={141} onClick={() => void copyText('CAMILLE-EXEMPLE', 'Code copié')}>Copier le code</Btn></div>
        <Field label="Lien unique · exemple fictif" value="[LIEN_UNIQUE_DE_PARRAINAGE]" />
        <div className="bn-set-actions">
          <Btn width={120} onClick={() => (navigator.share ? void navigator.share({ title: 'Rejoins-moi sur Brainet', url: link }).catch(() => undefined) : void copyText(link))}>Partager</Btn>
          <Btn primary width={141} onClick={() => void copyText(link)}>Copier le lien</Btn>
        </div>
      </Group>
      <Group title="Comment ça fonctionne">
        {howItWorks.map((h, i) => <SettingRow key={h} label={h} onClick={() => (i === 2 ? navigate('/settings/parrainage/remises') : navigate('/settings/parrainage/filleuls'))} />)}
      </Group>
      <p className="bn-pro-note">Aucun avantage pour le filleul n’est annoncé. Une remise est appliquée uniquement à un paiement du badge.</p>
    </>
  )
}


type RefMe = { code: string; invitationUrl: string; total?: number; pending?: number; qualified?: number; availableRewards?: number }
type RefItem = { id: string; status: string; created_at: string; qualified_at?: string | null }
type RefReward = { id: string; discount_percent: number; state: string; expires_at: string; created_at: string; reserved_until?: string | null }

const refStatus: Record<string, string> = { pending: 'En attente', qualified: 'Validé', rejected: 'Refusé', cancelled: 'Annulé' }
const rewardState = (r: RefReward) => (new Date(r.expires_at) <= new Date() ? 'Expirée' : r.state === 'used' ? 'Utilisée' : r.state === 'reserved' && r.reserved_until && new Date(r.reserved_until) > new Date() ? 'Réservée' : 'Disponible')

function LiveBody({ view }: { view: ReferralView }) {
  const navigate = useNavigate()
  const me = useApi('referral:me', () => api<RefMe>('/referrals/me'))
  const list = useApi(view === 'referrals' ? 'referral:list' : null, () => api<{ items: RefItem[]; total: number }>('/referrals/referrals?limit=100'))
  const rewardsQ = useApi(view === 'rewards' ? 'referral:rewards' : null, () => api<RefReward[]>('/referrals/rewards'))
  const [tab, setTab] = useState(0)
  const fail = (e: unknown, retry: () => void) => (
    <section className="bn-fav-state is-error" role="alert">
      <p className="bn-fav-state__title">Le parrainage n’a pas pu être chargé</p>
      <p className="bn-fav-state__text">{e instanceof Error ? e.message : 'Réessayez dans un instant.'}</p>
      <button type="button" className="bn-ref-retry" onClick={retry}>Réessayer</button>
    </section>
  )
  if (view === 'referrals') {
    if (list.error) return fail(list.error, list.refresh)
    const items = (list.data?.items || []).filter((r) => tab === 0 || (tab === 1 ? r.status === 'pending' : r.status === 'qualified'))
    return (
      <>
        <Tabs items={referralTabs} active={tab} onChange={setTab} />
        <p className="bn-pro-note">{list.loading ? 'Chargement…' : `${items.length} invitation${items.length > 1 ? 's' : ''}`}</p>
        {!list.loading && !items.length ? <p className="bn-pro-note">Aucun filleul pour le moment. Partagez votre lien depuis « Parrainage ».</p> : null}
        <ul className="bn-ref-list">
          {items.map((r, i) => (
            <li key={r.id} className="bn-ref-row">
              <div className="bn-ref-row__id">
                <span className="bn-ref-row__name">Filleul n° {(list.data?.items.length || 0) - i}</span>
                <span className="bn-ref-row__handle">Inscrit le {longDate(r.created_at)}</span>
                <span className="bn-ref-row__sub">{r.qualified_at ? `Validé le ${longDate(r.qualified_at)}` : 'Validation après vérification de l’e-mail et profil complété'}</span>
              </div>
              <span className="bn-ref-row__status">{refStatus[r.status] || r.status}</span>
            </li>
          ))}
        </ul>
        <p className="bn-pro-note">Par confidentialité, l’identité de vos filleuls n’est pas affichée.</p>
      </>
    )
  }
  if (view === 'rewards') {
    if (rewardsQ.error) return fail(rewardsQ.error, rewardsQ.refresh)
    const states = ['Disponible', 'Réservée', 'Utilisée', 'Expirée']
    const items = (rewardsQ.data || []).filter((r) => tab === 0 || rewardState(r) === states[tab - 1])
    return (
      <>
        <Tabs items={rewardTabs} active={tab} onChange={setTab} />
        <p className="bn-ref-lead">Une seule remise peut être appliquée à un paiement du badge.</p>
        {rewardsQ.loading ? <p className="bn-pro-note">Chargement…</p> : !items.length ? <p className="bn-pro-note">Aucune remise. Elle apparaît dès qu’un filleul est validé.</p> : items.map((r) => {
          const st = rewardState(r)
          return (
            <section key={r.id} className="bn-set-group bn-ref-reward">
              <h2 className="bn-set-group__title">Remise de {r.discount_percent} % sur le badge</h2>
              <p className="bn-ref-reward__status">{st}</p>
              <p className="bn-ref-reward__dates">Obtenue le {longDate(r.created_at)} · expire le {longDate(r.expires_at)}</p>
              {st === 'Disponible' || st === 'Réservée' ? <Btn primary width={194} onClick={() => navigate(`/settings/badge/offres?remise=${r.id}`)}>{st === 'Réservée' ? 'Reprendre le paiement' : 'Utiliser cette remise'}</Btn> : null}
            </section>
          )
        })}
        <SettingRow label="Voir les filleuls" to="/settings/parrainage/filleuls" />
      </>
    )
  }
  if (me.error) return fail(me.error, me.refresh)
  const code = me.data?.code || '…'
  const link = me.data?.invitationUrl ? appUrl(`/invite?ref=${encodeURIComponent(me.data.code)}`) : ''
  return (
    <>
      <h2 className="bn-ref-title">Partagez Brainet avec vos proches.</h2>
      <p className="bn-ref-lead">Invitez vos proches sur Brainet et recevez une remise sur le badge lorsqu’un filleul est validé.</p>
      <Group title="Votre invitation">
        <label className="bn-pro-field"><span className="bn-pro-field__label">Code de parrainage</span><input className="bn-pro-field__input" readOnly value={code} /></label>
        <div className="bn-set-actions"><Btn primary width={141} disabled={!me.data} onClick={() => void copyText(code, 'Code copié')}>Copier le code</Btn></div>
        <label className="bn-pro-field"><span className="bn-pro-field__label">Lien unique</span><input className="bn-pro-field__input" readOnly value={link} /></label>
        <div className="bn-set-actions">
          <Btn width={120} disabled={!link} onClick={() => (navigator.share ? void navigator.share({ title: 'Rejoins-moi sur Brainet', url: link }).catch(() => undefined) : void copyText(link))}>Partager</Btn>
          <Btn primary width={141} disabled={!link} onClick={() => void copyText(link)}>Copier le lien</Btn>
        </div>
      </Group>
      {me.data ? (
        <Group title="Votre bilan">
          <SettingRow label="Filleuls" value={String(me.data.total ?? 0)} to="/settings/parrainage/filleuls" />
          <SettingRow label="Validés" value={String(me.data.qualified ?? 0)} to="/settings/parrainage/filleuls" />
          <SettingRow label="Remises disponibles" value={String(me.data.availableRewards ?? 0)} to="/settings/parrainage/remises" />
        </Group>
      ) : null}
      <Group title="Comment ça fonctionne">
        {howItWorks.map((h, i) => <SettingRow key={h} label={h} onClick={() => (i === 2 ? navigate('/settings/parrainage/remises') : navigate('/settings/parrainage/filleuls'))} />)}
      </Group>
    </>
  )
}

/** Parrainage (W-108 → W-110) ; `state` = états C / D / E et variantes G (`data/referral`). */
export function Referral({ view, state }: { view: ReferralView; state?: string }) {
  const st = state ? refStates[view][state] : undefined
  return (
    <SettingsShell category="Parrainage" title={referralTitles[view]} aside={referralAside[view]}>
      <Fragment>
        {st ? <Block b={st.b} /> : null}
        {st?.only ? null : window.location.pathname.startsWith('/screen') ? <Body view={view} st={st} /> : <LiveBody view={view} />}
      </Fragment>
    </SettingsShell>
  )
}
