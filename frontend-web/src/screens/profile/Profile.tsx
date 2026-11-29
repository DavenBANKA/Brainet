import { Ban, Bell, Clock, Ellipsis, FilePenLine, Flag, Link2, Lock, Plus, Settings, Share2, TriangleAlert, UserRoundMinus, UserRoundX, VolumeX } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { appUrl, copyText, toast, useFlag, useFollow } from '../../lib/store'
import { people } from '../../data/people'
import { activity, activityTabs, combineTitles, profileTabs, profileTiles, relations } from '../../data/profile'
import { variants, type Variant } from '../../data/variants'
import { BackButton, Btn, CombineGrid, PathState, VariantBlock, VerifiedBadge, ContentGrid, Field, HeaderButton, MemberRow, SettingRow, StateBlock, Tabs, Title, Workspace, type ProfileState } from '../../features/profile/ProfileParts'
import '../../features/profile/profile.css'
import { AppLayout } from '../../layout/AppLayout'
import { Avatar } from '../../ui/Avatar'

/** Portrait 48 px des frames W-093 / W-096 (différent du portrait 48 du fil). */
const camille48 = '/media/profile/camille-48.webp'

export type ProfileView = 'me' | 'other' | 'contents' | 'followers' | 'following' | 'edit' | 'options' | 'hint' | 'activity'

type Mods = Set<string>

function shareProfile(handle: string) {
  const url = appUrl(`/u/${handle}`)
  if (navigator.share) void navigator.share({ title: `@${handle} sur Brainet`, url }).catch(() => undefined)
  else void copyText(url, 'Lien du profil copié')
}

