import { useLocation, useSearchParams } from 'react-router-dom'
import type { SearchTab } from '../../data/explore'
import { ExploreProfile } from './ExploreProfile'
import { ExploreResults } from './ExploreResults'

const tabs: SearchTab[] = ['publications', 'personnes', 'communautes']

/** /explore/recherche?q=…&onglet=… — l’onglet inconnu retombe sur « Publications ». */
export function ExploreSearchRoute() {
  const [params] = useSearchParams()
  const q = params.get('q')?.trim() || ''
  const raw = params.get('onglet') as SearchTab | null
  const tab = raw && tabs.includes(raw) ? raw : 'publications'
  // Démo : seule « océan » renvoie des résultats ; toute autre requête affiche l’état W-030.
  const empty = q.toLocaleLowerCase('fr') !== 'océan'
  return <ExploreResults key={`${q}|${tab}`} query={q} tab={tab} empty={empty} />
}

/** /u/:handle depuis la recherche (W-031). */
export function ExploreProfileRoute() {
  const location = useLocation()
  const from = (location.state as { query?: string } | null)?.query
  return <ExploreProfile query={from ?? 'océan'} />
}
