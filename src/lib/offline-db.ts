import Dexie, { type Table } from 'dexie'
import type { Patient, Profile, ReminderStamp, Visit } from './team'

export type VisitPayload = {
  eventId: string
  code: string
  status: string
  observation: string
  createdAt: string
  originOffline: boolean
}
export type ReminderPayload = {
  id: string
  code: string
  kind: string
  message: string
}
export type QueuedAction = {
  eventId: string
  userId: string
  microareaId: string
  codigoAgente: string
  createdAt: string
  sincronizado: 0 | 1
  tentativas: number
  syncedAt?: string
  acknowledgedAt?: number
} & (
  | { kind: 'visit'; payload: VisitPayload }
  | { kind: 'reminder'; payload: ReminderPayload }
)

type CachedPatient = Patient & { userId: string }
type CachedVisit = Visit & { userId: string }
type CachedReminder = ReminderStamp & { userId: string }
type Snapshot = {
  userId: string
  fetchedAt: string
  requestedAt: number
  remindersFetched?: boolean
}
export type EncryptedJourney = {
  code: string
  salt: ArrayBuffer
  iv: ArrayBuffer
  ciphertext: ArrayBuffer
  savedAt: string
}

class EloDatabase extends Dexie {
  profiles!: Table<Profile, string>
  busca_ativa_cache!: Table<CachedPatient, [string, string]>
  historico_cache!: Table<CachedVisit, [string, string]>
  lembretes_cache!: Table<CachedReminder, [string, string]>
  snapshots!: Table<Snapshot, string>
  sync_queue!: Table<QueuedAction, string>
  patient_journeys!: Table<EncryptedJourney, string>

  constructor() {
    super('elo-cuidado-v1')
    this.version(1).stores({
      profiles: '&id',
      busca_ativa_cache: '[userId+codigo_paciente],userId',
      historico_cache: '[userId+event_id],userId,[userId+codigo_paciente]',
      snapshots: '&userId',
      sync_queue: '&eventId,userId,[userId+sincronizado]',
      patient_journeys: '&code',
    })
    // Preserve the existing cache and outbox when upgrading installed PWAs.
    this.version(2).stores({
      lembretes_cache: '[userId+id],userId,[userId+codigo_paciente]',
    })
  }
}

export const offlineDb = new EloDatabase()

const activeProfileKey = 'elo-cuidado:active-profile'
export function readActiveProfileId() {
  return localStorage.getItem(activeProfileKey)
}
export function setActiveProfileId(id: string | null) {
  if (id) localStorage.setItem(activeProfileKey, id)
  else localStorage.removeItem(activeProfileKey)
}

export async function cacheProfile(profile: Profile) {
  if (profile.role !== 'acs') return
  await offlineDb.transaction(
    'rw',
    [
      offlineDb.profiles,
      offlineDb.busca_ativa_cache,
      offlineDb.historico_cache,
      offlineDb.lembretes_cache,
      offlineDb.snapshots,
    ],
    async () => {
      const previous = await offlineDb.profiles.get(profile.id)
      if (
        previous &&
        (previous.microarea_id !== profile.microarea_id ||
          previous.role !== profile.role)
      ) {
        await offlineDb.busca_ativa_cache
          .where('userId')
          .equals(profile.id)
          .delete()
        await offlineDb.historico_cache
          .where('userId')
          .equals(profile.id)
          .delete()
        await offlineDb.lembretes_cache
          .where('userId')
          .equals(profile.id)
          .delete()
        await offlineDb.snapshots.delete(profile.id)
      }
      await offlineDb.profiles.put(profile)
    },
  )
}

export async function getCachedProfile(userId: string) {
  return offlineDb.profiles.get(userId)
}

export async function clearStaleProfile(userId: string) {
  await offlineDb.transaction(
    'rw',
    [
      offlineDb.profiles,
      offlineDb.busca_ativa_cache,
      offlineDb.historico_cache,
      offlineDb.lembretes_cache,
      offlineDb.snapshots,
    ],
    async () => {
      await offlineDb.profiles.delete(userId)
      await offlineDb.busca_ativa_cache.where('userId').equals(userId).delete()
      await offlineDb.historico_cache.where('userId').equals(userId).delete()
      await offlineDb.lembretes_cache.where('userId').equals(userId).delete()
      await offlineDb.snapshots.delete(userId)
    },
  )
}

