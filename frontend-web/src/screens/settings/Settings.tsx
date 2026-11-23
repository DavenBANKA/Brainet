import { Check, CircleCheck, Laptop, Smartphone } from 'lucide-react'
import { Fragment, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { clearSession } from '../../lib/api'
import { toast, useFlag, useStored } from '../../lib/store'
import { relations } from '../../data/profile'
import { settingsAside, settingsCategories, settingsRoutes, toggleGroups, type SettingsView } from '../../data/settings'
import { variants } from '../../data/variants'
import { readThemePreference, saveThemePreference, type ThemePreference } from '../../lib/theme'
import { BackButton, Btn, VariantBlock, VerifiedBadge, Field, MemberRow, SettingRow, StateBlock, Tabs, Title, Workspace, type ProfileState } from '../../features/profile/ProfileParts'
import '../../features/profile/profile.css'
import '../../features/settings/settings.css'
import { AppLayout } from '../../layout/AppLayout'
import { Icon } from '../../ui/Icon'

/** « Navigation de section » (180 px) : titre 20 + catégories p 10, r 6, gap 8. */
function SectionNav({ active }: { active?: string }) {
  return (
    <nav className="bn-set-nav" aria-label="Rubriques des paramètres">
      <Link to="/settings" className="bn-set-nav__title" style={{ color: 'inherit', textDecoration: 'none' }}>Paramètres</Link>
      {settingsCategories.map((c) => (
        <Link key={c} to={settingsRoutes[c] ?? '/settings'} className={'bn-set-nav__item' + (c === active ? ' is-active' : '')} aria-current={c === active ? 'page' : undefined}>
          {c}
        </Link>
      ))}
    </nav>
  )
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bn-set-group">
      <h2 className="bn-set-group__title">{title}</h2>
      {children}
    </section>
  )
}

function Toggle({ label, on = true, disabled }: { label: string; on?: boolean; disabled?: boolean }) {
  const [value, , set] = useFlag(`notif:${label}`, on)
  return (
    <label className={'bn-set-toggle' + (disabled ? ' is-disabled' : '')}>
      <span className="bn-set-toggle__label">{label}</span>
      <span className="bn-set-toggle__state">{value && !disabled ? 'Activé' : 'Désactivé'}</span>
      <input
        type="checkbox"
        className="bn-set-switch"
        role="switch"
        checked={value && !disabled}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => set(e.target.checked)}
      />
    </label>
  )
}

/** Ligne modifiable sur place (e-mail, date de naissance, pays…) ; la valeur reste conservée. */
function EditableRow({ id, label, initial, sub, badge, type = 'text', plain }: { id: string; label: string; initial: string; sub?: boolean; badge?: string; type?: string; plain?: boolean }) {
  const [value, setValue] = useStored(`info:${id}`, initial)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  if (editing)
    return (
      <div className="bn-set-edit">
        <label className="bn-pro-field">
          <span className="bn-pro-field__label">{label}</span>
          <input className="bn-pro-field__input" type={type} value={draft} autoFocus onChange={(e) => setDraft(e.target.value)} />
        </label>
        <div className="bn-set-actions">
          <Btn width={120} onClick={() => (setDraft(value), setEditing(false))}>Annuler</Btn>
          <Btn
            primary
            width={120}
            disabled={!draft.trim()}
            onClick={() => {
              if (type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(draft.trim())) return toast('Adresse e-mail invalide')
              setValue(draft.trim())
              setEditing(false)
              toast(type === 'email' ? 'Un lien de vérification a été envoyé à la nouvelle adresse' : `${label} enregistré`)
            }}
          >
            Enregistrer
          </Btn>
        </div>
      </div>
    )
  if (plain) return <SettingRow label={label} onClick={() => (setDraft(value), setEditing(true))} />
  return sub ? (
    <SettingRow label={label} sub={`${value} · donnée fictive`} value={badge} onClick={() => (setDraft(value), setEditing(true))} />
  ) : (
    <SettingRow label={label} value={value} onClick={() => (setDraft(value), setEditing(true))} />
  )
}

const audiences = ['Tout le monde', 'Abonnés', 'Comptes suivis', 'Mutuels', 'Personne']

