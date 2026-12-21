import { Wifi, WifiOff, RefreshCw } from 'lucide-react'
import { useOnline } from '../lib/use-online'
import { useSync } from '../lib/sync-context'

export default function ConnectionStatus({
  syncing = false,
}: {
  syncing?: boolean
}) {
  const online = useOnline()
  const syncState = useSync()
  const activeSync = syncing || syncState.syncing
  const available = online && !syncState.error
  const Icon = activeSync ? RefreshCw : available ? Wifi : WifiOff
  return (
    <span
      className={`connection ${available ? 'is-online' : 'is-offline'}`}
      role="status"
    >
      <Icon
        size={15}
        aria-hidden="true"
        className={activeSync ? 'animate-spin' : ''}
      />
      {activeSync ? 'Sincronizando' : available ? 'Online' : 'Offline'}
      {syncState.pending > 0 && <span>· {syncState.pending}</span>}
    </span>
  )
}
