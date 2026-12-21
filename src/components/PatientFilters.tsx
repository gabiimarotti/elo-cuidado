import { useState } from 'react'
import { ChevronDown, ChevronUp, Filter, Search, X } from 'lucide-react'
import { allStatuses, careLabel, careLines, statusLabel } from '../lib/team'

import { emptyFilters, type Filters } from '../lib/patient-filters'

export default function PatientFilters({
  filters,
  onChange,
  areas,
  manager,
  compactOnMobile = false,
}: {
  filters: Filters
  onChange: (filters: Filters) => void
  areas: string[]
  manager: boolean
  compactOnMobile?: boolean
}) {
  const [expanded, setExpanded] = useState(!compactOnMobile)
  const update = (key: keyof Filters, value: string) =>
    onChange({ ...filters, [key]: value })
  return (
    <section className={`filters ${compactOnMobile ? 'compact-filters' : ''}`}>
      <div className="filter-title">
        <span className="filter-label">
          <Filter size={17} /> Filtros
        </span>
        {compactOnMobile && (
          <button
            type="button"
            className="filter-toggle"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            <Filter size={17} /> Filtros{' '}
            {expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
          </button>
        )}
        <button
          type="button"
          className="text-button"
          onClick={() => onChange(emptyFilters)}
        >
          <X size={14} /> Limpar
        </button>
      </div>
      <div className={`filter-grid ${expanded ? '' : 'collapsed'}`}>
        <label className="search-field">
          <span>Buscar paciente</span>
          <div className="search-input">
            <Search size={18} />
            <input
              type="search"
              value={filters.search}
              onChange={(e) => update('search', e.target.value)}
              placeholder="Código da paciente"
            />
          </div>
        </label>
        <label>
          Linha de cuidado
          <select
            value={filters.line}
            onChange={(e) => update('line', e.target.value)}
          >
            <option value="">Todas as linhas</option>
            {careLines.map((line) => (
              <option value={line} key={line}>
                {careLabel(line)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Prioridade
          <select
            value={filters.priority}
            onChange={(e) => update('priority', e.target.value)}
          >
            <option value="">Todas</option>
            <option value="Alta">Alta</option>
            <option value="Media">Atenção</option>
            <option value="Em dia">Em dia</option>
          </select>
        </label>
        <label>
          Status
          <select
            value={filters.status}
            onChange={(e) => update('status', e.target.value)}
          >
            <option value="">Todos os status</option>
            {allStatuses.map((status) => (
              <option value={status} key={status}>
                {statusLabel(status)}
              </option>
            ))}
          </select>
        </label>
        {manager && (
          <label>
            Microárea
            <select
              value={filters.area}
              onChange={(e) => update('area', e.target.value)}
            >
              <option value="">Todas as microáreas</option>
              {areas.map((area) => (
                <option key={area} value={area}>
                  {area.replace('MICRO-', 'Microárea ')}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </section>
  )
}
