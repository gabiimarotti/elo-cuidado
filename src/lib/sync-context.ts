import { createContext, useContext } from 'react'

export type SyncState = {
  pending: number
  syncing: boolean
  error: string | null
  sync: () => Promise<void>
}
export const SyncContext = createContext<SyncState>({
  pending: 0,
  syncing: false,
  error: null,
  sync: async () => {},
})
export function useSync() {
  return useContext(SyncContext)
}
