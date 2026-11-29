import { BookmarkCheck, Ellipsis } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { BookmarkX, ExternalLink } from 'lucide-react'
import { toast, useList } from '../../lib/store'
import { Menu } from '../../ui/Menu'
import { coverTiles, favoriteTabs, favoritesAside, favStates, savedTiles, savedTiles2, videoTabs, videoTiles, type FavBlock, type FavoritesView, type FavState } from '../../data/favorites'
import { feedPosts } from '../../data/feed'
import { tileImage, type Tile } from '../../data/profile'
import { CombineSymbol } from '../../features/combine/CombineSymbol'
import '../../features/favorites/favorites.css'
import { PostCard } from '../../features/feed/FeedParts'
import { Btn, ContentTile, Field, Tabs, Title, Workspace } from '../../features/profile/ProfileParts'
import '../../features/profile/profile.css'
import { AppLayout } from '../../layout/AppLayout'

/** « Favori enregistré » : bookmark-check 16 · libellé 11 · menu 16. */
function Saved({ title }: { title: string }) {
  const [menu, setMenu] = useState(false)
  const navigate = useNavigate()
  const removed = useList<string>('favoris-retires')
  return (
    <div className="bn-fav-saved" style={{ position: 'relative' }}>
      <BookmarkCheck size={16} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
      <span>Enregistré · exemple</span>
      <button type="button" aria-label="Options du favori" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
        <Ellipsis size={16} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
      </button>
      {menu ? (
        <Menu
          compact
          label="Options du favori"
          className="bn-fav-menu"
          onClose={() => setMenu(false)}
          entries={[
            { label: 'Ouvrir', icon: ExternalLink, onSelect: () => navigate('/favorites/detail') },
            { label: 'Retirer des favoris', icon: BookmarkX, danger: true, onSelect: () => (setMenu(false), removed.add(title), toast('Retiré des favoris')) },
          ]}
        />
      ) : null}
    </div>
  )
}

/** Filtre des onglets Favoris (Tout, Publications, Reels, Combinés, Mémos) et vidéo. */
const favKinds: (string[] | null)[] = [null, ['photo', 'carousel'], ['video'], ['combine'], ['memo']]
const videoKinds: (string[] | null)[] = [null, ['video'], ['video']]

function SavedRow({ tiles, st, filter }: { tiles: Tile[]; st?: FavState; filter?: (t: Tile) => boolean }) {
  const navigate = useNavigate()
  const removed = useList<string>('favoris-retires').items
  const list = (st?.memos ? tiles.filter((t) => t.kind === 'memo') : tiles).filter((t) => !removed.includes(t.title) && (!filter || filter(t)))
  if (!list.length) return null
  return (
    <div className="bn-pro-grid__row">
      {list.map((t) => (
        <ContentTile
          key={t.title}
          tile={t}
          label={st?.label}
          onOpen={() => navigate('/favorites/detail')}
          footer={
            <>
              <Saved title={t.title} />
              {st?.combines ? <p className="bn-fav-parts">Combiné · 5 parties</p> : null}
            </>
          }
        />
      ))}
    </div>
  )
}

/** Bloc d’état des Favoris (C / D / E / G). */
function Block({ b }: { b: FavBlock }) {
  return (
    <section className={'bn-fav-state' + (b.error ? ' is-error' : '')} role={b.error ? 'alert' : 'status'}>
      <p className="bn-fav-state__title">{b.t}</p>
      <p className="bn-fav-state__text">{b.d}</p>
      {b.bar ? <span className="bn-fav-state__bar" aria-hidden="true" /> : null}
      {b.memo ? (
        <>
          <p className="bn-fav-memo__title">Prendre le temps de regarder</p>
          <div className="bn-fav-memo__text">
            <p>Prendre le temps de regarder, c’est déjà changer ce que l’on voit.</p>
            <p>{'\u200b'}</p>
            <p>Sur le rivage, les gestes se répondent. Je veux garder cette attention dans mes images, sans transformer chaque rencontre en sujet.</p>
          </div>
          <div className="bn-fav-memo__meta">
            <p>Camille Laurent · @camille.l</p>
            <p>J’aime · Commenter · Partager · Favori actif</p>
          </div>
        </>
      ) : null}
      {b.a ? <button type="button" className="bn-fav-state__action" onClick={() => window.location.assign(b.a === 'Réessayer' ? window.location.pathname : '/explore')}>{b.a}</button> : null}
    </section>
  )
}

