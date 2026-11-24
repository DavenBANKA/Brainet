/** Membre connecté : profil réel depuis l'API (GET /api/me), gardé en cache. */
import { useApi, invalidate } from './useApi'
import { cachedMe, fetchMe, meToPerson, type Me } from './brainet'
import { authToken } from './api'
import type { Person } from '../data/people'

export function useMe(): { me: Me | null; person: Person; refresh: () => void; loading: boolean } {
  const { data, refresh, loading } = useApi<Me>(authToken() ? 'me' : null, fetchMe, 60_000)
  const me = data || cachedMe()
  return { me, person: meToPerson(me), refresh, loading }
}

export function refreshMe() {
  invalidate('me')
}
