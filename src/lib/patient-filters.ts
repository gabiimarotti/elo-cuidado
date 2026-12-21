import type { Patient } from './team'

export type Filters = {
  line: string
  status: string
  area: string
  priority: string
  search: string
}
export const emptyFilters: Filters = {
  line: '',
  status: '',
  area: '',
  priority: '',
  search: '',
}

export function filterPatients(patients: Patient[], filters: Filters) {
  return patients.filter(
    (patient) =>
      (!filters.line || patient.linha_cuidado === filters.line) &&
      (!filters.status || patient.status_busca_ativa === filters.status) &&
      (!filters.area || patient.microarea_id === filters.area) &&
      (!filters.priority || patient.prioridade === filters.priority) &&
      (!filters.search ||
        patient.codigo_paciente
          .toLowerCase()
          .includes(filters.search.trim().toLowerCase())),
  )
}
