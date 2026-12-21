import { useCallback, useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { fetchPatients, type Patient, type Profile } from './team'
import { readCachedPatients } from './offline-db'
import { refreshTeamCache } from './offline-sync'
import { useOnline } from './use-online'
import { useSync } from './sync-context'

export function usePatients(profile: Profile) {
  const online = useOnline()
  const { sync } = useSync()
  const userId = profile.id
  const acs = profile.role === 'acs'
  const scope = `${userId}:${profile.microarea_id}:${profile.role}`
  const cached = useLiveQuery(
    async () => ({
      scope,
      data: acs ? await readCachedPatients(profile) : null,
    }),
    [scope],
  )
  const [state, setState] = useState<{
    userId: string
    patients: Patient[]
    error: string | null
  } | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const latest = useRef(0)
  const load = useCallback(
    async (manual: boolean) => {
      const request = ++latest.current
      if (manual) setRefreshing(true)
      try {
        if (!navigator.onLine) {
          if (latest.current === request)
            setState({
              userId,
              patients: [],
              error: acs
                ? null
                : 'A visão de gestão requer conexão à internet.',
            })
          return
        }
        if (manual && acs) await sync()
        if (acs) {
          await refreshTeamCache(profile)
          if (latest.current === request)
            setState({ userId, patients: [], error: null })
        } else {
          const patients = await fetchPatients(userId)
          if (latest.current === request)
            setState({ userId, patients, error: null })
        }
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
    },
    [userId, acs, profile, sync],
  )
  useEffect(() => {
    void Promise.resolve().then(() => load(false))
    return () => {
      latest.current += 1
    }
  }, [load, online])
  const current = state?.userId === userId ? state : null
  const local = cached?.scope === scope ? cached.data : null
  return {
    patients: acs ? (local?.patients ?? []) : (current?.patients ?? []),
    error:
      current?.error ??
      (!online && acs && cached && !local
        ? 'Nenhuma fila salva neste dispositivo. Entre online para preparar sua microárea.'
        : null),
    loading: acs ? !local && !current : !current,
    refreshing,
    refresh: () => load(true),
    savedAt: local?.savedAt,
  }
}
