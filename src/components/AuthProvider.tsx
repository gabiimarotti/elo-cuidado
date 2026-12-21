import { useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { AuthContext } from '../lib/auth-context'
import { supabase } from '../lib/supabase'
import { fetchProfile, TeamConnectionError, type Profile } from '../lib/team'
import {
  cacheProfile,
  clearStaleProfile,
  getCachedProfile,
  readActiveProfileId,
  setActiveProfileId,
} from '../lib/offline-db'
import { useOnline } from '../lib/use-online'

export default function AuthProvider({ children }: { children: ReactNode }) {
  const online = useOnline()
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(!supabase)
  const [profileAttempt, setProfileAttempt] = useState(0)
  const [activeId, setActiveId] = useState(readActiveProfileId)
  const [profileResult, setProfileResult] = useState<{
    userId: string
    profile: Profile | null
    error: string | null
  } | null>(null)
  const userId = session?.user.id ?? (!online ? activeId : null)

  useEffect(() => {
    if (!supabase) return
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, activeSession) => {
      setSession(activeSession)
      setReady(true)
      if (activeSession && readActiveProfileId() !== activeSession.user.id) {
        setActiveProfileId(null)
        setActiveId(null)
      }
      if (!activeSession && event === 'SIGNED_OUT' && navigator.onLine) {
        setActiveProfileId(null)
        setActiveId(null)
        setProfileResult(null)
      }
    })
    const storageChanged = () => setActiveId(readActiveProfileId())
    window.addEventListener('storage', storageChanged)
    return () => {
      subscription.unsubscribe()
      window.removeEventListener('storage', storageChanged)
    }
  }, [])

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    async function load() {
      const id = userId!
      if (!navigator.onLine) {
        const cached =
          readActiveProfileId() === id ? await getCachedProfile(id) : null
        if (!cancelled)
          setProfileResult({
            userId: id,
            profile: cached ?? null,
            error: cached
              ? null
              : 'Entre online uma vez para preparar sua fila de campo.',
          })
        return
      }
      try {
        const profile = await fetchProfile(id)
        if (cancelled) return
        if (profile.role === 'acs') {
          await cacheProfile(profile)
          if (cancelled) return
          setActiveProfileId(id)
          setActiveId(id)
        } else {
          await clearStaleProfile(id)
          if (cancelled) return
          setActiveProfileId(null)
          setActiveId(null)
        }
        setProfileResult({ userId: id, profile, error: null })
      } catch (err) {
        const retryable = err instanceof TeamConnectionError && err.retryable
        const cached =
          retryable && readActiveProfileId() === id
            ? await getCachedProfile(id)
            : null
        if (!retryable && !cancelled && readActiveProfileId() === id) {
          setActiveProfileId(null)
          setActiveId(null)
          await clearStaleProfile(id)
        }
        if (!cancelled)
          setProfileResult({
            userId: id,
            profile: cached ?? null,
            error: cached
              ? null
              : err instanceof Error
                ? err.message
                : 'Não foi possível consultar o perfil.',
          })
      }
    }
    void load().catch(() => {
      if (!cancelled)
        setProfileResult({
          userId: userId!,
          profile: null,
          error: 'Não foi possível acessar a base local.',
        })
    })
    return () => {
      cancelled = true
    }
  }, [userId, online, profileAttempt])

  const current = profileResult?.userId === userId ? profileResult : null
  return (
    <AuthContext.Provider
      value={{
        session,
        profile: current?.profile ?? null,
        error: current?.error ?? null,
        loading:
          (!ready && !(userId && !online)) || Boolean(userId && !current),
        retryProfile: () => {
          setProfileResult(null)
          setProfileAttempt((attempt) => attempt + 1)
        },
        signOut: async () => {
          setActiveProfileId(null)
          setActiveId(null)
          setProfileResult(null)
          setSession(null)
          const result = await supabase?.auth.signOut({ scope: 'local' })
          if (result?.error && navigator.onLine) throw result.error
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
