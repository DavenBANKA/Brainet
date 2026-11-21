import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { detailFooter, detailPost, postComments } from '../../data/feed'
import { CommentComposer, CommentItem } from '../../features/comments/Comments'
import { FeedHeader, PostCard } from '../../features/feed/FeedParts'
import { useFeedState } from '../../features/feed/feedState'
import { AppLayout } from '../../layout/AppLayout'
import { IconButton } from '../../ui/IconButton'

/** W-017 — Détail d’une publication avec la discussion à droite. */
export function PostDetail() {
  const navigate = useNavigate()
  const st = useFeedState()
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
            Commentaires · {detailPost.commentCount}
          </h2>
          {postComments.map((c) => (
            <CommentItem key={c.id} comment={c} />
          ))}
          <div className="bn-discussion__spacer" />
          <CommentComposer />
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
