import { useEffect, useState, useSyncExternalStore } from 'react'
import { HeartPulse, Wifi, WifiOff } from 'lucide-react'
import { checkSupabaseConnection, supabase } from './lib/supabase'

function subscribeToConnection(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

function App() {
  const online = useSyncExternalStore(
    subscribeToConnection,
    () => navigator.onLine,
  )
  const ConnectionIcon = online ? Wifi : WifiOff
  const [backendStatus, setBackendStatus] = useState('verificando conexão')

  useEffect(() => {
    if (!online || !supabase) return

    const controller = new AbortController()
    const signal = AbortSignal.any([
      controller.signal,
      AbortSignal.timeout(8000),
    ])
    checkSupabaseConnection(signal)
      .then((connected) => {
        if (!controller.signal.aborted) {
          setBackendStatus(connected ? 'conectado' : 'conexão indisponível')
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setBackendStatus('conexão indisponível')
      })
    return () => controller.abort()
  }, [online])

  const supabaseStatus = !supabase
    ? 'configuração pendente'
    : online
      ? backendStatus
      : 'offline'

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl items-center px-6 py-12">
      <section className="w-full rounded-3xl border border-teal-100 bg-white p-8 shadow-sm">
        <HeartPulse aria-hidden="true" className="mb-6 size-12 text-teal-700" />
        <h1 className="text-3xl font-semibold tracking-tight text-teal-950">
          Elo Cuidado
        </h1>
        <p className="mt-2 text-lg text-slate-600">
          Ambiente de desenvolvimento
        </p>
        <div className="mt-8 space-y-3 border-t border-teal-100 pt-5 text-sm text-slate-600">
          <p role="status" className="flex items-center gap-2">
            <ConnectionIcon
              aria-hidden="true"
              className="size-5 text-teal-700"
            />
            {online ? 'Online' : 'Offline'}
          </p>
          <p>Supabase: {supabaseStatus}</p>
        </div>
        <p className="mt-6 text-sm text-slate-500">
          Protótipo demonstrativo com dados 100% fictícios.
        </p>
      </section>
    </main>
  )
}

export default App
