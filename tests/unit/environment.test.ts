import { describe, expect, it } from 'vitest'
import { readSupabaseConfig } from '../../src/lib/supabase-config'

describe('configuração do Supabase', () => {
  it('informa que a conexão está pendente sem configuração completa', () => {
    expect(
      readSupabaseConfig({ VITE_SUPABASE_URL: 'https://example.supabase.co' }),
    ).toBeNull()
  })

  it('aceita a URL e a chave pública do projeto', () => {
    expect(
      readSupabaseConfig({
        VITE_SUPABASE_URL: 'https://example.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
      }),
    ).toEqual({
      url: 'https://example.supabase.co',
      publishableKey: 'sb_publishable_example',
    })
  })
})
