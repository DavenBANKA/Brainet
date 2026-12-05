import { QuotedCard } from './QuoteParts'
import { openQuote } from './quote'
import { EyeOff, Flag, Link as LinkIcon, Share, UserMinus, UserPlus, Pencil, Trash2, Captions, Maximize, Play, Volume2, VolumeX } from 'lucide-react'
import { Menu } from '../../ui/Menu'
import { useUnread } from '../../lib/unread'
import { UnreadBadge } from '../../ui/UnreadBadge'
import { FeedVideo } from './FeedVideo'
import '../../screens/combine/live-combine.css'
import { Bell, Bookmark, Ellipsis, Heart, Info, MessageCircle, Plus, Repeat2, PencilLine, Send, Settings, BadgeCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { appUrl, copyText, toast, useFlag, useFollow, useHidden } from '../../lib/store'
import { blurhashEnImage } from '../../lib/ntn'
import { deletePost, hidePost, reportContent, repostPost, setAuthorFollowing, toggleFavorite, toggleFollow, toggleLike as apiToggleLike, type FeedPost } from '../../lib/yann'
import { invalidate } from '../../lib/useApi'
import { DeletePostDialog, EditPostDialog, ReportDialog } from './PostDialogs'
import { ShareSheet } from './FeedSheets'
import type { FeedTab, Moment, Post } from '../../data/feed'
import { feedTabs } from '../../data/feed'
import { Avatar } from '../../ui/Avatar'
import { Icon } from '../../ui/Icon'
import { IconButton } from '../../ui/IconButton'
import './feed.css'
import { parseCombined } from '../../lib/combined'

/** « Yann Social / En-tête du fil » : Créer · logo centré (menu Yann) · notifications, paramètres, informations. */
export function FeedHeader({ onLogoMenu, logoMenuOpen }: { onLogoMenu?: () => void; logoMenuOpen?: boolean }) {
  const navigate = useNavigate()
  const [ownMenu, setOwnMenu] = useState(false)
  const unread = useUnread()
  const open = logoMenuOpen ?? ownMenu
  return (
    <header className="bn-feed-header">
      <Link to="/creer" className="bn-icon-button" aria-label="Créer" title="Créer">
        <Icon icon={Plus} />
      </Link>
      <button
        type="button"
        className="bn-feed-header__brand"
        aria-label="Menu Yann"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={onLogoMenu ?? (() => setOwnMenu((o) => !o))}
      >
        <span className="bn-feed-header__logo" aria-hidden="true" />
      </button>
      <div className="bn-feed-header__actions">
        <Link to="/notifications" className="bn-icon-button" aria-label={unread.notifications ? `Notifications, ${unread.notifications} non lue(s)` : 'Notifications'} title="Notifications" style={{ position: 'relative' }}>
          <Icon icon={Bell} />
          <UnreadBadge count={unread.notifications} />
        </Link>
        <Link to="/settings" className="bn-icon-button" aria-label="Paramètres" title="Paramètres">
          <Icon icon={Settings} />
        </Link>
        <Link to="/help" className="bn-icon-button" aria-label="Informations" title="Informations">
          <Icon icon={Info} />
        </Link>
      </div>
      {!onLogoMenu && ownMenu ? (
        <Menu
          label="Menu Yann"
          className="bn-logo-menu"
          onClose={() => setOwnMenu(false)}
          entries={[
            { label: 'Favoris', icon: Bookmark, onSelect: () => navigate('/favorites') },
            { label: 'S’abonner au badge', icon: BadgeCheck, onSelect: () => navigate('/settings/badge') },
          ]}
        />
      ) : null}
    </header>
  )
}

/** « Yann Social / Ligne des Moments ». */
export function MomentsRow({ moments, onOpen }: { moments: Moment[]; onOpen?: (m: Moment) => void }) {
  return (
    <section className="bn-moments" aria-label="Moments">
      {moments.map((m) => (
        <button key={m.person.id} type="button" className="bn-moment" onClick={() => onOpen?.(m)} aria-label={m.own ? 'Ajouter un Moment' : `Moment de ${m.person.name}`}>
          <span className={'bn-moment__ring' + (m.unseen ? ' is-unseen' : '')}>
            <span className="bn-moment__inner">
              {m.thumb ? (
                m.thumb.video
                  ? <video className="bn-moment__thumb" src={`${m.thumb.src}#t=0.5`} muted playsInline preload="metadata" aria-hidden="true" />
                  : <img className="bn-moment__thumb" src={m.thumb.src} alt="" loading="lazy" />
              ) : <Avatar person={m.person} size={52} />}
            </span>
            {m.own ? (
              <span className="bn-moment__add" aria-hidden="true">
                <Icon icon={Plus} size={16} />
              </span>
            ) : null}
          </span>
          {m.thumb && !m.own ? <span className="bn-moment__mini" aria-hidden="true"><Avatar person={m.person} size={22} /></span> : null}
          <span className="bn-moment__label">{m.label}</span>
          {m.active ? <span className="bn-moment__activity" aria-hidden="true" /> : null}
        </button>
      ))}
    </section>
  )
}

/** « Yann Social / Sélecteur du fil ». */
export function FeedTabs({ active, onChange }: { active: FeedTab; onChange?: (tab: FeedTab) => void }) {
  return (
    <div className="bn-feed-tabs" role="tablist" aria-label="Fil">
      {feedTabs.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          aria-selected={tab === active}
          className={'bn-feed-tabs__tab' + (tab === active ? ' is-active' : '')}
          onClick={() => onChange?.(tab)}
        >
          {tab}
          {tab === active ? <span className="bn-feed-tabs__indicator" aria-hidden="true" /> : null}
        </button>
      ))}
    </div>
  )
}

