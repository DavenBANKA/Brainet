/** Paramètres réels : informations privées, sécurité (mot de passe, sessions), notifications, confidentialité, comptes bloqués, apparence, langue. */
import { getLang, setLang, type Lang } from '../../lib/i18n'
import { PageLoader } from '../../ui/PageLoader'
import { Check, Laptop, Smartphone } from 'lucide-react'
import { Fragment, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApi } from '../../lib/useApi'
import {
  blockUser, changePassword, fetchBlocks, fetchPersonal, fetchSessions, fetchSettings, logout, longDate, relativeTime, requestEmailChange,
  revokeOtherSessions, revokeSession, saveSettings, savePersonal, toPerson, unblockUser, type MemberSettings,
} from '../../lib/brainet'
import { clearSession } from '../../lib/api'
import { useMe } from '../../lib/session'
import { toast } from '../../lib/store'
import { saveThemePreference, type ThemePreference } from '../../lib/theme'
import { settingsAside, settingsRoutes, settingsTitles as titles, type SettingsView } from '../../data/settings'
import { BackButton, Btn, SettingRow, Tabs, Title, VerifiedBadge, Workspace } from '../../features/profile/ProfileParts'
import '../../features/profile/profile.css'
import '../../features/settings/settings.css'
import { AppLayout } from '../../layout/AppLayout'
import { Avatar } from '../../ui/Avatar'
import { Icon } from '../../ui/Icon'
import { Group, Rubric, SectionNav, ThemeChoice } from './Settings'
import { VerifiedMark } from '../../ui/VerifiedMark'
import { openCookieSettings } from '../../lib/consent'

const errMsg = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback)

function Loading({ retry, error }: { retry: () => void; error?: unknown }) {
  return error ? (
    <section className="bn-pro-state is-erreur" role="alert">
      <p className="bn-pro-state__title">Cette section n’a pas pu être chargée</p>
      <p className="bn-pro-state__text">{errMsg(error, 'Vérifiez votre connexion.')}</p>
      <Btn width={132} onClick={retry}>Réessayer</Btn>
    </section>
  ) : <PageLoader label="Chargement des paramètres…" />
}

/* ───────── Accueil ───────── */

function Home() {
  const navigate = useNavigate()
  const { person } = useMe()
  const [q, setQ] = useState('')
  const [confirm, setConfirm] = useState(false)
  const go = (label: string) => () => {
    if (label === 'Se déconnecter') return setConfirm(true)
    if (label === 'Supprimer le compte') return navigate('/settings/compte')
    navigate(settingsRoutes[label] ?? '/settings')
  }
  const row = (label: string, extra: { value?: string; danger?: boolean } = {}) => <SettingRow key={label} label={label} {...extra} onClick={go(label)} />
  const all = ['Informations personnelles', 'Sécurité', 'Confidentialité', 'Comptes bloqués', 'Notifications', 'Apparence', 'Langue', 'Favoris', 'Parrainage', 'Badge Brainet', 'Centre d’aide', 'Se déconnecter', 'Supprimer le compte']
  const needle = q.trim().toLocaleLowerCase('fr')
  return (
    <>
      <div className="bn-pro-account">
        <Avatar person={person} size={48} />
        <div>
          <p className="bn-pro-account__name">{person.name}{person.verified ? <span className="bn-pro-id__badge"><VerifiedBadge /></span> : null}</p>
          <p className="bn-pro-account__handle">@{person.handle}</p>
        </div>
      </div>
      <SettingRow label="Voir le profil" to="/profile" />
      <label className="bn-pro-field">
        <span className="bn-pro-field__label">Rechercher dans les paramètres</span>
        <input className="bn-pro-field__input" placeholder="Un réglage, une rubrique…" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      {confirm ? (
        <section className="bn-vb is-confirm" role="alertdialog" aria-label="Se déconnecter ?">
          <p className="bn-vb__title">Se déconnecter de Brainet ?</p>
          <p className="bn-vb__text">Vous devrez vous reconnecter pour retrouver votre espace.</p>
          <button type="button" className="bn-vb__opt" onClick={() => setConfirm(false)}>Annuler</button>
          <button type="button" className="bn-vb__action" onClick={async () => { await logout(); clearSession(); navigate('/login', { replace: true }) }}>Se déconnecter</button>
        </section>
      ) : null}
      {needle ? (
        <div className="bn-set-search">
          {all.filter((l) => l.toLocaleLowerCase('fr').includes(needle)).map((l) => row(l, { danger: l === 'Supprimer le compte' }))}
        </div>
      ) : (
        <div className="bn-set-rubrics">
          <div className="bn-set-rubrics__col">
            <Rubric title="COMPTE">{row('Informations personnelles')}{row('Sécurité')}{row('Confidentialité')}{row('Comptes bloqués')}</Rubric>
            <Rubric title="PRÉFÉRENCES">{row('Notifications')}{row('Apparence')}{row('Langue')}<SettingRow label="Cookies" onClick={openCookieSettings} /></Rubric>
            <Rubric title="CONTENUS">{row('Favoris')}</Rubric>
          </div>
          <div className="bn-set-rubrics__col">
            <Rubric title="BRAINET">{row('Parrainage')}{row('Badge Brainet')}{row('Centre d’aide')}</Rubric>
            <Rubric title="SESSION">{row('Se déconnecter')}{row('Supprimer le compte', { danger: true })}</Rubric>
          </div>
        </div>
      )}
    </>
  )
}

