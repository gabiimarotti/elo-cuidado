import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { createClient } from '@supabase/supabase-js'

// This script receives admin credentials from the authenticated Supabase CLI via stdin.
// Credentials are never printed or written to the project.
const input = await Array.fromAsync(process.stdin)
const result = JSON.parse(Buffer.concat(input).toString('utf8'))
const config = parseEnv(readFileSync('.env.local', 'utf8'))
const url = config.VITE_SUPABASE_URL
const ref = new URL(url).hostname.split('.')[0]
if (result.target?.project_ref !== ref)
  throw new Error('Projeto Supabase diferente do ambiente local')
const secret = result.keys?.find((key) => key.type === 'secret')?.api_key
if (!secret?.startsWith('sb_secret_') || secret.includes('...')) {
  throw new Error(
    'A CLI não forneceu uma chave secreta completa para uso administrativo',
  )
}

const admin = createClient(url, secret, {
  auth: { persistSession: false, autoRefreshToken: false },
})
const accounts = [
  {
    email: 'acs1@elo-demo.local',
    env: 'DEMO_ACS1_PASSWORD',
    codigo_agente: 'ACS-01',
    role: 'acs',
    microarea_id: 'MICRO-01',
  },
  {
    email: 'acs2@elo-demo.local',
    env: 'DEMO_ACS2_PASSWORD',
    codigo_agente: 'ACS-02',
    role: 'acs',
    microarea_id: 'MICRO-02',
  },
  {
    email: 'gestora@elo-demo.local',
    env: 'DEMO_GESTORA_PASSWORD',
    codigo_agente: 'ENF-01',
    role: 'gestora',
    microarea_id: 'TODAS',
  },
]
const credentialFile = '.env.demo.local'
const credentials = existsSync(credentialFile)
  ? parseEnv(readFileSync(credentialFile, 'utf8'))
  : {}
for (const account of accounts) {
  if (!credentials[account.env]) {
    credentials[account.env] = `Elo-${randomBytes(16).toString('hex')}!`
  }
}
writeFileSync(
  credentialFile,
  accounts
    .map((account) => `${account.env}=${credentials[account.env]}`)
    .join('\n') + '\n',
  { mode: 0o600 },
)

let existing = []
let page = 1
while (page) {
  const { data, error } = await admin.auth.admin.listUsers({
    page,
    perPage: 100,
  })
  if (error) throw error
  existing = existing.concat(data.users)
  page = data.nextPage ?? 0
}
for (const account of accounts) {
  let user = existing.find((candidate) => candidate.email === account.email)
  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email: account.email,
      password: credentials[account.env],
      email_confirm: true,
    })
    if (error) throw error
    user = data.user
  } else {
    const demoClient = createClient(url, config.VITE_SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { error: loginError } = await demoClient.auth.signInWithPassword({
      email: account.email,
      password: credentials[account.env],
    })
    if (loginError?.code === 'invalid_credentials') {
      const { error } = await admin.auth.admin.updateUserById(user.id, {
        password: credentials[account.env],
        email_confirm: true,
      })
      if (error) throw error
    } else if (loginError) {
      throw loginError
    } else {
      await demoClient.auth.signOut({ scope: 'local' })
    }
  }
  const { error } = await admin.from('perfis_equipe').upsert(
    {
      id: user.id,
      codigo_agente: account.codigo_agente,
      role: account.role,
      microarea_id: account.microarea_id,
    },
    { onConflict: 'id' },
  )
  if (error) throw error
  console.log(`${account.email} — ${account.role} / ${account.microarea_id}`)
}
console.log(
  'Credenciais fictícias salvas em .env.demo.local, ignorado pelo Git.',
)
