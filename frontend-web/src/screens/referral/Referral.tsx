import { Fragment } from 'react'
import { howItWorks, refStates, type RefBlock, type RefState, referralAside, referrals, referralTabs, referralTitles, rewards, rewardTabs, type Referral as ReferralItem, type ReferralView, type Reward } from '../../data/referral'
import '../../features/profile/profile.css'
import { Btn, Field, SettingRow, Tabs } from '../../features/profile/ProfileParts'
import '../../features/favorites/favorites.css'
import '../../features/referral/referral.css'
import '../../features/settings/settings.css'
import { Group, SettingsShell } from '../settings/Settings'

const avatar = '/media/profile/camille-48.png'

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
      {r.action ? <Btn primary width={194}>{r.action}</Btn> : null}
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
      {b.retry ? <button type="button" className="bn-ref-retry">Réessayer</button> : null}
      {b.actions?.map((a) => <button key={a} type="button" className="bn-fav-state__action">{a}</button>)}
    </section>
  )
}

function Body({ view, st }: { view: ReferralView; st?: RefState }) {
  if (view === 'referrals')
    return (
      <>
        <Tabs items={referralTabs} active={st?.tab ?? 0} />
        <p className="bn-pro-note">5 invitations · exemples fictifs</p>
        <ul className="bn-ref-list">{referrals.map((r) => <ReferralRow key={r.name} r={r} />)}</ul>
      </>
    )
  if (view === 'rewards')
    return (
      <>
        <Tabs items={rewardTabs} active={st?.tab ?? 0} />
        <p className="bn-ref-lead">Une seule remise de 10 % peut être appliquée à un paiement.</p>
        {rewards.map((r, i) => <RewardGroup key={i} r={st?.reward ? { ...r, ...st.reward, action: st.reward.action } : r} />)}
        <SettingRow label="Voir les filleuls" />
      </>
    )
  return (
    <>
      <h2 className="bn-ref-title">Partagez Brainet avec vos proches.</h2>
      <p className="bn-ref-lead">Invitez vos proches sur Brainet et recevez une remise de 10 % sur le badge lorsqu’un filleul est validé.</p>
      <Group title="Votre invitation">
        <Field label="Code de parrainage · exemple fictif" value="CAMILLE-EXEMPLE" />
        <div className="bn-set-actions"><Btn primary width={141}>Copier le code</Btn></div>
        <Field label="Lien unique · exemple fictif" value="[LIEN_UNIQUE_DE_PARRAINAGE]" />
        <div className="bn-set-actions">
          <Btn width={120}>Partager</Btn>
          <Btn primary width={141}>Copier le lien</Btn>
        </div>
      </Group>
      <Group title="Comment ça fonctionne">
        {howItWorks.map((h) => <SettingRow key={h} label={h} />)}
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