/** « Yann Social / Barre d’actions ». */
export function ActionBar({ postId = 'post', onComments, onShare, live, onLikes }: { postId?: string; onComments?: () => void; onShare?: () => void; live?: FeedPost; onLikes?: (likes: number, liked: boolean) => void }) {
  const [likedLocal, toggleLikeLocal] = useFlag(`aime:${postId}`)
  const [repostedLocal, toggleRepostLocal] = useFlag(`republie:${postId}`)
  const [savedLocal, toggleSavedLocal] = useFlag(`favori:${postId}`)
  const [repostMenu, setRepostMenu] = useState(false)
  const [state, setState] = useState<{ liked: boolean; saved: boolean | null; reposted: boolean; likes: number }>(() => ({ liked: live?.liked ?? false, saved: null, reposted: Boolean(live?.repost?.mine), likes: live?.likes ?? 0 }))
  const liked = live ? state.liked : likedLocal
  const saved = live ? (state.saved ?? Boolean(live.bookmarked)) : savedLocal
  const reposted = live ? state.reposted : repostedLocal
  const toggleLike = () => {
    if (!live) return toggleLikeLocal()
    const next = { ...state, liked: !state.liked, likes: Math.max(0, state.likes + (state.liked ? -1 : 1)) }
    setState(next)
    onLikes?.(next.likes, next.liked)
    apiToggleLike(postId)
      .then((r) => { const likes = r.likes ?? next.likes; setState((s) => ({ ...s, liked: r.liked, likes })); onLikes?.(likes, r.liked) })
      .catch((e) => { setState(state); onLikes?.(state.likes, state.liked); toast(e?.message || 'Action impossible') })
  }
  const toggleRepost = () => {
    if (!live) return toggleRepostLocal()
    if (live.mine) return toast('Vous ne pouvez pas republier votre propre publication')
    if (state.reposted) return toast('Pour annuler, utilisez « Annuler la republication » dans le menu ⋯')
    setState((s) => ({ ...s, reposted: true }))
    repostPost(postId).then(() => { toast('Publication republiée'); invalidate('feed:') }, (e) => { setState((s) => ({ ...s, reposted: false })); toast(e?.message || 'Republication impossible') })
  }
  const toggleSaved = () => {
    if (!live) return toggleSavedLocal()
    const was = saved
    setState((s) => ({ ...s, saved: !was }))
    toggleFavorite(postId)
      .then((r) => { setState((s) => ({ ...s, saved: null })); toast(r.saved ? 'Ajouté aux favoris' : 'Retiré des favoris') })
      .catch((e) => { setState((s) => ({ ...s, saved: was })); toast(e?.message || 'Action impossible') })
  }
  return (
    <div className="bn-actions">
      <div className="bn-actions__group">
        <IconButton icon={Heart} label={liked ? 'Je n’aime plus' : 'J’aime'} aria-pressed={liked} className={liked ? 'is-liked' : undefined} onClick={toggleLike} />
        <IconButton icon={MessageCircle} label="Commentaires" onClick={onComments} />
        <span className="bn-actions__repost">
          <IconButton
            icon={Repeat2}
            label={reposted ? 'Annuler la republication' : 'Republier ou citer'}
            aria-pressed={reposted}
            aria-haspopup={live ? 'menu' : undefined}
            className={reposted ? 'is-on' : undefined}
            onClick={() => {
              if (live) return setRepostMenu((m) => !m)
              toggleRepost()
              toast(reposted ? 'Republication annulée' : 'Publication republiée')
            }}
          />
          {live && repostMenu ? (
            <Menu compact label="Republier" className="bn-actions__repost-menu" onClose={() => setRepostMenu(false)} entries={[
              ...(live.mine ? [] : [{ label: reposted ? 'Déjà republiée' : 'Republier', icon: Repeat2, onSelect: toggleRepost }]),
              { label: 'Citer', icon: PencilLine, onSelect: () => openQuote(live.quoted && !live.text ? live.quoted : live) },
            ]} />
          ) : null}
        </span>
        <IconButton icon={Send} label="Partager" onClick={onShare} />
      </div>
      <IconButton
        icon={Bookmark}
        label={saved ? 'Retirer des favoris' : 'Ajouter aux favoris'}
        aria-pressed={saved}
        className={saved ? 'is-saved' : undefined}
        onClick={() => {
          toggleSaved()
          if (!live) toast(saved ? 'Retiré des favoris' : 'Ajouté aux favoris')
        }}
      />
    </div>
  )
}

