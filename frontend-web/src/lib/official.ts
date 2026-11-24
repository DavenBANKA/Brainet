import { api } from './api'

export type Official = { id: string; title: string; body: string; media_url?: string | null; cta_label?: string | null; cta_url?: string | null; frequency: number }
export const fetchOfficial = () => api<Official[]>('/social/official?placement=feed').catch(() => [] as Official[])
