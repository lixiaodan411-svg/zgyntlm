import { useState, useEffect, useCallback } from 'react'
import { fetchMyVotes } from '../api/votes'
import type { MyVotesResponse } from '../api/votes'

export function useMyVotes(periodId: number | undefined) {
  const [data, setData] = useState<MyVotesResponse | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(() => {
    if (!periodId) return
    setLoading(true)
    fetchMyVotes(periodId)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [periodId])

  useEffect(() => { load() }, [load])

  return { data, loading, refresh: load }
}
