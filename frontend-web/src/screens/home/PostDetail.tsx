import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { detailFooter, detailPost, postComments } from '../../data/feed'
import { CommentComposer, CommentItem } from '../../features/comments/Comments'
import { FeedHeader, PostCard } from '../../features/feed/FeedParts'
import { AppLayout } from '../../layout/AppLayout'
import { IconButton } from '../../ui/IconButton'

/** W-017 — Détail d’une publication avec la discussion à droite. */
export function PostDetail() {
  const navigate = useNavigate()
  return (
    <AppLayout
      section="home"
      variant="detail"
      aside={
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
      }
    >
      <div className="bn-detail">
        <FeedHeader />
        <div className="bn-detail__back">
          <IconButton icon={ArrowLeft} label="Retour au fil" onClick={() => navigate('/home')} />
          <h1 className="bn-detail__title">Publication</h1>
        </div>
        <PostCard post={detailPost} variant="detail" />
        <p className="bn-detail__footer">{detailFooter}</p>
      </div>
    </AppLayout>
  )
}
