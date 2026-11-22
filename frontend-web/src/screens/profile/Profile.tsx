import { Ban, Bell, Ellipsis, Flag, Link2, Plus, Settings, Share2, UserRoundMinus, VolumeX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { people } from '../../data/people'
import { activity, activityTabs, profileTabs, profileTiles, relations } from '../../data/profile'
import { BackButton, Btn, ContentGrid, Field, HeaderButton, MemberRow, SettingRow, StateBlock, Tabs, Title, Workspace, type ProfileState } from '../../features/profile/ProfileParts'
import '../../features/profile/profile.css'
import { AppLayout } from '../../layout/AppLayout'
import { Avatar } from '../../ui/Avatar'

/** Portrait 48 px des frames W-093 / W-096 (différent du portrait 48 du fil). */
const camille48 = '/media/profile/camille-48.png'

export type ProfileView = 'me' | 'other' | 'contents' | 'followers' | 'following' | 'edit' | 'options' | 'hint' | 'activity'

const Badge = () => (
  <svg className="bn-pro-badge" width="17" height="17" viewBox="0 0 17 17" fill="none" aria-label="Badge vérifié" role="img">
    <path
      d="M6.37524 8.49937L7.79191 9.91604L10.6252 7.08271M2.72746 6.10528C2.62407 5.63957 2.63995 5.15529 2.77362 4.69735C2.90728 4.23941 3.15441 3.82263 3.49209 3.48566C3.82976 3.14869 4.24706 2.90244 4.70528 2.76973C5.16349 2.63703 5.6478 2.62216 6.1133 2.72653C6.36951 2.32582 6.72246 1.99606 7.13964 1.76765C7.55681 1.53923 8.02477 1.4195 8.50038 1.4195C8.97599 1.4195 9.44395 1.53923 9.86112 1.76765C10.2783 1.99606 10.6313 2.32582 10.8875 2.72653C11.3537 2.62171 11.8388 2.6365 12.2978 2.76953C12.7567 2.90256 13.1746 3.1495 13.5124 3.48739C13.8503 3.82527 14.0973 4.24312 14.2303 4.70207C14.3633 5.16102 14.3781 5.64616 14.2733 6.11236C14.674 6.36857 15.0038 6.72153 15.2322 7.1387C15.4606 7.55587 15.5803 8.02383 15.5803 8.49944C15.5803 8.97506 15.4606 9.44302 15.2322 9.86019C15.0038 10.2774 14.674 10.6303 14.2733 10.8865C14.3777 11.352 14.3628 11.8363 14.2301 12.2945C14.0974 12.7528 13.8511 13.1701 13.5142 13.5077C13.1772 13.8454 12.7604 14.0925 12.3025 14.2262C11.8445 14.3599 11.3603 14.3757 10.8945 14.2724C10.6387 14.6746 10.2854 15.0058 9.86755 15.2352C9.44967 15.4647 8.98065 15.5849 8.50392 15.5849C8.02719 15.5849 7.55817 15.4647 7.14029 15.2352C6.72241 15.0058 6.36917 14.6746 6.1133 14.2724C5.6478 14.3767 5.16349 14.3619 4.70528 14.2292C4.24706 14.0965 3.82976 13.8502 3.49209 13.5132C3.15441 13.1763 2.90728 12.7595 2.77362 12.3015C2.63995 11.8436 2.62407 11.3593 2.72746 10.8936C2.32368 10.6381 1.99109 10.2846 1.76062 9.86597C1.53015 9.44737 1.4093 8.97729 1.4093 8.49944C1.4093 8.0216 1.53015 7.55151 1.76062 7.13292C1.99109 6.71432 2.32368 6.36081 2.72746 6.10528Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
)

function Identity({ own, moment = own }: { own: boolean; moment?: boolean }) {
  const p = own ? people.camille : people.ama
  return (
    <section className="bn-pro-id">
      <div className="bn-pro-id__official">
        <div className="bn-pro-id__row">
          <Avatar person={p} size={120} className="bn-pro-id__avatar" />
          <div className="bn-pro-id__names">
            <p className="bn-pro-id__name">{p.name}<span className="bn-pro-id__badge"><Badge /></span></p>
            <p className="bn-pro-id__handle">@{p.handle}</p>
          </div>
          {moment ? (
            <button type="button" className="bn-pro-id__moment" aria-label="Ajouter un Moment">
              <span aria-hidden="true">+</span>
            </button>
          ) : null}
        </div>
        <p className="bn-pro-id__bio">{own ? 'Designer & photographe. Des images, des idées, et le temps de regarder.' : 'Photographe à Cape Coast. Les couleurs d’un matin calme.'}</p>
        <p className="bn-pro-id__stats">{'48 Publications     2,4 k Abonnés     318 Abonnements'}</p>
        <div className="bn-pro-id__actions">
          <button type="button" className="bn-pro-id__main">{own ? 'Modifier le profil' : 'Suivre'}</button>
        </div>
        <p className="bn-pro-id__links">{'Portfolio  ↗   et 2 autres'}</p>
      </div>
      <p className="bn-pro-id__desc">{own ? 'elle / she · Paris, France' : 'Cape Coast · Photographie'}</p>
      <div className="bn-pro-id__more">
        <Btn primary width={own ? 171 : 120}>{own ? 'Partager le profil' : 'Message'}</Btn>
      </div>
    </section>
  )
}

const asideText: Record<ProfileView, string> = {
  me: '2 brouillons à reprendre. Vos Combinés récents et votre activité restent accessibles depuis votre profil.',
  hint: 'Vos paramètres, accessibles depuis votre profil.',
  other: 'Découvrez les créations et les échanges d’Ama. Les contenus privés restent réservés aux abonnés approuvés.',
  contents: 'Vos photos, vos récits et vos créations réunis. Les identifications affichées sont uniquement celles auxquelles vous avez accès.',
  followers: 'Vous pouvez retirer une personne de vos abonnés. Elle ne sera pas avertie de ce retrait.',
  following: 'Pour un compte privé : si vous suivez de nouveau ce compte, une nouvelle demande pourra être nécessaire.',
  edit: 'Seules les informations publiques sont modifiées ici. Vos données privées se trouvent dans les paramètres du compte.',
  options: 'Les actions sensibles sont toujours confirmées.',
  activity: 'Les interactions similaires peuvent être regroupées. Les décisions de sécurité et de modération restent individuelles.',
}

function OwnHeader({ hint }: { hint?: boolean }) {
  return (
    <>
      <Title>@camille.l</Title>
      <HeaderButton icon={Plus} label="Créer" />
      <HeaderButton icon={Bell} label="Notifications" />
      {hint ? (
        <span className="bn-pro-hint-wrap">
          <HeaderButton icon={Settings} label="Paramètres" className="is-focus" />
          <span className="bn-pro-hint" role="tooltip">Paramètres</span>
        </span>
      ) : (
        <HeaderButton icon={Settings} label="Paramètres" />
      )}
    </>
  )
}

function Relations({ following }: { following?: boolean }) {
  return (
    <>
      <p className="bn-pro-note">{following ? '318 comptes suivis · @camille.l' : '2,4 k abonnés · @camille.l'}</p>
      <Field label={following ? 'Rechercher un compte suivi' : 'Rechercher un abonné'} value="Nom ou @pseudo" />
      <div className="bn-pro-members">
        {relations.map((r) => <MemberRow key={r.name} {...r} relation={following ? 'Abonné' : 'Suivre'} />)}
      </div>
    </>
  )
}

function Body({ view }: { view: ProfileView }) {
  switch (view) {
    case 'me':
    case 'hint':
    case 'other':
      return (
        <>
          <Identity own={view !== 'other'} moment={view === 'me'} />
          <Tabs items={profileTabs} />
          <ContentGrid rows={profileTiles} />
        </>
      )
    case 'contents':
      return (
        <>
          <Tabs items={profileTabs} />
          <p className="bn-pro-note">48 publications · exemples de contenus</p>
          <ContentGrid rows={profileTiles} />
          <Link to="/profile" className="bn-pro-more">Afficher plus</Link>
        </>
      )
    case 'followers':
      return <Relations />
    case 'following':
      return (
        <>
          <Relations following />
          <section className="bn-pro-section">
            <h2 className="bn-pro-section__title">Options de suivi</h2>
            <SettingRow label="Voir le profil" />
            <SettingRow label="Ne plus suivre" />
          </section>
        </>
      )
    case 'edit':
      return (
        <>
          <div className="bn-pro-account">
            <img src={camille48} alt="" width={48} height={48} />
            <div>
              <p className="bn-pro-account__name">Camille Laurent<span className="bn-pro-id__badge"><Badge /></span></p>
              <p className="bn-pro-account__handle">@camille.l</p>
            </div>
          </div>
          <Btn width={164}>Modifier la photo</Btn>
          <div className="bn-pro-form">
            <div className="bn-pro-preview">
              <p className="bn-pro-preview__name">Camille Laurent</p>
              <p className="bn-pro-preview__handle">@camille.l</p>
              <p className="bn-pro-preview__bio">Designer &amp; photographe. Des images, des idées, et le temps de regarder.</p>
              <p className="bn-pro-preview__note">Aperçu du profil public</p>
            </div>
            <div className="bn-pro-fields">
              <Field label="Nom" value="Camille Laurent" />
              <Field label="Pseudo" value="camille.l" help="✓ Ce pseudo est disponible." />
              <Field label="Bio" value="Designer & photographe. Des images, des idées, et le temps de regarder." help="86 caractères" tall />
              <Field label="Pronoms · facultatif" value="elle / she" />
              <Field label="Localisation · facultatif" value="Paris, France" />
              <Field label="Lien · nom et URL" value="Portfolio · [URL_PUBLIQUE]" help="Ajouter · Réordonner · Retirer" />
              <div className="bn-pro-form__actions">
                <Btn width={120}>Annuler</Btn>
                <Btn primary width={120}>Enregistrer</Btn>
              </div>
            </div>
          </div>
        </>
      )
    case 'options':
      return (
        <section className="bn-pro-section">
          <h2 className="bn-pro-section__title">Profil d’Ama</h2>
          <SettingRow icon={Share2} label="Partager le profil" />
          <SettingRow icon={Link2} label="Copier le lien" />
          <SettingRow icon={VolumeX} label="Sourdine des publications" />
          <SettingRow label="Sourdine des Moments" />
          <SettingRow icon={UserRoundMinus} label="Ne plus suivre" />
          <SettingRow icon={Ban} label="Bloquer" />
          <SettingRow icon={Flag} label="Signaler" danger />
        </section>
      )
    case 'activity':
      return (
        <>
          <Btn width={149}>Tout marquer lu</Btn>
          <Tabs items={activityTabs} />
          <p className="bn-pro-note">Aujourd’hui</p>
          <div className="bn-pro-notifs">
            {activity.map((a) => (
              <div key={a.text} className="bn-pro-notif">
                <img src={camille48} alt="" width={48} height={48} />
                <div className="bn-pro-notif__text">
                  <p>{a.text}</p>
                  <p className="bn-pro-notif__time">{a.time}</p>
                </div>
                {a.unread ? <span className="bn-pro-notif__dot" aria-label="Non lu" /> : null}
                <Btn width={a.width}>{a.action}</Btn>
              </div>
            ))}
          </div>
        </>
      )
  }
}

function Header({ view }: { view: ProfileView }) {
  switch (view) {
    case 'me':
      return <OwnHeader />
    case 'hint':
      return <OwnHeader hint />
    case 'other':
      return (<><BackButton /><Title>@amam</Title><HeaderButton icon={Ellipsis} label="Options du profil" /></>)
    case 'contents':
      return <Title>Contenus · @camille.l</Title>
    case 'followers':
      return (<><BackButton /><Title>Abonnés</Title></>)
    case 'following':
      return (<><BackButton /><Title>Abonnements</Title></>)
    case 'edit':
      return <Title>Modifier le profil</Title>
    case 'options':
      return <Title>Options · @amam</Title>
    case 'activity':
      return (<><Title>Activité</Title><HeaderButton icon={Settings} label="Réglages des notifications" /></>)
  }
}

/** Blocs d’état : Chargement / Vide remplacent le contenu ; Erreur se place au-dessus du contenu. */
function State({ view, state }: { view: ProfileView; state: ProfileState }) {
  const activity = view === 'activity'
  if (state === 'chargement')
    return activity ? (
      <StateBlock kind="chargement" title="Chargement de l’activité…" text="Les notifications déjà reçues restent conservées." />
    ) : (
      <StateBlock kind="chargement" title="Chargement…" text="Préparation des informations du profil." />
    )
  if (state === 'vide')
    return activity ? (
      <StateBlock kind="vide" title="Aucune nouvelle activité" text="Les nouvelles interactions apparaîtront ici." />
    ) : (
      <StateBlock kind="vide" title="Aucun résultat" text="Aucune information à afficher dans cette vue." action={view === 'contents' ? 'Créer un contenu' : 'Retour'} />
    )
  return activity ? (
    <StateBlock kind="erreur" title="L’activité n’a pas pu être chargée" text="Réessayez sans perdre votre position." action="Réessayer" plain large />
  ) : (
    <StateBlock kind="erreur" title="Cette vue n’a pas pu être chargée" text="Réessayez sans perdre votre position." action="Réessayer" />
  )
}

export const profileStates: ProfileState[] = ['chargement', 'vide', 'erreur']

/** Profils & activité (W-088 → W-096) ; `state` = états cœur (C / D / E). */
export function Profile({ view, state }: { view: ProfileView; state?: ProfileState }) {
  return (
    <AppLayout section={view === 'activity' ? 'notifications' : 'profile'} variant="surface">
      <Workspace header={<Header view={view} />} aside={{ title: view === 'activity' ? 'À savoir' : undefined, text: asideText[view] }}>
        {state ? <State view={view} state={state} /> : null}
        {state === 'chargement' || state === 'vide' ? null : <Body view={view} />}
      </Workspace>
    </AppLayout>
  )
}
