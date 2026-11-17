import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Loader2, Lock } from 'lucide-react'
import { useAuth } from '../lib/auth'

export default function LoginPage() {
  const { session, loading, signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  if (!loading && session) return <Navigate to="/dashboard" replace />

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setProblem(null)
    if (email.trim() === '' || password === '') {
      setProblem('Please enter your email and password.')
      return
    }
    setBusy(true)
    const message = await signIn(email, password)
    setBusy(false)
    if (message) {
      setProblem(message)
      return
    }
    navigate('/dashboard', { replace: true })
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="surface">
        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-beige text-coffee-600">
          <Lock size={22} />
        </span>
        <h1 className="text-2xl font-bold">Owner and admin login</h1>
        <p className="mb-6 mt-1 text-sm text-charcoal/70">
          For café owners and the CafeConnect team. Customers don't need to log in.
        </p>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="login-email" className="label">
              Email
            </label>
            <input
              id="login-email"
              className="field"
              type="email"
              inputMode="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="login-password" className="label">
              Password
            </label>
            <input
              id="login-password"
              className="field"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {problem && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
              {problem}
            </p>
          )}

          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Signing in…
              </>
            ) : (
              'Sign in'
            )}
          </button>
        </form>

        <p className="mt-5 text-xs text-charcoal/55">
          Forgot your password? Ask the CafeConnect administrator to reset it for you.
        </p>
      </div>
    </div>
  )
}
