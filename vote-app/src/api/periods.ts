import { api } from './client'

export interface ApiPeriod {
  id: number
  title: string
  submit_start: string
  submit_end: string
  vote_start: string
  vote_end: string
  status: 'draft' | 'submitting' | 'locked' | 'voting' | 'ended' | 'published'
  max_votes_per_category: number
  max_unvotes_per_category: number
  created_at: string
  categories?: ApiCategory[]
}

export interface ApiCategory {
  id: number
  period_id: number
  name: string
  label: string
  sort_order: number
}

export function fetchPeriods() {
  return api.get<ApiPeriod[]>('/periods')
}

export function fetchCurrentPeriod() {
  return api.get<(ApiPeriod & { categories: ApiCategory[] }) | null>('/periods/current')
}

export function createPeriod(data: {
  title: string
  submit_start: string
  submit_end: string
  vote_start: string
  vote_end: string
  max_votes_per_category?: number
  max_unvotes_per_category?: number
  categories: { name: string; label: string }[]
}) {
  return api.post<ApiPeriod>('/admin/periods', data)
}

export function updatePeriod(id: number, data: Partial<ApiPeriod>) {
  return api.put<ApiPeriod>(`/admin/periods/${id}`, data)
}

export function updatePeriodStatus(id: number, status: string) {
  return api.put<ApiPeriod>(`/admin/periods/${id}/status`, { status })
}

export function publishPeriod(id: number) {
  return api.put<ApiPeriod>(`/admin/periods/${id}/publish`)
}