/** « Qui peut… » : un clic passe à l’audience suivante (valeur conservée). */
function AudienceRow({ label, initial }: { label: string; initial: string }) {
  const [value, setValue] = useStored(`audience:${label}`, initial)
  return (
    <SettingRow
      label={label}
      value={value}
      onClick={() => {
        const next = audiences[(audiences.indexOf(value) + 1) % audiences.length]
        setValue(next)
        toast(`${label} : ${next}`)
      }}
    />
  )
}

function SettingsHome() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [confirm, setConfirm] = useState<'logout' | 'delete' | null>(null)
  const theme = readThemePreference()
  const themeLabel = theme === 'light' ? 'Clair' : theme === 'system' ? 'Système' : 'Sombre'
  const go = (label: string) => () => {
    if (label === 'Se déconnecter') return navigate('/settings/compte/deconnexion')
    if (label === 'Supprimer le compte') return navigate('/settings/compte')
    navigate(settingsRoutes[label] ?? '/settings')
  }
  const row = (label: string, extra: { value?: string; danger?: boolean } = {}) => <SettingRow key={label} label={label} {...extra} onClick={go(label)} />
  const all = [...settingsCategories, 'Envoyer un feedback', 'Assistance', 'À propos', 'Conditions d’utilisation', 'Politique de confidentialité', 'Se déconnecter', 'Supprimer le compte']
  const needle = q.trim().toLocaleLowerCase('fr')
  const found = all.filter((l) => l.toLocaleLowerCase('fr').includes(needle))
  return (
    <>
      <div className="bn-pro-account">
        <img src="/media/profile/camille-48.webp" alt="" width={48} height={48} />
        <div>
          <p className="bn-pro-account__name">Camille Laurent<span className="bn-pro-id__badge"><VerifiedBadge /></span></p>
          <p className="bn-pro-account__handle">@camille.l</p>
        </div>
      </div>
      <SettingRow label="Voir le profil" to="/profile" />
      <Field label="Rechercher dans les paramètres" value="Un réglage, une rubrique…" placeholder onChange={setQ} />
      {confirm ? (
        <section className="bn-vb is-confirm" role="alertdialog" aria-label={confirm === 'logout' ? 'Se déconnecter ?' : 'Supprimer le compte ?'}>
          <p className="bn-vb__title">{confirm === 'logout' ? 'Se déconnecter de Brainet ?' : 'Supprimer définitivement votre compte ?'}</p>
          <p className="bn-vb__text">
            {confirm === 'logout' ? 'Vous devrez vous reconnecter pour retrouver votre espace.' : 'Vos publications, messages et abonnements seront supprimés. Cette action est irréversible.'}
          </p>
          <button type="button" className="bn-vb__opt" onClick={() => setConfirm(null)}>Annuler</button>
          <button
            type="button"
            className="bn-vb__action"
            onClick={() => {
              if (confirm === 'delete') return navigate('/settings/compte')
              clearSession()
              navigate('/login')
            }}
          >
            {confirm === 'logout' ? 'Se déconnecter' : 'Continuer'}
          </button>
        </section>
      ) : null}
      {needle ? (
        <div className="bn-set-search">
          {found.length ? found.map((l) => row(l, { danger: l === 'Supprimer le compte' })) : <p className="bn-pro-note">Aucun réglage ne correspond à « {q.trim()} ».</p>}
        </div>
      ) : (
      <div className="bn-set-rubrics">
        <div className="bn-set-rubrics__col">
          <Rubric title="COMPTE">
            {row('Informations personnelles')}
            {row('Sécurité')}
            {row('Confidentialité')}
            {row('Comptes bloqués')}
          </Rubric>
          <Rubric title="PRÉFÉRENCES">
            {row('Notifications')}
            {row('Apparence', { value: themeLabel })}
            {row('Langue', { value: 'Français' })}
          </Rubric>
          <Rubric title="CONTENUS">
            {row('Favoris')}
          </Rubric>
        </div>
        <div className="bn-set-rubrics__col">
          <Rubric title="BRAINET">
            {row('Parrainage')}
            {row('Badge Brainet', { value: 'Actif' })}
            {row('Centre d’aide')}
            {row('Envoyer un feedback')}
            {row('Assistance')}
            {row('À propos')}
          </Rubric>
          <Rubric title="LÉGAL">
            {row('Conditions d’utilisation')}
            {row('Politique de confidentialité')}
          </Rubric>
          <Rubric title="SESSION">
            {row('Se déconnecter')}
            {row('Supprimer le compte', { danger: true })}
          </Rubric>
        </div>
      </div>
      )}
    </>
  )
}

