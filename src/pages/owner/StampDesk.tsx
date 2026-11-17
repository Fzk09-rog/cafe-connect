import { useState } from 'react'
import type { FormEvent } from 'react'
import { Coffee, Gift, Loader2 } from 'lucide-react'
import { addStamp, lookupMember, redeemReward, stampErrorMessage } from '../../lib/dashboardApi'
import type { MemberStatus, StampResult } from '../../lib/dashboardApi'
import { useOwner } from './OwnerLayout'

export default function StampDesk() {
  const { cafe } = useOwner()
  const [code, setCode] = useState('')
  const [member, setMember] = useState<MemberStatus | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  const activeCode = (member?.membership_code ?? code).trim().toUpperCase()

  async function run(action: () => Promise<StampResult>, onOk: (r: MemberStatus & { status: string }) => string) {
    if (busy) return
    setBusy(true)
    setProblem(null)
    setMessage(null)
    try {
      const result = await action()
      if (result.status === 'error') {
        setProblem(stampErrorMessage(result.code))
      } else {
        setMember({ ...result, membership_code: result.membership_code ?? activeCode })
        setMessage(onOk(result))
      }
    } catch {
      setProblem('Something went wrong. Please check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  function handleFind(e: FormEvent) {
    e.preventDefault()
    setMember(null)
    run(
      () => lookupMember(cafe.id, code.trim()),
      () => '',
    )
  }

  function stamp(count: number) {
    run(
      () => addStamp(cafe.id, activeCode, count),
      (r) =>
        r.reward_ready
          ? `Added ${r.added ?? count} stamp${(r.added ?? count) === 1 ? '' : 's'}. The card is full, so offer the reward!`
          : `Added ${r.added ?? count} stamp${(r.added ?? count) === 1 ? '' : 's'} for ${r.customer_name}.`,
    )
  }

  function redeem() {
    run(
      () => redeemReward(cafe.id, activeCode),
      (r) => `Reward redeemed for ${r.customer_name}. Stamps reset to ${r.stamps}.`,
    )
  }

  function nextCustomer() {
    setMember(null)
    setCode('')
    setMessage(null)
    setProblem(null)
  }

  return (
    <div className="space-y-5">
      <section className="surface">
        <h2 className="text-xl font-semibold">Stamp desk</h2>
        <p className="mb-4 mt-1 text-sm text-charcoal/70">
          Ask the customer for the membership ID on their card, then add stamps after they pay.
        </p>
        <form onSubmit={handleFind} className="flex flex-wrap gap-3">
          <label htmlFor="stamp-code" className="sr-only">
            Membership ID
          </label>
          <input
            id="stamp-code"
            className="field !w-auto min-w-0 flex-1 font-mono uppercase"
            placeholder="CC-ABCD2345"
            autoCapitalize="characters"
            autoComplete="off"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button type="submit" className="btn-primary" disabled={busy || code.trim() === ''}>
            {busy && !member ? <Loader2 size={16} className="animate-spin" /> : null}
            Find card
          </button>
        </form>

        {problem && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
            {problem}
          </p>
        )}
      </section>

      {member && (
        <section className="surface space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-display text-2xl font-semibold text-coffee-900">{member.customer_name}</p>
              <p className="font-mono text-xs text-charcoal/60">{member.membership_code}</p>
            </div>
            <p className="text-sm font-medium text-coffee-700">
              {member.stamps} / {member.stamps_required} stamps
            </p>
          </div>

          <div className="flex flex-wrap gap-2" aria-hidden="true">
            {Array.from({ length: member.stamps_required }, (_, i) => (
              <span
                key={i}
                className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                  i < member.stamps
                    ? 'border-coffee-600 bg-coffee-600 text-cream'
                    : 'border-sand text-sand'
                }`}
              >
                <Coffee size={15} />
              </span>
            ))}
          </div>

          {message && (
            <p role="status" className="rounded-xl bg-beige px-4 py-3 text-sm text-coffee-700">
              {message}
            </p>
          )}

          {member.reward_ready ? (
            <button type="button" className="btn-primary" onClick={redeem} disabled={busy}>
              <Gift size={16} /> Redeem reward
            </button>
          ) : (
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3].map((n) => (
                <button key={n} type="button" className="btn-primary" onClick={() => stamp(n)} disabled={busy}>
                  + {n} stamp{n === 1 ? '' : 's'}
                </button>
              ))}
            </div>
          )}

          <button type="button" className="btn-secondary" onClick={nextCustomer}>
            Next customer
          </button>
        </section>
      )}
    </div>
  )
}