/* ───────── Informations personnelles ───────── */

function Editable({ label, value, type = 'text', onSave, placeholder }: { label: string; value: string; type?: string; placeholder?: string; onSave: (v: string, password: string) => Promise<void> }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  if (!editing) return <SettingRow label={label} value={value || placeholder || 'Non renseigné'} onClick={() => (setDraft(value), setEditing(true))} />
  return (
    <div className="bn-set-edit">
      <label className="bn-pro-field">
        <span className="bn-pro-field__label">{label}</span>
        <input className="bn-pro-field__input" type={type} value={draft} autoFocus onChange={(e) => setDraft(e.target.value)} />
      </label>
      {type === 'email' ? (
        <label className="bn-pro-field">
          <span className="bn-pro-field__label">Mot de passe actuel</span>
          <input className="bn-pro-field__input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
      ) : null}
      <div className="bn-set-actions">
        <Btn width={120} onClick={() => setEditing(false)}>Annuler</Btn>
        <Btn primary width={120} disabled={busy || !draft.trim()} onClick={async () => {
          setBusy(true)
          try { await onSave(draft.trim(), password); setEditing(false); setPassword('') }
          catch (e) { toast(errMsg(e, 'Enregistrement impossible')) }
          finally { setBusy(false) }
        }}>Enregistrer</Btn>
      </div>
    </div>
  )
}

function Personal() {
  const { person } = useMe()
  const p = useApi('me:personal', fetchPersonal)
  if (!p.data) return <Loading retry={p.refresh} error={p.error} />
  const d = p.data as typeof p.data & { createdAt?: string; pendingEmail?: string | null }
  return (
    <>
      <Group title="Informations publiques">
        <SettingRow label="Nom et pseudo" value={`${person.name} · @${person.handle}`} to="/profile/modifier" />
        <SettingRow label="Modifier le profil public" to="/profile/modifier" />
      </Group>
      <Group title="Informations privées">
        <Editable label="Adresse e-mail" type="email" value={d.email} onSave={async (v, pw) => {
          await requestEmailChange(v, pw)
          toast('Un lien de confirmation a été envoyé à la nouvelle adresse')
          p.refresh()
        }} />
        {d.pendingEmail ? <p className="bn-pro-note">En attente de confirmation : {d.pendingEmail}</p> : null}
        <Editable label="Date de naissance" type="date" value={d.birthDate || ''} onSave={async (v) => { await savePersonal({ birthDate: v }); toast('Date de naissance enregistrée'); p.refresh() }} />
        <Editable label="Pays / région" value={d.country || ''} onSave={async (v) => { await savePersonal({ country: v }); toast('Pays enregistré'); p.refresh() }} />
        <SettingRow label="Création du compte" value={d.createdAt ? longDate(d.createdAt) : '—'} onClick={() => toast('La date de création du compte ne peut pas être modifiée')} />
      </Group>
      <p className="bn-pro-note">Ces informations ne sont jamais affichées sur votre profil public.</p>
    </>
  )
}

/* ───────── Sécurité ───────── */

