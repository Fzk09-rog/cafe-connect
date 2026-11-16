import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MapPin, Phone, Clock, Gift, Sparkles, Share2 } from 'lucide-react'
import { getCafeBySlug } from '../lib/demoCafes'
import MembershipCard from '../components/MembershipCard'
import RegistrationForm from '../components/RegistrationForm'
import type { RegistrationInput } from '../components/RegistrationForm'
import ComingSoon from '../components/ComingSoon'
import NotFoundPage from './NotFoundPage'

export default function CafePage() {
  const { slug } = useParams()
  const cafe = getCafeBySlug(slug)
  const [previewName, setPreviewName] = useState<string | null>(null)

  if (!cafe) return <NotFoundPage />

  function handleRegister(data: RegistrationInput) {
    setPreviewName(data.name)
  }

  return (
    <div>
      <section className="border-b border-sand/60 bg-gradient-to-b from-beige/70 to-cream">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-coffee-600 font-display text-2xl font-bold text-cream shadow-soft">
            {cafe.name.charAt(0)}
          </div>
          <h1 className="text-3xl font-bold sm:text-5xl">{cafe.name}</h1>
          <p className="mt-2 text-coffee-700">{cafe.tagline}</p>
          <p className="mt-5 max-w-xl text-charcoal/80">{cafe.welcome}</p>
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
        {previewName ? (
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">Your membership card</h2>
            <MembershipCard
              cafeName={cafe.name}
              customerName={previewName}
              membershipId="PREVIEW-0000"
              stamps={0}
              stampsRequired={cafe.loyalty.stampsRequired}
              isPreview
            />
            <p className="text-sm text-charcoal/65">
              This is a preview only. A real membership ID will be issued once registration is
              connected in Phase 2.
            </p>
            <div className="flex flex-wrap gap-3">
              <ComingSoon>Add to Apple Wallet</ComingSoon>
              <ComingSoon>Add to Google Wallet</ComingSoon>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPreviewName(null)}
              >
                Start over
              </button>
            </div>
          </section>
        ) : (
          <section className="surface">
            <h2 className="text-2xl font-semibold">Join {cafe.name}</h2>
            <p className="mb-5 mt-1 text-sm text-charcoal/70">
              Get your digital membership card in a few seconds.
            </p>
            <RegistrationForm cafeName={cafe.name} onSubmit={handleRegister} />
          </section>
        )}

        <section className="surface">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Sparkles size={20} className="text-coffee-500" /> {cafe.loyalty.title}
          </h2>
          <p className="mt-2 text-sm text-charcoal/75">{cafe.loyalty.description}</p>
          <p className="mt-3 rounded-2xl bg-beige/70 px-4 py-3 text-sm font-medium text-coffee-700">
            Collect {cafe.loyalty.stampsRequired} stamps: {cafe.loyalty.reward}
          </p>
        </section>

        <section className="surface">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Gift size={20} className="text-coffee-500" /> Current offers
          </h2>
          <ul className="mt-3 space-y-3">
            {cafe.offers.map((offer) => (
              <li key={offer.id} className="rounded-2xl border border-sand/70 p-4">
                <p className="font-medium text-coffee-900">{offer.title}</p>
                <p className="mt-1 text-sm text-charcoal/70">{offer.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="surface">
          <h2 className="text-xl font-semibold">Visit us</h2>
          <ul className="mt-3 space-y-3 text-sm text-charcoal/80">
            <li className="flex items-start gap-3">
              <MapPin size={18} className="mt-0.5 shrink-0 text-coffee-500" />
              {cafe.address}
            </li>
            <li className="flex items-start gap-3">
              <Phone size={18} className="mt-0.5 shrink-0 text-coffee-500" />
              {cafe.phone}
            </li>
            <li className="flex items-start gap-3">
              <Clock size={18} className="mt-0.5 shrink-0 text-coffee-500" />
              {cafe.hours}
            </li>
          </ul>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 text-sm text-charcoal/60">
          <span className="inline-flex items-center gap-2">
            <Share2 size={16} /> Sharing links arrives with real membership cards (Phase 3).
          </span>
          <Link to="/" className="text-coffee-600 underline">
            Powered by CafeConnect
          </Link>
        </div>
      </div>
    </div>
  )
}
