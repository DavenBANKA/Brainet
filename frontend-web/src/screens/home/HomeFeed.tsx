import { OfficialCard } from '../../features/feed/OfficialCard'
import { fetchOfficial, type Official } from '../../lib/official'
import { PageLoader } from '../../ui/PageLoader'
import { BadgeCheck, Bookmark } from 'lucide-react'
import { Fragment, useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { feedPosts, moments, readingPosts, viewerMedia, type FeedTab } from '../../data/feed'
import { MediaViewer } from '../../features/feed/MediaViewer'
import { CommentsSheet, ShareSheet } from '../../features/feed/FeedSheets'
import { MomentsViewer } from '../../features/feed/MomentsViewer'
import { LiveMoments } from '../../features/feed/LiveMoments'
import { DeletePostDialog, EditPostDialog, ReportDialog } from '../../features/feed/PostDialogs'
import { FeedAside } from '../../features/feed/FeedAside'
import { onRealtime } from '../../lib/realtime'
import { AccountsCarousel, CommunitiesCarousel, useSuggestions } from '../../features/feed/FeedSuggestions'
import { FeedHeader, FeedTabs, MomentsRow, PostCard } from '../../features/feed/FeedParts'
import { useFeedState } from '../../features/feed/feedState'
import { AppLayout } from '../../layout/AppLayout'
import { Menu } from '../../ui/Menu'
import { toast, useHidden } from '../../lib/store'
import { toPost, useMyPosts } from '../../lib/publish'
import { useApi, invalidate } from '../../lib/useApi'
import { deletePost, fetchFeed, reportContent, type FeedPost } from '../../lib/brainet'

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
  /** Recette visuelle (/screen/*) : données de maquette ; sinon : API de production. */
  const preview = location.pathname.startsWith('/screen')
  const booting = useFirstImages(declared || !preview ? [] : feedImages)
  const [tab, setTab] = useState<FeedTab>(() => {
    const t = sessionStorage.getItem('brainet_feed_tab') as FeedTab | null
    sessionStorage.removeItem('brainet_feed_tab')
    return t || 'Pour vous'
  })
  const feed = useApi<FeedPost[]>(preview ? null : `feed:${tab}`, () => fetchFeed(tab === 'Combinés' ? { mediaType: 'combined' } : tab === 'Abonnements' ? { scope: 'following' } : {}), 20_000)
  const livePosts = feed.data || []
  const official = useApi<Official[]>(preview ? null : 'official:feed', fetchOfficial, 120_000)
  /** Une annonce officielle après la 2e publication, puis toutes les N publications (N choisi dans la console). */
  const officialAt = (i: number) => {
    const ads = official.data || []
    if (!ads.length || i === 0) return null
    const every = Math.max(3, ads[0].frequency || 8)
    if (i !== 2 && (i - 2) % every !== 0) return null
    return ads[Math.floor((i - 2) / every) % ads.length]
  }
  const liveState = preview ? undefined : feed.loading ? 'chargement' : feed.error ? (navigator.onLine ? 'erreur' : 'hors-connexion') : !livePosts.length ? 'vide' : undefined
  const st = declared ?? (booting ? 'chargement' : liveState)
  const onFeed = initialOverlay === 'none' && variant === 'default'
  const panel = st && onFeed
    ? st === 'vide' && !preview && tab === 'Abonnements'
      ? { title: 'Rien de nouveau chez vos abonnements', text: 'Les publications des comptes que vous suivez apparaîtront ici.', actions: [{ label: 'Trouver des personnes', w: 202, to: '/explore' }] }
      : st === 'vide' && !preview && tab === 'Combinés'
        ? { title: 'Aucun Combiné pour le moment', text: 'Les Combinés publiés par la communauté apparaîtront ici.', actions: [{ label: 'Créer un Combiné', w: 180, to: '/combine' }] }
        : feedPanels[st]
    : undefined
  const video = st === 'video-chargement' ? 'loading' : st === 'video-indisponible' ? 'unavailable' : undefined
  const [overlay, setOverlay] = useState<HomeOverlay>(initialOverlay)
  const [menuPost, setMenuPost] = useState(preview ? feedPosts[0].id : '')
  const [viewerPost, setViewerPost] = useState<FeedPost | null>(null)
  const reco = useSuggestions()
  // Temps réel : nouvelles publications des comptes suivis, annoncées sans recharger le fil.
  const [fresh, setFresh] = useState(0)
  useEffect(() => (preview ? undefined : onRealtime((e) => { if (e.type === 'post:new') setFresh((n) => n + 1) })), [preview])
  const activePost = livePosts.find((p) => p.id === menuPost)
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
      {preview ? <MomentsRow moments={moments} onOpen={(m) => (m.own ? navigate('/creer/moment') : setOverlay('moments'))} /> : <LiveMoments />}
      <FeedTabs active={tab} onChange={setTab} />
      {!preview && onFeed && st === 'chargement' ? <PageLoader label="Chargement du fil…" /> : panel ? (
        <section className="bn-feed-state" aria-labelledby="feed-state-title" aria-busy={st === 'chargement' || undefined}>
          <h2 id="feed-state-title" className="bn-feed-state__title">
            {panel.title}
          </h2>
          <p className="bn-feed-state__text">{panel.text}</p>
          {panel.actions ? (
            <div className="bn-feed-state__actions">
              {panel.actions.map((a) => (
                <button key={a.label} type="button" className="bn-feed-state__btn" style={{ width: a.w }} onClick={() => (a.to ? navigate(a.to) : preview ? window.location.reload() : feed.refresh())}>
                  {a.label}
                </button>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}
      {preview && onFeed && st === 'chargement' ? <span className="bn-spinner bn-feed-state__spinner" role="status" aria-label="Chargement" /> : null}
      {onFeed && st === 'hors-connexion' ? (
        <p className="bn-feed-offline" role="status">
          Hors connexion · Les publications déjà chargées restent visibles.
        </p>
      ) : null}
      {fresh > 0 ? (
        <button type="button" className="bn-fresh-pill" onClick={() => { setFresh(0); feed.refresh(); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
          {fresh > 1 ? `${fresh} nouvelles publications` : 'Nouvelle publication'}
        </button>
      ) : null}
      <div className="bn-post-list" role="feed" aria-label="Publications" hidden={!!panel}>
        {(preview ? (variant === 'reading' && !video ? readingPosts : [...(st ? [] : myPosts.map(toPost)), ...feedPosts]) : livePosts).filter((p) => !hidden.includes(p.id)).map((post, i) => (
          <Fragment key={(post as FeedPost).repost?.id ?? post.id}>
          {!preview && officialAt(i) ? <OfficialCard ad={officialAt(i)!} /> : null}
          {!preview && i === 3 ? <AccountsCarousel accounts={reco.accounts} /> : null}
          {!preview && i === 8 ? <CommunitiesCarousel communities={reco.communities} /> : null}
          {!preview && i > 8 && i % 15 === 3 && reco.accounts.length > 6 ? <AccountsCarousel title="D’autres comptes à découvrir" accounts={reco.accounts.slice(6)} /> : null}
          <PostCard
            key={(post as FeedPost).repost?.id ?? post.id}
            post={post}
            onOpenMedia={() => { if (!preview) setViewerPost(post as FeedPost); setOverlay('viewer') }}
            onComments={() => { setMenuPost(post.id); setOverlay('comments') }}
            onShare={() => { setMenuPost(post.id); setOverlay('share') }}
            menuOpen={overlay === 'post-menu' && post.id === menuPost}
            onMenu={(open) => {
              setMenuPost(post.id)
              setOverlay(open ? 'post-menu' : 'none')
            }}
            onAction={(a) => setOverlay(a === 'share' ? 'share' : a === 'report' ? 'report' : a === 'edit' ? 'edit' : a === 'delete' ? 'delete' : 'none')}
            video={i === 0 ? video : undefined}
            onBack={() => navigate('/home')}
          />
          </Fragment>
        ))}
      </div>
      {overlay === 'viewer' ? (
        viewerPost?.media ? (
          <MediaViewer author={viewerPost.author} meta={viewerPost.meta} media={{ src: viewerPost.media.src, alt: viewerPost.media.alt, caption: viewerPost.caption || `Photo par ${viewerPost.author.name}`, position: '1 / 1' }} onClose={close} />
        ) : (
          <MediaViewer author={feedPosts[0].author} meta={feedPosts[0].meta} media={viewerMedia} onClose={close} state={initialOverlay === 'viewer' ? st : undefined} />
        )
      ) : null}
    </AppLayout>
    {overlay === 'comments' || overlay === 'thread' ? <CommentsSheet thread={overlay === 'thread'} postId={preview ? undefined : menuPost} mine={activePost?.mine} onClose={() => setOverlay('none')} /> : null}
    {overlay === 'share' ? <ShareSheet post={preview ? undefined : activePost} onClose={() => setOverlay('none')} /> : null}
    {overlay === 'edit' ? <EditPostDialog post={activePost} onSaved={() => invalidate('feed:')} onClose={() => setOverlay('none')} /> : null}
    {overlay === 'delete' ? (
      <DeletePostDialog
        onClose={() => setOverlay('none')}
        onConfirm={() => {
          if (preview) { hiddenList.add(menuPost); toast('Publication supprimée'); return }
          deletePost(menuPost).then(() => { feed.setData((l) => (l || []).filter((p) => p.id !== menuPost)); toast('Publication supprimée') }).catch((e) => toast(e?.message || 'Suppression impossible'))
        }}
      />
    ) : null}
    {overlay === 'report' ? <ReportDialog onClose={() => setOverlay('none')} onSubmit={preview ? undefined : (reason) => void reportContent('post', menuPost, reason).then(() => toast('Signalement envoyé. Merci.')).catch((e) => toast(e?.message || 'Signalement impossible'))} /> : null}
    {overlay === 'moments' ? <MomentsViewer onClose={() => setOverlay('none')} /> : null}
    </>
  )
}
