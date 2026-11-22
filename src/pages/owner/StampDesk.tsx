import { useState } from 'react'
import type { FormEvent } from 'react'
import { Camera, Coffee, Gift, Loader2 } from 'lucide-react'
import { addStamp, lookupMember, redeemReward, stampErrorMessage } from '../../lib/dashboardApi'
import type { MemberStatus, StampResult } from '../../lib/dashboardApi'
import QrScanner from '../../components/QrScanner'
import { updateGoogleWalletPass } from '../../lib/wallet'
import { useOwner } from './OwnerLayout'

const CODE_PATTERN = /^CC-[A-Z0-9]{8}$/

export default function StampDesk() {
  const { cafe } = useOwner()
  const [code, setCode] = useState('')
  const [member, setMember] = useState<MemberStatus | null>(null)
  const [busy, setBusy] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  const activeCode = (member?.membership_code ?? code).trim().toUpperCase()

  async function run(
    action: () => Promise<StampResult>,
    onOk: (r: MemberStatus & { status: string }) => string,
    afterSave?: () => void,
  ) {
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
        afterSave?.()
      }
    } catch {
      setProblem('Something went wrong. Please check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  function lookup(value: string) {
    setMember(null)
    run(
      () => lookupMember(cafe.id, value.trim()),
      () => '',
    )
  }

  function handleFind(e: FormEvent) {
    e.preventDefault()
    lookup(code)
  }

  function handleScan(text: string) {
    setScanning(false)
    const scanned = text.trim().toUpperCase()
    if (!CODE_PATTERN.test(scanned)) {
      setMember(null)
      setMessage(null)
      setProblem("That QR code isn't a NOVA membership card.")
      return
    }
    setCode(scanned)
    lookup(scanned)
  }

  function stamp(count: number) {
    run(
      () => addStamp(cafe.id, activeCode, count),
      (r) =>
        r.reward_ready
          ? `Added ${r.added ?? count} stamp${(r.added ?? count) === 1 ? '' : 's'}. The card is full, so offer the reward!`
          : `Added ${r.added ?? count} stamp${(r.added ?? count) === 1 ? '' : 's'} for ${r.customer_name}.`,
      () => {
        void updateGoogleWalletPass(cafe.id, activeCode)
      },
    )
  }

  function redeem() {
    run(
      () => redeemReward(cafe.id, activeCode),
      (r) => `Reward redeemed for ${r.customer_name}. Stamps reset to ${r.stamps}.`,
      () => {
        void updateGoogleWalletPass(cafe.id, activeCode)
      },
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
        <p className="mb-4 mt-1 text-sm text-ink/70">
          Scan the QR code on the customer's card, or type their membership ID, then add stamps after
          they pay.
        </p>

        <div className="mb-4">
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setProblem(null)
              setScanning((value) => !value)
            }}
          >
            <Camera size={16} /> {scanning ? 'Hide camera' : 'Scan card QR'}
          </button>
        </div>

        {scanning && (
          <div className="mb-4">
            <QrScanner onResult={handleScan} onClose={() => setScanning(false)} />
          </div>
        )}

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
          <button type="submit" className="btn-secondary" disabled={busy || code.trim() === ''}>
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
              <p className="font-display text-2xl font-semibold text-navy-900">{member.customer_name}</p>
              <p className="font-mono text-xs text-ink/60">{member.membership_code}</p>
            </div>
            <p className="text-sm font-medium text-navy-700">
              {member.stamps} / {member.stamps_required} stamps
            </p>
          </div>

          <div className="flex flex-wrap gap-2" aria-hidden="true">
            {Array.from({ length: member.stamps_required }, (_, i) => (
              <span
                key={i}
                className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                  i < member.stamps
                    ? 'border-gold bg-gold text-navy-900'
                    : 'border-frost text-frost'
                }`}
              >
                <Coffee size={15} />
              </span>
            ))}
          </div>

          {message && (
            <p role="status" className="rounded-xl bg-mist px-4 py-3 text-sm text-navy-700">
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