/** « Yann Social / Publication ». */
type PostCardProps = {
  post: Post
  variant?: 'feed' | 'detail'
  onOpenMedia?: () => void
  onComments?: () => void
  onShare?: () => void
  menuOpen?: boolean
  onMenu?: (open: boolean) => void
  onAction?: (action: PostAction) => void
  /** W-015 : vidéo en chargement ou indisponible. */
  video?: 'loading' | 'unavailable'
  onBack?: () => void
}

/** URL de la vidéo d'une publication de l'API. */
function mediaUrlOf(p: FeedPost) {
  if (p.videoSrc) return p.videoSrc
  const u = p.raw.media_url || ''
  return u.startsWith('http') ? u : `${import.meta.env.VITE_MEDIA_BASE || ''}${u}`
}

export type PostAction = 'favorite' | 'copy-link' | 'share' | 'repost' | 'hide' | 'unfollow' | 'report' | 'edit' | 'delete'

export function PostCard({ post, onOpenMedia, onComments, onShare, menuOpen: menuOpenProp, onMenu: onMenuProp, onAction, variant = 'feed', video, onBack }: PostCardProps) {
  const [expanded, setExpanded] = useState(false)
  /** Sans gestionnaire fourni (Favoris, détail…) : menu local, commentaires et photo ouvrent le détail, partage = copie du lien. */
  const [ownMenu, setOwnMenu] = useState(false)
  const menuOpen = menuOpenProp ?? ownMenu
  const onMenu = onMenuProp ?? setOwnMenu
  const detail = `/publication/${post.id}`
  const [, , setSaved] = useFlag(`favori:${post.id}`)
  const [, , setReposted] = useFlag(`republie:${post.id}`)
  const [following, , setFollowing] = useFollow(post.author.id, true)
  const [followOverride, setFollowOverride] = useState<boolean | null>(null)
  const liveFollowing = followOverride ?? Boolean((post as FeedPost).raw?.is_following)
  const hidden = useHidden()
  const live = 'raw' in post ? (post as FeedPost) : undefined
  const [likes, setLikes] = useState(live?.likes ?? 0)
  const [liked, setLiked] = useState(live?.liked ?? false)
  const navigate = useNavigate()
  /** Panneaux gérés par la carte elle-même quand l’écran parent n’en fournit pas (détail, profil…). */
  const [panel, setPanel] = useState<null | 'edit' | 'delete' | 'report' | 'share'>(null)
  const [text, setText] = useState<string | null>(null)
  const [gone, setGone] = useState(false)
  const openDetail = () => navigate(detail)
  const comments = onComments ?? (variant === 'detail' ? () => document.querySelector<HTMLTextAreaElement>('.bn-composer__input')?.focus() : openDetail)
  const share = onShare ?? (() => void copyText(appUrl(detail)))
  /** Actions traitées sur place ; partage, signalement, modification et suppression ouvrent leur panneau. */
  const act = (action: PostAction) => {
    onMenu?.(false)
    switch (action) {
      case 'favorite':
        if (live) toggleFavorite(post.id).then((r) => toast(r.saved ? 'Ajouté aux favoris' : 'Retiré des favoris')).catch((e) => toast(e?.message || 'Action impossible'))
        else { setSaved(true); toast('Ajouté aux favoris') }
        return
      case 'copy-link':
        void copyText(appUrl(`/publication/${post.id}`))
        return
      case 'repost':
        if (live) repostPost(post.id).then(() => toast('Publication republiée')).catch((e) => toast(e?.message || 'Republication impossible'))
        else { setReposted(true); toast('Publication republiée') }
        return
      case 'hide':
        if (live) hidePost(post.id).catch(() => undefined)
        hidden.add(post.id)
        toast('Publication masquée')
        if (variant === 'detail') navigate('/home')
        return
      case 'unfollow':
        if (live) {
          const was = liveFollowing
          setFollowOverride(!was)
          toggleFollow(String(live.raw.author_id || post.author.id))
            .then((r) => {
              const now = Boolean(r.followed) || Boolean(r.requested)
              setFollowOverride(null)
              setAuthorFollowing(post.author, now)
              toast(now ? (r.requested ? `Demande envoyée à @${post.author.handle}` : `Vous suivez @${post.author.handle}`) : `Vous ne suivez plus @${post.author.handle}`)
            })
            .catch((e) => { setFollowOverride(null); toast(e?.message || 'Action impossible') })
          return
        }
        setFollowing(false)
        toast(following ? `Vous ne suivez plus @${post.author.handle}` : `Vous ne suivez pas @${post.author.handle}`)
        return
      case 'share':
        if (onAction) onAction(action)
        else if (live) setPanel('share')
        else share()
        return
      case 'report':
        if (onAction) onAction(action)
        else if (live) setPanel('report')
        else toast('Publication signalée. Merci, nous allons l’examiner.')
        return
      default:
        if (onAction) onAction(action)
        else if (live && (action === 'edit' || action === 'delete')) setPanel(action)
    }
  }
  if (gone) return null
  const panels = live ? (
    <>
      {panel === 'edit' ? <EditPostDialog post={live} onSaved={(t) => { setText(t); invalidate('feed:') }} onClose={() => setPanel(null)} /> : null}
      {panel === 'delete' ? <DeletePostDialog onClose={() => setPanel(null)} onConfirm={() => { deletePost(post.id).then(() => { toast('Publication supprimée'); invalidate('feed:'); invalidate('profile-posts:'); setGone(true); if (variant === 'detail') navigate('/home') }, (e) => toast(e?.message || 'Suppression impossible')) }} /> : null}
      {panel === 'report' ? <ReportDialog onClose={() => setPanel(null)} onSubmit={(reason) => void reportContent('post', post.id, reason).then(() => toast('Signalement envoyé. Merci.'), (e) => toast(e?.message || 'Signalement impossible'))} /> : null}
      {panel === 'share' ? <ShareSheet post={live} onClose={() => setPanel(null)} /> : null}
    </>
  ) : null
  return (
    <>
    {panels}
    <article className={'bn-post' + (variant === 'detail' ? ' bn-post--detail' : '') + (expanded ? ' is-expanded' : '')}>
      {live?.repost ? (
        <p className="bn-post__repost"><Repeat2 size={14} aria-hidden="true" /> {live.repost.mine ? 'Vous avez' : `${live.repost.by.name} a`} republié · {live.repost.at}</p>
      ) : null}
      <header className="bn-post__header">
        <Avatar person={post.author} size={42} />
        <div className="bn-post__identity">
          <div className="bn-post__name">
            <Link to={`/u/${post.author.handle}`} className="bn-post__author-link">{post.author.name}</Link>
            {post.author.verified ? (
              <span className="bn-post__badge" title="Badge Yann">
                <Icon icon={BadgeCheck} size={17} />
              </span>
            ) : null}
          </div>
          <p className="bn-post__meta">{post.meta}</p>
        </div>
        <IconButton icon={Ellipsis} label="Menu de la publication" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => onMenu?.(!menuOpen)} />
      </header>
      {menuOpen ? (
        <Menu
          compact
          label="Menu de la publication"
          className="bn-post__menu"
          onClose={() => onMenu?.(false)}
          entries={[
            { label: live?.bookmarked ? 'Retirer des favoris' : 'Ajouter aux favoris', icon: Bookmark, onSelect: () => act('favorite') },
            { label: 'Copier le lien', icon: LinkIcon, onSelect: () => act('copy-link') },
            { label: 'Partager via…', icon: Share, onSelect: () => act('share') },
            ...(live?.mine || live?.repost?.mine ? [] : [{ label: 'Republier', icon: Repeat2, onSelect: () => act('repost') }]),
            ...(live ? [{ label: 'Citer', icon: PencilLine, onSelect: () => openQuote(live) }] : []),
            { label: 'Masquer cette publication', icon: EyeOff, onSelect: () => act('hide') },
            ...(live?.repost?.mine ? [{ label: 'Annuler la republication', icon: Repeat2, onSelect: () => { deletePost(live.repost!.id).then(() => { toast('Republication annulée'); invalidate('feed:'); setGone(true) }, (e) => toast(e?.message || 'Action impossible')) } }] : []),
            ...(live?.mine
              ? [
                  { label: 'Modifier', icon: Pencil, onSelect: () => act('edit') },
                  { label: 'Supprimer', icon: Trash2, danger: true, onSelect: () => act('delete') },
                ]
              : [
                  live && !liveFollowing
                    ? { label: `Suivre @${post.author.handle}`, icon: UserPlus, onSelect: () => act('unfollow') }
                    : { label: `Ne plus suivre @${post.author.handle}`, icon: UserMinus, onSelect: () => act('unfollow') },
                  { label: 'Signaler', icon: Flag, danger: true, onSelect: () => act('report') },
                ]),
          ]}
        />
      ) : null}
      <span className="bn-post__rail" aria-hidden="true" />
      <div className="bn-post__content">
        {live?.unavailable ? <p className="bn-post__text" style={{ opacity: 0.6 }}>Cette publication n’est plus disponible.</p> : null}
        {(text ?? post.text) && live?.raw.media_type !== 'combined' ? <p className="bn-post__text">{text ?? post.text}</p> : null}
        {post.quote ? <p className="bn-post__quote">{post.quote}</p> : null}
        {live && 'quoted' in live ? <QuotedCard post={live.quoted} /> : null}
        {post.excerpt ? <p className="bn-post__excerpt">{post.excerpt}</p> : null}
        {post.expandable && !expanded ? (
          <button type="button" className="bn-post__more" onClick={() => setExpanded(true)} aria-expanded={false}>
            plus
          </button>
        ) : null}
        {video ? (
          <>
            <div className="bn-post__video" role="status">
              <p className="bn-post__video-title">{video === 'loading' ? 'Chargement de la vidéo…' : 'Cette vidéo n’est plus disponible'}</p>
              {video === 'loading' ? (
                <span className="bn-spinner bn-spinner--32" aria-hidden="true" />
              ) : (
                <button type="button" className="bn-post__video-back" onClick={onBack}>
                  Retour au fil
                </button>
              )}
            </div>
            <VideoControls elapsed={146} time="00:18 / 01:24" />
          </>
        ) : live && live.raw.media_type === 'combined' ? (
          <Link to={`/combine/lecture?id=${live.id}`} className="bn-post-combined-wrap" aria-label={`Lire le Combiné ${parseCombined(live)?.title || ''}`}>
            <span className="bn-post-combined">
              {live.media ? <img src={live.media.src} alt="" loading="lazy" /> : null}
              <span className="bn-post-combined__count" aria-hidden="true">1/{(parseCombined(live)?.parts.length ?? 0) + 1}</span>
              <span className="bn-post-combined__text">
                <p className="bn-post-combined__kicker">COMBINÉ · {parseCombined(live)?.parts.length ?? 0} PARTIES</p>
                <p className="bn-post-combined__title">{parseCombined(live)?.title || live.text}</p>
                <span className="bn-post-combined__cta">Faites défiler →</span>
              </span>
            </span>
          </Link>
        ) : post.media && live?.mediaKind === 'video' ? (
          <div className="bn-post__media">
            <FeedVideo src={mediaUrlOf(live)} poster={live.raw.cover_url || undefined} onExpand={variant === 'detail' ? undefined : openDetail} />
          </div>
        ) : post.media ? (
          <button type="button" className="bn-post__media" onClick={onOpenMedia ?? openDetail} aria-label={`Ouvrir la photo : ${post.media.alt}`}>
            <img
              src={post.media.src}
              alt={post.media.alt}
              loading="lazy"
              decoding="async"
              // NTN : aperçu flou (≈ 28 caractères) le temps que l'image arrive.
              style={post.media.blurhash ? { backgroundImage: `url(${blurhashEnImage(post.media.blurhash)})`, backgroundSize: 'cover' } : undefined}
            />
          </button>
        ) : null}
        <ActionBar postId={post.id} onComments={comments} onShare={share} live={live} onLikes={(n, l) => { setLikes(n); setLiked(l) }} />
        <p className="bn-post__likes">{live ? (likes ? `${likes} mention${likes > 1 ? 's' : ''} J’aime${liked ? ' · dont vous' : ''}` : 'Soyez le premier à aimer') : post.likedBy}</p>
        {post.caption ? <p className="bn-post__caption">{post.caption}</p> : null}
        {post.topComments.map((c) => (
          <p key={c.author} className="bn-post__comment">
            {c.author}
            {'   '}
            {c.text}
          </p>
        ))}
        {variant === 'feed' ? (
          <button type="button" className="bn-post__all-comments" onClick={comments}>
            Voir tous les commentaires ({post.commentCount})
          </button>
        ) : null}
        <Link to={`/publication/${post.id}`} className="bn-post__date" style={{ display: 'block', color: 'inherit', textDecoration: 'none' }}>
          {post.date}
        </Link>
      </div>
    </article>
    </>
  )
}

