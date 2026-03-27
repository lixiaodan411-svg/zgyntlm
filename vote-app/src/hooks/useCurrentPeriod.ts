import { useState, useEffect } from 'react'
import { fetchCurrentPeriod } from '../api/periods'
import type { ApiPeriod, ApiCategory } from '../api/periods'

type PeriodWithCategories = ApiPeriod & { categories: ApiCategory[] }

export function useCurrentPeriod() {
  const [period, setPeriod] = useState<PeriodWithCategories | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchCurrentPeriod()
      .then(data => {
        if (!cancelled) setPeriod(data)
      })
      .catch(err => {
        if (!cancelled) setError((err as Error).message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [])

  const refresh = () => {
    setLoading(true)
    fetchCurrentPeriod()
      .then(setPeriod)
      .catch(err => setError((err as Error).message))
      .finally(() => setLoading(false))
  }

  return { period, loading, error, refresh }
}
