import { useEffect, useState } from 'react'
import { MapPin, Phone, Clock, Gift, Sparkles, Share2, Loader2, ShieldCheck, Trash2 } from 'lucide-react'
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
import { SINGLE_CAFE_SLUG } from '../lib/config'
import { formatDate } from '../lib/format'
import MembershipCard from '../components/MembershipCard'
import RegistrationForm from '../components/RegistrationForm'
import type { RegistrationInput } from '../components/RegistrationForm'
import RecoverForm from '../components/RecoverForm'
import CardTools from '../components/CardTools'
import GoogleWalletButton from '../components/GoogleWalletButton'
import SectionTitle from '../components/SectionTitle'
import NotFoundPage from './NotFoundPage'

type LoadState = 'loading' | 'ready' | 'notfound' | 'error'

export default function CafePage() {
  const slug = SINGLE_CAFE_SLUG
  const [state, setState] = useState<LoadState>('loading')
  const [cafe, setCafe] = useState<Cafe | null>(null)
  const [offers, setOffers] = useState<CafeOffer[]>([])
  const [card, setCard] = useState<MemberCard | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [alreadyRegistered, setAlreadyRegistered] = useState(false)
  const [showRecover, setShowRecover] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [shareMessage, setShareMessage] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setState('loading')
    setCard(null)
    setToken(null)
    setAlreadyRegistered(false)
    setShowRecover(false)
    setNotice(null)

    async function load() {
      if (!isSupabaseConfigured) {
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
        const offerList = await fetchOffers(found.id)
        const savedToken = loadSavedToken(found.slug)
        let savedCard: MemberCard | null = null
        if (savedToken) {
          savedCard = await getMyCard(savedToken)
          if (!savedCard) forgetToken(found.slug)
        }
        if (cancelled) return
        setCafe(found)
        setOffers(offerList)
        setCard(savedCard)
        setToken(savedCard ? savedToken : null)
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
      <div className="flex items-center justify-center gap-3 px-4 py-24 text-navy-700">
        <Loader2 className="animate-spin" size={22} /> Loading café…
      </div>
    )
  }

  if (state === 'notfound') return <NotFoundPage />

  if (state === 'error' || !cafe) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-3xl font-bold">We couldn't load this café</h1>
        <p className="mt-3 text-ink/75">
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
        setToken(result.access_token)
        setCard({
          membership_code: result.membership_code,
          customer_name: result.customer_name,
          cafe_name: result.cafe_name,
          cafe_slug: currentCafe.slug,
          stamps: result.stamps,
          stamps_required: result.stamps_required,
          marketing_consent: data.marketingConsent,
        })
        setAlreadyRegistered(false)
        setNotice(null)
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

  const handleRecovered = (recovered: MemberCard, newToken: string) => {
    saveToken(currentCafe.slug, newToken)
    setToken(newToken)
    setCard(recovered)
    setShowRecover(false)
    setAlreadyRegistered(false)
    setNotice(null)
  }

  const removeCardFromDevice = () => {
    forgetToken(currentCafe.slug)
    setCard(null)
    setToken(null)
  }

  const handleDeleted = () => {
    setCard(null)
    setToken(null)
    setNotice('Your membership and data have been deleted.')
  }

  const shareCafe = async () => {
    const url = `${window.location.origin}/`
    setShareMessage(null)
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: currentCafe.name,
          text: `Join the ${currentCafe.name} membership`,
          url,
        })
        return
      }
      await navigator.clipboard.writeText(url)
      setShareMessage('Link copied!')
    } catch {
      // The person closed the share sheet, or copying was blocked. Show the link instead.
      setShareMessage(url)
    }
  }

  return (
    <div>
      <section className="border-b border-frost/60">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-700 font-display text-3xl font-bold text-white shadow-soft ring-1 ring-gold/70">
            {currentCafe.name.charAt(0)}
          </div>
          <h1 className="text-3xl font-bold sm:text-5xl">{currentCafe.name}</h1>
          {currentCafe.tagline && <p className="mt-2 text-navy-700">{currentCafe.tagline}</p>}
          {currentCafe.welcome_message && (
            <p className="mt-5 max-w-xl text-ink/80">{currentCafe.welcome_message}</p>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
        {notice && (
          <p role="status" className="rounded-2xl bg-mist px-4 py-3 text-sm text-navy-700">
            {notice}
          </p>
        )}

        {card ? (
          <>
            <section className="space-y-4">
              <SectionTitle>Your membership card</SectionTitle>
              <MembershipCard
                cafeName={card.cafe_name}
                customerName={card.customer_name}
                membershipId={card.membership_code}
                stamps={card.stamps}
                stampsRequired={card.stamps_required}
                footer={
                  <>
                    <GoogleWalletButton token={token} />
                    <div className="mt-5 border-t border-gold/60 pt-4">
                      <button
                        type="button"
                        onClick={removeCardFromDevice}
                        className="inline-flex items-center gap-2 text-sm font-medium text-red-300 underline"
                      >
                        <Trash2 size={18} /> Remove card from this device
                      </button>
                    </div>
                  </>
                }
              />
              <p className="flex items-start gap-2 text-sm text-ink/65">
                <ShieldCheck size={16} className="mt-0.5 shrink-0" />
                Your card is saved in this browser. Show your membership ID at the counter to
                collect stamps.
              </p>
            </section>
            <CardTools
              card={card}
              token={token}
              address={currentCafe.address}
              phone={currentCafe.phone}
              hours={currentCafe.opening_hours}
              onConsentChanged={(value) =>
                setCard((current) => (current ? { ...current, marketing_consent: value } : current))
              }
              onDeleted={handleDeleted}
            />
          </>
        ) : showRecover ? (
          <RecoverForm
            cafeName={currentCafe.name}
            cafeSlug={currentCafe.slug}
            onRecovered={handleRecovered}
            onCancel={() => setShowRecover(false)}
          />
        ) : alreadyRegistered ? (
          <section className="surface space-y-3">
            <h2 className="text-2xl font-semibold">You're already a member</h2>
            <p className="text-sm text-ink/75">
              Those details are already registered with {currentCafe.name}. To protect your
              privacy we don't show the card automatically. If you have your membership ID, you
              can recover your card.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setAlreadyRegistered(false)
                  setShowRecover(true)
                }}
              >
                Recover my card
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setAlreadyRegistered(false)}
              >
                Try different details
              </button>
            </div>
          </section>
        ) : (
          <section className="surface">
            <h2 className="text-2xl font-semibold">Join {currentCafe.name}</h2>
            <p className="mb-5 mt-1 text-sm text-ink/70">
              Get your digital membership card in a few seconds.
            </p>
            <RegistrationForm cafeName={currentCafe.name} onSubmit={handleRegister} />
            <button
              type="button"
              className="mt-5 text-sm font-medium text-navy-600 underline"
              onClick={() => setShowRecover(true)}
            >
              Already a member on another phone? Recover your card
            </button>
          </section>
        )}

        <section className="surface">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Sparkles size={20} className="text-navy-500" /> {currentCafe.loyalty_title}
          </h2>
          {currentCafe.loyalty_description && (
            <p className="mt-2 text-sm text-ink/75">{currentCafe.loyalty_description}</p>
          )}
          <p className="mt-3 rounded-2xl bg-mist/70 px-4 py-3 text-sm font-medium text-navy-700">
            Collect {currentCafe.stamps_required} stamps
            {currentCafe.loyalty_reward ? `: ${currentCafe.loyalty_reward}` : ''}
          </p>
        </section>

        <section className="surface">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Gift size={20} className="text-navy-500" /> Current offers
          </h2>
          {offers.length === 0 ? (
            <p className="mt-3 text-sm text-ink/65">No offers right now. Check back soon!</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {offers.map((offer) => (
                <li key={offer.id} className="overflow-hidden rounded-2xl border border-frost/70">
                  {offer.image_url && (
                    <img
                      src={offer.image_url}
                      alt={offer.title}
                      loading="lazy"
                      className="h-44 w-full object-cover"
                    />
                  )}
                  <div className="p-4">
                    <p className="font-medium text-navy-900">{offer.title}</p>
                    {offer.description && (
                      <p className="mt-1 text-sm text-ink/70">{offer.description}</p>
                    )}
                    {offer.ends_at && (
                      <p className="mt-2 text-xs text-navy-600">Valid until {formatDate(offer.ends_at)}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {!card && (
          <section className="surface">
            <h2 className="text-xl font-semibold">Visit us</h2>
            <ul className="mt-3 space-y-3 text-sm text-ink/80">
              {currentCafe.address && (
                <li className="flex items-start gap-3">
                  <MapPin size={18} className="mt-0.5 shrink-0 text-navy-500" />
                  {currentCafe.address}
                </li>
              )}
              {currentCafe.phone && (
                <li className="flex items-start gap-3">
                  <Phone size={18} className="mt-0.5 shrink-0 text-navy-500" />
                  {currentCafe.phone}
                </li>
              )}
              {currentCafe.opening_hours && (
                <li className="flex items-start gap-3">
                  <Clock size={18} className="mt-0.5 shrink-0 text-navy-500" />
                  {currentCafe.opening_hours}
                </li>
              )}
            </ul>
          </section>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 text-sm text-ink/60">
          <div>
            <button type="button" className="btn-secondary" onClick={shareCafe}>
              <Share2 size={16} /> Share this café
            </button>
            {shareMessage && <p className="mt-2 break-all text-xs">{shareMessage}</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
