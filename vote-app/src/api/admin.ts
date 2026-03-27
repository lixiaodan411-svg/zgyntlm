import { api } from './client'

// Admin API functions

export function exportExcel(periodId: number) {
  // Direct download via window.open
  window.open(`/api/vote/admin/export/excel?period_id=${periodId}`, '_blank')
}

export function createTiebreaker(periodId: number, categoryId: number, workIds: number[]) {
  return api.post('/admin/tiebreakers', { period_id: periodId, category_id: categoryId, work_ids: workIds })
}

export function fetchCurrentTiebreaker(periodId: number) {
  return api.get(`/tiebreakers/current?period_id=${periodId}`)
}

export function castTiebreakerVote(tiebreakerId: number, workId: number) {
  return api.post(`/tiebreakers/${tiebreakerId}/vote`, { work_id: workId })
}

export function fetchLiveResults(periodId: number) {
  return api.get(`/live/results?period_id=${periodId}`)
}

export function fetchRevealSequence(periodId: number) {
  return api.get(`/live/reveal?period_id=${periodId}`)
}

export function fetchNotifications() {
  return api.get('/notifications')
}

export function markNotificationRead(id: number) {
  return api.put(`/notifications/${id}/read`)
}