export async function saveTeamSnapshot(
  profile: Profile,
  patients: Patient[],
  visits: Visit[],
  reminders: ReminderStamp[] | null,
  requestedAt: number,
) {
  await offlineDb.transaction(
    'rw',
    [
      offlineDb.profiles,
      offlineDb.snapshots,
      offlineDb.busca_ativa_cache,
      offlineDb.historico_cache,
      offlineDb.lembretes_cache,
      offlineDb.sync_queue,
    ],
    async () => {
      const savedProfile = await offlineDb.profiles.get(profile.id)
      if (savedProfile?.microarea_id !== profile.microarea_id) return
      const previous = await offlineDb.snapshots.get(profile.id)
      if (previous && previous.requestedAt > requestedAt) return
      await offlineDb.busca_ativa_cache
        .where('userId')
        .equals(profile.id)
        .delete()
      const permitted = patients.filter(
        (patient) => patient.microarea_id === profile.microarea_id,
      )
      await offlineDb.busca_ativa_cache.bulkPut(
        permitted.map((patient) => ({ ...patient, userId: profile.id })),
      )
      // History is append-only; keep acknowledged local events until the server supplies them.
      await offlineDb.historico_cache.bulkPut(
        visits
          .filter((visit) => visit.microarea_id === profile.microarea_id)
          .map((visit) => ({ ...visit, userId: profile.id })),
      )
      if (reminders) {
        await offlineDb.lembretes_cache.bulkPut(
          reminders
            .filter(
              (reminder) => reminder.microarea_id === profile.microarea_id,
            )
            .map((reminder) => ({ ...reminder, userId: profile.id })),
        )
      }
      const remoteReminderIds = new Set(
        reminders?.map((reminder) => reminder.id) ?? [],
      )
      const acknowledged = await offlineDb.sync_queue
        .where('[userId+sincronizado]')
        .equals([profile.id, 1])
        .toArray()
      // Only remove acknowledgements from requests completed before this snapshot started.
      const remoteEventIds = new Set(visits.map((visit) => visit.event_id))
      await offlineDb.sync_queue.bulkDelete(
        acknowledged
          .filter(
            (action) =>
              action.acknowledgedAt !== undefined &&
              action.acknowledgedAt <= requestedAt &&
              (action.kind === 'reminder'
                ? remoteReminderIds.has(action.eventId)
                : remoteEventIds.has(action.eventId)),
          )
          .map((action) => action.eventId),
      )
      await offlineDb.snapshots.put({
        userId: profile.id,
        fetchedAt: new Date().toISOString(),
        requestedAt,
        remindersFetched:
          reminders !== null || previous?.remindersFetched === true,
      })
    },
  )
}

export async function queueVisit(profile: Profile, payload: VisitPayload) {
  await addAction(profile, {
    eventId: payload.eventId,
    createdAt: payload.createdAt,
    kind: 'visit',
    payload,
  })
}
export async function queueReminder(
  profile: Profile,
  payload: ReminderPayload,
  createdAt: string,
) {
  await addAction(profile, {
    eventId: payload.id,
    createdAt,
    kind: 'reminder',
    payload,
  })
}

async function addAction(
  profile: Profile,
  action: Pick<QueuedAction, 'eventId' | 'createdAt'> &
    (
      | { kind: 'visit'; payload: VisitPayload }
      | { kind: 'reminder'; payload: ReminderPayload }
    ),
) {
  if (profile.role !== 'acs')
    throw new Error('Somente ACS pode registrar ações.')
  await offlineDb.transaction(
    'rw',
    [offlineDb.profiles, offlineDb.busca_ativa_cache, offlineDb.sync_queue],
    async () => {
      const cachedProfile = await offlineDb.profiles.get(profile.id)
      const patient = await offlineDb.busca_ativa_cache.get([
        profile.id,
        action.payload.code,
      ])
      if (
        cachedProfile?.microarea_id !== profile.microarea_id ||
        patient?.microarea_id !== profile.microarea_id
      ) {
        throw new Error(
          'Registro não disponível na sua microárea. Sincronize a fila antes de registrar.',
        )
      }
      const previous = await offlineDb.sync_queue.get(action.eventId)
      if (previous) {
        if (
          previous.userId !== profile.id ||
          previous.kind !== action.kind ||
          JSON.stringify(previous.payload) !== JSON.stringify(action.payload)
        )
          throw new Error('Identificador de ação inválido.')
        return
      }
      await offlineDb.sync_queue.add({
        ...action,
        userId: profile.id,
        microareaId: profile.microarea_id,
        codigoAgente: profile.codigo_agente,
        sincronizado: 0,
        tentativas: 0,
      })
    },
  )
}

