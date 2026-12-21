import { Wifi, WifiOff, RefreshCw } from 'lucide-react'
import { useOnline } from '../lib/use-online'

export default function ConnectionStatus({
  syncing = false,
}: {
  syncing?: boolean
}) {
  const online = useOnline()
  const Icon = syncing ? RefreshCw : online ? Wifi : WifiOff
  return (
    <span
      className={`connection ${online ? 'is-online' : 'is-offline'}`}
      role="status"
    >
      <Icon
        size={15}
        aria-hidden="true"
        className={syncing ? 'animate-spin' : ''}
      />
      {syncing ? 'Sincronizando' : online ? 'Online' : 'Offline'}
    </span>
  )
}
