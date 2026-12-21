import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useAuth } from '../lib/auth-context'
import { useOnline } from '../lib/use-online'
import { getPendingCount } from '../lib/offline-db'
import { flushOutbox, refreshTeamCache } from '../lib/offline-sync'
import { SyncContext } from '../lib/sync-context'

export default function SyncProvider({ children }: { children: ReactNode }) {
  const { profile, session } = useAuth()
  const online = useOnline()
  const userId = profile?.role === 'acs' ? profile.id : undefined
  const tracked = useLiveQuery(
    async () => ({ userId, count: userId ? await getPendingCount(userId) : 0 }),
    [userId],
  )
  const pending = tracked?.userId === userId ? (tracked?.count ?? 0) : 0
  const [state, setState] = useState<{
    userId?: string
    syncing: boolean
    error: string | null
  }>({ syncing: false, error: null })
  const sync = useCallback(async () => {
    if (
      !profile ||
      profile.role !== 'acs' ||
      !navigator.onLine ||
      session?.user.id !== profile.id
    )
      return
    setState({ userId: profile.id, syncing: true, error: null })
    try {
      const result = await flushOutbox(profile)
      let error = result.error
      if (result.sent > 0) {
        try {
          await refreshTeamCache(profile)
        } catch {
          error =
            error ?? 'Ações enviadas. Não foi possível atualizar a fila agora.'
        }
      }
      setState({ userId: profile.id, syncing: false, error })
    } catch {
      setState({
        userId: profile.id,
        syncing: false,
        error: 'Não foi possível sincronizar. Seus registros continuam salvos.',
      })
    }
  }, [profile, session?.user.id])
  useEffect(() => {
    if (!online || pending === 0 || session?.user.id !== userId) return
    void Promise.resolve().then(sync)
    const timer = window.setInterval(() => void sync(), 15000)
    return () => window.clearInterval(timer)
  }, [online, pending, session?.user.id, userId, sync])
  const active = state.userId === userId ? state : null
  return (
    <SyncContext.Provider
      value={{
        pending,
        syncing: active?.syncing ?? false,
        error: active?.error ?? null,
        sync,
      }}
    >
      {children}
    </SyncContext.Provider>
  )
}
