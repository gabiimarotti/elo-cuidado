import type { Tables } from './database.types'
import { supabase } from './supabase'

export type Profile = Tables<'perfis_equipe'>
export type Patient = Omit<Tables<'busca_ativa'>, 'pin_demo'>
export type Visit = Tables<'historico_visitas'>

export const careLines = ['DNA-HPV', 'Pre-Natal', 'Puerperio'] as const
export const visitStatuses = [
  'Tentativa sem sucesso',
  'Contato realizado',
  'Atendimento concluido',
] as const
export const allStatuses = ['Pendente', ...visitStatuses] as const

export function careLabel(line: string) {
  return line === 'Pre-Natal'
    ? 'Pré-natal'
    : line === 'Puerperio'
      ? 'Puerpério'
      : line
}

export function statusLabel(status: string) {
  return status === 'Atendimento concluido' ? 'Atendimento concluído' : status
}

export function priorityLabel(priority: string) {
  return priority === 'Media' ? 'Atenção' : priority
}

export function areaLabel(area: string) {
  return area === 'TODAS'
    ? 'Todas as microáreas'
    : `Microárea ${area.split('-').at(-1)}`
}

function requireClient() {
  if (!supabase) throw new Error('Conexão com o Supabase indisponível.')
  return supabase
}

export async function fetchProfile(userId: string) {
  const { data, error } = await requireClient()
    .from('perfis_equipe')
    .select('*')
    .eq('id', userId)
    .single()
  if (error)
    throw new Error('Perfil da equipe não encontrado ou conexão indisponível.')
  return data
}

export async function fetchPatients(): Promise<Patient[]> {
  const { data, error } = await requireClient()
    .from('busca_ativa')
    .select(
      'id,codigo_paciente,faixa_etaria,microarea_id,linha_cuidado,indicador_janela,etapa_atual,prioridade,status_busca_ativa,status_event_at,updated_at',
    )
    .order('codigo_paciente')
  if (error) throw new Error('Não foi possível carregar a fila de busca ativa.')
  return data
}

export async function fetchVisits(code: string) {
  const { data, error } = await requireClient()
    .from('historico_visitas')
    .select('*')
    .eq('codigo_paciente', code)
    .order('created_at_device', { ascending: false })
  if (error) throw new Error('Não foi possível carregar o histórico.')
  return data
}

export async function registerVisit(input: {
  eventId: string
  code: string
  status: string
  observation: string
  createdAt: string
}) {
  const { data, error } = await requireClient().rpc('registrar_visita', {
    p_event_id: input.eventId,
    p_codigo_paciente: input.code,
    p_novo_status: input.status,
    p_observacao_curta: input.observation,
    p_created_at_device: input.createdAt,
    p_origem_offline: false,
  })
  if (error)
    throw new Error('Não foi possível registrar a visita. Tente novamente.')
  return data
}

export async function registerReminder(
  id: string,
  code: string,
  kind: string,
  message: string,
) {
  const { error } = await requireClient().rpc('registrar_lembrete', {
    p_id: id,
    p_codigo_paciente: code,
    p_tipo_mensagem: kind,
    p_conteudo_previa: message,
  })
  if (error) throw new Error('Não foi possível salvar o lembrete simulado.')
}
