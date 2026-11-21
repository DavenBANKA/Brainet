import { BadgeCheck, Bookmark } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { feedPosts, moments, readingPosts, viewerMedia, type FeedTab } from '../../data/feed'
import { MediaViewer } from '../../features/feed/MediaViewer'
import { CommentsSheet, ShareSheet } from '../../features/feed/FeedSheets'
import { MomentsViewer } from '../../features/feed/MomentsViewer'
import { DeletePostDialog, EditPostDialog, ReportDialog } from '../../features/feed/PostDialogs'
import { FeedAside } from '../../features/feed/FeedAside'
import { FeedHeader, FeedTabs, MomentsRow, PostCard } from '../../features/feed/FeedParts'
import { AppLayout } from '../../layout/AppLayout'
import { Menu } from '../../ui/Menu'

export type HomeOverlay = 'none' | 'logo-menu' | 'viewer' | 'comments' | 'thread' | 'share' | 'post-menu' | 'edit' | 'delete' | 'report' | 'moments'

type HomeFeedProps = {
  overlay?: HomeOverlay
  /** W-015 : lecture d’une publication texte tronquée. */
  variant?: 'default' | 'reading'
}

/** W-013 Fil · W-014 Menu du logo · W-015 Lecture du fil · W-016 Visionneuse. */
export function HomeFeed({ overlay: initialOverlay = 'none', variant = 'default' }: HomeFeedProps) {
  const navigate = useNavigate()
  const [tab, setTab] = useState<FeedTab>('Pour vous')
  const [overlay, setOverlay] = useState<HomeOverlay>(initialOverlay)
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
      <MomentsRow moments={moments} onOpen={() => setOverlay('moments')} />
      <FeedTabs active={tab} onChange={setTab} />
      <div className="bn-post-list" role="feed" aria-label="Publications">
        {(variant === 'reading' ? readingPosts : feedPosts).map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onOpenMedia={() => setOverlay('viewer')}
            onComments={() => setOverlay('comments')}
            onShare={() => setOverlay('share')}
            menuOpen={overlay === 'post-menu' && post.id === feedPosts[0].id}
            onMenu={(open) => setOverlay(open ? 'post-menu' : 'none')}
            onAction={(a) => setOverlay(a === 'share' ? 'share' : a === 'report' ? 'report' : a === 'edit' ? 'edit' : a === 'delete' ? 'delete' : 'none')}
          />
        ))}
      </div>
      {overlay === 'viewer' ? <MediaViewer author={feedPosts[0].author} meta={feedPosts[0].meta} media={viewerMedia} onClose={close} /> : null}
    </AppLayout>
    {overlay === 'comments' || overlay === 'thread' ? <CommentsSheet thread={overlay === 'thread'} onClose={() => setOverlay('none')} /> : null}
    {overlay === 'share' ? <ShareSheet onClose={() => setOverlay('none')} /> : null}
    {overlay === 'edit' ? <EditPostDialog onClose={() => setOverlay('none')} /> : null}
    {overlay === 'delete' ? <DeletePostDialog onClose={() => setOverlay('none')} /> : null}
    {overlay === 'report' ? <ReportDialog onClose={() => setOverlay('none')} /> : null}
    {overlay === 'moments' ? <MomentsViewer onClose={() => setOverlay('none')} /> : null}
    </>
  )
}
