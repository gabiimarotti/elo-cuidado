import { useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { AuthContext } from '../lib/auth-context'
import { supabase } from '../lib/supabase'
import { fetchProfile, type Profile } from '../lib/team'

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(!supabase)
  const [profileAttempt, setProfileAttempt] = useState(0)
  const [profileResult, setProfileResult] = useState<{
    userId: string
    profile: Profile | null
    error: string | null
  } | null>(null)
  const userId = session?.user.id

  useEffect(() => {
    if (!supabase) return
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, activeSession) => {
      setSession(activeSession)
      setReady(true)
      if (!activeSession) setProfileResult(null)
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    fetchProfile(userId)
      .then((profile) => {
        if (!cancelled) setProfileResult({ userId, profile, error: null })
      })
      .catch((error: Error) => {
        if (!cancelled)
          setProfileResult({ userId, profile: null, error: error.message })
      })
    return () => {
      cancelled = true
    }
  }, [userId, profileAttempt])

  const current = profileResult?.userId === userId ? profileResult : null
  return (
    <AuthContext.Provider
      value={{
        session,
        profile: current?.profile ?? null,
        error: current?.error ?? null,
        loading: !ready || Boolean(userId && !current),
        retryProfile: () => {
          setProfileResult(null)
          setProfileAttempt((attempt) => attempt + 1)
        },
        signOut: async () => {
          const result = await supabase?.auth.signOut({ scope: 'local' })
          if (result?.error) throw result.error
          setSession(null)
          setProfileResult(null)
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