function SecurityBody() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [formKey, setFormKey] = useState(0)
  const [otherOut, setOtherOut] = useStored('session:autre', false)
  const save = () => {
    if (!next || next.length < 8) return toast('Le nouveau mot de passe doit contenir au moins 8 caractères')
    if (next !== again) return toast('Les deux mots de passe ne correspondent pas')
    if (current === next) return toast('Choisissez un mot de passe différent de l’actuel')
    toast('Mot de passe enregistré')
    setCurrent('')
    setNext('')
    setAgain('')
    setFormKey((k) => k + 1)
  }
  return (
    <>
      <Group title="Modifier le mot de passe">
        <div key={formKey} className="bn-set-pass">
          <Field label="Mot de passe actuel" value="••••••••••••" help="Afficher / masquer" onChange={setCurrent} />
          <Field label="Nouveau mot de passe" value="Saisir un nouveau mot de passe" help="[CRITÈRES_OFFICIELS_DE_MOT_DE_PASSE]" placeholder onChange={setNext} />
          <Field label="Confirmer le mot de passe" value="Saisir à nouveau" placeholder onChange={setAgain} />
        </div>
        <div className="bn-set-actions"><Btn primary width={239} onClick={save}>Enregistrer le mot de passe</Btn></div>
      </Group>
      <Group title="Sessions actives">
        <SettingRow icon={Laptop} label="Cet appareil" sub="Navigateur Web · actif maintenant" value="Session actuelle" onClick={() => toast('C’est la session que vous utilisez actuellement')} />
        {otherOut ? null : (
          <SettingRow icon={Smartphone} label="Autre appareil" sub="[NAVIGATEUR] · [DERNIÈRE_ACTIVITÉ]" value="Déconnecter" onClick={() => (setOtherOut(true), toast('L’autre appareil a été déconnecté'))} />
        )}
        <div className="bn-set-actions">
          <Btn width={120} onClick={() => (setOtherOut(false), setFormKey((k) => k + 1))}>Annuler</Btn>
          <Btn primary width={314} disabled={otherOut} onClick={() => (setOtherOut(true), toast('Tous les autres appareils ont été déconnectés'))}>Déconnecter tous les autres appareils</Btn>
        </div>
      </Group>
      <p className="bn-set-foot">Seules les sessions confirmées par le service sont affichées.</p>
    </>
  )
}

function PrivacyBody({ m }: { m: Set<string> }) {
  const [priv, setPriv] = useStored('compte-prive', m.has('private'))
  return (
    <>
      <Group title="Visibilité du compte">
        <Tabs items={['Public', 'Privé']} active={priv ? 1 : 0} onChange={(i) => (setPriv(i === 1), toast(i === 1 ? 'Votre compte est maintenant privé' : 'Votre compte est maintenant public'))} />
        <p className="bn-pro-note">Votre compte est actuellement {priv ? 'privé' : 'public'}.</p>
      </Group>
      <Group title="Qui peut…">
        {[
          ['Vous suivre', 'Tout le monde'],
          ['Vous envoyer un message', 'Comptes suivis'],
          ['Commenter vos publications', 'Abonnés'],
          ['Répondre à vos Moments', 'Mutuels'],
          ['Vous mentionner', 'Tout le monde'],
          ['Vous identifier', 'Abonnés'],
          ['Vous proposer une collaboration', 'Comptes suivis'],
          ['Vous ajouter à un groupe', 'Mutuels'],
          ['Voir vos abonnés et abonnements', 'Abonnés'],
        ].map(([l, v]) => <AudienceRow key={l} label={l} initial={v} />)}
      </Group>
    </>
  )
}

