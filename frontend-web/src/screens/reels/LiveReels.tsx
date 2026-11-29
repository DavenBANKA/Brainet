import { useSearchParams } from 'react-router-dom'
import { LivesHub } from '../live/Lives'
import { reelTabs } from '../../data/reels'
import '../live/lives.css'
/** Reels réels : fil des publications « reel », onglets Pour vous / Abonnements, lecture une par une. */
import { useState } from 'react'
import { useApi } from '../../lib/useApi'
import { fetchFeed, relativeTime, type FeedPost } from '../../lib/yann'
import type { Reel, ReelTab } from '../../data/reels'
import { Reels } from './Reels'

/** Uniquement les vidéos publiées comme Reel : les publications et les Combinés restent dans le fil. */
async function fetchReels(following: boolean) {
  const reels = await fetchFeed({ mediaType: 'reel', limit: 40, scope: following ? 'following' : undefined })
  return reels.filter((p) => p.media || p.videoSrc)
}

function toReel(p: FeedPost): Reel {
  const text = p.text || ''
  const first = text.split('\n')[0] || 'Reel'
  return {
    id: p.id,
    author: p.author,
    title: first.slice(0, 80),
    excerpt: text.length > 140 ? text.slice(0, 140) + '…' : text,
    caption: text,
    sound: `Son original · ${p.author.name}`,
    publishedAt: `Publié ${relativeTime(p.raw.created_at)}`,
    cover: '',
    coverAlt: text,
    counts: { likes: p.likes, comments: p.commentCount, reposts: Number(p.raw.reposts_count || 0), shares: 0 },
    badge: Boolean(p.author.verified),
  }
}

export function LiveReels() {
  const [params] = useSearchParams()
  const [tab, setTab] = useState<ReelTab>(params.get('tab') === 'live' ? 'Live' : 'Pour vous')
  const [index, setIndex] = useState(0)
  const feed = useApi(tab === 'Live' ? null : `reels:${tab}`, () => fetchReels(tab === 'Abonnements'), 30_000)
  if (tab === 'Live') {
    return (
      <LivesHub tabs={
        <div className="bn-reels__tabs" role="tablist" aria-label="Fils de Reels">
          {reelTabs.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} className={'bn-reels__tab' + (tab === t ? ' is-selected' : '') + (t === 'Live' ? ' is-live' : '')} onClick={() => { setTab(t); setIndex(0) }}>
              {t === 'Live' ? <span className="bn-reels__livedot" aria-hidden="true" /> : null}{t}
            </button>
          ))}
        </div>
      } />
    )
  }
  const list = feed.data || []
  const i = Math.min(index, Math.max(0, list.length - 1))
  const post = list[i]
  const status = feed.loading ? 'loading' : feed.error ? 'error' : !post ? 'empty' : 'ready'
  if (!post) return <Reels key={`${tab}-${status}`} status={status} onRetry={feed.refresh} tab={tab} onTab={(t) => { setTab(t); setIndex(0) }} />
  return (
    <Reels
      key={post.id}
      reel={toReel(post)}
      live={{
        post,
        following: Boolean(post.raw.is_following),
        hasPrev: i > 0,
        hasNext: i < list.length - 1,
        onPrev: () => setIndex(i - 1),
        onNext: () => setIndex(i + 1),
        tab,
        onTab: (t) => { setTab(t); setIndex(0) },
        onRemoved: () => feed.setData((l) => (l || []).filter((p) => p.id !== post.id)),
        onChanged: (patch) => feed.setData((l) => (l || []).map((p) => (p.id === post.id ? { ...p, ...patch } : p))),
      }}
    />
  )
}
