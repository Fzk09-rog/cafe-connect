import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { fetchCafeForEdit, updateMyCafe } from '../../lib/dashboardApi'
import type { CafeFull } from '../../lib/dashboardApi'
import Spinner from '../../components/Spinner'
import { useOwner } from './OwnerLayout'

interface FormState {
  tagline: string
  welcome_message: string
  address: string
  phone: string
  website: string
  opening_hours: string
  latitude: string
  longitude: string
  loyalty_title: string
  loyalty_description: string
  loyalty_reward: string
}

function toForm(c: CafeFull): FormState {
  return {
    tagline: c.tagline ?? '',
    welcome_message: c.welcome_message ?? '',
    address: c.address ?? '',
    phone: c.phone ?? '',
    website: c.website ?? '',
    opening_hours: c.opening_hours ?? '',
    latitude: c.latitude === null ? '' : String(c.latitude),
    longitude: c.longitude === null ? '' : String(c.longitude),
    loyalty_title: c.loyalty_title,
    loyalty_description: c.loyalty_description ?? '',
    loyalty_reward: c.loyalty_reward ?? '',
  }
}

export default function OwnerProfile() {
  const { cafe } = useOwner()
  const [full, setFull] = useState<CafeFull | null>(null)
  const [form, setForm] = useState<FormState | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchCafeForEdit(cafe.id)
      .then((data) => {
        if (cancelled) return
        if (!data) {
          setFailed(true)
          return
        }
        setFull(data)
        setForm(toForm(data))
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [cafe.id])

  if (failed) return <p className="surface text-sm text-red-800">We couldn't load your café profile.</p>
  if (!form || !full) return <Spinner />

  const set = (key: keyof FormState) => (value: string) => setForm({ ...form, [key]: value })

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form || busy) return
    setMessage(null)
    setProblem(null)

    const website = form.website.trim()
    if (website !== '' && !/^https?:\/\/\S+$/i.test(website)) {
      setProblem('The website must start with http:// or https://')
      return
    }
    const latText = form.latitude.trim()
    const lngText = form.longitude.trim()
    let latitude: number | null = null
    let longitude: number | null = null
    if (latText !== '' || lngText !== '') {
      latitude = Number(latText)
      longitude = Number(lngText)
      if (
        latText === '' ||
        lngText === '' ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        Math.abs(latitude) > 90 ||
        Math.abs(longitude) > 180
      ) {
        setProblem('Enter both latitude (-90 to 90) and longitude (-180 to 180), or leave both empty.')
        return
      }
    }

    setBusy(true)
    try {
      const result = await updateMyCafe(cafe.id, {
        tagline: form.tagline,
        welcome_message: form.welcome_message,
        address: form.address,
        phone: form.phone,
        website,
        opening_hours: form.opening_hours,
        latitude,
        longitude,
        loyalty_title: form.loyalty_title,
        loyalty_description: form.loyalty_description,
        loyalty_reward: form.loyalty_reward,
      })
      if (result.status === 'ok') setMessage('Saved. Your public page now shows these details.')
      else if (result.code === 'invalid_input') setProblem('Some details are too long or not valid. Please check them.')
      else setProblem('You do not have permission to change this café.')
    } catch {
      setProblem('Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="surface space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Café profile</h2>
        <p className="mt-1 text-sm text-charcoal/70">
          Café name: <strong>{full.name}</strong> · Web address: <strong>/cafe/{full.slug}</strong> ·
          Stamps for a reward: <strong>{full.stamps_required}</strong>. To change these three, ask
          the CafeConnect administrator.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="p-tagline" className="label">Tagline</label>
          <input id="p-tagline" className="field" maxLength={120} value={form.tagline} onChange={(e) => set('tagline')(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="p-welcome" className="label">Welcome message</label>
          <textarea id="p-welcome" className="field min-h-[96px]" maxLength={500} value={form.welcome_message} onChange={(e) => set('welcome_message')(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="p-address" className="label">Address</label>
          <input id="p-address" className="field" maxLength={300} value={form.address} onChange={(e) => set('address')(e.target.value)} />
        </div>
        <div>
          <label htmlFor="p-phone" className="label">Phone</label>
          <input id="p-phone" className="field" maxLength={30} value={form.phone} onChange={(e) => set('phone')(e.target.value)} />
        </div>
        <div>
          <label htmlFor="p-website" className="label">Website</label>
          <input id="p-website" className="field" maxLength={200} placeholder="https://" value={form.website} onChange={(e) => set('website')(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="p-hours" className="label">Opening hours</label>
          <input id="p-hours" className="field" maxLength={200} placeholder="Every day, 8 AM to 10 PM" value={form.opening_hours} onChange={(e) => set('opening_hours')(e.target.value)} />
        </div>
        <div>
          <label htmlFor="p-lat" className="label">Latitude (optional)</label>
          <input id="p-lat" className="field" inputMode="decimal" placeholder="12.971600" value={form.latitude} onChange={(e) => set('latitude')(e.target.value)} />
        </div>
        <div>
          <label htmlFor="p-lng" className="label">Longitude (optional)</label>
          <input id="p-lng" className="field" inputMode="decimal" placeholder="77.594600" value={form.longitude} onChange={(e) => set('longitude')(e.target.value)} />
        </div>
        <p className="text-xs text-charcoal/55 sm:col-span-2">
          To find these, open Google Maps, right-click your café and click the two numbers shown.
        </p>
      </div>

      <div className="grid gap-4 border-t border-sand/70 pt-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <h3 className="text-lg font-semibold">Loyalty programme</h3>
        </div>
        <div>
          <label htmlFor="p-ltitle" className="label">Programme name</label>
          <input id="p-ltitle" className="field" maxLength={60} value={form.loyalty_title} onChange={(e) => set('loyalty_title')(e.target.value)} />
        </div>
        <div>
          <label htmlFor="p-lreward" className="label">Reward</label>
          <input id="p-lreward" className="field" maxLength={150} placeholder="Your 9th drink is on us" value={form.loyalty_reward} onChange={(e) => set('loyalty_reward')(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="p-ldesc" className="label">How it works</label>
          <input id="p-ldesc" className="field" maxLength={300} placeholder="Earn one stamp for every drink you buy." value={form.loyalty_description} onChange={(e) => set('loyalty_description')(e.target.value)} />
        </div>
      </div>

      {message && <p role="status" className="rounded-xl bg-beige px-4 py-3 text-sm text-coffee-700">{message}</p>}
      {problem && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{problem}</p>}

      <button type="submit" className="btn-primary" disabled={busy}>
        {busy ? (
          <>
            <Loader2 size={16} className="animate-spin" /> Saving…
          </>
        ) : (
          'Save changes'
        )}
      </button>
    </form>
  )
}
