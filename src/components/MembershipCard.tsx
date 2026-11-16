import { Coffee, QrCode } from 'lucide-react'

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

  return (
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
        <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl bg-cream/10 text-center text-cream/70">
          <QrCode size={26} />
          <span className="mt-1 text-[10px] leading-tight">QR in<br />Phase 6</span>
        </div>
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
  )
}
