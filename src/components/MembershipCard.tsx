import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Coffee, Crown, X } from 'lucide-react'
import QrImage from './QrImage'

interface MembershipCardProps {
  cafeName: string
  customerName: string
  membershipId: string
  stamps: number
  stampsRequired: number
  isPreview?: boolean
  footer?: ReactNode
}

export default function MembershipCard({
  cafeName,
  customerName,
  membershipId,
  stamps,
  stampsRequired,
  isPreview = false,
  footer,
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
      <div className="relative overflow-hidden rounded-3xl border-2 border-gold bg-gradient-to-br from-navy-700 via-[#0F2263] to-navy-900 p-6 text-paper shadow-card">
        {/* soft light and gold curves */}
        <svg
          aria-hidden="true"
          viewBox="0 0 300 220"
          className="pointer-events-none absolute -right-6 -top-6 h-56 w-72"
        >
          <path d="M300 0 V150 C 250 130 205 70 175 0 Z" fill="#1B2F7E" fillOpacity="0.55" />
          <path d="M300 30 C 230 50 190 120 110 175" fill="none" stroke="#E3A92B" strokeOpacity="0.45" strokeWidth="1.5" />
          <path d="M300 55 C 235 70 205 130 150 190" fill="none" stroke="#E3A92B" strokeOpacity="0.25" strokeWidth="1.2" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="pointer-events-none absolute -left-1 -top-1 h-24 w-24"
        >
          <path d="M0 96 C 8 40 40 8 96 0" fill="none" stroke="#E3A92B" strokeOpacity="0.75" strokeWidth="2" />
          <path d="M0 72 C 6 32 32 6 72 0" fill="none" stroke="#E3A92B" strokeOpacity="0.35" strokeWidth="1.2" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 300 120"
          className="pointer-events-none absolute -bottom-6 -left-6 h-28 w-72"
        >
          <path d="M0 120 V40 C 60 60 120 100 190 120 Z" fill="#1B2F7E" fillOpacity="0.5" />
          <path d="M0 55 C 70 75 130 105 200 120" fill="none" stroke="#E3A92B" strokeOpacity="0.35" strokeWidth="1.2" />
        </svg>

        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-gold text-gold">
              <Crown size={22} />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-gold">Member card</p>
              <p className="font-display text-2xl font-semibold leading-tight text-white">{cafeName}</p>
            </div>
          </div>
          {isPreview && (
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
              Preview
            </span>
          )}
        </div>

        <div className="relative mt-7 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-widest text-gold">Member</p>
            <p className="truncate font-display text-3xl font-bold text-white">{customerName}</p>
            <p className="mt-3 text-xs font-medium uppercase tracking-widest text-gold">Membership ID</p>
            <p className="font-mono text-sm tracking-wider text-white">{membershipId}</p>
          </div>
          <div className="shrink-0 text-center">
            <button
              type="button"
              onClick={() => setEnlarged(true)}
              aria-label="Show a larger QR code"
              className="rounded-2xl border-2 border-gold bg-white p-1 shadow-soft"
            >
              <QrImage
                text={membershipId}
                alt={`QR code for membership ${membershipId}`}
                className="h-24 w-24"
                margin={2}
              />
            </button>
            <p className="mt-2 text-lg font-semibold text-white">
              {stamps} <span className="text-gold">/</span> {stampsRequired}
            </p>
          </div>
        </div>

        <div className="relative mt-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-widest text-gold">Stamps</p>
          <div className="flex flex-wrap gap-2">
            {slots.map((i) => (
              <span
                key={i}
                className={`flex h-8 w-8 items-center justify-center rounded-full border-2 ${
                  i < stamps
                    ? 'border-gold bg-gold text-navy-900'
                    : 'border-paper/40 text-paper/50'
                }`}
              >
                <Coffee size={15} />
              </span>
            ))}
          </div>
        </div>

        {footer && <div className="relative mt-6">{footer}</div>}
      </div>

      {enlarged && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Membership QR code"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/80 p-4"
          onClick={() => setEnlarged(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl border-2 border-gold bg-white p-6 text-center"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close"
              className="absolute right-3 top-3 rounded-full p-2 text-ink hover:bg-mist"
              onClick={() => setEnlarged(false)}
            >
              <X size={18} />
            </button>
            <p className="font-display text-xl font-semibold text-navy-900">{customerName}</p>
            <QrImage
              text={membershipId}
              alt={`Large QR code for membership ${membershipId}`}
              className="mx-auto my-4 aspect-square w-full max-w-[18rem]"
              margin={2}
            />
            <p className="font-mono text-sm tracking-wider text-ink">{membershipId}</p>
            <p className="mt-2 text-xs text-ink/60">Show this to the team to collect stamps.</p>
          </div>
        </div>
      )}
    </>
  )
}
