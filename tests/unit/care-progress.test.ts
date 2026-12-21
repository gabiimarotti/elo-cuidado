import { describe, expect, it } from 'vitest'
import { getCareProgress, getNextCareAction } from '../../src/lib/care-progress'

const base = { linha_cuidado: '', etapa_atual: '', indicador_janela: '' }

describe('progresso das linhas de cuidado', () => {
  it('representa quatro consultas registradas de sete no pré-natal', () => {
    const progress = getCareProgress({
      ...base,
      linha_cuidado: 'Pre-Natal',
      etapa_atual: '4 de 7 consultas registradas',
    })
    expect(progress).toMatchObject({
      completed: 4,
      total: 7,
      summary: '4 de 7 consultas registradas',
    })
    expect(progress?.steps.map((step) => step.state)).toEqual([
      'complete',
      'complete',
      'complete',
      'complete',
      'current',
      'pending',
      'pending',
    ])
  })
  it('não infere consultas a partir da semana de gestação', () => {
    expect(
      getCareProgress({
        ...base,
        linha_cuidado: 'Pre-Natal',
        etapa_atual: 'Acompanhamento em andamento',
        indicador_janela: '11ª semana',
      }),
    ).toBeNull()
  })
  it('distingue agendamento, exame e retorno no rastreamento', () => {
    expect(
      getCareProgress({
        ...base,
        linha_cuidado: 'DNA-HPV',
        etapa_atual: 'Exame a agendar',
      })?.completed,
    ).toBe(0)
    expect(
      getCareProgress({
        ...base,
        linha_cuidado: 'DNA-HPV',
        indicador_janela: 'Exame agendado',
        etapa_atual: 'Comparecimento pendente',
      })?.completed,
    ).toBe(1)
    expect(
      getCareProgress({
        ...base,
        linha_cuidado: 'DNA-HPV',
        etapa_atual: 'Exame realizado, retorno a agendar',
      })?.completed,
    ).toBe(2)
    expect(
      getCareProgress({
        ...base,
        linha_cuidado: 'DNA-HPV',
        etapa_atual: 'Exame realizado',
        indicador_janela: 'Rastreamento e retorno concluídos',
      })?.completed,
    ).toBe(3)
  })
  it('mantém pendente a visita puerperal quando a janela informa que ainda não ocorreu', () => {
    const progress = getCareProgress({
      ...base,
      linha_cuidado: 'Puerperio',
      etapa_atual: 'Visita puerperal pendente',
      indicador_janela: 'Dia 5 de 7 sem visita registrada',
    })
    expect(progress?.summary).toBe('Visita puerperal pendente')
    expect(progress?.steps).toEqual([
      { label: 'Visita', state: 'current' },
      { label: 'Retorno', state: 'pending' },
    ])
  })
  it('marca a visita puerperal registrada sem inferir retorno concluído', () => {
    const progress = getCareProgress({
      ...base,
      linha_cuidado: 'Puerperio',
      etapa_atual: 'Visita puerperal concluída',
      indicador_janela: 'Visita registrada no dia 4',
    })
    expect(progress?.steps).toEqual([
      { label: 'Visita', state: 'complete' },
      { label: 'Retorno', state: 'unknown' },
    ])
    expect(progress?.summary).toBe('Visita registrada')
  })
  it('mostra a etapa de retorno pendente quando explicitamente indicada', () => {
    const progress = getCareProgress({
      ...base,
      linha_cuidado: 'Puerperio',
      etapa_atual: 'Visita inicial registrada',
      indicador_janela: 'Retorno tardio pendente até 42 dias',
    })
    expect(progress?.steps[1].state).toBe('current')
  })
  it('não presume que o retorno do exame esteja pendente quando não foi informado', () => {
    const progress = getCareProgress({
      ...base,
      linha_cuidado: 'DNA-HPV',
      etapa_atual: 'Exame realizado',
    })
    expect(progress?.steps[2].state).toBe('unknown')
    expect(progress?.summary).toBe('Exame realizado')
  })
})

describe('próximo passo da paciente', () => {
  it.each([
    [
      'DNA-HPV',
      'Exame a agendar',
      'Janela de rastreamento aberta',
      'Agende seu exame com a equipe da UBS.',
    ],
    [
      'DNA-HPV',
      'Comparecimento pendente',
      'Exame agendado',
      'Compareça ao exame na data combinada com a UBS.',
    ],
    [
      'DNA-HPV',
      'Exame realizado, retorno a agendar',
      'Retorno de resultado pendente',
      'Combine o retorno do resultado com a UBS.',
    ],
    [
      'DNA-HPV',
      'Exame realizado',
      '',
      'Confirme com a UBS se há retorno do exame a realizar.',
    ],
    [
      'DNA-HPV',
      'Exame realizado',
      'Rastreamento e retorno concluídos',
      'Confirme os próximos cuidados com sua equipe de saúde.',
    ],
    [
      'Pre-Natal',
      '0 de 7 consultas registradas',
      '11ª semana sem 1ª consulta',
      'Agende sua primeira consulta de pré-natal com a UBS.',
    ],
    [
      'Pre-Natal',
      '4 de 7 consultas registradas',
      'Próxima consulta prevista em 5 dias',
      'Confirme sua 5ª consulta de pré-natal com a UBS.',
    ],
    [
      'Pre-Natal',
      '7 de 7 consultas registradas',
      '',
      'Confirme os próximos cuidados com sua equipe de saúde.',
    ],
    [
      'Puerperio',
      'Visita puerperal pendente',
      'Dia 5 de 7 sem visita registrada',
      'Combine a visita domiciliar com a equipe da UBS.',
    ],
    [
      'Puerperio',
      'Visita inicial registrada',
      'Retorno tardio pendente até 42 dias',
      'Combine seu retorno puerperal com a UBS.',
    ],
    [
      'Puerperio',
      'Visita puerperal concluída',
      'Visita registrada no dia 4',
      'Confirme com a UBS se há retorno previsto.',
    ],
    [
      'Pre-Natal',
      'Acompanhamento em andamento',
      '',
      'Confirme sua próxima etapa com a equipe da UBS.',
    ],
  ])('orienta %s — %s conforme os registros', (line, stage, window, next) => {
    expect(
      getNextCareAction({
        linha_cuidado: line,
        etapa_atual: stage,
        indicador_janela: window,
      }),
    ).toBe(next)
  })
})