const statusRank: Record<string, number> = {
  Pendente: 1,
  'Tentativa sem sucesso': 2,
  'Contato realizado': 3,
  'Atendimento concluido': 4,
}
export function applyVisitStatus(
  patient: Patient,
  status: string,
  createdAt: string,
): Patient {
  const oldRank = statusRank[patient.status_busca_ativa] ?? 0
  const newRank = statusRank[status] ?? 0
  if (
    newRank < oldRank ||
    (newRank === oldRank &&
      patient.status_event_at &&
      Date.parse(createdAt) <= Date.parse(patient.status_event_at))
  )
    return patient
  return { ...patient, status_busca_ativa: status, status_event_at: createdAt }
}

export async function readCachedPatients(profile: Profile) {
  const [snapshot, rows, actions] = await Promise.all([
    offlineDb.snapshots.get(profile.id),
    offlineDb.busca_ativa_cache.where('userId').equals(profile.id).toArray(),
    offlineDb.sync_queue.where('userId').equals(profile.id).toArray(),
  ])
  if (!snapshot) return null
  const relevant = actions.filter(
    (action) =>
      action.kind === 'visit' && action.microareaId === profile.microarea_id,
  )
  const patients = rows
    .filter((row) => row.microarea_id === profile.microarea_id)
    .sort((a, b) => a.codigo_paciente.localeCompare(b.codigo_paciente))
    .map(({ userId: _, ...patient }) => {
      void _
      return relevant.reduce(
        (current, action) =>
          action.kind === 'visit' &&
          action.payload.code === patient.codigo_paciente
            ? applyVisitStatus(
                current,
                action.payload.status,
                action.payload.createdAt,
              )
            : current,
        patient as Patient,
      )
    })
  return { patients, savedAt: snapshot.fetchedAt }
}

export type LocalVisit = Visit & { pending?: boolean }
export async function readCachedHistory(
  profile: Profile,
  code: string,
): Promise<LocalVisit[]> {
  const [rows, actions] = await Promise.all([
    offlineDb.historico_cache
      .where('[userId+codigo_paciente]')
      .equals([profile.id, code])
      .toArray(),
    offlineDb.sync_queue.where('userId').equals(profile.id).toArray(),
  ])
  const byId = new Map<string, LocalVisit>(
    rows
      .filter((row) => row.microarea_id === profile.microarea_id)
      .map(({ userId: _, ...row }) => {
        void _
        return [row.event_id, row]
      }),
  )
  for (const action of actions) {
    if (
      action.kind !== 'visit' ||
      action.payload.code !== code ||
      action.microareaId !== profile.microarea_id ||
      byId.has(action.eventId)
    )
      continue
    const p = action.payload
    byId.set(action.eventId, {
      event_id: p.eventId,
      codigo_paciente: p.code,
      microarea_id: action.microareaId,
      codigo_agente: action.codigoAgente,
      novo_status: p.status,
      observacao_curta: p.observation,
      origem_offline: p.originOffline,
      created_at_device: p.createdAt,
      synced_at: action.syncedAt ?? p.createdAt,
      pending: action.sincronizado === 0,
    })
  }
  return [...byId.values()].sort(
    (a, b) => Date.parse(b.created_at_device) - Date.parse(a.created_at_device),
  )
}

export async function readLastReminder(profile: Profile, code: string) {
  const [snapshot, reminders, actions] = await Promise.all([
    offlineDb.snapshots.get(profile.id),
    offlineDb.lembretes_cache
      .where('[userId+codigo_paciente]')
      .equals([profile.id, code])
      .toArray(),
    offlineDb.sync_queue.where('userId').equals(profile.id).toArray(),
  ])
  const matchingActions = actions.filter(
    (action) =>
      action.kind === 'reminder' &&
      action.microareaId === profile.microarea_id &&
      action.payload.code === code,
  )
  const confirmed = [
    ...reminders
      .filter((reminder) => reminder.microarea_id === profile.microarea_id)
      .map((reminder) => reminder.created_at),
    ...matchingActions.flatMap((action) =>
      action.sincronizado === 1 && action.syncedAt ? [action.syncedAt] : [],
    ),
  ].sort((a, b) => Date.parse(b) - Date.parse(a))
  return {
    lastSentAt: confirmed[0] ?? null,
    known: snapshot?.remindersFetched === true,
    pending: matchingActions.some((action) => action.sincronizado === 0),
  }
}

export function getPendingCount(userId: string) {
  return offlineDb.sync_queue
    .where('[userId+sincronizado]')
    .equals([userId, 0])
    .count()
}
