import { BookmarkCheck, Ellipsis } from 'lucide-react'
import { Link } from 'react-router-dom'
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

function SavedRow({ tiles, st }: { tiles: Tile[]; st?: FavState }) {
  const list = st?.memos ? tiles.filter((t) => t.kind === 'memo') : tiles
  return (
    <div className="bn-pro-grid__row">
      {list.map((t) => (
        <ContentTile
          key={t.title}
          tile={t}
          label={st?.label}
          footer={
            <>
              <Saved />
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
      {b.a ? <button type="button" className="bn-fav-state__action">{b.a}</button> : null}
    </section>
  )
}

function Body({ view, st }: { view: FavoritesView; st?: FavState }) {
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
      <Tabs items={video ? videoTabs : favoriteTabs} active={st?.tab ?? 0} />
      <p className="bn-pro-note">{video ? 'Vidéos enregistrées · les plus récentes' : 'Du plus récent au plus ancien · 24 favoris, exemple fictif'}</p>
      <div className="bn-pro-grid">
        {video ? (
          videoTiles.map((r, i) => <SavedRow key={i} tiles={r} st={st} />)
        ) : st ? (
          <>
            <SavedRow tiles={savedTiles} st={st} />
            <SavedRow tiles={savedTiles2} st={st} />
          </>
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
