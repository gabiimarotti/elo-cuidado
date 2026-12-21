import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { readSupabaseConfig } from './supabase-config'

const config = readSupabaseConfig(import.meta.env)

export const supabase = config
  ? createClient<Database>(config.url, config.publishableKey)
  : null

// Bind network requests to the authenticated user, even if another tab changes accounts.
export async function clientForUser(userId: string) {
  if (!supabase || !config) throw new Error('Conexão Supabase indisponível.')
  const { data, error } = await supabase.auth.getSession()
  if (error || data.session?.user.id !== userId)
    throw new Error(
      'Entre novamente para sincronizar os registros desta conta.',
    )
  const accessToken = data.session.access_token
  return createClient<Database>(config.url, config.publishableKey, {
    accessToken: async () => accessToken,
  })
}
