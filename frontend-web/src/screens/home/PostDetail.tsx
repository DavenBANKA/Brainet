import { ArrowLeft } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { detailFooter, detailPost, postComments } from '../../data/feed'
import { CommentComposer, CommentItem } from '../../features/comments/Comments'
import { FeedHeader, PostCard } from '../../features/feed/FeedParts'
import { useFeedState } from '../../features/feed/feedState'
import { AppLayout } from '../../layout/AppLayout'
import { toast, useList } from '../../lib/store'
import { currentUser } from '../../data/people'
import type { Comment } from '../../data/feed'
import { IconButton } from '../../ui/IconButton'
import { useApi } from '../../lib/useApi'
import { addComment, deleteComment, fetchComments, fetchPost, myId } from '../../lib/brainet'

/** W-017 — Détail d’une publication avec la discussion à droite. */
export function PostDetail() {
  const { id } = useParams()
  const preview = window.location.pathname.startsWith('/screen') || !id
  return preview ? <DemoPostDetail /> : <LivePostDetail id={id!} />
}

function LivePostDetail({ id }: { id: string }) {
  const navigate = useNavigate()
  const post = useApi(`post:${id}`, () => fetchPost(id))
  const comments = useApi(`comments:${id}`, () => fetchComments(id), 10_000)
  const list = comments.data || []
  const back = () => (window.history.length > 1 ? navigate(-1) : navigate('/home'))
  return (
    <AppLayout
      section="home"
      variant="detail"
      aside={
        <section className="bn-discussion" aria-labelledby="discussion-title">
          <h2 id="discussion-title" className="bn-discussion__title">Commentaires · {list.length}</h2>
          {comments.loading ? <p className="bn-discussion__loading" role="status">◌ Chargement des commentaires</p> : null}
          {comments.error ? (
            <p className="bn-detail-state__text" role="alert">
              Les commentaires n’ont pas pu être chargés.{' '}
              <button type="button" className="bn-detail-state__retry" onClick={comments.refresh}>Réessayer</button>
            </p>
          ) : null}
          {!comments.loading && !comments.error && !list.length ? <p className="bn-detail-state__text">Aucun commentaire pour le moment. Soyez la première personne à réagir.</p> : null}
          {list.map((c) => (
            <CommentItem
              key={c.id}
              comment={c}
              onDelete={c.author.id === myId() ? () => void deleteComment(id, c.id).then(() => comments.setData((l) => (l || []).filter((x) => x.id !== c.id))).catch((e) => toast(e?.message || 'Suppression impossible')) : undefined}
            />
          ))}
          <div className="bn-discussion__spacer" />
          <CommentComposer
            onSend={async (text) => {
              try {
                const c = await addComment(id, text)
                comments.setData((l) => [...(l || []), c])
                toast('Commentaire publié')
              } catch (e) {
                toast(e instanceof Error ? e.message : 'Le commentaire n’a pas été envoyé')
                throw e
              }
            }}
          />
        </section>
      }
    >
      <div className="bn-detail">
        <FeedHeader />
        <div className="bn-detail__back">
          <IconButton icon={ArrowLeft} label="Retour" onClick={back} />
          <h1 className="bn-detail__title">Publication</h1>
        </div>
        {post.loading ? (
          <section className="bn-detail-state" role="status">
            <h2 className="bn-detail-state__title">◌ Chargement de la publication</h2>
            <p className="bn-detail-state__text">La publication et la discussion sont en cours de chargement.</p>
          </section>
        ) : post.error || !post.data ? (
          <section className="bn-detail-state" role="alert">
            <h2 className="bn-detail-state__title">{(post.error as { status?: number } | undefined)?.status === 404 ? 'Cette publication n’est plus disponible' : '⚠ Impossible de charger la publication'}</h2>
            <p className="bn-detail-state__text">Elle a peut-être été supprimée, ou son accès a changé.</p>
            <button type="button" className="bn-detail-state__retry" onClick={() => navigate('/home')}>Retour au fil</button>
          </section>
        ) : (
          <PostCard post={post.data} variant="detail" />
        )}
      </div>
    </AppLayout>
  )
}

function DemoPostDetail() {
  const navigate = useNavigate()
  const st = useFeedState()
  const mine = useList<Comment>(`commentaires:${detailPost.id}`)
  return (
    <AppLayout
      section="home"
      variant="detail"
      aside={
        st ? (
          <section className="bn-discussion" aria-label="Discussion">
            <p className={st === 'chargement' ? 'bn-discussion__loading' : 'bn-detail-state__text'} role="status">
              {st === 'chargement' ? '◌ Chargement des commentaires' : 'La discussion sera chargée avec la publication.'}
            </p>
          </section>
        ) : (
          <section className="bn-discussion" aria-labelledby="discussion-title">
            <h2 id="discussion-title" className="bn-discussion__title">
              Commentaires · {detailPost.commentCount + mine.items.length}
            </h2>
            {postComments.map((c) => (
              <CommentItem key={c.id} comment={c} />
            ))}
            {mine.items.map((c) => (
              <CommentItem key={c.id} comment={c} onDelete={() => mine.remove((x) => x.id === c.id)} />
            ))}
            <div className="bn-discussion__spacer" />
            <CommentComposer
              onSend={(text) => {
                mine.add({ id: `moi-${Date.now()}`, author: currentUser, text, meta: 'À l’instant    J’aime 0    Répondre' })
                toast('Commentaire publié')
              }}
            />
          </section>
        )
      }
    >
      <div className="bn-detail">
        <FeedHeader />
        <div className="bn-detail__back">
          <IconButton icon={ArrowLeft} label="Retour au fil" onClick={() => navigate('/home')} />
          <h1 className="bn-detail__title">Publication</h1>
        </div>
        {st ? (
          <section className="bn-detail-state" role={st === 'erreur' ? 'alert' : 'status'}>
            <h2 className="bn-detail-state__title">{st === 'chargement' ? '◌ Chargement de la publication' : '⚠ Impossible de charger la publication'}</h2>
            <p className="bn-detail-state__text">
              {st === 'chargement' ? 'La publication et la discussion sont en cours de chargement.' : 'Vérifiez votre connexion puis réessayez.'}
            </p>
            {st === 'erreur' ? (
              <button type="button" className="bn-detail-state__retry" onClick={() => window.location.reload()}>
                Réessayer
              </button>
            ) : null}
          </section>
        ) : (
          <>
            <PostCard post={detailPost} variant="detail" />
            <p className="bn-detail__footer">{detailFooter}</p>
          </>
        )}
      </div>
    </AppLayout>
  )
}