function Identity({ own, moment = own, m = new Set() }: { own: boolean; moment?: boolean; m?: Mods }) {
  const p = own ? people.camille : people.ama
  const priv = m.has('private')
  const navigate = useNavigate()
  const [following, toggleFollow] = useFollow(people.ama.id, m.has('subscribed'))
  const [requested, toggleRequest] = useFlag('demande:amam', m.has('requested'))
  const main = () => {
    if (own) return navigate('/profile/modifier')
    if (priv) {
      toggleRequest()
      return toast(requested ? 'Demande annulée' : 'Demande de suivi envoyée')
    }
    toggleFollow()
    toast(following ? `Vous ne suivez plus ${p.name}` : `Vous suivez ${p.name}`)
  }
  return (
    <section className="bn-pro-id">
      <div className="bn-pro-id__official">
        <div className="bn-pro-id__row">
          <Avatar person={p} size={120} className={'bn-pro-id__avatar' + (m.has('noMoment') ? ' bn-pro-avatar-ring' : '')} />
          {m.has('noNames') ? null : (
            <div className="bn-pro-id__names">
              <p className="bn-pro-id__name">{p.name}<span className="bn-pro-id__badge"><VerifiedBadge /></span></p>
              <p className="bn-pro-id__handle">@{p.handle}</p>
            </div>
          )}
          {moment && !m.has('noMoment') ? (
            <button type="button" className="bn-pro-id__moment" aria-label="Ajouter un Moment" onClick={() => navigate('/creer/moment')}>
              <span aria-hidden="true">+</span>
            </button>
          ) : null}
        </div>
        <p className="bn-pro-id__bio">{m.has('noBio') ? 'Ajouter une biographie' : own ? 'Designer & photographe. Des images, des idées, et le temps de regarder.' : 'Photographe à Cape Coast. Les couleurs d’un matin calme.'}</p>
        <p className="bn-pro-id__stats">
          {priv ? '\u200b' : own ? (
            <>
              <Link to="/profile/contenus" className="bn-pro-link">48 Publications</Link>{'     '}
              <Link to="/profile/abonnes" className="bn-pro-link">2,4 k Abonnés</Link>{'     '}
              <Link to="/profile/abonnements" className="bn-pro-link">318 Abonnements</Link>
            </>
          ) : '48 Publications     2,4 k Abonnés     318 Abonnements'}
        </p>
        <div className="bn-pro-id__actions">
          <button type="button" className="bn-pro-id__main" onClick={main}>{own ? 'Modifier le profil' : priv ? (requested ? 'Demandé' : 'Demander') : following ? 'Abonné' : 'Suivre'}</button>
        </div>
        <p className="bn-pro-id__links">{priv ? 'Profil privé' : 'Portfolio  ↗   et 2 autres'}</p>
      </div>
      {priv ? null : (
        <>
      <p className="bn-pro-id__desc">{own ? 'elle / she · Paris, France' : 'Cape Coast · Photographie'}</p>
      <div className="bn-pro-id__more">
        <Btn primary width={own ? 171 : 120} onClick={() => (own ? shareProfile(p.handle) : navigate('/messages/conversations/amam'))}>{own ? 'Partager le profil' : 'Message'}</Btn>
      </div>
        </>
      )}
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

function OwnHeader({ hint, compact }: { hint?: boolean; compact?: boolean }) {
  const navigate = useNavigate()
  return (
    <>
      {compact ? <Avatar person={people.camille} size={32} className="bn-pro-head-avatar" /> : null}
      <Title>@camille.l</Title>
      <HeaderButton icon={Plus} label="Créer" onClick={() => navigate('/creer')} />
      <HeaderButton icon={Bell} label="Notifications" onClick={() => navigate('/notifications')} />
      {hint ? (
        <span className="bn-pro-hint-wrap">
          <HeaderButton icon={Settings} label="Paramètres" className="is-focus" onClick={() => navigate('/settings')} />
          <span className="bn-pro-hint" role="tooltip">Paramètres</span>
        </span>
      ) : (
        <HeaderButton icon={Settings} label="Paramètres" onClick={() => navigate('/settings')} />
      )}
    </>
  )
}

function Relations({ following }: { following?: boolean }) {
  const [q, setQ] = useState('')
  const needle = q.trim().toLocaleLowerCase('fr').replace(/^@/, '')
  const list = relations.filter((r) => !needle || r.name.toLocaleLowerCase('fr').includes(needle) || r.handle.toLocaleLowerCase('fr').includes(needle))
  return (
    <>
      <p className="bn-pro-note">{following ? '318 comptes suivis · @camille.l' : '2,4 k abonnés · @camille.l'}</p>
      <Field label={following ? 'Rechercher un compte suivi' : 'Rechercher un abonné'} value="Nom ou @pseudo" placeholder onChange={setQ} />
      <div className="bn-pro-members">
        {list.map((r) => <MemberRow key={r.name} {...r} relation={following ? 'Abonné' : 'Suivre'} />)}
        {needle && !list.length ? <p className="bn-pro-note">Aucun compte ne correspond à « {q.trim()} ».</p> : null}
      </div>
    </>
  )
}

const contentTab: Record<string, number> = { reels: 1, combines: 2, identifications: 3 }

function Path({ m }: { m: Mods }) {
  if (m.has('pathBlocked')) return <PathState icon={UserRoundX} title="Vous avez bloqué ce compte." text="Son contenu et les interactions directes ne sont pas accessibles." action="Débloquer" />
  if (m.has('pathClock')) return <PathState icon={Clock} title="Demandé" text="Votre demande de suivi est en attente d’approbation." />
  return <PathState icon={Lock} title="Ce compte est privé" text="Demandez à suivre ce compte pour accéder à ses contenus privés." />
}

function OwnMenu() {
  return (
    <section className="bn-pro-section">
      <h2 className="bn-pro-section__title">Votre profil</h2>
      <SettingRow icon={Share2} label="Partager le profil" onClick={() => shareProfile('camille.l')} />
      <SettingRow icon={Link2} label="Copier le lien" onClick={() => void copyText(appUrl('/u/camille.l'), 'Lien du profil copié')} />
      <SettingRow icon={FilePenLine} label="Brouillons" to="/creer" />
      <SettingRow icon={Settings} label="Paramètres" to="/settings" />
    </section>
  )
}

const reasons = ['Faux compte', 'Usurpation', 'Spam ou arnaque', 'Harcèlement', 'Contenu inapproprié', 'Autre']

function Report({ onDone }: { onDone?: () => void }) {
  const [reason, setReason] = useState('')
  const navigate = useNavigate()
  const done = onDone ?? (() => navigate('/profile/amam'))
  return (
    <section className="bn-pro-section">
      <h2 className="bn-pro-section__title">Pourquoi signalez-vous ce compte ?</h2>
      <p className="bn-pro-section__lead">{reason ? `Motif choisi : ${reason}` : 'Choisissez le motif qui décrit votre situation.'}</p>
      {reasons.map((r) => <SettingRow key={r} label={r} value={r === reason ? '✓' : undefined} onClick={() => setReason(r)} />)}
      <div className="bn-pro-dialog__actions">
        <Btn width={120} onClick={done}>Annuler</Btn>
        <Btn primary width={120} disabled={!reason} onClick={() => (toast('Signalement envoyé. Merci, nous allons l’examiner.'), done())}>Continuer</Btn>
      </div>
    </section>
  )
}

function BlockDialog({ onDone }: { onDone?: () => void }) {
  const navigate = useNavigate()
  const [, , setBlocked] = useFlag('bloque:amam')
  const [, , setFollowing] = useFollow(people.ama.id)
  const done = onDone ?? (() => navigate('/profile/amam'))
  return (
    <section className="bn-pro-dialog" role="alertdialog" aria-label="Bloquer @amam ?">
      <TriangleAlert size={28} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
      <p className="bn-pro-dialog__title">Bloquer @amam ?</p>
      <p className="bn-pro-path__text">Cette personne ne pourra plus vous contacter directement ni interagir normalement avec votre profil.</p>
      <div className="bn-pro-dialog__actions">
        <Btn width={120} onClick={done}>Annuler</Btn>
        <Btn danger width={120} onClick={() => (setBlocked(true), setFollowing(false), toast('@amam est bloqué'), done())}>Bloquer</Btn>
      </div>
    </section>
  )
}

function Body({ view, slug = '', m = new Set() }: { view: ProfileView; slug?: string; m?: Mods }) {
  switch (view) {
    case 'me':
    case 'hint':
    case 'other':
      if (m.has('noBody'))
        return (
          <>
            {m.has('noIdentity') ? null : <Identity own={false} m={m} />}
            <Path m={m} />
          </>
        )
      return <ProfileMain view={view} m={m} />
    case 'contents':
      return (
        <>
          <ContentsTabs initial={contentTab[slug] ?? 0} m={m} note="48 publications · exemples de contenus" />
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
            <SettingRow label="Voir le profil" to="/profile/amam" />
            <SettingRow label="Ne plus suivre" onClick={() => toast('Choisissez un compte dans la liste, puis « Abonné » pour ne plus le suivre.')} />
          </section>
        </>
      )
    case 'edit':
      return <EditBody />
    case 'options':
      if (m.has('ownMenu')) return <OwnMenu />
      if (m.has('blockDialog')) return <BlockDialog />
      if (m.has('report')) return <Report />
      return <OptionsBody />
    case 'activity':
      return <ActivityBody m={m} />
  }
}

function ProfileMain({ view, m }: { view: ProfileView; m: Mods }) {
  return (
    <>
      {m.has('compact') ? null : <Identity own={view !== 'other'} moment={view === 'me'} m={m} />}
      <ContentsTabs initial={0} m={m} />
    </>
  )
}

/** Onglets Publications / Reels / Combinés / Identifications : changent la grille affichée. */
function ContentsTabs({ initial, m, note }: { initial: number; m: Mods; note?: string }) {
  const [tab, setTab] = useState(m.has('reels') ? 1 : m.has('combines') ? 2 : initial)
  return (
    <>
      <Tabs items={profileTabs} active={tab} onChange={setTab} />
      {note ? <p className="bn-pro-note">{note}</p> : null}
      {m.has('noGrid') ? null : tab === 2 ? <CombineGrid rows={combineTitles} /> : <ContentGrid rows={profileTiles} label={tab === 1 ? 'REEL' : undefined} />}
    </>
  )
}

function EditBody() {
  const navigate = useNavigate()
  const pickPhoto = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = () => input.files?.[0] && toast(`Photo « ${input.files[0].name} » prête à être enregistrée`)
    input.click()
  }
  return (
        <>
          <div className="bn-pro-account">
            <img src={camille48} alt="" width={48} height={48} />
            <div>
              <p className="bn-pro-account__name">Camille Laurent<span className="bn-pro-id__badge"><VerifiedBadge /></span></p>
              <p className="bn-pro-account__handle">@camille.l</p>
            </div>
          </div>
          <Btn width={164} onClick={pickPhoto}>Modifier la photo</Btn>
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
                <Btn width={120} onClick={() => navigate('/profile')}>Annuler</Btn>
                <Btn primary width={120} onClick={() => (toast('Profil enregistré'), navigate('/profile'))}>Enregistrer</Btn>
              </div>
            </div>
          </div>
        </>
  )
}

function OptionsBody() {
  const [mode, setMode] = useState<'list' | 'block' | 'report'>('list')
  const [mutePosts, toggleMutePosts] = useFlag('sourdine-pub:amam')
  const [muteMoments, toggleMuteMoments] = useFlag('sourdine-moments:amam')
  const [following, , setFollowing] = useFollow(people.ama.id)
  if (mode === 'block') return <BlockDialog onDone={() => setMode('list')} />
  if (mode === 'report') return <Report onDone={() => setMode('list')} />
  return (
    <section className="bn-pro-section">
      <h2 className="bn-pro-section__title">Profil d’Ama</h2>
      <SettingRow icon={Share2} label="Partager le profil" onClick={() => shareProfile('amam')} />
      <SettingRow icon={Link2} label="Copier le lien" onClick={() => void copyText(appUrl('/u/amam'), 'Lien du profil copié')} />
      <SettingRow icon={VolumeX} label="Sourdine des publications" value={mutePosts ? 'Activée' : undefined} onClick={() => (toggleMutePosts(), toast(mutePosts ? 'Publications réactivées' : 'Publications d’Ama en sourdine'))} />
      <SettingRow label="Sourdine des Moments" value={muteMoments ? 'Activée' : undefined} onClick={() => (toggleMuteMoments(), toast(muteMoments ? 'Moments réactivés' : 'Moments d’Ama en sourdine'))} />
      <SettingRow icon={UserRoundMinus} label={following ? 'Ne plus suivre' : 'Suivre'} onClick={() => (setFollowing(!following), toast(following ? 'Vous ne suivez plus Ama' : 'Vous suivez Ama'))} />
      <SettingRow icon={Ban} label="Bloquer" onClick={() => setMode('block')} />
      <SettingRow icon={Flag} label="Signaler" danger onClick={() => setMode('report')} />
    </section>
  )
}

const activityTargets: Record<string, string> = {
  Voir: '/publication/post-cape-coast',
  'Voir le commentaire': '/publication/post-cape-coast',
  Ouvrir: '/messages/conversations/amam',
  'Voir la remise': '/settings/parrainage/remises',
  Vérifier: '/settings/securite',
  'Voir l’invitation': '/messages/communautes',
}

function ActivityBody({ m }: { m: Mods }) {
  const navigate = useNavigate()
  const [allRead, setAllRead] = useState(m.has('allRead'))
  const [accepted, setAccepted] = useState<string[]>([])
  return (
        <>
          <Btn width={149} onClick={() => (setAllRead(true), toast('Toutes les notifications sont lues'))}>Tout marquer lu</Btn>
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
                {a.unread && !allRead ? <span className="bn-pro-notif__dot" aria-label="Non lu" /> : null}
                <Btn
                  width={a.width}
                  disabled={accepted.includes(a.text)}
                  onClick={() => {
                    const to = activityTargets[a.action]
                    if (to) return navigate(to)
                    setAccepted((l) => [...l, a.text])
                    toast(a.action === 'Accepter' ? 'Demande acceptée' : `${a.action} : c’est fait`)
                  }}
                >
                  {accepted.includes(a.text) ? 'Accepté' : a.action}
                </Btn>
              </div>
            ))}
          </div>
        </>
  )
}