/** « Yann Social / Lecteur vidéo » : progression 4 px + commandes (lecture, durée, son, vitesse, sous-titres, plein écran). */
export function VideoControls({ elapsed, time, paused = true, className }: { elapsed: number; time: string; paused?: boolean; className?: string }) {
  const [playing, setPlaying] = useState(!paused)
  const [muted, setMuted] = useState(false)
  const [captions, setCaptions] = useState(false)
  const [speed, setSpeed] = useState(1)
  const fullscreen = (e: React.MouseEvent<HTMLButtonElement>) => {
    const host = e.currentTarget.closest('.bn-post, .bn-viewer, .bn-video')?.parentElement
    if (document.fullscreenElement) void document.exitFullscreen()
    else void host?.requestFullscreen?.()
  }
  return (
    <div className={'bn-video' + (className ? ' ' + className : '')}>
      <div className="bn-video__track">
        <span style={{ width: elapsed }} />
      </div>
      <div className="bn-video__controls">
        <div className="bn-video__group">
          <button type="button" className="bn-video__btn" aria-label={playing ? 'Mettre en pause' : 'Lire'} onClick={() => setPlaying((p) => !p)}>
            {playing ? <span className="bn-video__pause" aria-hidden="true" /> : <Icon icon={Play} size={22} />}
          </button>
          <span className="bn-video__time">{time}</span>
          <button type="button" className="bn-video__btn" aria-label={muted ? 'Activer le son' : 'Couper le son'} aria-pressed={muted} onClick={() => setMuted((m) => !m)}>
            <Icon icon={muted ? VolumeX : Volume2} size={22} />
          </button>
          <span className="bn-video__volume" aria-hidden="true" />
        </div>
        <div className="bn-video__group bn-video__group--end">
          <button type="button" className="bn-video__time bn-video__speed" aria-label="Vitesse de lecture" onClick={() => setSpeed((v) => (v >= 2 ? 0.5 : v + 0.5))}>
            {String(speed).replace('.', ',')}×
          </button>
          <button type="button" className={'bn-video__btn' + (captions ? ' is-on' : '')} aria-label="Sous-titres" aria-pressed={captions} onClick={() => setCaptions((c) => !c)}>
            <Icon icon={Captions} size={22} />
          </button>
          <button type="button" className="bn-video__btn" aria-label="Plein écran" onClick={fullscreen}>
            <Icon icon={Maximize} size={22} />
          </button>
        </div>
      </div>
    </div>
  )
}
