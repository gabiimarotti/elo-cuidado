import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { createClient } from '@supabase/supabase-js'

const env = parseEnv(readFileSync('.env.local', 'utf8'))
const credentials = parseEnv(readFileSync('.env.demo.local', 'utf8'))
const client = () =>
  createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
const accounts = [
  {
    email: 'acs1@elo-demo.local',
    env: 'DEMO_ACS1_PASSWORD',
    role: 'acs',
    microarea: 'MICRO-01',
    count: 8,
  },
  {
    email: 'acs2@elo-demo.local',
    env: 'DEMO_ACS2_PASSWORD',
    role: 'acs',
    microarea: 'MICRO-02',
    count: 7,
  },
  {
    email: 'gestora@elo-demo.local',
    env: 'DEMO_GESTORA_PASSWORD',
    role: 'gestora',
    microarea: 'TODAS',
    count: 15,
  },
]

for (const account of accounts) {
  const supabase = client()
  const { error: loginError } = await supabase.auth.signInWithPassword({
    email: account.email,
    password: credentials[account.env],
  })
  assert.ifError(loginError)
  try {
    const { data: profile, error: profileError } = await supabase
      .from('perfis_equipe')
      .select('codigo_agente,role,microarea_id')
      .single()
    assert.ifError(profileError)
    assert.equal(profile.role, account.role)
    assert.equal(profile.microarea_id, account.microarea)
    const { data: patients, error: patientsError } = await supabase
      .from('busca_ativa')
      .select(
        'codigo_paciente,microarea_id,linha_cuidado,prioridade,status_busca_ativa',
      )
    assert.ifError(patientsError)
    assert.equal(patients.length, account.count)
    if (account.role === 'acs')
      assert(
        patients.every((patient) => patient.microarea_id === account.microarea),
      )
    const { error: pinError } = await supabase
      .from('busca_ativa')
      .select('pin_demo')
      .limit(1)
    assert(pinError, 'PIN hash should not be readable over REST')
    console.log(
      `${account.email}: ${patients.length} registros autorizados; PIN protegido`,
    )
  } finally {
    await supabase.auth.signOut({ scope: 'local' })
  }
}

const guest = client()
const { error: tableError } = await guest
  .from('busca_ativa')
  .select('codigo_paciente')
  .limit(1)
assert(tableError, 'Anonymous direct table access must be denied')
const { data: denied, error: deniedError } = await guest.rpc(
  'jornada_paciente',
  { p_codigo_paciente: 'PAC-001', p_pin_demo: '9999' },
)
assert.ifError(deniedError)
assert.equal(denied, null)
const { data: journey, error: journeyError } = await guest.rpc(
  'jornada_paciente',
  { p_codigo_paciente: 'PAC-001', p_pin_demo: '1234' },
)
assert.ifError(journeyError)
assert.equal(journey.codigo_paciente, 'PAC-001')
assert(
  !('pin_demo' in journey) &&
    !('microarea_id' in journey) &&
    !('observacao_curta' in journey),
)
console.log(
  'Área da paciente: PIN inválido rejeitado, jornada sintética restrita acessível',
)
