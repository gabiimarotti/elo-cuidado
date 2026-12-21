import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { readSupabaseConfig } from './supabase-config'

const config = readSupabaseConfig(import.meta.env)

export const supabase = config
  ? createClient<Database>(config.url, config.publishableKey)
  : null