function BlockedBody() {
  const [tab, setTab] = useState(0)
  const [q, setQ] = useState('')
  const needle = q.trim().toLocaleLowerCase('fr').replace(/^@/, '')
  const list = relations.filter((r) => !needle || r.name.toLocaleLowerCase('fr').includes(needle) || r.handle.toLocaleLowerCase('fr').includes(needle))
  return (
    <>
      <Tabs items={['Comptes', 'Conversations']} active={tab} onChange={setTab} />
      <Field label="Rechercher un compte bloqué" value="Nom ou @pseudo" placeholder onChange={setQ} />
      {tab === 1 ? (
        <p className="bn-pro-note">Aucune conversation bloquée.</p>
      ) : (
        <>
          <p className="bn-pro-note">{list.length} comptes · exemple fictif</p>
          <div className="bn-pro-members">
            {list.map((r) => <MemberRow key={r.name} {...r} relation="Débloquer" />)}
          </div>
        </>
      )}
    </>
  )
}

function Rubric({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bn-set-rubric">
      <p className="bn-set-rubric__title">{title}</p>
      {children}
    </section>
  )
}

const themes: [ThemePreference, string, string][] = [['dark', 'Sombre', 'dark'], ['light', 'Clair', 'light'], ['system', 'Système', 'system']]

/** Choix d’apparence : sélection = préférence enregistrée (ou `theme` imposé par l’aperçu) ; clic → `saveThemePreference`. */
function ThemeChoice({ initial }: { initial?: ThemePreference }) {
  const [pref, setPref] = useState<ThemePreference>(() => initial ?? readThemePreference())
  const label = themes.find(([k]) => k === pref)?.[1]
  return (
    <>
      <div className="bn-set-themes" role="radiogroup" aria-label="Thème">
        {themes.map(([k, t, cls]) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={k === pref}
            className={'bn-set-theme' + (k === pref ? ' is-selected' : '')}
            onClick={() => {
              setPref(k)
              saveThemePreference(k)
            }}
          >
            <span className={'bn-set-preview is-' + (k === 'system' && pref === 'light' ? 'light' : cls)}>
              <span className="bn-set-preview__nav">{[0, 1, 2, 3].map((i) => <i key={i} />)}</span>
              <span className="bn-set-preview__body"><b /><em /><s /></span>
            </span>
            <span className="bn-set-theme__label">{t}</span>
            {k === pref && k === 'dark' ? <Icon icon={CircleCheck} size={22} /> : null}
          </button>
        ))}
      </div>
      <p className="bn-pro-note">{label} sélectionné · aperçu statique</p>
    </>
  )
}

function Body({ view, mods = [], theme }: { view: SettingsView; mods?: string[]; theme?: ThemePreference }) {
  const m = new Set(mods)
  switch (view) {
    case 'home':
      return <SettingsHome />
    case 'personal':
      return (
        <>
          <Group title="Informations publiques">
            <SettingRow label="Nom et pseudo" value="Camille · @camille.l" to="/profile/modifier" />
            <SettingRow label="Modifier le profil public" to="/profile/modifier" />
          </Group>
          <Group title="Informations privées">
            <EditableRow id="email" label="Adresse e-mail" initial="camille@exemple.com" sub badge="Vérifiée" type="email" />
            <EditableRow id="email" label="Modifier l’adresse e-mail" initial="camille@exemple.com" type="email" plain />
            <EditableRow id="naissance" label="Date de naissance" initial="[DATE_PRIVÉE]" />
            <EditableRow id="pays" label="Pays / région" initial="France" />
            <SettingRow label="Création du compte" value="[DATE_OFFICIELLE]" onClick={() => toast('La date de création du compte ne peut pas être modifiée')} />
          </Group>
          <p className="bn-pro-note">Certaines modifications nécessitent une nouvelle vérification.</p>
        </>
      )
    case 'security':
      return <SecurityBody />
    case 'notifications':
      return (
        <>
          <Toggle label="Autoriser les notifications" />
          <Tabs items={['Dans l’application']} />
          <Group title="Vos notifications">
            <div className="bn-set-toggles">
              {toggleGroups.map((g, i) => (
                <div key={i} className="bn-set-toggles__col">
                  {g.map(([label, on]) => <Toggle key={label} label={label} on={on || m.has('allOn')} />)}
                </div>
              ))}
            </div>
          </Group>
          <SettingRow label="Sécurité" sub="Les alertes nécessaires au compte ne peuvent pas être désactivées." value="Essentielles" onClick={() => toast('Les alertes de sécurité restent toujours actives')} />
          <p className="bn-set-foot">Les canaux disponibles sont affichés selon les autorisations de votre navigateur.</p>
        </>
      )
    case 'privacy':
      return <PrivacyBody m={m} />
    case 'blocked':
      return <BlockedBody />
    case 'appearance':
      return (
        <>
          <h2 className="bn-set-group__title">Choisissez votre thème</h2>
          <p className="bn-set-lead">Le même espace, selon votre préférence.</p>
          <ThemeChoice initial={m.has('light') ? 'light' : m.has('system') ? 'system' : theme} />
        </>
      )
    case 'language':
      return (
        <>
          <h2 className="bn-set-group__title">Langue de l’application</h2>
          <p className="bn-set-lead">La langue utilisée pour les menus et les réglages de Brainet.</p>
          <div className="bn-set-lang" aria-current="true">
            <span className="bn-set-lang__name">Français</span>
            <span className="bn-set-lang__state">Sélectionné</span>
            <Icon icon={Check} size={22} />
          </div>
          <p className="bn-pro-note">Aucune autre langue n’est actuellement confirmée.</p>
        </>
      )
  }
}

