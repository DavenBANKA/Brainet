import { EyeOff, Flag, Link as LinkIcon, Share, UserMinus, Captions, Maximize, Play, Volume2 } from 'lucide-react'
import { Menu } from '../../ui/Menu'
import { Bell, Bookmark, ChevronDown, Ellipsis, Heart, Info, MessageCircle, Plus, Repeat2, Send, Settings, BadgeCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { FeedTab, Moment, Post } from '../../data/feed'
import { feedTabs } from '../../data/feed'
import { Avatar } from '../../ui/Avatar'
import { Icon } from '../../ui/Icon'
import { IconButton } from '../../ui/IconButton'
import './feed.css'

/** « Brainet Social / En-tête du fil » : Créer · logo centré (menu Brainet) · notifications, paramètres, informations. */
export function FeedHeader({ onLogoMenu, logoMenuOpen }: { onLogoMenu?: () => void; logoMenuOpen?: boolean }) {
  return (
    <header className="bn-feed-header">
      <Link to="/creer" className="bn-icon-button" aria-label="Créer" title="Créer">
        <Icon icon={Plus} />
      </Link>
      <button
        type="button"
        className="bn-feed-header__brand"
        aria-label="Menu Brainet"
        aria-haspopup="menu"
        aria-expanded={logoMenuOpen ?? false}
        onClick={onLogoMenu}
      >
        <span className="bn-feed-header__logo" aria-hidden="true" />
        <span className="bn-feed-header__chevron" aria-hidden="true">
          <Icon icon={ChevronDown} size={16} />
        </span>
      </button>
      <div className="bn-feed-header__actions">
        <Link to="/notifications" className="bn-icon-button" aria-label="Notifications" title="Notifications">
          <Icon icon={Bell} />
        </Link>
        <Link to="/settings" className="bn-icon-button" aria-label="Paramètres" title="Paramètres">
          <Icon icon={Settings} />
        </Link>
        <IconButton icon={Info} label="Informations" />
      </div>
    </header>
  )
}

/** « Brainet Social / Ligne des Moments ». */
export function MomentsRow({ moments, onOpen }: { moments: Moment[]; onOpen?: (m: Moment) => void }) {
  return (
    <section className="bn-moments" aria-label="Moments">
      {moments.map((m) => (
        <button key={m.person.id} type="button" className="bn-moment" onClick={() => onOpen?.(m)} aria-label={m.own ? 'Ajouter un Moment' : `Moment de ${m.person.name}`}>
          <span className={'bn-moment__ring' + (m.unseen ? ' is-unseen' : '')}>
            <span className="bn-moment__inner">
              <Avatar person={m.person} size={52} />
            </span>
            {m.own ? (
              <span className="bn-moment__add" aria-hidden="true">
                <Icon icon={Plus} size={16} />
              </span>
            ) : null}
          </span>
          <span className="bn-moment__label">{m.label}</span>
          {m.active ? <span className="bn-moment__activity" aria-hidden="true" /> : null}
        </button>
      ))}
    </section>
  )
}

/** « Brainet Social / Sélecteur du fil ». */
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

/** « Brainet Social / Barre d’actions ». */
export function ActionBar({ onComments, onShare }: { onComments?: () => void; onShare?: () => void }) {
  return (
    <div className="bn-actions">
      <div className="bn-actions__group">
        <IconButton icon={Heart} label="J’aime" />
        <IconButton icon={MessageCircle} label="Commentaires" onClick={onComments} />
        <IconButton icon={Repeat2} label="Republier" />
        <IconButton icon={Send} label="Partager" onClick={onShare} />
      </div>
      <IconButton icon={Bookmark} label="Ajouter aux favoris" />
    </div>
  )
}

/** « Brainet Social / Publication ». */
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

export type PostAction = 'favorite' | 'copy-link' | 'share' | 'repost' | 'hide' | 'unfollow' | 'report' | 'edit' | 'delete'

export function PostCard({ post, onOpenMedia, onComments, onShare, menuOpen = false, onMenu, onAction, variant = 'feed', video, onBack }: PostCardProps) {
  const [expanded, setExpanded] = useState(false)
  return (
    <article className={'bn-post' + (variant === 'detail' ? ' bn-post--detail' : '')}>
      <header className="bn-post__header">
        <Avatar person={post.author} size={42} />
        <div className="bn-post__identity">
          <div className="bn-post__name">
            <span>{post.author.name}</span>
            {post.author.verified ? (
              <span className="bn-post__badge" title="Badge Brainet">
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
            { label: 'Ajouter aux favoris', icon: Bookmark, onSelect: () => onAction?.('favorite') },
            { label: 'Copier le lien', icon: LinkIcon, onSelect: () => onAction?.('copy-link') },
            { label: 'Partager via…', icon: Share, onSelect: () => onAction?.('share') },
            { label: 'Republier', icon: Repeat2, onSelect: () => onAction?.('repost') },
            { label: 'Masquer cette publication', icon: EyeOff, onSelect: () => onAction?.('hide') },
            { label: `Ne plus suivre @${post.author.handle}`, icon: UserMinus, onSelect: () => onAction?.('unfollow') },
            { label: 'Signaler', icon: Flag, danger: true, onSelect: () => onAction?.('report') },
          ]}
        />
      ) : null}
      <span className="bn-post__rail" aria-hidden="true" />
      <div className="bn-post__content">
        {post.text ? <p className="bn-post__text">{post.text}</p> : null}
        {post.quote ? <p className="bn-post__quote">{post.quote}</p> : null}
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
        ) : post.media ? (
          <button type="button" className="bn-post__media" onClick={onOpenMedia} aria-label={`Ouvrir la photo : ${post.media.alt}`}>
            <img src={post.media.src} alt={post.media.alt} loading="lazy" decoding="async" />
          </button>
        ) : null}
        <ActionBar onComments={onComments} onShare={onShare} />
        <p className="bn-post__likes">{post.likedBy}</p>
        <p className="bn-post__caption">{post.caption}</p>
        {post.topComments.map((c) => (
          <p key={c.author} className="bn-post__comment">
            {c.author}
            {'   '}
            {c.text}
          </p>
        ))}
        {variant === 'feed' ? (
          <button type="button" className="bn-post__all-comments" onClick={onComments}>
            Voir tous les commentaires ({post.commentCount})
          </button>
        ) : null}
        <p className="bn-post__date">{post.date}</p>
      </div>
    </article>
  )
}

