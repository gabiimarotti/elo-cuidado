import { offlineDb } from './offline-db'
import { supabase } from './supabase'

export type Journey = {
  codigo_paciente: string
  linha_cuidado: string
  etapa_atual: string
  indicador_janela: string
  status_busca_ativa: string
}

export async function fetchJourney(
  code: string,
  pin: string,
): Promise<Journey | null> {
  if (!supabase) throw new Error('Conexão com Supabase indisponível.')
  const { data, error } = await supabase.rpc('jornada_paciente', {
    p_codigo_paciente: code,
    p_pin_demo: pin,
  })
  if (error) throw new Error('Não foi possível consultar a jornada.')
  return data as Journey | null
}

async function keyFromPin(pin: string, salt: ArrayBuffer) {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function cacheJourney(journey: Journey, pin: string) {
  // The demonstration PIN is never stored in clear text, nor is the cached journey.
  const salt = crypto.getRandomValues(new Uint8Array(16)).buffer
  const iv = crypto.getRandomValues(new Uint8Array(12)).buffer
  const key = await keyFromPin(pin, salt)
  const ciphertext = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
      additionalData: new TextEncoder().encode(journey.codigo_paciente),
    },
    key,
    new TextEncoder().encode(JSON.stringify(journey)),
  )
  await offlineDb.patient_journeys.put({
    code: journey.codigo_paciente,
    salt,
    iv,
    ciphertext,
    savedAt: new Date().toISOString(),
  })
}

export async function readJourney(code: string, pin: string) {
  const cached = await offlineDb.patient_journeys.get(code)
  if (!cached) return null
  try {
    const key = await keyFromPin(pin, cached.salt)
    const plaintext = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: cached.iv,
        additionalData: new TextEncoder().encode(code),
      },
      key,
      cached.ciphertext,
    )
    const journey = JSON.parse(new TextDecoder().decode(plaintext)) as Journey
    if (journey.codigo_paciente !== code) return null
    return { journey, savedAt: cached.savedAt }
  } catch {
    return null
  }
}

export async function forgetJourney(code: string, pin: string) {
  const record = await offlineDb.patient_journeys.get(code)
  if (!record || !(await readJourney(code, pin))) return
  await offlineDb.transaction('rw', offlineDb.patient_journeys, async () => {
    const current = await offlineDb.patient_journeys.get(code)
    if (current?.savedAt === record.savedAt)
      await offlineDb.patient_journeys.delete(code)
  })
}