function Body({ view, st }: { view: FavoritesView; st?: FavState }) {
  const navigate = useNavigate()
  const [tab, setTabState] = useState(st?.tab ?? 0)
  /** Le filtre ne s’applique qu’après un choix d’onglet (les variantes Figma gardent toutes les tuiles). */
  const [picked, setPicked] = useState(false)
  const setTab = (i: number) => (setTabState(i), setPicked(true))
  const [q, setQ] = useState('')
  if (view === 'detail')
    return (
      <>
        <div className="bn-fav-post">
          <PostCard post={feedPosts[1]} />
        </div>
        <div className="bn-fav-actions">
          <Link to="/favorites" className="bn-pro-btn bn-fav-link" style={{ width: 171 }}>Retour aux favoris</Link>
          <Btn primary width={179} onClick={() => (toast('Retiré des favoris'), navigate('/favorites'))}>Retirer des favoris</Btn>
        </div>
      </>
    )
  const video = view === 'video'
  const kinds = picked ? (video ? videoKinds : favKinds)[tab] : null
  const needle = q.trim().toLocaleLowerCase('fr')
  const filter = (t: Tile) => (!kinds || kinds.includes(t.kind)) && (!needle || t.title.toLocaleLowerCase('fr').includes(needle) || t.detail.toLocaleLowerCase('fr').includes(needle))
  const coverKind = (k: string) => (k.startsWith('Reel') ? 2 : k.startsWith('Combiné') ? 3 : k.startsWith('Vidéo') ? 1 : 0)
  return (
    <>
      <Field label={video ? 'Rechercher une vidéo' : 'Rechercher dans vos favoris'} value={video ? 'Titre ou auteur' : 'Titre, auteur ou mot-clé'} placeholder onChange={setQ} />
      <Tabs items={video ? videoTabs : favoriteTabs} active={tab} onChange={setTab} />
      <p className="bn-pro-note">{video ? 'Vidéos enregistrées · les plus récentes' : 'Du plus récent au plus ancien · 24 favoris, exemple fictif'}</p>
      <div className="bn-pro-grid">
        {video ? (
          videoTiles.map((r, i) => <SavedRow key={i} tiles={r} st={st} filter={filter} />)
        ) : st ? (
          <>
            <SavedRow tiles={savedTiles} st={st} filter={filter} />
            <SavedRow tiles={savedTiles2} st={st} filter={filter} />
          </>
        ) : (
          <>
            <SavedRow tiles={savedTiles} filter={filter} />
            <div className="bn-pro-grid__row">
              {coverTiles.filter((c) => (!picked || !tab || coverKind(c.kind) === tab) && (!needle || c.title.toLocaleLowerCase('fr').includes(needle))).map((c) => (
                <article key={c.title} className="bn-fav-cover" role="link" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => navigate(c.combine ? '/combine/lecture' : '/reels')}>
                  <img src={tileImage} alt="" />
                  <h3 className="bn-fav-cover__title">{c.combine ? <CombineSymbol size={20} /> : null}{c.title}</h3>
                  <p>{c.kind}</p>
                  <p>Camille Laurent · Favori actif</p>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  )
}

const titles: Record<FavoritesView, string> = { all: 'Favoris', video: 'Favoris vidéo', detail: 'Favori · Publication' }

/** Favoris (W-105 → W-107) ; `state` = états C / D / E et variantes G (`data/favorites`). */
export function Favorites({ view, state }: { view: FavoritesView; state?: string }) {
  const st = state ? favStates[view][state] : undefined
  return (
    <AppLayout section="favorites" variant="surface">
      <Workspace header={<Title>{titles[view]}</Title>} aside={{ title: 'À savoir', text: favoritesAside[view] }}>
        {st?.b ? <Block b={st.b} /> : null}
        {st?.only ? null : <Body view={view} st={st} />}
      </Workspace>
    </AppLayout>
  )
}