/** « Brainet Social / Lecteur vidéo » : progression 4 px + commandes (lecture, durée, son, vitesse, sous-titres, plein écran). */
export function VideoControls({ elapsed, time, paused = true, className }: { elapsed: number; time: string; paused?: boolean; className?: string }) {
  return (
    <div className={'bn-video' + (className ? ' ' + className : '')}>
      <div className="bn-video__track">
        <span style={{ width: elapsed }} />
      </div>
      <div className="bn-video__controls">
        <div className="bn-video__group">
          <button type="button" className="bn-video__btn" aria-label={paused ? 'Lire' : 'Mettre en pause'}>
            {paused ? <Icon icon={Play} size={22} /> : <span className="bn-video__pause" aria-hidden="true" />}
          </button>
          <span className="bn-video__time">{time}</span>
          <button type="button" className="bn-video__btn" aria-label="Son">
            <Icon icon={Volume2} size={22} />
          </button>
          <span className="bn-video__volume" aria-hidden="true" />
        </div>
        <div className="bn-video__group bn-video__group--end">
          <span className="bn-video__time">1×</span>
          <button type="button" className="bn-video__btn" aria-label="Sous-titres">
            <Icon icon={Captions} size={22} />
          </button>
          <button type="button" className="bn-video__btn" aria-label="Plein écran">
            <Icon icon={Maximize} size={22} />
          </button>
        </div>
      </div>
    </div>
  )
}
