import { describe, expect, it } from 'vitest'
import { applyVisitStatus } from '../../src/lib/offline-db'
import type { Patient } from '../../src/lib/team'

const patient: Patient = {
  id: 'demo',
  codigo_paciente: 'PAC-001',
  faixa_etaria: '25-34',
  microarea_id: 'MICRO-01',
  linha_cuidado: 'DNA-HPV',
  indicador_janela: 'Exame a agendar',
  etapa_atual: 'Exame a agendar',
  prioridade: 'Alta',
  status_busca_ativa: 'Contato realizado',
  status_event_at: '2026-12-21T12:00:00Z',
  updated_at: '2026-12-21T12:00:00Z',
}

describe('precedência otimista da fila offline', () => {
  it('não regride status com evento mais recente de prioridade inferior', () => {
    expect(
      applyVisitStatus(
        patient,
        'Tentativa sem sucesso',
        '2026-12-21T13:00:00Z',
      ),
    ).toBe(patient)
  })
  it('avança quando o evento tem prioridade superior, mesmo criado anteriormente', () => {
    expect(
      applyVisitStatus(patient, 'Atendimento concluido', '2026-12-21T11:00:00Z')
        .status_busca_ativa,
    ).toBe('Atendimento concluido')
  })
  it('conserva a data mais recente quando o status é igual', () => {
    expect(
      applyVisitStatus(patient, 'Contato realizado', '2026-12-21T11:00:00Z'),
    ).toBe(patient)
    expect(
      applyVisitStatus(patient, 'Contato realizado', '2026-12-21T14:00:00Z')
        .status_event_at,
    ).toBe('2026-12-21T14:00:00Z')
  })
})
