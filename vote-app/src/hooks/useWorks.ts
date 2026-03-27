import { useState, useEffect, useCallback } from 'react'
import { fetchWorks } from '../api/works'
import type { ApiWork } from '../api/works'

export function useWorks(periodId: number | undefined, category?: string) {
  const [works, setWorks] = useState<ApiWork[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    if (!periodId) return
    setLoading(true)
    fetchWorks(periodId, category)
      .then(setWorks)
      .catch(err => setError((err as Error).message))
      .finally(() => setLoading(false))
  }, [periodId, category])

  useEffect(() => { load() }, [load])

  return { works, loading, error, refresh: load }
}
