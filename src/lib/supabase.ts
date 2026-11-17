import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// True only when both values were provided at build time.
export const isSupabaseConfigured = Boolean(url && key)

// The publishable key is safe in the browser: what it can do is limited by the
// Row Level Security rules in the database. A login session is only created
// when a café owner or administrator signs in.
export const supabase = createClient(url ?? 'http://localhost', key ?? 'not-configured', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
})
