import { useState } from 'react'
import { feedPosts, moments, type FeedTab } from '../../data/feed'
import { FeedAside } from '../../features/feed/FeedAside'
import { FeedHeader, FeedTabs, MomentsRow, PostCard } from '../../features/feed/FeedParts'
import { AppLayout } from '../../layout/AppLayout'

/** W-013 — Fil d’actualité. */
export function HomeFeed() {
  const [tab, setTab] = useState<FeedTab>('Pour vous')
  return (
    <AppLayout section="home" aside={<FeedAside />}>
      <FeedHeader />
      <MomentsRow moments={moments} />
      <FeedTabs active={tab} onChange={setTab} />
      <div className="bn-post-list" role="feed" aria-label="Publications">
        {feedPosts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
    </AppLayout>
  )
}
