import type { FeedPost } from '../../lib/yann'

/** Ouvre la fenêtre « Citer » (republication avec un texte, comme sur X). */
export function openQuote(post: FeedPost) {
  window.dispatchEvent(new CustomEvent<FeedPost>('yann:quote', { detail: post }))
}
