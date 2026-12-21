import { CloudOff, RefreshCw } from 'lucide-react'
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
  const Icon = activeSync ? RefreshCw : CloudOff
  const label = activeSync ? 'Sincronizando' : available ? 'Online' : 'Offline'
  const description =
    syncState.pending > 0
      ? `${label} · ${syncState.pending} registros pendentes`
      : label
  return (
    <span
      className={`connection ${available ? 'is-online' : 'is-offline'}`}
      role="status"
      title={description}
    >
      {available && !activeSync ? (
        <svg
          className="connection-cloud-online"
          width="29"
          height="29"
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M 13 24 H 8.5 A 6.5 6.5 0 0 1 8 11 A 8 8 0 0 1 23.5 11.5 A 6.3 6.3 0 0 1 27.5 22" />
          <path d="m 16 21 3.8 3.8 6.2-6.4" />
        </svg>
      ) : (
        <Icon
          size={26}
          aria-hidden="true"
          className={activeSync ? 'animate-spin' : ''}
        />
      )}
      <span className="sr-only">{description}</span>
    </span>
  )
}
