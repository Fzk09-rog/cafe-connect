import { useEffect, useState } from 'react'
import { Coffee, X } from 'lucide-react'
import QrImage from './QrImage'

interface MembershipCardProps {
  cafeName: string
  customerName: string
  membershipId: string
  stamps: number
  stampsRequired: number
  isPreview?: boolean
}

export default function MembershipCard({
  cafeName,
  customerName,
  membershipId,
  stamps,
  stampsRequired,
  isPreview = false,
}: MembershipCardProps) {
  const slots = Array.from({ length: stampsRequired }, (_, i) => i)
  const [enlarged, setEnlarged] = useState(false)

  useEffect(() => {
    if (!enlarged) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setEnlarged(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enlarged])

  return (
    <>
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-coffee-700 to-coffee-900 p-6 text-cream shadow-card">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-coffee-500/30" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-coffee-300/10" />

        <div className="relative flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cream/15">
              <Coffee size={22} />
            </span>
            <div>
              <p className="text-xs uppercase tracking-widest text-cream/60">Member card</p>
              <p className="font-display text-lg font-semibold text-cream">{cafeName}</p>
            </div>
          </div>
          {isPreview && (
            <span className="rounded-full bg-cream/15 px-3 py-1 text-xs font-medium text-cream">
              Preview
            </span>
          )}
        </div>

        <div className="relative mt-8 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-widest text-cream/60">Member</p>
            <p className="truncate font-display text-2xl font-semibold text-cream">
              {customerName}
            </p>
            <p className="mt-3 text-xs uppercase tracking-widest text-cream/60">Membership ID</p>
            <p className="font-mono text-sm tracking-wider text-cream">{membershipId}</p>
          </div>
          <button
            type="button"
            onClick={() => setEnlarged(true)}
            aria-label="Show a larger QR code"
            className="shrink-0 rounded-2xl bg-white p-1 shadow-soft"
          >
            <QrImage
              text={membershipId}
              alt={`QR code for membership ${membershipId}`}
              className="h-24 w-24"
              margin={2}
            />
          </button>
        </div>

        <div className="relative mt-6">
          <div className="mb-2 flex items-center justify-between text-xs text-cream/70">
            <span>Stamps</span>
            <span>
              {stamps} / {stampsRequired}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {slots.map((i) => (
              <span
                key={i}
                className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                  i < stamps
                    ? 'border-cream bg-cream text-coffee-700'
                    : 'border-cream/30 text-cream/30'
                }`}
              >
                <Coffee size={14} />
              </span>
            ))}
          </div>
        </div>
      </div>

      {enlarged && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Membership QR code"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setEnlarged(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl bg-white p-6 text-center"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close"
              className="absolute right-3 top-3 rounded-full p-2 text-charcoal hover:bg-beige"
              onClick={() => setEnlarged(false)}
            >
              <X size={18} />
            </button>
            <p className="font-display text-xl font-semibold text-coffee-900">{customerName}</p>
            <QrImage
              text={membershipId}
              alt={`Large QR code for membership ${membershipId}`}
              className="mx-auto my-4 aspect-square w-full max-w-[18rem]"
              margin={2}
            />
            <p className="font-mono text-sm tracking-wider text-charcoal">{membershipId}</p>
            <p className="mt-2 text-xs text-charcoal/60">Show this to the team to collect stamps.</p>
          </div>
        </div>
      )}
    </>
  )
}
