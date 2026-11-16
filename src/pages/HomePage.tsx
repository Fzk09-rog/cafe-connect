import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { QrCode, UserPlus, Gift, BellRing, ArrowRight } from 'lucide-react'
import { listDemoCafes } from '../lib/api'
import { isSupabaseConfigured } from '../lib/supabase'

const steps = [
  {
    icon: QrCode,
    title: 'Scan at the counter',
    text: 'Customers scan the café QR code. No app to download.',
  },
  {
    icon: UserPlus,
    title: 'Join in seconds',
    text: 'A short form, no password, and a digital membership card.',
  },
  {
    icon: Gift,
    title: 'Collect rewards',
    text: 'Stamps, offers and member perks that bring people back.',
  },
]

export default function HomePage() {
  const [cafes, setCafes] = useState<{ slug: string; name: string }[]>([])

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let cancelled = false
    listDemoCafes()
      .then((list) => {
        if (!cancelled) setCafes(list)
      })
      .catch(() => {
        // The homepage still works without the sample list.
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div>
      <section className="mx-auto max-w-5xl px-4 pb-12 pt-12 sm:px-6 sm:pt-20">
        <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-beige px-3 py-1 text-xs font-medium text-coffee-700">
          <BellRing size={14} /> Loyalty that feels like your café
        </p>
        <h1 className="max-w-2xl text-4xl font-bold leading-tight sm:text-6xl">
          Turn first-time visitors into regulars.
        </h1>
        <p className="mt-5 max-w-xl text-base text-charcoal/75 sm:text-lg">
          CafeConnect gives every café a digital membership card customers can open in seconds,
          with no separate app to install.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/cafe/dailybrew" className="btn-primary">
            See a sample café <ArrowRight size={16} />
          </Link>
          <Link to="/owner" className="btn-secondary">
            Owner login
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-12 sm:px-6">
        <h2 className="mb-6 text-2xl font-semibold sm:text-3xl">How it works</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }) => (
            <div key={title} className="surface">
              <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-beige text-coffee-600">
                <Icon size={22} />
              </span>
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm text-charcoal/70">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <div className="surface bg-beige/50">
          <h2 className="text-xl font-semibold">Honest about location features</h2>
          <p className="mt-2 text-sm text-charcoal/75">
            A website cannot track someone's location in the background. Where phones support it,
            wallet passes and opt-in notifications can help customers remember a café nearby. We
            will only offer what each device genuinely supports, always with permission.
          </p>
        </div>

        {cafes.length > 0 && (
          <>
            <h2 className="mb-4 mt-10 text-xl font-semibold">Sample café pages</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {cafes.map((cafe) => (
                <Link
                  key={cafe.slug}
                  to={`/cafe/${cafe.slug}`}
                  className="surface flex items-center justify-between transition hover:-translate-y-0.5"
                >
                  <span>
                    <span className="block font-display text-lg font-semibold text-coffee-900">
                      {cafe.name}
                    </span>
                    <span className="text-sm text-charcoal/65">/cafe/{cafe.slug}</span>
                  </span>
                  <ArrowRight size={18} className="text-coffee-600" />
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
