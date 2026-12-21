import {
  applyVisitStatus,
  getPendingCount,
  offlineDb,
  saveTeamSnapshot,
  type QueuedAction,
} from './offline-db'
import {
  fetchPatients,
  fetchTeamHistory,
  fetchTeamReminders,
  registerReminder,
  registerVisit,
  type Profile,
} from './team'
import { supabase } from './supabase'

export async function refreshTeamCache(profile: Profile) {
  const requestedAt = performance.timeOrigin + performance.now()
  const [patients, history, reminders] = await Promise.all([
    fetchPatients(profile.id),
    fetchTeamHistory(profile.id),
    fetchTeamReminders(profile.id).catch(() => null),
  ])
  await saveTeamSnapshot(profile, patients, history, reminders, requestedAt)
}

type SyncResult = { pending: number; error: string | null; sent: number }
const activeSyncs = new Map<string, Promise<SyncResult>>()

export async function flushOutbox(profile: Profile): Promise<SyncResult> {
  const existing = activeSyncs.get(profile.id)
  if (existing) return existing
  const task = navigator.locks
    ? navigator.locks.request(`elo-cuidado:sync:${profile.id}`, () =>
        drain(profile),
      )
    : drain(profile)
  activeSyncs.set(profile.id, task)
  try {
    return await task
  } finally {
    if (activeSyncs.get(profile.id) === task) activeSyncs.delete(profile.id)
  }
}

async function drain(profile: Profile): Promise<SyncResult> {
  let sent = 0
  let error: string | null = null
  if (profile.role !== 'acs' || !navigator.onLine)
    return { sent, error, pending: await getPendingCount(profile.id) }
  const pending = await offlineDb.sync_queue
    .where('[userId+sincronizado]')
    .equals([profile.id, 0])
    .toArray()
  pending.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
  for (const action of pending) {
    if (!navigator.onLine) break
    const { data } = await supabase!.auth.getSession()
    if (data.session?.user.id !== profile.id) {
      error = 'Entre novamente para sincronizar os registros desta conta.'
      break
    }
    if (action.microareaId !== profile.microarea_id) {
      error =
        'Há registros pendentes de outra microárea. Entre em contato com a UBS.'
      continue
    }
    try {
      const result =
        action.kind === 'visit'
          ? await registerVisit(action.payload, profile.id)
          : await registerReminder(
              action.payload.id,
              action.payload.code,
              action.payload.kind,
              action.payload.message,
              profile.id,
            )
      if (!result || typeof result !== 'object' || Array.isArray(result))
        throw new Error('A confirmação de sincronização não foi recebida.')
      const id = action.kind === 'visit' ? result.event_id : result.id
      if (id !== action.eventId)
        throw new Error('A confirmação não corresponde ao registro enviado.')
      const syncedAt =
        action.kind === 'visit' ? result.synced_at : result.created_at
      if (typeof syncedAt !== 'string')
        throw new Error('Data de confirmação inválida.')
      await acknowledge(
        action,
        syncedAt,
        typeof result.status_busca_ativa === 'string'
          ? result.status_busca_ativa
          : undefined,
      )
      sent += 1
    } catch (err) {
      error =
        err instanceof Error
          ? err.message
          : 'Sincronização indisponível. Os registros estão salvos no dispositivo.'
      await offlineDb.sync_queue
        .where('eventId')
        .equals(action.eventId)
        .modify((item) => {
          if (item.sincronizado === 0) item.tentativas += 1
        })
    }
  }
  return { sent, error, pending: await getPendingCount(profile.id) }
}

async function acknowledge(
  action: QueuedAction,
  syncedAt: string,
  consolidatedStatus?: string,
) {
  await offlineDb.transaction(
    'rw',
    [
      offlineDb.sync_queue,
      offlineDb.historico_cache,
      offlineDb.lembretes_cache,
      offlineDb.busca_ativa_cache,
    ],
    async () => {
      const current = await offlineDb.sync_queue.get(action.eventId)
      if (!current || current.sincronizado === 1) return
      if (action.kind === 'visit') {
        const p = action.payload
        await offlineDb.historico_cache.put({
          userId: action.userId,
          event_id: p.eventId,
          codigo_paciente: p.code,
          microarea_id: action.microareaId,
          codigo_agente: action.codigoAgente,
          novo_status: p.status,
          observacao_curta: p.observation,
          origem_offline: p.originOffline,
          created_at_device: p.createdAt,
          synced_at: syncedAt,
        })
        const patient = await offlineDb.busca_ativa_cache.get([
          action.userId,
          p.code,
        ])
        if (patient?.microarea_id === action.microareaId) {
          const updated = applyVisitStatus(
            patient,
            consolidatedStatus ?? p.status,
            p.createdAt,
          )
          await offlineDb.busca_ativa_cache.put({
            ...updated,
            userId: action.userId,
          })
        }
      } else {
        await offlineDb.lembretes_cache.put({
          userId: action.userId,
          id: action.eventId,
          codigo_paciente: action.payload.code,
          microarea_id: action.microareaId,
          created_at: syncedAt,
        })
      }
      await offlineDb.sync_queue.update(action.eventId, {
        sincronizado: 1,
        syncedAt,
        acknowledgedAt: performance.timeOrigin + performance.now(),
        tentativas: current.tentativas + 1,
      })
    },
  )
}
