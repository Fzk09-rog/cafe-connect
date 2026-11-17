import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from './supabase'

export interface CafeRef {
  id: string
  slug: string
  name: string
}

interface AuthContextValue {
  loading: boolean
  session: Session | null
  isSuperAdmin: boolean
  ownerCafes: CafeRef[]
  signIn: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

interface RoleRow {
  role: string
  cafes: CafeRef | CafeRef[] | null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionReady, setSessionReady] = useState(false)
  const [rolesUserId, setRolesUserId] = useState<string | null>(null)
  const [isSuperAdmin, setIsSuperAdmin] = useState(false)
  const [ownerCafes, setOwnerCafes] = useState<CafeRef[]>([])

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setSessionReady(true)
      return
    }
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session)
        setSessionReady(true)
      }
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
    })
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const userId = session?.user.id ?? null

  useEffect(() => {
    let cancelled = false
    if (!userId) {
      setIsSuperAdmin(false)
      setOwnerCafes([])
      setRolesUserId(null)
      return
    }
    async function loadRoles() {
      // The database only returns this person's own admin records.
      const { data, error } = await supabase.from('cafe_admins').select('role,cafes(id,slug,name)')
      if (cancelled) return
      let superAdmin = false
      const cafes: CafeRef[] = []
      if (!error) {
        for (const row of (data ?? []) as unknown as RoleRow[]) {
          if (row.role === 'super_admin') {
            superAdmin = true
          } else {
            const cafe = Array.isArray(row.cafes) ? row.cafes[0] : row.cafes
            if (cafe) cafes.push(cafe)
          }
        }
      }
      setIsSuperAdmin(superAdmin)
      setOwnerCafes(cafes)
      setRolesUserId(userId)
    }
    loadRoles()
    return () => {
      cancelled = true
    }
  }, [userId])

  const signIn = useCallback(async (email: string, password: string): Promise<string | null> => {
    if (!isSupabaseConfigured) return 'The website is not connected to its database yet.'
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (!error) return null
    if (error.status === 429) return 'Too many attempts. Please wait a few minutes and try again.'
    return 'Incorrect email or password.'
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  const loading = !sessionReady || (userId !== null && rolesUserId !== userId)

  const value = useMemo<AuthContextValue>(
    () => ({ loading, session, isSuperAdmin, ownerCafes, signIn, signOut }),
    [loading, session, isSuperAdmin, ownerCafes, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
