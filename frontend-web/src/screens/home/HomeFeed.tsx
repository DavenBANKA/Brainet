import { BadgeCheck, Bookmark } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { feedPosts, moments, readingPosts, viewerMedia, type FeedTab } from '../../data/feed'
import { MediaViewer } from '../../features/feed/MediaViewer'
import { CommentsSheet, ShareSheet } from '../../features/feed/FeedSheets'
import { MomentsViewer } from '../../features/feed/MomentsViewer'
import { DeletePostDialog, EditPostDialog, ReportDialog } from '../../features/feed/PostDialogs'
import { FeedAside } from '../../features/feed/FeedAside'
import { FeedHeader, FeedTabs, MomentsRow, PostCard } from '../../features/feed/FeedParts'
import { useFeedState } from '../../features/feed/feedState'
import { AppLayout } from '../../layout/AppLayout'
import { Menu } from '../../ui/Menu'
import { toast, useHidden } from '../../lib/store'
import { toPost, useMyPosts } from '../../lib/publish'

type FeedPanel = { title: string; text: string; actions?: { label: string; w: number; to?: string }[] }

/** W-013 : états du fil (chargement, vide, erreur, publication indisponible). */
const feedPanels: Record<string, FeedPanel> = {
  chargement: { title: 'Chargement du fil', text: 'Nous récupérons vos publications.' },
  vide: {
    title: 'Votre fil est prêt à prendre vie',
    text: 'Suivez des personnes et rejoignez des communautés pour découvrir leurs publications.',
    actions: [
      { label: 'Explorer', w: 132, to: '/explore' },
      { label: 'Trouver des personnes', w: 202, to: '/explore' },
    ],
  },
  erreur: { title: 'Le fil n’a pas pu être chargé', text: 'Une erreur est survenue. Vous pouvez réessayer.', actions: [{ label: 'Réessayer', w: 132 }] },
  'publication-indisponible': { title: 'Cette publication n’est plus disponible', text: 'Elle a peut-être été supprimée ou son accès a changé.', actions: [{ label: 'Retour au fil', w: 132, to: '/home' }] },
}

const feedImages = feedPosts.flatMap((p) => (p.media ? [p.media.src] : [])).slice(0, 2)

/**
 * Premier affichage réel du fil (hors recette /screen) : état « Chargement du fil » du Figma tant que
 * les premières photos ne sont pas téléchargées (4 s au plus), puis le fil apparaît d’un bloc.
 */
