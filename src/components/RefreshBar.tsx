import { RefreshCw } from 'lucide-react'
import { useOnline } from '../lib/use-online'

export default function RefreshBar({
  refreshing,
  refresh,
}: {
  refreshing: boolean
  refresh: () => Promise<void>
}) {
  const online = useOnline()
  return (
    <div className="refresh-bar">
      <div>
        <span className={`tiny-dot ${online ? 'green-dot' : 'amber-dot'}`} />
        <span>{online ? 'Registros da base online' : 'Modo offline'}</span>
      </div>
      <button
        className="secondary-button"
        disabled={!online || refreshing}
        onClick={() => void refresh()}
      >
        <RefreshCw size={17} className={refreshing ? 'animate-spin' : ''} />
        {refreshing ? 'Sincronizando…' : 'Sincronizar agora'}
      </button>
    </div>
  )
}
