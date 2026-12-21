import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchPatients, type Patient } from './team'

export function usePatients(userId: string) {
  const [state, setState] = useState<{
    userId: string
    patients: Patient[]
    error: string | null
  } | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const latest = useRef(0)
  const refresh = useCallback(async () => {
    const request = ++latest.current
    setRefreshing(true)
    try {
      const patients = await fetchPatients()
      if (latest.current === request)
        setState({ userId, patients, error: null })
    } catch (error) {
      if (latest.current === request)
        setState((previous) => ({
          userId,
          patients: previous?.userId === userId ? previous.patients : [],
          error:
            error instanceof Error
              ? error.message
              : 'Falha ao carregar os registros.',
        }))
    } finally {
      if (latest.current === request) setRefreshing(false)
    }
  }, [userId])

  useEffect(() => {
    const request = ++latest.current
    fetchPatients()
      .then((patients) => {
        if (latest.current === request)
          setState({ userId, patients, error: null })
      })
      .catch((error: Error) => {
        if (latest.current === request)
          setState({ userId, patients: [], error: error.message })
      })
    return () => {
      latest.current += 1
    }
  }, [userId])

  const current = state?.userId === userId ? state : null
  return {
    patients: current?.patients ?? [],
    error: current?.error,
    loading: !current,
    refreshing,
    refresh,
  }
}
