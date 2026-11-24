/** Favoris réels : publications enregistrées (toutes / vidéos), retrait d’un favori. */
import { BookmarkCheck, BookmarkX } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useApi } from '../../lib/useApi'
import { api } from '../../lib/api'
import { myId, toggleFavorite, toPost, type ApiPost } from '../../lib/brainet'
import { toast } from '../../lib/store'
import { postTile } from '../../lib/tiles'
import { favoritesAside } from '../../data/favorites'
import '../../features/favorites/favorites.css'
import { Btn, ContentTile, Tabs, Title, Workspace } from '../../features/profile/ProfileParts'
import '../../features/profile/profile.css'
import { AppLayout } from '../../layout/AppLayout'

type Fav = { id: string; item_id: string; created_at: string; details: ApiPost | null }

const fetchFavorites = (filter: 'all' | 'videos') => api<Fav[]>(`/favorites/${encodeURIComponent(myId())}/student?filter=${filter}`)

export function LiveFavorites({ view }: { view: 'all' | 'video' }) {
  const navigate = useNavigate()
  const filter = view === 'video' ? 'videos' : 'all'
  const favs = useApi(`favorites:${filter}`, () => fetchFavorites(filter))
  const remove = async (postId: string) => {
    const before = favs.data
    favs.setData((l) => (l || []).filter((f) => f.item_id !== postId))
    try { await toggleFavorite(postId); toast('Retiré des favoris') }
    catch (e) { favs.setData(() => before || []); toast(e instanceof Error ? e.message : 'Action impossible') }
  }
  const items = (favs.data || []).filter((f) => f.details).map((f) => ({ fav: f, post: toPost(f.details as ApiPost) }))
  const rows: (typeof items)[] = []
  for (let i = 0; i < items.length; i += 3) rows.push(items.slice(i, i + 3))
  return (
    <AppLayout section="favorites" variant="surface">
      <Workspace header={<Title>Favoris</Title>} aside={{ title: 'À savoir', text: (favoritesAside as Record<string, string>)[view] ?? 'Seul vous voyez vos favoris.' }}>
        <Tabs items={['Tout', 'Vidéos']} active={view === 'video' ? 1 : 0} onChange={(i) => navigate(i ? '/favorites/videos' : '/favorites')} />
        {favs.loading ? (
          <section className="bn-pro-state is-vide" role="status"><p className="bn-pro-state__title">Chargement des favoris…</p></section>
        ) : favs.error ? (
          <section className="bn-pro-state is-erreur" role="alert">
            <p className="bn-pro-state__title">Vos favoris n’ont pas pu être chargés</p>
            <Btn width={132} onClick={favs.refresh}>Réessayer</Btn>
          </section>
        ) : !items.length ? (
          <section className="bn-pro-state is-vide" role="status">
            <p className="bn-pro-state__title">{view === 'video' ? 'Aucune vidéo enregistrée' : 'Aucun favori pour le moment'}</p>
            <p className="bn-pro-state__text">Touchez l’icône d’enregistrement sous une publication pour la retrouver ici.</p>
          </section>
        ) : (
          <div className="bn-pro-grid">
            {rows.map((r, i) => (
              <div key={i} className="bn-pro-grid__row">
                {r.map(({ fav, post }) => (
                  <ContentTile
                    key={fav.id}
                    tile={postTile(post)}
                    onOpen={() => navigate(`/publication/${post.id}`)}
                    footer={
                      <div className="bn-fav-saved">
                        <BookmarkCheck size={16} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
                        <span>Enregistré</span>
                        <button type="button" aria-label="Retirer des favoris" title="Retirer des favoris" onClick={(e) => { e.stopPropagation(); void remove(post.id) }}>
                          <BookmarkX size={16} strokeWidth={1.6} absoluteStrokeWidth aria-hidden="true" />
                        </button>
                      </div>
                    }
                  />
                ))}
              </div>
            ))}
          </div>
        )}
      </Workspace>
    </AppLayout>
  )
}
