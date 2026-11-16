import { useState } from 'react'
import type { FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { messageForError, recoverCard } from '../lib/api'
import type { MemberCard } from '../lib/api'

interface RecoverFormProps {
  cafeName: string
  cafeSlug: string
  onRecovered: (card: MemberCard, token: string) => void
  onCancel: () => void
}

export default function RecoverForm({ cafeName, cafeSlug, onRecovered, onCancel }: RecoverFormProps) {
  const [code, setCode] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setProblem(null)
    setBusy(true)
    try {
      const result = await recoverCard({
        slug: cafeSlug,
        code: code.trim(),
        phone: phone.trim(),
        email: email.trim(),
      })
      if (result.status === 'recovered') {
        const { access_token, status: _status, ...card } = result
        onRecovered(card, access_token)
        return
      }
      setProblem(messageForError(result.code))
    } catch {
      setProblem('Something went wrong. Please check your internet connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="surface">
      <h2 className="text-2xl font-semibold">Recover your {cafeName} card</h2>
      <p className="mb-5 mt-1 text-sm text-charcoal/70">
        Enter your membership ID and the mobile number or email you joined with. Using this
        replaces the card on any other phone, which is useful if you lost one.
      </p>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="rc-code" className="label">
            Membership ID
          </label>
          <input
            id="rc-code"
            className="field font-mono uppercase"
            type="text"
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="CC-ABCD2345"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="rc-phone" className="label">
            Mobile number <span className="font-normal text-charcoal/50">(or email below)</span>
          </label>
          <input
            id="rc-phone"
            className="field"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="98765 43210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="rc-email" className="label">
            Email <span className="font-normal text-charcoal/50">(or phone above)</span>
          </label>
          <input
            id="rc-email"
            className="field"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        {problem && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
            {problem}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Checking…
              </>
            ) : (
              'Recover my card'
            )}
          </button>
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Back
          </button>
        </div>
      </form>
    </section>
  )
}
