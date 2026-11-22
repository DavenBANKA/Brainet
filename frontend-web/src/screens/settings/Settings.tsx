import { Check, CircleCheck, Laptop, Smartphone } from 'lucide-react'
import { Fragment, useState, type ReactNode } from 'react'
import { relations } from '../../data/profile'
import { settingsAside, settingsCategories, toggleGroups, type SettingsView } from '../../data/settings'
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
      <p className="bn-set-nav__title">Paramètres</p>
      {settingsCategories.map((c) => (
        <a key={c} href="#" className={'bn-set-nav__item' + (c === active ? ' is-active' : '')} aria-current={c === active ? 'page' : undefined}>
          {c}
        </a>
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

function Toggle({ label, on = true }: { label: string; on?: boolean }) {
  return (
    <label className="bn-set-toggle">
      <span className="bn-set-toggle__label">{label}</span>
      <span className="bn-set-toggle__state">{on ? 'Activé' : 'Désactivé'}</span>
      <input type="checkbox" className="bn-set-switch" role="switch" defaultChecked={on} aria-label={label} />
    </label>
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
      return (
        <>
          <div className="bn-pro-account">
            <img src="/media/profile/camille-48.png" alt="" width={48} height={48} />
            <div>
              <p className="bn-pro-account__name">Camille Laurent<span className="bn-pro-id__badge"><VerifiedBadge /></span></p>
              <p className="bn-pro-account__handle">@camille.l</p>
            </div>
          </div>
          <SettingRow label="Voir le profil" />
          <Field label="Rechercher dans les paramètres" value="Un réglage, une rubrique…" placeholder />
          <div className="bn-set-rubrics">
            <div className="bn-set-rubrics__col">
              <Rubric title="COMPTE">
                <SettingRow label="Informations personnelles" />
                <SettingRow label="Sécurité" />
                <SettingRow label="Confidentialité" />
                <SettingRow label="Comptes bloqués" />
              </Rubric>
              <Rubric title="PRÉFÉRENCES">
                <SettingRow label="Notifications" />
                <SettingRow label="Apparence" value="Sombre" />
                <SettingRow label="Langue" value="Français" />
              </Rubric>
              <Rubric title="CONTENUS">
                <SettingRow label="Favoris" />
              </Rubric>
            </div>
            <div className="bn-set-rubrics__col">
              <Rubric title="BRAINET">
                <SettingRow label="Parrainage" />
                <SettingRow label="Badge Brainet" value="Actif" />
                <SettingRow label="Centre d’aide" />
                <SettingRow label="Envoyer un feedback" />
                <SettingRow label="Assistance" />
                <SettingRow label="À propos" />
              </Rubric>
              <Rubric title="LÉGAL">
                <SettingRow label="Conditions d’utilisation" />
                <SettingRow label="Politique de confidentialité" />
              </Rubric>
              <Rubric title="SESSION">
                <SettingRow label="Se déconnecter" />
                <SettingRow label="Supprimer le compte" danger />
              </Rubric>
            </div>
          </div>
        </>
      )
    case 'personal':
      return (
        <>
          <Group title="Informations publiques">
            <SettingRow label="Nom et pseudo" value="Camille · @camille.l" />
            <SettingRow label="Modifier le profil public" />
          </Group>
          <Group title="Informations privées">
            <SettingRow label="Adresse e-mail" sub="camille@exemple.com · donnée fictive" value="Vérifiée" />
            <SettingRow label="Modifier l’adresse e-mail" />
            <SettingRow label="Date de naissance" value="[DATE_PRIVÉE]" />
            <SettingRow label="Pays / région" value="France" />
            <SettingRow label="Création du compte" value="[DATE_OFFICIELLE]" />
          </Group>
          <p className="bn-pro-note">Certaines modifications nécessitent une nouvelle vérification.</p>
        </>
      )
    case 'security':
      return (
        <>
          <Group title="Modifier le mot de passe">
            <Field label="Mot de passe actuel" value="••••••••••••" help="Afficher / masquer" />
            <Field label="Nouveau mot de passe" value="Saisir un nouveau mot de passe" help="[CRITÈRES_OFFICIELS_DE_MOT_DE_PASSE]" placeholder />
            <Field label="Confirmer le mot de passe" value="Saisir à nouveau" placeholder />
            <div className="bn-set-actions"><Btn primary width={239}>Enregistrer le mot de passe</Btn></div>
          </Group>
          <Group title="Sessions actives">
            <SettingRow icon={Laptop} label="Cet appareil" sub="Navigateur Web · actif maintenant" value="Session actuelle" />
            <SettingRow icon={Smartphone} label="Autre appareil" sub="[NAVIGATEUR] · [DERNIÈRE_ACTIVITÉ]" value="Déconnecter" />
            <div className="bn-set-actions">
              <Btn width={120}>Annuler</Btn>
              <Btn primary width={314}>Déconnecter tous les autres appareils</Btn>
            </div>
          </Group>
          <p className="bn-set-foot">Seules les sessions confirmées par le service sont affichées.</p>
        </>
      )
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
          <SettingRow label="Sécurité" sub="Les alertes nécessaires au compte ne peuvent pas être désactivées." value="Essentielles" />
          <p className="bn-set-foot">Les canaux disponibles sont affichés selon les autorisations de votre navigateur.</p>
        </>
      )
    case 'privacy':
      return (
        <>
          <Group title="Visibilité du compte">
            <Tabs items={['Public', 'Privé']} active={m.has('private') ? 1 : 0} />
            <p className="bn-pro-note">Votre compte est actuellement public.</p>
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
            ].map(([l, v]) => <SettingRow key={l} label={l} value={v} />)}
          </Group>
        </>
      )
    case 'blocked':
      return (
        <>
          <Tabs items={['Comptes', 'Conversations']} />
          <Field label="Rechercher un compte bloqué" value="Nom ou @pseudo" />
          <p className="bn-pro-note">5 comptes · exemple fictif</p>
          <div className="bn-pro-members">
            {relations.map((r) => <MemberRow key={r.name} {...r} relation="Débloquer" />)}
          </div>
        </>
      )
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
