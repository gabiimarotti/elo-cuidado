import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { readSupabaseConfig } from './supabase-config'

const config = readSupabaseConfig(import.meta.env)

export const supabase = config
  ? createClient<Database>(config.url, config.publishableKey)
  : null

export async function checkSupabaseConnection(signal: AbortSignal) {
  if (!config) return false

  const response = await fetch(`${config.url}/auth/v1/settings`, {
    headers: { apikey: config.publishableKey },
    signal,
  })
  return response.ok
}
