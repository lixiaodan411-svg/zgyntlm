import { api } from './client'

export interface ApiVote {
  id: number
  work_id: number
  voter_id: string
  voter_name: string
  reason: string
  created_at: string
}

export interface MyVotesResponse {
  votes: Record<string, ApiVote[]>
  voterCounts: Record<string, number>
}

export function fetchMyVotes(periodId: number) {
  return api.get<MyVotesResponse>(`/my-votes?period_id=${periodId}`)
}

export function castVote(workId: number, reason: string) {
  return api.post<{ ok: boolean }>('/votes', { work_id: workId, reason })
}

export function removeVote(workId: number, reason: string) {
  return api.delete<{ ok: boolean }>(`/votes/${workId}`, { reason })
}
