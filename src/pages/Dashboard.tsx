import { useState } from 'react'
import {
  AlertCircle,
  Baby,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  HeartPulse,
  Microscope,
  Users,
  ArrowUpRight,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { usePatients } from '../lib/use-patients'
import { areaLabel, careLabel, careLines } from '../lib/team'
import PatientFilters from '../components/PatientFilters'
import { emptyFilters, filterPatients } from '../lib/patient-filters'
import { PriorityBadge, StatusBadge } from '../components/PatientBadge'
import RefreshBar from '../components/RefreshBar'

const lineIcons = [Microscope, HeartPulse, Baby]

export default function Dashboard() {
  const { profile } = useAuth()
  const { patients, error, loading, refreshing, refresh } = usePatients(
    profile!.id,
  )
  const [filters, setFilters] = useState(emptyFilters)
  const visible = filterPatients(patients, filters)
  const areas = [...new Set(patients.map((p) => p.microarea_id))].sort()
  const pending = visible.filter(
    (p) => p.status_busca_ativa !== 'Atendimento concluido',
  )
  const metrics = [
    {
      label: 'Total acompanhadas',
      value: visible.length,
      icon: Users,
      color: 'teal',
    },
    {
      label: 'Prioridade alta',
      value: visible.filter((p) => p.prioridade === 'Alta').length,
      icon: AlertCircle,
      color: 'red',
    },
    {
      label: 'Atenção',
      value: visible.filter((p) => p.prioridade === 'Media').length,
      icon: CalendarCheck,
      color: 'orange',
    },
    {
      label: 'Em dia',
      value: visible.filter((p) => p.prioridade === 'Em dia').length,
      icon: CheckCircle2,
      color: 'green',
    },
  ]
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow muted">VISÃO DA EQUIPE</p>
          <h1>Dashboard de prioridades</h1>
          <p>
            Acompanhe a continuidade do cuidado em{' '}
            {profile?.role === 'gestora'
              ? 'toda a UBS'
              : areaLabel(profile?.microarea_id ?? '')}
            .
          </p>
        </div>
        {profile?.role === 'acs' && (
          <Link className="primary-button compact" to="/acs">
            <ClipboardList size={19} /> Ir para busca ativa{' '}
            <ArrowUpRight size={17} />
          </Link>
        )}
      </div>
      <RefreshBar refresh={refresh} refreshing={refreshing} />
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <section aria-label="Resumo de prioridades" className="metric-grid">
        {metrics.map(({ label, value, icon: Icon, color }) => (
          <div className="metric-card" key={label}>
            <span className={`metric-icon ${color}`}>
              <Icon size={22} />
            </span>
            <div>
              <span>{label}</span>
              <strong>{loading ? '—' : value}</strong>
            </div>
          </div>
        ))}
      </section>
      <section className="care-summary">
        <div className="section-heading">
          <div>
            <h2>Linhas de cuidado</h2>
            <p>Registros pendentes por linha de acompanhamento</p>
          </div>
        </div>
        <div className="care-grid">
          {careLines.map((line, i) => {
            const Icon = lineIcons[i]
            const rows = visible.filter((p) => p.linha_cuidado === line)
            const waiting = pending.filter(
              (p) => p.linha_cuidado === line,
            ).length
            return (
              <button
                type="button"
                onClick={() =>
                  setFilters({
                    ...filters,
                    line: filters.line === line ? '' : line,
                  })
                }
                className={`care-card ${filters.line === line ? 'selected' : ''}`}
                key={line}
              >
                <div className="care-card-top">
                  <span className={`care-icon care-${i}`}>
                    <Icon size={23} />
                  </span>
                  <ArrowUpRight size={18} />
                </div>
                <h3>{careLabel(line)}</h3>
                <strong>
                  {loading ? '—' : waiting} <small>pendentes</small>
                </strong>
                <div className="progress-track">
                  <span
                    style={{
                      width: `${rows.length ? (waiting / rows.length) * 100 : 0}%`,
                    }}
                  />
                </div>
                <p>{rows.length} registros acompanhados</p>
              </button>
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
      <section className="table-card">
        <div className="table-heading">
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
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Paciente</th>
                  <th>Linha de cuidado</th>
                  <th>Microárea</th>
                  <th>Prioridade</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.codigo_paciente}</strong>
                      <small>{p.faixa_etaria} anos</small>
                    </td>
                    <td>{careLabel(p.linha_cuidado)}</td>
                    <td>{areaLabel(p.microarea_id)}</td>
                    <td>
                      <PriorityBadge priority={p.prioridade} />
                    </td>
                    <td>
                      <StatusBadge status={p.status_busca_ativa} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