function Security() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)
  const sessions = useApi('me:sessions', async () => { const r = await fetchSessions(); return Array.isArray(r) ? r : r.sessions || [] })
  const save = async () => {
    if (next.length < 8) return toast('Le nouveau mot de passe doit contenir au moins 8 caractères')
    if (next !== again) return toast('Les deux mots de passe ne correspondent pas')
    if (current === next) return toast('Choisissez un mot de passe différent de l’actuel')
    setBusy(true)
    try { await changePassword(current, next); toast('Mot de passe modifié'); setCurrent(''); setNext(''); setAgain('') }
    catch (e) { toast(errMsg(e, 'Mot de passe non modifié')) }
    finally { setBusy(false) }
  }
  const list = sessions.data || []
  const others = list.filter((s) => !s.current)
  const pass = (label: string, value: string, set: (v: string) => void, auto: string) => (
    <label className="bn-pro-field">
      <span className="bn-pro-field__label">{label}</span>
      <input className="bn-pro-field__input" type="password" autoComplete={auto} value={value} onChange={(e) => set(e.target.value)} />
    </label>
  )
  return (
    <>
      <Group title="Modifier le mot de passe">
        <div className="bn-set-pass">
          {pass('Mot de passe actuel', current, setCurrent, 'current-password')}
          {pass('Nouveau mot de passe', next, setNext, 'new-password')}
          {pass('Confirmer le mot de passe', again, setAgain, 'new-password')}
        </div>
        <p className="bn-pro-note">8 caractères minimum. Les autres appareils seront déconnectés.</p>
        <div className="bn-set-actions"><Btn primary width={239} disabled={busy || !current || !next} onClick={() => void save()}>Enregistrer le mot de passe</Btn></div>
      </Group>
      <Group title="Sessions actives">
        {sessions.loading ? <PageLoader compact label="Chargement des sessions…" /> : sessions.error ? <Loading retry={sessions.refresh} error={sessions.error} /> : (
          list.map((s) => (
            <SettingRow
              key={s.id}
              icon={/mobile|android|iphone/i.test(s.device || '') ? Smartphone : Laptop}
              label={s.current ? 'Cet appareil' : s.device || 'Appareil'}
              sub={`${s.device || 'Navigateur'} · ${s.current ? 'actif maintenant' : s.lastSeenAt ? relativeTime(s.lastSeenAt) : ''}`}
              value={s.current ? 'Session actuelle' : 'Déconnecter'}
              onClick={async () => {
                if (s.current) return toast('C’est la session que vous utilisez actuellement')
                try { await revokeSession(s.id); toast('L’appareil a été déconnecté'); sessions.refresh() } catch (e) { toast(errMsg(e, 'Déconnexion impossible')) }
              }}
            />
          ))
        )}
        <div className="bn-set-actions">
          <Btn primary width={314} disabled={!others.length} onClick={async () => {
            try { const r = await revokeOtherSessions(); toast(`${r.revoked} appareil(s) déconnecté(s)`); sessions.refresh() } catch (e) { toast(errMsg(e, 'Déconnexion impossible')) }
          }}>Déconnecter tous les autres appareils</Btn>
        </div>
      </Group>
    </>
  )
}

/* ───────── Notifications et confidentialité ───────── */

const notifLabels: [string, string][] = [
  ['likes', 'J’aime et réactions'], ['comments', 'Commentaires et réponses'], ['followers', 'Nouveaux abonnés'], ['follow_requests', 'Demandes de suivi'],
  ['mentions', 'Mentions'], ['tags', 'Identifications'], ['collaborations', 'Collaborations'], ['messages', 'Messages'], ['private_groups', 'Groupes privés'],
  ['communities', 'Communautés'], ['reels_moments', 'Reels et Moments'], ['referral', 'Parrainage'], ['badge', 'Badge et paiement'], ['brainet', 'Informations Brainet'],
]
const privacyLabels: [string, string][] = [
  ['follow', 'Vous suivre'], ['message', 'Vous envoyer un message'], ['comment', 'Commenter vos publications'], ['moment_reply', 'Répondre à vos Moments'],
  ['mention', 'Vous mentionner'], ['tag', 'Vous identifier'], ['collab', 'Vous proposer une collaboration'], ['group_add', 'Vous ajouter à un groupe'],
  ['see_connections', 'Voir vos abonnés et abonnements'],
]
const audienceLabel: Record<string, string> = { everyone: 'Tout le monde', followers: 'Abonnés', following: 'Comptes suivis', mutuals: 'Mutuels', nobody: 'Personne' }
const audienceOrder = ['everyone', 'followers', 'following', 'mutuals', 'nobody']

