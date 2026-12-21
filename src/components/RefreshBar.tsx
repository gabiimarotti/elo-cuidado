import { RefreshCw } from 'lucide-react'
import { useOnline } from '../lib/use-online'
import { useSync } from '../lib/sync-context'

export default function RefreshBar({
  refreshing,
  refresh,
  loading = false,
  dataError,
  savedAt,
}: {
  refreshing: boolean
  refresh: () => Promise<void>
  loading?: boolean
  dataError?: string | null
  savedAt?: string
}) {
  const online = useOnline()
  const { pending, syncing, error } = useSync()
  return (
    <div className="refresh-bar">
      <div className="refresh-status">
        <div className="refresh-status-line">
          <span
            className={`tiny-dot ${online && !dataError && !error ? 'green-dot' : 'amber-dot'}`}
          />
          <span>
            {syncing || refreshing
              ? 'Sincronizando'
              : !online
                ? 'Modo offline'
                : dataError || error
                  ? 'Conexão indisponível'
                  : 'Online'}
          </span>
          {online &&
            pending === 0 &&
            !syncing &&
            !refreshing &&
            !loading &&
            !error &&
            !dataError && <span className="sync-done">Sincronizado</span>}
        </div>
        {savedAt && (!online || dataError) && (
          <span className="cache-time">
            Última atualização:{' '}
            {new Intl.DateTimeFormat('pt-BR', {
              dateStyle: 'short',
              timeStyle: 'short',
            }).format(new Date(savedAt))}
          </span>
        )}
        {pending > 0 && (
          <span className="pending-badge" role="status">
            {pending}{' '}
            {pending === 1
              ? 'registro aguardando sincronização'
              : 'registros aguardando sincronização'}
          </span>
        )}
        {online && error && (
          <span className="sync-error" role="status">
            {error}
          </span>
        )}
      </div>
      <button
        className="secondary-button"
        disabled={!online || refreshing || syncing}
        onClick={() => void refresh()}
      >
        <RefreshCw size={17} className={refreshing ? 'animate-spin' : ''} />
        {refreshing ? 'Sincronizando…' : 'Sincronizar agora'}
      </button>
    </div>
  )
}