const screenOf: Record<SettingsView, number> = { home: 97, personal: 98, security: 99, notifications: 100, privacy: 101, blocked: 102, appearance: 103, language: 104 }

const titles: Record<SettingsView, [string, string | undefined]> = {
  home: ['Paramètres', undefined],
  personal: ['Informations personnelles', 'Informations personnelles'],
  security: ['Sécurité', 'Sécurité'],
  notifications: ['Notifications', 'Notifications'],
  privacy: ['Confidentialité', 'Confidentialité'],
  blocked: ['Comptes bloqués', 'Comptes bloqués'],
  appearance: ['Apparence', 'Apparence'],
  language: ['Langue', 'Langue'],
}

/** Paramètres (W-097 → W-104) ; `state` = états cœur (C / D / E). */
export function Settings({ view, state, variant, theme }: { view: SettingsView; state?: ProfileState; variant?: string; theme?: ThemePreference }) {
  const [title, category] = titles[view]
  const v = variant ? variants[screenOf[view]][variant] : undefined
  return (
    <AppLayout section="settings" variant="surface">
      <Workspace
        section={<SectionNav active={category} />}
        header={<Fragment><BackButton /><Title>{title}</Title></Fragment>}
        aside={{ title: 'À savoir', text: settingsAside[view] }}
      >
        {v?.b ? <VariantBlock b={v.b} /> : null}
        {state === 'chargement' ? <StateBlock kind="chargement" title="Chargement des paramètres…" text="Vos préférences sont conservées." /> : null}
        {state === 'vide' ? <StateBlock kind="vide" title="Aucun résultat" text="Essayez un autre mot-clé ou revenez aux paramètres." /> : null}
        {state === 'erreur' ? <StateBlock kind="erreur" title="Cette section n’a pas pu être chargée" text="Les informations et préférences restent conservées." action="Réessayer" large /> : null}
        {state === 'chargement' || state === 'vide' || v?.only ? null : <Body view={view} mods={v?.mods} theme={theme} />}
      </Workspace>
    </AppLayout>
  )
}

/** Coque des écrans rattachés aux Paramètres (Parrainage, Badge…) : rubriques à gauche, retour + titre, « À savoir ». */
export function SettingsShell({ category, title, aside, children }: { category: string; title: string; aside: string; children: ReactNode }) {
  return (
    <AppLayout section="settings" variant="surface">
      <Workspace section={<SectionNav active={category} />} header={<Fragment><BackButton /><Title>{title}</Title></Fragment>} aside={{ title: 'À savoir', text: aside }}>
        {children}
      </Workspace>
    </AppLayout>
  )
}
