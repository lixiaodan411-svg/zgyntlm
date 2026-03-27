import { api } from './client'

export interface ApiImage {
  id: number
  work_id: number
  label: string
  original_key: string
  medium_key: string | null
  thumb_key: string | null
  sort_order: number
  prompt_text: string | null
  classification: string | null
  confidence: number | null
  file_size: number | null
  original_name: string | null
}

export interface ApiWork {
  id: number
  period_id: number
  category_id: number
  serial_no: number
  submitter_id: string
  submitter_name: string
  sku: string
  highlights: string
  cover_image_id: number | null
  vote_count: number
  is_hidden: number
  created_at: string
  images: ApiImage[]
  category_name: string
  category_label: string
}

export function fetchWorks(periodId: number, category?: string) {
  const params = new URLSearchParams({ period_id: String(periodId) })
  if (category) params.set('category', category)
  return api.get<ApiWork[]>(`/works?${params}`)
}

export function fetchWork(id: number) {
  return api.get<ApiWork>(`/works/${id}`)
}

export function fetchMyWorks(periodId: number) {
  return api.get<ApiWork[]>(`/my-works?period_id=${periodId}`)
}

export function submitWork(formData: FormData) {
  return api.post<ApiWork>('/works', formData)
}

export function updateWork(id: number, data: { sku?: string; highlights?: string; cover_image_id?: number }) {
  return api.put<ApiWork>(`/works/${id}`, data)
}

export function uploadImages(formData: FormData) {
  return api.post<{ id: number; original_key: string }[]>('/upload', formData)
}

export function getImageUrl(key: string) {
  return `/api/vote/images/${encodeURIComponent(key)}`
}

export function hideWork(id: number, hidden: boolean) {
  return api.put(`/admin/works/${id}/hide`, { hidden })
}
