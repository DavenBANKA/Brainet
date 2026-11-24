/** Explorer réel : découvertes (publications récentes et populaires) et recherche (publications, personnes, communautés). */
import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useApi } from '../../lib/useApi'
import { fetchFeed, globalSearch, searchUsers, toPost, type ApiPost, type FeedPost } from '../../lib/brainet'
import { Btn, ContentTile, Tabs, Title, Workspace } from '../../features/profile/ProfileParts'
import type { Tile } from '../../data/profile'
import { PersonRow } from '../profile/LiveProfile'
import '../../features/profile/profile.css'
import { AppLayout } from '../../layout/AppLayout'

const tabs = ['Publications', 'Personnes', 'Communautés'] as const
const tabSlug = ['publications', 'personnes', 'communautes']

function tileOf(p: FeedPost): Tile & { id: string } {
  const kind: Tile['kind'] = !p.media ? 'memo' : p.mediaKind === 'video' ? 'video' : p.raw.media_url?.trim().startsWith('[') ? 'carousel' : 'photo'
  return { id: p.id, kind, title: (p.text || 'Publication').slice(0, 60), detail: `${p.author.name} · @${p.author.handle}`, src: p.media?.src }
}

function Grid({ posts }: { posts: FeedPost[] }) {
  const navigate = useNavigate()
  const tiles = posts.map(tileOf)
  const rows: (typeof tiles)[] = []
  for (let i = 0; i < tiles.length; i += 3) rows.push(tiles.slice(i, i + 3))
  return (
    <div className="bn-pro-grid">
      {rows.map((r, i) => (
        <div key={i} className="bn-pro-grid__row">
          {r.map((t) => <ContentTile key={t.id} tile={t} onOpen={() => navigate(`/publication/${t.id}`)} />)}
        </div>
      ))}
    </div>
  )
}

function Message({ title, text, retry }: { title: string; text: string; retry?: () => void }) {
  return (
    <section className={'bn-pro-state ' + (retry ? 'is-erreur' : 'is-vide')} role={retry ? 'alert' : 'status'}>
      <p className="bn-pro-state__title">{title}</p>
      <p className="bn-pro-state__text">{text}</p>
      {retry ? <Btn width={132} onClick={retry}>Réessayer</Btn> : null}
    </section>
  )
}

function Discover() {
  const feed = useApi('feed:Pour vous', () => fetchFeed({ limit: 30 }), 30_000)
  if (feed.loading) return <Message title="Chargement des découvertes…" text="Les publications arrivent." />
  if (feed.error) return <Message title="Les découvertes n’ont pas pu être chargées" text="Vérifiez votre connexion." retry={feed.refresh} />
  const posts = (feed.data || []).filter((p) => p.media)
  if (!posts.length) return <Message title="Rien à découvrir pour le moment" text="Les nouvelles publications avec photo ou vidéo apparaîtront ici." />
  return <Grid posts={posts} />
}

function Results({ q, tab }: { q: string; tab: number }) {
  const navigate = useNavigate()
  const people = useApi(tab === 1 ? `search-people:${q}` : null, () => searchUsers(q))
  const all = useApi(tab !== 1 ? `search-all:${q}` : null, () => globalSearch(q))
  if (tab === 1) {
    if (people.loading) return <Message title="Recherche…" text={`Personnes correspondant à « ${q} »`} />
    if (people.error) return <Message title="La recherche a échoué" text="Réessayez dans un instant." retry={people.refresh} />
    if (!people.data?.length) return <Message title="Aucune personne trouvée" text={`Aucun compte ne correspond à « ${q} ».`} />
    return <div className="bn-pro-members">{people.data.map((p) => <PersonRow key={p.id} person={p} onOpen={() => navigate(`/u/${p.handle}`)} />)}</div>
  }
  if (all.loading) return <Message title="Recherche…" text={`Résultats pour « ${q} »`} />
  if (all.error) return <Message title="La recherche a échoué" text="Réessayez dans un instant." retry={all.refresh} />
  if (tab === 2) {
    const groups = all.data?.groups || []
    if (!groups.length) return <Message title="Aucune communauté trouvée" text={`Aucune communauté ne correspond à « ${q} ».`} />
    return (
      <div className="bn-pro-members">
        {groups.map((g) => (
          <button key={g.id} type="button" className="bn-pro-row" onClick={() => navigate(`/messages/communautes/${g.id}`)}>
            <span className="bn-pro-row__label">{g.name}</span>
            {g.description ? <span className="bn-pro-row__sub">{g.description}</span> : null}
          </button>
        ))}
      </div>
    )
  }
  const posts = ((all.data?.posts || []) as ApiPost[]).map(toPost)
  if (!posts.length) return <Message title="Aucune publication trouvée" text={`Aucune publication ne correspond à « ${q} ».`} />
  return <Grid posts={posts} />
}

export function LiveExplore() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const q = params.get('q')?.trim() || ''
  const tab = Math.max(0, tabSlug.indexOf(params.get('onglet') || 'publications'))
  const [value, setValue] = useState(q)
  useEffect(() => setValue(q), [q])
  const go = (term: string, t = tab) => {
    const v = term.trim()
    navigate(v ? `/explore/recherche?q=${encodeURIComponent(v)}&onglet=${tabSlug[t]}` : '/explore')
  }
  return (
    <AppLayout section="explore" variant="surface">
      <Workspace header={<Title>Explorer</Title>} aside={{ title: 'Découvertes', text: 'Recherchez des publications, des personnes et des communautés publiques.' }}>
        <form className="bn-pro-field" role="search" onSubmit={(e) => { e.preventDefault(); go(value) }} style={{ position: 'relative' }}>
          <span className="bn-pro-field__label">Rechercher</span>
          <input className="bn-pro-field__input" type="search" value={value} placeholder="Personnes, publications, communautés…" onChange={(e) => setValue(e.target.value)} aria-label="Rechercher sur Brainet" />
          <button type="submit" aria-label="Lancer la recherche" style={{ position: 'absolute', right: 12, bottom: 10, background: 'none', border: 0, color: 'inherit', cursor: 'pointer' }}><Search size={20} /></button>
        </form>
        {q ? (
          <>
            <Tabs items={[...tabs]} active={tab} onChange={(t) => go(q, t)} />
            <Results key={`${q}|${tab}`} q={q} tab={tab} />
          </>
        ) : (
          <Discover />
        )}
      </Workspace>
    </AppLayout>
  )
}
