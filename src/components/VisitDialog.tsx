import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { CalendarClock, ClipboardCheck, MessageCircle, X } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useAuth } from '../lib/auth-context'
import { useSync } from '../lib/sync-context'
import {
  offlineDb,
  queueReminder,
  queueVisit,
  readCachedHistory,
  readLastReminder,
  type VisitPayload,
} from '../lib/offline-db'
import {
  careLabel,
  statusLabel,
  visitStatuses,
  type Patient,
} from '../lib/team'

export function Modal({
  title,
  children,
  close,
  busy = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  busy?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => {
      dialog?.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="modal-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) close()
      }}
    >
      <div className="modal-header">
        <h2 id="modal-title">{title}</h2>
        <button
          className="icon-button"
          type="button"
          onClick={close}
          disabled={busy}
          aria-label="Fechar"
        >
          <X size={22} />
        </button>
      </div>
      {children}
    </dialog>
  )
}

export function RegisterVisitDialog({
  patient,
  close,
  onSaved,
}: {
  patient: Patient
  close: () => void
  onSaved: (pending: boolean) => void
}) {
  const { profile } = useAuth()
  const { sync } = useSync()
  const [status, setStatus] = useState<string>('Contato realizado')
  const [observation, setObservation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const attempt = useRef<VisitPayload | null>(null)
  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    attempt.current ??= {
      eventId: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      status,
      observation,
      code: patient.codigo_paciente,
      originOffline: !navigator.onLine,
    }
    try {
      if (!profile) throw new Error('Perfil indisponível.')
      await queueVisit(profile, attempt.current)
      if (navigator.onLine) await sync()
      const stored = await offlineDb.sync_queue.get(attempt.current.eventId)
      onSaved(stored?.sincronizado === 0)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar. Tente novamente.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal title="Registrar visita/contato" close={close} busy={busy}>
      <p className="modal-context">
        <ClipboardCheck size={19} />
        {patient.codigo_paciente} · {careLabel(patient.linha_cuidado)}
      </p>
      <form className="modal-form" onSubmit={(e) => void submit(e)}>
        <label htmlFor="visit-result">Resultado</label>
        <select
          id="visit-result"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          disabled={busy || Boolean(error)}
        >
          {visitStatuses.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </select>
        <label htmlFor="visit-note">Observação curta</label>
        <textarea
          id="visit-note"
          value={observation}
          onChange={(e) => setObservation(e.target.value)}
          placeholder="Registre apenas uma observação fictícia, sem dados pessoais."
          maxLength={240}
          rows={4}
          disabled={busy || Boolean(error)}
        />
        <small className="field-hint">
          {observation.length}/240 caracteres
        </small>
        {error && (
          <p role="alert" className="form-error">
            {error} Você pode repetir o envio com segurança.
          </p>
        )}
        <div className="modal-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={close}
            disabled={busy}
          >
            Cancelar
          </button>
          <button className="primary-button" type="submit" disabled={busy}>
            {busy ? 'Salvando…' : 'Salvar registro'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function HistoryDialog({
  patient,
  close,
}: {
  patient: Patient
  close: () => void
}) {
  const { profile } = useAuth()
  const result = useLiveQuery(async () => {
    if (!profile) return { history: [], error: 'Perfil indisponível.' }
    try {
      const [history, reminder] = await Promise.all([
        readCachedHistory(profile, patient.codigo_paciente),
        readLastReminder(profile, patient.codigo_paciente),
      ])
      return { history, reminder, error: '' }
    } catch {
      return {
        history: [],
        error: 'Não foi possível consultar o histórico local.',
      }
    }
  }, [profile?.id, profile?.microarea_id, patient.codigo_paciente])
  const history = result?.history
  const error = result?.error
  const reminder = result?.reminder
  return (
    <Modal title="Histórico de visitas" close={close}>
      <p className="modal-context">
        <CalendarClock size={19} />
        {patient.codigo_paciente}
      </p>
      {reminder && (
        <section className="last-reminder" aria-label="Último lembrete enviado">
          <MessageCircle size={20} aria-hidden="true" />
          <div>
            <strong>Último lembrete enviado (simulado)</strong>
            <p>
              {reminder.lastSentAt
                ? new Intl.DateTimeFormat('pt-BR', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  }).format(new Date(reminder.lastSentAt))
                : reminder.known
                  ? 'Nenhum lembrete registrado.'
                  : 'Sincronize para consultar os lembretes anteriores.'}
            </p>
            {reminder.pending && (
              <span className="pending-badge">
                Lembrete aguardando sincronização
              </span>
            )}
          </div>
        </section>
      )}
      {error ? (
        <p role="alert" className="form-error">
          {error}
        </p>
      ) : !history ? (
        <p className="empty-state">Carregando histórico…</p>
      ) : history.length === 0 ? (
        <p className="empty-state">
          Nenhuma visita registrada para esta paciente.
        </p>
      ) : (
        <ol className="history-list">
          {history.map((visit) => (
            <li key={visit.event_id}>
              <span className="history-dot" />
              <div>
                <strong>{statusLabel(visit.novo_status)}</strong>
                <small>
                  {new Intl.DateTimeFormat('pt-BR', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  }).format(new Date(visit.created_at_device))}{' '}
                  · {visit.codigo_agente}
                  {visit.origem_offline ? ' · Offline' : ''}
                </small>
                {visit.observacao_curta && <p>{visit.observacao_curta}</p>}
                {visit.pending && (
                  <span className="pending-badge">
                    Aguardando sincronização
                  </span>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  )
}

const reminderTemplates: Record<string, string> = {
  'DNA-HPV':
    'A UBS Modelo Centro convida você para conversar sobre o rastreamento pelo teste DNA-HPV e receber orientações da equipe.',
  'Pre-Natal':
    'A UBS Modelo Centro lembra você da importância de acompanhar suas consultas de pré-natal e levar sua caderneta.',
  Puerperio:
    'A equipe da UBS Modelo Centro está organizando seu acompanhamento após o parto. Confirme com a unidade a próxima visita.',
}

export function ReminderDialog({
  patient,
  close,
  onSaved,
}: {
  patient: Patient
  close: () => void
  onSaved: (pending: boolean) => void
}) {
  const { profile } = useAuth()
  const { sync } = useSync()
  const [kind, setKind] = useState(patient.linha_cuidado)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const attempt = useRef<string | null>(null)
  const message = `Olá, ${patient.codigo_paciente}! ${reminderTemplates[kind]}\n\nData demonstrativa: 22/12/2026 · UBS Modelo Centro.\nSua jornada: ${new URL('/paciente', window.location.origin).href}`
  async function save(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    attempt.current ??= crypto.randomUUID()
    try {
      if (!profile) throw new Error('Perfil indisponível.')
      await queueReminder(
        profile,
        { id: attempt.current, code: patient.codigo_paciente, kind, message },
        new Date().toISOString(),
      )
      if (navigator.onLine) await sync()
      const stored = await offlineDb.sync_queue.get(attempt.current)
      onSaved(stored?.sincronizado === 0)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Falha ao salvar o lembrete.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal title="Simulador de lembrete" close={close} busy={busy}>
      <p className="modal-context">
        <MessageCircle size={19} />
        {patient.codigo_paciente} · Mensagem simulada
      </p>
      <form className="modal-form" onSubmit={(e) => void save(e)}>
        <label htmlFor="reminder-kind">Modelo de mensagem</label>
        <select
          id="reminder-kind"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
          disabled={busy || Boolean(error)}
        >
          {Object.keys(reminderTemplates).map((line) => (
            <option key={line} value={line}>
              {careLabel(line)}
            </option>
          ))}
        </select>
        <div className="message-preview">
          <div className="message-top">
            <MessageCircle size={18} /> Prévia do lembrete
          </div>
          <p>{message}</p>
        </div>
        <p className="field-hint">
          O lembrete será registrado como simulação na plataforma.
        </p>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={close}
            disabled={busy}
          >
            Cancelar
          </button>
          <button className="primary-button" type="submit" disabled={busy}>
            {busy ? 'Salvando…' : 'Registrar lembrete'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
