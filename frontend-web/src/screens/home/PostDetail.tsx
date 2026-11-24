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
import { fetchPost } from '../../lib/brainet'
import { useDiscussion } from '../../lib/discussion'
import { LiveCommentList, LiveComposer } from '../../features/comments/LiveComments'
import { PageLoader } from '../../ui/PageLoader'

/** W-017 — Détail d’une publication avec la discussion à droite. */
export function PostDetail() {
  const { id } = useParams()
  const preview = window.location.pathname.startsWith('/screen') || !id
  return preview ? <DemoPostDetail /> : <LivePostDetail id={id!} />
}

function LivePostDetail({ id }: { id: string }) {
  const navigate = useNavigate()
  const post = useApi(`post:${id}`, () => fetchPost(id))
  const d = useDiscussion(id)
  const back = () => (window.history.length > 1 ? navigate(-1) : navigate('/home'))
  return (
    <AppLayout
      section="home"
      variant="detail"
      aside={
        <section className="bn-discussion is-live" aria-labelledby="discussion-title">
          <h2 id="discussion-title" className="bn-discussion__title">Commentaires{d.data ? ` · ${d.list.length}` : ''}</h2>
          <div className="bn-discussion__scroll"><LiveCommentList d={d} postId={id} canModerate={Boolean(post.data?.mine)} /></div>
          <LiveComposer d={d} />
        </section>
      }
    >
      <div className="bn-detail">
        <FeedHeader />
        <div className="bn-detail__back">
          <IconButton icon={ArrowLeft} label="Retour" onClick={back} />
          <h1 className="bn-detail__title">Publication</h1>
        </div>
        {post.loading && !post.data ? (
          <PageLoader label="Chargement de la publication" />
        ) : post.error || !post.data ? (
          <section className="bn-detail-state" role="alert">
            <h2 className="bn-detail-state__title">{(post.error as { status?: number } | undefined)?.status === 404 ? 'Cette publication n’est plus disponible' : 'Impossible de charger la publication'}</h2>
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
