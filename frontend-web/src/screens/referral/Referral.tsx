import { Fragment, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { appUrl, copyText } from '../../lib/store'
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

/** Parrainage (W-108 → W-110) ; `state` = états C / D / E et variantes G (`data/referral`). */
export function Referral({ view, state }: { view: ReferralView; state?: string }) {
  const st = state ? refStates[view][state] : undefined
  return (
    <SettingsShell category="Parrainage" title={referralTitles[view]} aside={referralAside[view]}>
      <Fragment>
        {st ? <Block b={st.b} /> : null}
        {st?.only ? null : <Body view={view} st={st} />}
      </Fragment>
    </SettingsShell>
  )
}