function useFirstImages(urls: string[]) {
  const [waiting, setWaiting] = useState(() => {
    if (!urls.length || location.pathname.startsWith('/screen')) return false
    return urls.some((u) => {
      const img = new Image()
      img.src = u
      return !img.complete
    })
  })
  useEffect(() => {
    if (!waiting) return
    let left = urls.length
    const done = () => setWaiting(false)
    const timer = window.setTimeout(done, 4000)
    const imgs = urls.map((u) => {
      const img = new Image()
      img.onload = img.onerror = () => {
        left -= 1
        if (left <= 0) img.decode().catch(() => undefined).finally(done)
      }
      img.src = u
      return img
    })
    return () => {
      window.clearTimeout(timer)
      imgs.forEach((i) => (i.onload = i.onerror = null))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting])
  return waiting
}

export type HomeOverlay = 'none' | 'logo-menu' | 'viewer' | 'comments' | 'thread' | 'share' | 'post-menu' | 'edit' | 'delete' | 'report' | 'moments'

type HomeFeedProps = {
  overlay?: HomeOverlay
  /** W-015 : lecture d’une publication texte tronquée. */
  variant?: 'default' | 'reading'
}

/** W-013 Fil · W-014 Menu du logo · W-015 Lecture du fil · W-016 Visionneuse. */
export function HomeFeed({ overlay: initialOverlay = 'none', variant = 'default' }: HomeFeedProps) {
  const navigate = useNavigate()
  const declared = useFeedState()
  const booting = useFirstImages(declared ? [] : feedImages)
  const st = declared ?? (booting ? 'chargement' : undefined)
  const onFeed = initialOverlay === 'none' && variant === 'default'
  const panel = st && onFeed ? feedPanels[st] : undefined
  const video = st === 'video-chargement' ? 'loading' : st === 'video-indisponible' ? 'unavailable' : undefined
  const [tab, setTab] = useState<FeedTab>('Pour vous')
  const [overlay, setOverlay] = useState<HomeOverlay>(initialOverlay)
  const [menuPost, setMenuPost] = useState(feedPosts[0].id)
  const hiddenList = useHidden()
  const [myPosts] = useMyPosts()
  const hidden = hiddenList.items
  const close = useCallback(() => {
    setOverlay('none')
    document.querySelector<HTMLButtonElement>('.bn-feed-header__brand')?.focus()
  }, [])

  const sheetOpen = ['comments', 'thread', 'share', 'edit', 'delete', 'report'].includes(overlay)
  return (
    <>
    <AppLayout section="home" aside={<FeedAside />} dimmed={sheetOpen}>
      <FeedHeader logoMenuOpen={overlay === 'logo-menu'} onLogoMenu={() => setOverlay((o) => (o === 'logo-menu' ? 'none' : 'logo-menu'))} />
      {overlay === 'logo-menu' ? (
        <Menu
          label="Menu Brainet"
          className="bn-logo-menu"
          onClose={close}
          entries={[
            { label: 'Favoris', icon: Bookmark, onSelect: () => navigate('/favorites') },
            { label: 'S’abonner au badge', icon: BadgeCheck, onSelect: () => navigate('/settings/badge') },
          ]}
        />
      ) : null}
      <MomentsRow moments={moments} onOpen={(m) => (m.own ? navigate('/creer/moment') : setOverlay('moments'))} />
      <FeedTabs active={tab} onChange={setTab} />
      {panel ? (
        <section className="bn-feed-state" aria-labelledby="feed-state-title" aria-busy={st === 'chargement' || undefined}>
          <h2 id="feed-state-title" className="bn-feed-state__title">
            {panel.title}
          </h2>
          <p className="bn-feed-state__text">{panel.text}</p>
          {panel.actions ? (
            <div className="bn-feed-state__actions">
              {panel.actions.map((a) => (
                <button key={a.label} type="button" className="bn-feed-state__btn" style={{ width: a.w }} onClick={() => (a.to ? navigate(a.to) : window.location.reload())}>
                  {a.label}
                </button>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}
      {onFeed && st === 'chargement' ? <span className="bn-spinner bn-feed-state__spinner" role="status" aria-label="Chargement" /> : null}
      {onFeed && st === 'hors-connexion' ? (
        <p className="bn-feed-offline" role="status">
          Hors connexion · Les publications déjà chargées restent visibles.
        </p>
      ) : null}
      <div className="bn-post-list" role="feed" aria-label="Publications" hidden={!!panel}>
        {(variant === 'reading' && !video ? readingPosts : [...(st ? [] : myPosts.map(toPost)), ...feedPosts]).filter((p) => !hidden.includes(p.id)).map((post, i) => (
          <PostCard
            key={post.id}
            post={post}
            onOpenMedia={() => setOverlay('viewer')}
            onComments={() => setOverlay('comments')}
            onShare={() => setOverlay('share')}
            menuOpen={overlay === 'post-menu' && post.id === menuPost}
            onMenu={(open) => {
              setMenuPost(post.id)
              setOverlay(open ? 'post-menu' : 'none')
            }}
            onAction={(a) => setOverlay(a === 'share' ? 'share' : a === 'report' ? 'report' : a === 'edit' ? 'edit' : a === 'delete' ? 'delete' : 'none')}
            video={i === 0 ? video : undefined}
            onBack={() => navigate('/home')}
          />
        ))}
      </div>
      {overlay === 'viewer' ? <MediaViewer author={feedPosts[0].author} meta={feedPosts[0].meta} media={viewerMedia} onClose={close} state={initialOverlay === 'viewer' ? st : undefined} /> : null}
    </AppLayout>
    {overlay === 'comments' || overlay === 'thread' ? <CommentsSheet thread={overlay === 'thread'} onClose={() => setOverlay('none')} /> : null}
    {overlay === 'share' ? <ShareSheet onClose={() => setOverlay('none')} /> : null}
    {overlay === 'edit' ? <EditPostDialog onClose={() => setOverlay('none')} /> : null}
    {overlay === 'delete' ? <DeletePostDialog onClose={() => setOverlay('none')} onConfirm={() => (hiddenList.add(menuPost), toast('Publication supprimée'))} /> : null}
    {overlay === 'report' ? <ReportDialog onClose={() => setOverlay('none')} /> : null}
    {overlay === 'moments' ? <MomentsViewer onClose={() => setOverlay('none')} /> : null}
    </>
  )
}
