import { useState } from 'react'
import {
  AlertCircle,
  ArrowUpRight,
  Baby,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  HeartPulse,
  Microscope,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { usePatients } from '../lib/use-patients'
import { areaLabel, careLabel, careLines } from '../lib/team'
import PatientFilters from '../components/PatientFilters'
import { emptyFilters, filterPatients } from '../lib/patient-filters'
import { PriorityBadge, StatusBadge } from '../components/PatientBadge'
import RefreshBar from '../components/RefreshBar'
import CareProgress from '../components/CareProgress'
import PatientAccess from '../components/PatientAccess'

const lineIcons = [Microscope, HeartPulse, Baby]
const priorities = [
  { value: 'Alta', label: 'Alta', icon: AlertCircle, color: 'red' },
  { value: 'Media', label: 'Atenção', icon: CalendarCheck, color: 'orange' },
  { value: 'Em dia', label: 'Em dia', icon: CheckCircle2, color: 'green' },
]

export default function Dashboard() {
  const { profile } = useAuth()
  const { patients, error, loading, refreshing, refresh, savedAt } =
    usePatients(profile!)
  const [filters, setFilters] = useState(emptyFilters)
  const visible = filterPatients(patients, filters)
  const overview = filterPatients(patients, {
    ...filters,
    line: '',
    priority: '',
  })
  const areas = [
    ...new Set(patients.map((patient) => patient.microarea_id)),
  ].sort()
  return (
    <>
      <div className="page-heading simplified-heading">
        <div>
          <h1>Painel UBS</h1>
          <p>
            {profile?.role === 'gestora'
              ? 'Todas as microáreas'
              : areaLabel(profile?.microarea_id ?? '')}{' '}
            · {profile?.ubs_nome}
          </p>
        </div>
        {profile?.role === 'acs' && (
          <Link className="primary-button compact" to="/acs">
            <ClipboardList size={19} /> Busca ativa <ArrowUpRight size={17} />
          </Link>
        )}
      </div>
      <RefreshBar
        refresh={refresh}
        refreshing={refreshing}
        loading={loading}
        dataError={error}
        savedAt={savedAt}
      />
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <section aria-label="Resumo de prioridades" className="priority-summary">
        <div className="summary-heading">
          <h2>Prioridades de busca ativa</h2>
          <span>{loading ? '—' : overview.length} acompanhadas</span>
        </div>
        <div className="priority-grid">
          {priorities.map(({ value, label, icon: Icon, color }) => (
            <button
              type="button"
              key={value}
              className={`priority-card priority-${color} ${filters.priority === value ? 'selected' : ''}`}
              aria-pressed={filters.priority === value}
              onClick={() =>
                setFilters({
                  ...filters,
                  priority: filters.priority === value ? '' : value,
                })
              }
            >
              <span>
                <Icon size={17} />
                {label}
              </span>
              <strong>
                {loading
                  ? '—'
                  : overview.filter((patient) => patient.prioridade === value)
                      .length}
              </strong>
            </button>
          ))}
        </div>
      </section>
      <section className="line-overview">
        <div className="section-heading">
          <div>
            <h2>Linhas de cuidado</h2>
            <p>Pacientes em dia por linha de cuidado</p>
          </div>
          {filters.line && (
            <button
              type="button"
              className="text-button"
              onClick={() => setFilters({ ...filters, line: '' })}
            >
              Ver todas
            </button>
          )}
        </div>
        <div className="line-progress-list">
          {careLines.map((line, index) => {
            const Icon = lineIcons[index]
            const rows = overview.filter(
              (patient) => patient.linha_cuidado === line,
            )
            const inDay = rows.filter(
              (patient) => patient.prioridade === 'Em dia',
            ).length
            const percent = rows.length
              ? Math.round((inDay / rows.length) * 100)
              : 0
            return (
              <div
                key={line}
                className={`line-progress-row ${filters.line === line ? 'selected' : ''}`}
              >
                <button
                  type="button"
                  className="line-progress-label"
                  aria-pressed={filters.line === line}
                  onClick={() =>
                    setFilters({
                      ...filters,
                      line: filters.line === line ? '' : line,
                    })
                  }
                >
                  <span>
                    <span className={`line-progress-icon care-${index}`}>
                      <Icon size={17} />
                    </span>
                    {careLabel(line)}
                  </span>
                  <strong>
                    {loading || !rows.length ? '—' : `${percent}%`}
                  </strong>
                </button>
                <div
                  className="line-progress-track"
                  role="progressbar"
                  aria-label={`${careLabel(line)} em dia`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                  aria-valuetext={`${inDay} de ${rows.length} pacientes em dia`}
                >
                  <span
                    style={{ width: `${percent}%` }}
                    className={percent < 50 ? 'attention-progress' : ''}
                  />
                </div>
                <span className="line-progress-detail">
                  {inDay} de {rows.length} em dia
                </span>
              </div>
            )
          })}
        </div>
      </section>
      <PatientFilters
        filters={filters}
        onChange={setFilters}
        areas={areas}
        manager={profile?.role === 'gestora'}
      />
      <section className="dashboard-records">
        <div className="section-heading">
          <div>
            <h2>Registros de acompanhamento</h2>
            <p>{loading ? 'Carregando…' : `${visible.length} registros`}</p>
          </div>
          <span className="table-tag">
            <span className="tiny-dot green-dot" />
            Dados fictícios
          </span>
        </div>
        {loading ? (
          <div className="empty-state">Carregando a base da UBS…</div>
        ) : visible.length === 0 ? (
          <div className="empty-state">
            Nenhum registro para os filtros selecionados.
          </div>
        ) : (
          <div className="dashboard-patient-grid">
            {visible.map((patient) => (
              <article className="dashboard-patient-card" key={patient.id}>
                <div className="dashboard-patient-head">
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
                <CareProgress patient={patient} compact />
                <p className="dashboard-patient-window">
                  {patient.indicador_janela}
                </p>
                <PatientAccess code={patient.codigo_paciente} />
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