function HeaderLink({ to, ...rest }: { icon: typeof Settings; label: string; to: string }) {
  const navigate = useNavigate()
  return <HeaderButton {...rest} onClick={() => navigate(to)} />
}

function Header({ view, m }: { view: ProfileView; m: Mods }) {
  switch (view) {
    case 'me':
      return <OwnHeader compact={m.has('compact')} />
    case 'hint':
      return <OwnHeader hint />
    case 'other':
      return (<><BackButton /><Title>@amam</Title><HeaderLink icon={Ellipsis} label="Options du profil" to="/profile/amam/options" /></>)
    case 'contents':
      return <Title>Contenus · @camille.l</Title>
    case 'followers':
      return (<><BackButton /><Title>Abonnés</Title></>)
    case 'following':
      return (<><BackButton /><Title>Abonnements</Title></>)
    case 'edit':
      return <Title>Modifier le profil</Title>
    case 'options':
      return <Title>{m.has('ownMenu') ? 'Options · @camille.l' : 'Options · @amam'}</Title>
    case 'activity':
      return (<><Title>Activité</Title><HeaderLink icon={Settings} label="Réglages des notifications" to="/settings/notifications" /></>)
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

const profileScreens: Record<ProfileView, number> = { me: 88, other: 89, contents: 90, followers: 91, following: 92, edit: 93, options: 94, hint: 95, activity: 96 }

/** Onglet actif des variantes W-096 G05 → G14 (-1 : aucun). */
const activityTab = (slug: string) => activityTabs.findIndex((t) => t.toLowerCase().replace(/é/g, 'e').replace(/ /g, '-') === slug)

function VariantBody({ view, slug, v }: { view: ProfileView; slug: string; v: Variant }) {
  const m: Mods = new Set(v.mods)
  const block = v.b ? <VariantBlock b={v.b} /> : null
  if (v.only) return block
  if (m.has('tabs'))
    return (
      <>
        <Tabs items={activityTabs} active={activityTab(slug)} />
        {block}
      </>
    )
  return (
    <>
      {block}
      <Body view={view} slug={slug} m={m} />
    </>
  )
}

/** Profils & activité (W-088 → W-096) ; `state` = états cœur (C / D / E) ; `variant` = variantes G / étapes (`data/variants`). */
export function Profile({ view, state, variant }: { view: ProfileView; state?: ProfileState; variant?: string }) {
  const v = variant ? variants[profileScreens[view]][variant] : undefined
  const m: Mods = new Set(v?.mods)
  return (
    <AppLayout section={view === 'activity' ? 'notifications' : 'profile'} variant="surface">
      <Workspace header={<Header view={view} m={m} />} aside={{ title: view === 'activity' ? 'À savoir' : undefined, text: asideText[view] }}>
        {v && variant ? (
          <VariantBody view={view} slug={variant} v={v} />
        ) : (
          <>
            {state ? <State view={view} state={state} /> : null}
            {state === 'chargement' || state === 'vide' ? null : <Body view={view} />}
          </>
        )}
      </Workspace>
    </AppLayout>
  )
}
