/** État d'une discussion réelle (commentaires d'une publication) partagé par le panneau et la page détail. */
import { useState } from 'react'
import type { Comment } from '../data/feed'
import { addComment, deleteComment, fetchComments, toggleCommentLike } from './brainet'
import { toast } from './store'
import { useApi } from './useApi'

export function useDiscussion(postId: string, onCount?: (n: number) => void) {
  const api = useApi(`comments:${postId}`, () => fetchComments(postId), 10_000)
  const [reply, setReply] = useState('')
  const list = api.data || []
  const send = async (text: string) => {
    const c = await addComment(postId, text)
    api.setData((prev) => [...(prev || []), c])
    onCount?.(list.length + 1)
  }
  const remove = async (c: Comment) => {
    try {
      await deleteComment(postId, c.id)
      api.setData((prev) => (prev || []).filter((x) => x.id !== c.id))
      onCount?.(Math.max(0, list.length - 1))
      toast('Commentaire supprimé')
    } catch (e) { toast(e instanceof Error ? e.message : 'Suppression impossible') }
  }
  const like = async (c: Comment) => {
    const next = !c.liked
    api.setData((prev) => (prev || []).map((x) => x.id === c.id ? { ...x, liked: next, likes: Math.max(0, (x.likes || 0) + (next ? 1 : -1)) } : x))
    try {
      const r = await toggleCommentLike(postId, c.id)
      api.setData((prev) => (prev || []).map((x) => x.id === c.id ? { ...x, liked: r.liked, likes: r.likes } : x))
    } catch (e) {
      api.setData((prev) => (prev || []).map((x) => x.id === c.id ? { ...x, liked: c.liked, likes: c.likes } : x))
      toast(e instanceof Error ? e.message : 'Action impossible')
    }
  }
  return { ...api, list, send, remove, like, reply, setReply }
}
