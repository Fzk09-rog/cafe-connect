import { useState } from 'react'
import type { FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../../lib/auth'
import { supabase } from '../../lib/supabase'

export default function OwnerSettings() {
  const { session, signOut } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setMessage(null)
    setProblem(null)
    if (password.length < 8) {
      setProblem('Use at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setProblem('The two passwords do not match.')
      return
    }
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) {
      setProblem('We could not change your password. Please sign in again and retry.')
      return
    }
    setPassword('')
    setConfirm('')
    setMessage('Password changed.')
  }

  return (
    <div className="space-y-5">
      <section className="surface">
        <h2 className="text-xl font-semibold">Your account</h2>
        <p className="mt-2 text-sm text-charcoal/75">
          Signed in as <strong>{session?.user.email}</strong>
        </p>
        <button type="button" className="btn-secondary mt-4" onClick={() => signOut()}>
          Sign out
        </button>
      </section>

      <section className="surface">
        <h2 className="text-xl font-semibold">Change password</h2>
        <form onSubmit={handleSubmit} noValidate className="mt-4 max-w-sm space-y-4">
          <div>
            <label htmlFor="new-password" className="label">New password</label>
            <input id="new-password" type="password" autoComplete="new-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div>
            <label htmlFor="confirm-password" className="label">Repeat new password</label>
            <input id="confirm-password" type="password" autoComplete="new-password" className="field" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          {message && <p role="status" className="rounded-xl bg-beige px-4 py-3 text-sm text-coffee-700">{message}</p>}
          {problem && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{problem}</p>}
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : null}
            Change password
          </button>
        </form>
      </section>
    </div>
  )
}
