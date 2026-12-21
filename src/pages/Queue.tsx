import { useState } from 'react'
import {
  CalendarClock,
  ClipboardCheck,
  MessageCircle,
  AlertCircle,
} from 'lucide-react'
import { useAuth } from '../lib/auth-context'
import { useOnline } from '../lib/use-online'
import { usePatients } from '../lib/use-patients'
import { areaLabel, careLabel, careLines, type Patient } from '../lib/team'
import PatientFilters from '../components/PatientFilters'
import { emptyFilters, filterPatients } from '../lib/patient-filters'
import { PriorityBadge, StatusBadge } from '../components/PatientBadge'
import RefreshBar from '../components/RefreshBar'
import CareProgress from '../components/CareProgress'
import PatientAccess from '../components/PatientAccess'
import {
  HistoryDialog,
  RegisterVisitDialog,
  ReminderDialog,
} from '../components/VisitDialog'

const rank: Record<string, number> = { Alta: 0, Media: 1, 'Em dia': 2 }

export default function Queue() {
  const { profile } = useAuth()
  const online = useOnline()
  const { patients, error, loading, refreshing, refresh, savedAt } =
    usePatients(profile!)
  const [filters, setFilters] = useState(emptyFilters)
  const [modal, setModal] = useState<{
    kind: 'visit' | 'history' | 'reminder'
    patient: Patient
  } | null>(null)
  const [notice, setNotice] = useState('')
  const visible = filterPatients(patients, filters).sort(
    (a, b) =>
      (rank[a.prioridade] ?? 9) - (rank[b.prioridade] ?? 9) ||
      a.codigo_paciente.localeCompare(b.codigo_paciente),
  )
  function saved(message: string) {
    setModal(null)
    setNotice(message)
  }
  return (
    <>
      <div className="page-heading simplified-heading">
        <div>
          <h1>Fila de busca ativa</h1>
          <p>
            {profile?.ubs_nome} · {areaLabel(profile?.microarea_id ?? '')}
          </p>
        </div>
      </div>
      <RefreshBar
        refresh={refresh}
        refreshing={refreshing}
        loading={loading}
        dataError={error}
        savedAt={savedAt}
      />
      {notice && (
        <div className="success-banner" role="status">
          <ClipboardCheck size={21} />
          {notice}
        </div>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {!online && (
        <p className="offline-banner">
          <AlertCircle size={19} /> Modo offline. Você pode registrar visitas e
          lembretes; eles serão sincronizados quando a conexão retornar.
        </p>
      )}
      <div
        className="care-chips"
        role="group"
        aria-label="Filtrar linha de cuidado"
      >
        {['', ...careLines].map((line) => (
          <button
            key={line || 'all'}
            type="button"
            aria-pressed={filters.line === line}
            className={filters.line === line ? 'active' : ''}
            onClick={() => setFilters({ ...filters, line })}
          >
            {line ? careLabel(line) : 'Todos'}
          </button>
        ))}
      </div>
      <PatientFilters
        filters={filters}
        onChange={setFilters}
        areas={[]}
        manager={false}
        compactOnMobile
      />
      <div className="section-heading queue-heading">
        <div>
          <h2>Prioridades</h2>
        </div>
        <p>{loading ? 'Carregando…' : `${visible.length} registros`}</p>
      </div>
      {loading ? (
        <div className="empty-state">Carregando a busca ativa…</div>
      ) : visible.length === 0 ? (
        <div className="empty-state">
          Nenhum registro para os filtros selecionados.
        </div>
      ) : (
        <div className="patient-grid">
          {visible.map((patient) => (
            <article
              className={`patient-card ${patient.prioridade === 'Alta' ? 'urgent' : ''}`}
              key={patient.id}
            >
              <div className="patient-card-heading">
                <div>
                  <h3>{patient.codigo_paciente}</h3>
                  <p>
                    {patient.faixa_etaria} anos ·{' '}
                    {areaLabel(patient.microarea_id)}
                  </p>
                </div>
                <PriorityBadge priority={patient.prioridade} />
              </div>
              <div className="patient-care">
                <span className="line-label">
                  {careLabel(patient.linha_cuidado)}
                </span>
                <StatusBadge status={patient.status_busca_ativa} />
              </div>
              <p className="patient-window">{patient.indicador_janela}</p>
              <CareProgress patient={patient} compact />
              <button
                className="primary-button"
                type="button"
                onClick={() => {
                  setNotice('')
                  setModal({ kind: 'visit', patient })
                }}
              >
                <ClipboardCheck size={19} />
                Registrar visita/contato
              </button>
              <div className="patient-secondary">
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => {
                    setNotice('')
                    setModal({ kind: 'reminder', patient })
                  }}
                >
                  <MessageCircle size={17} />
                  Enviar lembrete
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => setModal({ kind: 'history', patient })}
                >
                  <CalendarClock size={17} />
                  Ver histórico
                </button>
              </div>
              <PatientAccess code={patient.codigo_paciente} />
            </article>
          ))}
        </div>
      )}
      {modal?.kind === 'visit' && (
        <RegisterVisitDialog
          patient={modal.patient}
          close={() => setModal(null)}
          onSaved={(pending) =>
            saved(pending ? 'Visita salva no dispositivo' : 'Visita registrada')
          }
        />
      )}
      {modal?.kind === 'history' && (
        <HistoryDialog patient={modal.patient} close={() => setModal(null)} />
      )}
      {modal?.kind === 'reminder' && (
        <ReminderDialog
          patient={modal.patient}
          close={() => setModal(null)}
          onSaved={(pending) =>
            saved(
              pending ? 'Lembrete salvo no dispositivo' : 'Lembrete registrado',
            )
          }
        />
      )}
    </>
  )
}
