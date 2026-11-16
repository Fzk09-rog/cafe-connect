import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MapPin, Phone, Clock, Gift, Sparkles, Share2, Loader2, ShieldCheck } from 'lucide-react'
import {
  fetchCafe,
  fetchOffers,
  forgetToken,
  getMyCard,
  loadSavedToken,
  messageForError,
  registerMember,
  saveToken,
} from '../lib/api'
import type { Cafe, CafeOffer, MemberCard } from '../lib/api'
import { isSupabaseConfigured } from '../lib/supabase'
import MembershipCard from '../components/MembershipCard'
import RegistrationForm from '../components/RegistrationForm'
import type { RegistrationInput } from '../components/RegistrationForm'
import ComingSoon from '../components/ComingSoon'
import NotFoundPage from './NotFoundPage'

type LoadState = 'loading' | 'ready' | 'notfound' | 'error'

export default function CafePage() {
  const { slug } = useParams()
  const [state, setState] = useState<LoadState>('loading')
  const [cafe, setCafe] = useState<Cafe | null>(null)
  const [offers, setOffers] = useState<CafeOffer[]>([])
  const [card, setCard] = useState<MemberCard | null>(null)
  const [alreadyRegistered, setAlreadyRegistered] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setState('loading')
    setCard(null)
    setAlreadyRegistered(false)

    async function load() {
      if (!slug || !isSupabaseConfigured) {
        if (!cancelled) setState('error')
        return
      }
      try {
        const found = await fetchCafe(slug)
        if (cancelled) return
        if (!found) {
          setState('notfound')
          return
        }
        const [offerList, token] = [await fetchOffers(found.id), loadSavedToken(found.slug)]
        let savedCard: MemberCard | null = null
        if (token) {
          savedCard = await getMyCard(token)
          if (!savedCard) forgetToken(found.slug)
        }
        if (cancelled) return
        setCafe(found)
        setOffers(offerList)
        setCard(savedCard)
        setState('ready')
      } catch {
        if (!cancelled) setState('error')
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [slug, reloadKey])

  if (state === 'loading') {
    return (
      <div className="flex items-center justify-center gap-3 px-4 py-24 text-coffee-700">
        <Loader2 className="animate-spin" size={22} /> Loading café…
      </div>
    )
  }

  if (state === 'notfound') return <NotFoundPage />

  if (state === 'error' || !cafe) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-3xl font-bold">We couldn't load this café</h1>
        <p className="mt-3 text-charcoal/75">
          {isSupabaseConfigured
            ? 'Please check your internet connection and try again.'
            : 'The website is not connected to its database yet.'}
        </p>
        <button type="button" className="btn-primary mt-8" onClick={() => setReloadKey((k) => k + 1)}>
          Try again
        </button>
      </div>
    )
  }

  const currentCafe = cafe

  const handleRegister = async (data: RegistrationInput): Promise<string | null> => {
    try {
      const result = await registerMember({ slug: currentCafe.slug, ...data })
      if (result.status === 'created') {
        saveToken(currentCafe.slug, result.access_token)
        setCard({
          membership_code: result.membership_code,
          customer_name: result.customer_name,
          cafe_name: result.cafe_name,
          stamps: result.stamps,
          stamps_required: result.stamps_required,
        })
        setAlreadyRegistered(false)
        return null
      }
      if (result.status === 'already_registered') {
        setAlreadyRegistered(true)
        return null
      }
      return messageForError(result.code)
    } catch {
      return 'Something went wrong. Please check your internet connection and try again.'
    }
  }

  const removeCardFromDevice = () => {
    forgetToken(currentCafe.slug)
    setCard(null)
  }

  return (
    <div>
      <section className="border-b border-sand/60 bg-gradient-to-b from-beige/70 to-cream">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-coffee-600 font-display text-2xl font-bold text-cream shadow-soft">
            {currentCafe.name.charAt(0)}
          </div>
          <h1 className="text-3xl font-bold sm:text-5xl">{currentCafe.name}</h1>
          {currentCafe.tagline && <p className="mt-2 text-coffee-700">{currentCafe.tagline}</p>}
          {currentCafe.welcome_message && (
            <p className="mt-5 max-w-xl text-charcoal/80">{currentCafe.welcome_message}</p>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
        {card ? (
          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">Your membership card</h2>
            <MembershipCard
              cafeName={card.cafe_name}
              customerName={card.customer_name}
              membershipId={card.membership_code}
              stamps={card.stamps}
              stampsRequired={card.stamps_required}
            />
            <p className="flex items-start gap-2 text-sm text-charcoal/65">
              <ShieldCheck size={16} className="mt-0.5 shrink-0" />
              Your card is saved in this browser. Show your membership ID at the counter to collect
              stamps.
            </p>
            <div className="flex flex-wrap gap-3">
              <ComingSoon>Add to Apple Wallet</ComingSoon>
              <ComingSoon>Add to Google Wallet</ComingSoon>
              <button type="button" className="btn-secondary" onClick={removeCardFromDevice}>
                Remove card from this device
              </button>
            </div>
          </section>
        ) : alreadyRegistered ? (
          <section className="surface space-y-3">
            <h2 className="text-2xl font-semibold">You're already a member</h2>
            <p className="text-sm text-charcoal/75">
              Those details are already registered with {currentCafe.name}. To protect your
              privacy, we can't show a card on a new device yet. Open this page on the phone or
              browser you first joined with, or ask the café team for help.
            </p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setAlreadyRegistered(false)}
            >
              Try different details
            </button>
          </section>
        ) : (
          <section className="surface">
            <h2 className="text-2xl font-semibold">Join {currentCafe.name}</h2>
            <p className="mb-5 mt-1 text-sm text-charcoal/70">
              Get your digital membership card in a few seconds.
            </p>
            <RegistrationForm cafeName={currentCafe.name} onSubmit={handleRegister} />
          </section>
        )}

        <section className="surface">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Sparkles size={20} className="text-coffee-500" /> {currentCafe.loyalty_title}
          </h2>
          {currentCafe.loyalty_description && (
            <p className="mt-2 text-sm text-charcoal/75">{currentCafe.loyalty_description}</p>
          )}
          <p className="mt-3 rounded-2xl bg-beige/70 px-4 py-3 text-sm font-medium text-coffee-700">
            Collect {currentCafe.stamps_required} stamps
            {currentCafe.loyalty_reward ? `: ${currentCafe.loyalty_reward}` : ''}
          </p>
        </section>

        <section className="surface">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Gift size={20} className="text-coffee-500" /> Current offers
          </h2>
          {offers.length === 0 ? (
            <p className="mt-3 text-sm text-charcoal/65">No offers right now. Check back soon!</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {offers.map((offer) => (
                <li key={offer.id} className="rounded-2xl border border-sand/70 p-4">
                  <p className="font-medium text-coffee-900">{offer.title}</p>
                  {offer.description && (
                    <p className="mt-1 text-sm text-charcoal/70">{offer.description}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="surface">
          <h2 className="text-xl font-semibold">Visit us</h2>
          <ul className="mt-3 space-y-3 text-sm text-charcoal/80">
            {currentCafe.address && (
              <li className="flex items-start gap-3">
                <MapPin size={18} className="mt-0.5 shrink-0 text-coffee-500" />
                {currentCafe.address}
              </li>
            )}
            {currentCafe.phone && (
              <li className="flex items-start gap-3">
                <Phone size={18} className="mt-0.5 shrink-0 text-coffee-500" />
                {currentCafe.phone}
              </li>
            )}
            {currentCafe.opening_hours && (
              <li className="flex items-start gap-3">
                <Clock size={18} className="mt-0.5 shrink-0 text-coffee-500" />
                {currentCafe.opening_hours}
              </li>
            )}
          </ul>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 text-sm text-charcoal/60">
          <span className="inline-flex items-center gap-2">
            <Share2 size={16} /> Sharing links arrives in Phase 3.
          </span>
          <Link to="/" className="text-coffee-600 underline">
            Powered by CafeConnect
          </Link>
        </div>
      </div>
    </div>
  )
}