function useSettings() {
  const s = useApi('me:settings', fetchSettings)
  const patch = async (p: Partial<MemberSettings>, ok?: string) => {
    const before = s.data
    s.setData((d) => (d ? { ...d, ...p, notifications: { ...d.notifications, ...p.notifications }, privacy: { ...d.privacy, ...p.privacy } } : d))
    try { const r = await saveSettings(p); s.setData((d) => ({ ...d, ...r })); if (ok) toast(ok) }
    catch (e) { s.setData(() => before as MemberSettings); toast(errMsg(e, 'Réglage non enregistré')) }
  }
  return { s, patch }
}

function Notifications() {
  const { s, patch } = useSettings()
  if (!s.data) return <Loading retry={s.refresh} error={s.error} />
  const n = s.data.notifications || {}
  const half = Math.ceil(notifLabels.length / 2)
  const toggle = (key: string, label: string) => (
    <label key={key} className="bn-set-toggle">
      <span className="bn-set-toggle__label">{label}</span>
      <span className="bn-set-toggle__state">{n[key] !== false ? 'Activé' : 'Désactivé'}</span>
      <input type="checkbox" className="bn-set-switch" role="switch" aria-label={label} checked={n[key] !== false} onChange={(e) => void patch({ notifications: { [key]: e.target.checked } })} />
    </label>
  )
  return (
    <>
      <Group title="Vos notifications">
        <div className="bn-set-toggles">
          <div className="bn-set-toggles__col">{notifLabels.slice(0, half).map(([k, l]) => toggle(k, l))}</div>
          <div className="bn-set-toggles__col">{notifLabels.slice(half).map(([k, l]) => toggle(k, l))}</div>
        </div>
      </Group>
      <SettingRow label="Sécurité" sub="Les alertes nécessaires au compte ne peuvent pas être désactivées." value="Essentielles" onClick={() => toast('Les alertes de sécurité restent toujours actives')} />
    </>
  )
}

/** Cookies : indépendant du compte (fonctionne même si les réglages ne se chargent pas). */
function CookieGroup() {
  return (
    <Group title="Cookies et traceurs">
      <SettingRow label="Gérer les cookies" sub="Choisir ce que Brainet garde sur cet appareil (préférences, mesure d’audience)." onClick={openCookieSettings} />
      <SettingRow label="Politique de cookies" sub="Liste complète des cookies, finalités et durées." to="/cookies" />
    </Group>
  )
}

function Privacy() {
  const { s, patch } = useSettings()
  if (!s.data) return <><Loading retry={s.refresh} error={s.error} /><CookieGroup /></>
  const priv = Boolean(s.data.isPrivate)
  const p = s.data.privacy || {}
  return (
    <>
      <Group title="Visibilité du compte">
        <Tabs items={['Public', 'Privé']} active={priv ? 1 : 0} onChange={(i) => void patch({ isPrivate: i === 1 }, i === 1 ? 'Votre compte est maintenant privé' : 'Votre compte est maintenant public')} />
        <p className="bn-pro-note">Votre compte est actuellement {priv ? 'privé' : 'public'}.</p>
      </Group>
      <Group title="Qui peut…">
        {privacyLabels.map(([k, l]) => {
          const v = p[k] || 'everyone'
          return (
            <label key={k} className="bn-set-audience">
              <span className="bn-set-audience__label">{l}</span>
              <select className="bn-set-audience__select" value={v} aria-label={l} onChange={(e) => void patch({ privacy: { [k]: e.target.value } }, `${l} : ${audienceLabel[e.target.value]}`)}>
                {audienceOrder.map((a) => <option key={a} value={a}>{audienceLabel[a]}</option>)}
              </select>
            </label>
          )
        })}
      </Group>
      <CookieGroup />
    </>
  )
}

/* ───────── Comptes bloqués ───────── */

