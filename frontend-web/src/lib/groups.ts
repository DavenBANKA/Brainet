import { api } from './api'
import { myId } from './brainet'

export type ApiGroup = { id: string; name: string; description?: string | null; type?: string; member_count?: number; avatar_url?: string | null; archived_at?: string | null }

/** Groupes et communautés dont le membre connecté fait partie (actifs). */
export const fetchMyGroups = async () => {
  const rows = await api<{ status?: string; group?: ApiGroup }[]>(`/students/${encodeURIComponent(myId())}/groups`)
  return (rows || []).filter((r) => r.group?.id && (r.status || 'active') === 'active').map((r) => r.group as ApiGroup)
}
