import type { Patient } from './team'

type CareProgressInput = Pick<
  Patient,
  'linha_cuidado' | 'etapa_atual' | 'indicador_janela'
>
type StepState = 'complete' | 'current' | 'pending' | 'unknown'

export type CareProgress = {
  kind: 'consultations' | 'milestones'
  completed: number
  total: number
  summary: string
  steps: { label: string; state: StepState }[]
}

function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

function stepsFor(labels: string[], completed: number): CareProgress['steps'] {
  return labels.map((label, index) => ({
    label,
    state:
      index < completed
        ? 'complete'
        : index === completed
          ? 'current'
          : 'pending',
  }))
}

export function getCareProgress(
  patient: CareProgressInput,
): CareProgress | null {
  const stage = normalize(patient.etapa_atual)
  const window = normalize(patient.indicador_janela)
  if (patient.linha_cuidado === 'Pre-Natal') {
    const match = stage.match(
      /(\d+)\s+de\s+(\d+)\s+consultas?\s+(?:registradas?|concluidas?|realizadas?)/,
    )
    if (!match) return null
    const count = Number(match[1])
    const total = Number(match[2])
    if (total < 1 || total > 20 || !Number.isSafeInteger(count)) return null
    const completed = Math.min(count, total)
    return {
      kind: 'consultations',
      completed,
      total,
      summary: `${count} de ${total} consultas registradas`,
      steps: stepsFor(
        Array.from({ length: total }, (_, index) => `Consulta ${index + 1}`),
        completed,
      ),
    }
  }
  if (patient.linha_cuidado === 'DNA-HPV') {
    const labels = ['Agendar', 'Exame', 'Retorno']
    let completed: number
    if (
      stage.includes('exame e retorno realizados') ||
      window.includes('rastreamento e retorno concluidos')
    )
      completed = 3
    else if (
      stage.includes('exame realizado') ||
      window.includes('retorno de resultado pendente')
    )
      completed = 2
    else if (
      stage.includes('comparecimento pendente') ||
      window.includes('exame agendado')
    )
      completed = 1
    else if (
      stage.includes('exame a agendar') ||
      window.includes('janela de rastreamento aberta')
    )
      completed = 0
    else return null
    if (completed === 2 && !`${stage} ${window}`.includes('retorno')) {
      return {
        kind: 'milestones',
        completed: 2,
        total: labels.length,
        summary: 'Exame realizado',
        steps: [
          { label: 'Agendar', state: 'complete' },
          { label: 'Exame', state: 'complete' },
          { label: 'Retorno', state: 'unknown' },
        ],
      }
    }
    const summaries = [
      'Exame a agendar',
      'Exame agendado',
      'Exame realizado · retorno pendente',
      'Exame e retorno concluídos',
    ]
    return {
      kind: 'milestones',
      completed,
      total: labels.length,
      summary: summaries[completed],
      steps: stepsFor(labels, completed),
    }
  }
  if (patient.linha_cuidado === 'Puerperio') {
    const labels = ['Visita', 'Retorno']
    if (
      stage.includes('retorno concluido') ||
      stage.includes('retorno realizado') ||
      window.includes('retorno concluido')
    ) {
      return {
        kind: 'milestones',
        completed: 2,
        total: 2,
        summary: 'Visita e retorno registrados',
        steps: stepsFor(labels, 2),
      }
    }
    if (
      stage.includes('visita puerperal pendente') ||
      window.includes('sem visita')
    ) {
      return {
        kind: 'milestones',
        completed: 0,
        total: 2,
        summary: 'Visita puerperal pendente',
        steps: stepsFor(labels, 0),
      }
    }
    if (
      stage.includes('visita inicial registrada') ||
      stage.includes('visita puerperal concluida') ||
      window.includes('visita registrada')
    ) {
      const pendingReturn =
        window.includes('retorno') && window.includes('pendente')
      return {
        kind: 'milestones',
        completed: 1,
        total: 2,
        summary: pendingReturn
          ? 'Visita registrada · retorno pendente'
          : 'Visita registrada',
        steps: [
          { label: 'Visita', state: 'complete' },
          { label: 'Retorno', state: pendingReturn ? 'current' : 'unknown' },
        ],
      }
    }
  }
  // Unknown descriptions remain visible as text until structured progress is available.
  return null
}

export function getNextCareAction(patient: CareProgressInput): string {
  const progress = getCareProgress(patient)
  if (!progress) return 'Confirme sua próxima etapa com a equipe da UBS.'
  if (progress.completed === progress.total)
    return 'Confirme os próximos cuidados com sua equipe de saúde.'

  if (progress.kind === 'consultations') {
    return progress.completed === 0
      ? 'Agende sua primeira consulta de pré-natal com a UBS.'
      : `Confirme sua ${progress.completed + 1}ª consulta de pré-natal com a UBS.`
  }

  const current = progress.steps.find((step) => step.state === 'current')
  if (patient.linha_cuidado === 'DNA-HPV') {
    if (current?.label === 'Agendar')
      return 'Agende seu exame com a equipe da UBS.'
    if (current?.label === 'Exame')
      return 'Compareça ao exame na data combinada com a UBS.'
    if (current?.label === 'Retorno')
      return 'Combine o retorno do resultado com a UBS.'
    return 'Confirme com a UBS se há retorno do exame a realizar.'
  }

  if (current?.label === 'Visita')
    return 'Combine a visita domiciliar com a equipe da UBS.'
  if (current?.label === 'Retorno')
    return 'Combine seu retorno puerperal com a UBS.'
  return 'Confirme com a UBS se há retorno previsto.'
}