function Blocked() {
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  useEffect(() => { const t = window.setTimeout(() => setTerm(q.trim()), 300); return () => window.clearTimeout(t) }, [q])
  const list = useApi(`me:blocks:${term}`, () => fetchBlocks(term))
  const [undone, setUndone] = useState<Set<string>>(new Set())
  return (
    <>
      <label className="bn-pro-field">
        <span className="bn-pro-field__label">Rechercher un compte bloqué</span>
        <input className="bn-pro-field__input" placeholder="Nom ou @pseudo" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      {list.loading ? <PageLoader compact /> : list.error ? <Loading retry={list.refresh} error={list.error} /> : !list.data?.length ? (
        <p className="bn-pro-note">{term ? `Aucun compte bloqué ne correspond à « ${term} ».` : 'Vous n’avez bloqué aucun compte.'}</p>
      ) : (
        <div className="bn-pro-members">
          {list.data.map((b) => {
            const person = toPerson(b, b.id)
            const isUndone = undone.has(person.id)
            return (
              <div key={person.id} className="bn-pro-member" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0' }}>
                <Avatar person={person} size={40} />
                <span style={{ flex: 1 }}><span style={{ display: 'block', fontWeight: 600 }}>{person.name}<VerifiedMark show={person.verified} /></span><span style={{ color: 'var(--texte-secondaire)', fontSize: 13 }}>@{person.handle}</span></span>
                <Btn width={120} onClick={async () => {
                  try {
                    if (isUndone) { await blockUser(person.id); setUndone((s) => { const n = new Set(s); n.delete(person.id); return n }); toast(`${person.name} est de nouveau bloqué`) }
                    else { await unblockUser(person.id); setUndone((s) => new Set(s).add(person.id)); toast(`${person.name} est débloqué`) }
                  } catch (e) { toast(errMsg(e, 'Action impossible')) }
                }}>{isUndone ? 'Bloquer' : 'Débloquer'}</Btn>
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}

/* ───────── Apparence et langue ───────── */

function Appearance() {
  const { patch } = useSettings()
  return (
    <>
      <h2 className="bn-set-group__title">Choisissez votre thème</h2>
      <p className="bn-set-lead">Le même espace, selon votre préférence.</p>
      <div onClickCapture={(e) => {
        const btn = (e.target as HTMLElement).closest('[role=radio]')
        const idx = btn ? Array.from(btn.parentElement!.children).indexOf(btn) : -1
        const t = (['dark', 'light', 'system'] as ThemePreference[])[idx]
        if (t) { saveThemePreference(t); void patch({ theme: t }) }
      }}>
        <ThemeChoice />
      </div>
    </>
  )
}

function Language() {
  const { patch } = useSettings()
  const current = getLang()
  const langs: [string, string][] = [['fr', 'Français'], ['en', 'English']]
  return (
    <>
      <h2 className="bn-set-group__title">Langue de l’application</h2>
      <p className="bn-set-lead">La langue utilisée pour les menus et les réglages de Brainet.</p>
      {langs.map(([k, l]) => (
        <button key={k} type="button" className="bn-set-lang" aria-current={k === current} onClick={() => { if (k === current) return; void patch({ language: k }).then(() => setLang(k as Lang)) }} style={{ width: '100%', background: 'none', border: 0, color: 'inherit', font: 'inherit', cursor: 'pointer', opacity: k === current ? 1 : 0.7 }}>
          <span className="bn-set-lang__name">{l}</span>
          <span className="bn-set-lang__state">{k === current ? 'Sélectionné' : ''}</span>
          {k === current ? <Icon icon={Check} size={22} /> : null}
        </button>
      ))}
    </>
  )
}

export function LiveSettings({ view }: { view: SettingsView }) {
  const [title, category] = titles[view]
  const body = { home: <Home />, personal: <Personal />, security: <Security />, notifications: <Notifications />, privacy: <Privacy />, blocked: <Blocked />, appearance: <Appearance />, language: <Language /> }[view]
  return (
    <AppLayout section="settings" variant="surface">
      <Workspace section={<SectionNav active={category} />} header={<Fragment><BackButton /><Title>{title}</Title></Fragment>} aside={{ title: 'À savoir', text: settingsAside[view] }}>
        {body}
      </Workspace>
    </AppLayout>
  )
}
