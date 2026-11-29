import { createContext, useContext } from 'react'

/** État d’aperçu (`?etat=<slug>`) partagé par le fil et ses panneaux (W-013 → W-025). */
export const FeedStateContext = createContext<string | undefined>(undefined)

export function useFeedState() {
  return useContext(FeedStateContext)
}
