import type { FeedPost } from '../../lib/brainet'

/** Ouvre la fenêtre « Citer » (republication avec un texte, comme sur X). */
export function openQuote(post: FeedPost) {
  window.dispatchEvent(new CustomEvent<FeedPost>('brainet:quote', { detail: post }))
}
