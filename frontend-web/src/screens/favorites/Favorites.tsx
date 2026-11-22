import { BookmarkCheck, Ellipsis } from 'lucide-react'
import { Link } from 'react-router-dom'
import { coverTiles, favoriteTabs, favoritesAside, savedTiles, videoTabs, videoTiles, type FavoritesView } from '../../data/favorites'
import { feedPosts } from '../../data/feed'
import { tileImage, type Tile } from '../../data/profile'
import { CombineSymbol } from '../../features/combine/CombineSymbol'
import '../../features/favorites/favorites.css'
import { PostCard } from '../../features/feed/FeedParts'
import { Btn, ContentTile, Field, Tabs, Title, Workspace } from '../../features/profile/ProfileParts'
import '../../features/profile/profile.css'
import { AppLayout } from '../../layout/AppLayout'

/** « Favori enregistré » : bookmark-check 16 · libellé 11 · menu 16. */
function Saved() {
  return (
    <div className="bn-fav-saved">
      <BookmarkCheck size={16} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
      <span>Enregistré · exemple</span>
      <button type="button" aria-label="Options du favori">
        <Ellipsis size={16} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
      </button>
    </div>
  )
}

function SavedRow({ tiles }: { tiles: Tile[] }) {
  return (
    <div className="bn-pro-grid__row">
      {tiles.map((t) => <ContentTile key={t.title} tile={t} footer={<Saved />} />)}
    </div>
  )
}

function Body({ view }: { view: FavoritesView }) {
  if (view === 'detail')
    return (
      <>
        <div className="bn-fav-post">
          <PostCard post={feedPosts[1]} />
        </div>
        <div className="bn-fav-actions">
          <Link to="/favorites" className="bn-pro-btn bn-fav-link" style={{ width: 171 }}>Retour aux favoris</Link>
          <Btn primary width={179}>Retirer des favoris</Btn>
        </div>
      </>
    )
  const video = view === 'video'
  return (
    <>
      <Field label={video ? 'Rechercher une vidéo' : 'Rechercher dans vos favoris'} value={video ? 'Titre ou auteur' : 'Titre, auteur ou mot-clé'} />
      <Tabs items={video ? videoTabs : favoriteTabs} />
      <p className="bn-pro-note">{video ? 'Vidéos enregistrées · les plus récentes' : 'Du plus récent au plus ancien · 24 favoris, exemple fictif'}</p>
      <div className="bn-pro-grid">
        {video ? (
          videoTiles.map((r, i) => <SavedRow key={i} tiles={r} />)
        ) : (
          <>
            <SavedRow tiles={savedTiles} />
            <div className="bn-pro-grid__row">
              {coverTiles.map((c) => (
                <article key={c.title} className="bn-fav-cover">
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

/** Favoris (W-105 → W-107). */
export function Favorites({ view }: { view: FavoritesView }) {
  return (
    <AppLayout section="favorites" variant="surface">
      <Workspace header={<Title>{titles[view]}</Title>} aside={{ title: 'À savoir', text: favoritesAside[view] }}>
        <Body view={view} />
      </Workspace>
    </AppLayout>
  )
}
