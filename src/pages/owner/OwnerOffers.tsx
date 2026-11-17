import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { ImagePlus, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import {
  OFFER_IMAGE_MAX_BYTES,
  OFFER_IMAGE_TYPES,
  deleteOffer,
  fetchOwnerOffers,
  removeOfferImage,
  saveOffer,
  setOfferPublished,
  uploadOfferImage,
} from '../../lib/dashboardApi'
import type { OwnerOffer } from '../../lib/dashboardApi'
import { formatDate } from '../../lib/format'
import Spinner from '../../components/Spinner'
import { useOwner } from './OwnerLayout'

type Status = 'Draft' | 'Scheduled' | 'Live' | 'Expired'

function todayInIndia(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

function offerStatus(offer: OwnerOffer): Status {
  if (!offer.is_published) return 'Draft'
  const today = todayInIndia()
  if (offer.starts_at && offer.starts_at > today) return 'Scheduled'
  if (offer.ends_at && offer.ends_at < today) return 'Expired'
  return 'Live'
}

const badgeStyle: Record<Status, string> = {
  Draft: 'bg-sand/70 text-coffee-700',
  Scheduled: 'bg-amber-100 text-amber-900',
  Live: 'bg-green-100 text-green-900',
  Expired: 'bg-red-100 text-red-800',
}

interface OfferFormProps {
  cafeId: string
  initial: OwnerOffer | null
  onSaved: () => void
  onCancel: () => void
}

function OfferForm({ cafeId, initial, onSaved, onCancel }: OfferFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [startsAt, setStartsAt] = useState(initial?.starts_at ?? '')
  const [endsAt, setEndsAt] = useState(initial?.ends_at ?? '')
  const [published, setPublished] = useState(initial?.is_published ?? false)
  const [existingImage, setExistingImage] = useState<string | null>(initial?.image_url ?? null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  useEffect(() => {
    if (!file) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const chosen = e.target.files?.[0] ?? null
    setProblem(null)
    if (!chosen) {
      setFile(null)
      return
    }
    if (!OFFER_IMAGE_TYPES.includes(chosen.type)) {
      setProblem('Please choose a JPG, PNG or WebP picture.')
      e.target.value = ''
      return
    }
    if (chosen.size > OFFER_IMAGE_MAX_BYTES) {
      setProblem('That picture is bigger than 2 MB. Please choose a smaller one.')
      e.target.value = ''
      return
    }
    setFile(chosen)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setProblem(null)

    const cleanTitle = title.trim()
    if (cleanTitle.length < 2 || cleanTitle.length > 80) {
      setProblem('The title must be 2 to 80 characters.')
      return
    }
    if (description.trim().length > 400) {
      setProblem('The description can be at most 400 characters.')
      return
    }
    if (startsAt !== '' && endsAt !== '' && endsAt < startsAt) {
      setProblem('The end date cannot be before the start date.')
      return
    }

    setBusy(true)
    let uploadedUrl: string | null = null
    try {
      if (file) uploadedUrl = await uploadOfferImage(cafeId, file)
      const finalImage = uploadedUrl ?? existingImage
      const message = await saveOffer(cafeId, initial?.id ?? null, {
        title: cleanTitle,
        description: description.trim(),
        image_url: finalImage,
        starts_at: startsAt === '' ? null : startsAt,
        ends_at: endsAt === '' ? null : endsAt,
        is_published: published,
      })
      if (message) {
        if (uploadedUrl) await removeOfferImage(uploadedUrl)
        setProblem(message)
        return
      }
      // Tidy up the picture that is no longer used.
      if (initial?.image_url && initial.image_url !== finalImage) {
        await removeOfferImage(initial.image_url)
      }
      onSaved()
    } catch {
      if (uploadedUrl) await removeOfferImage(uploadedUrl)
      setProblem('Something went wrong while saving. Please check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  const shownImage = preview ?? existingImage

  return (
    <form onSubmit={handleSubmit} noValidate className="surface space-y-4">
      <h2 className="text-xl font-semibold">{initial ? 'Edit offer' : 'New offer'}</h2>

      <div>
        <label htmlFor="o-title" className="label">Title</label>
        <input id="o-title" className="field" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div>
        <label htmlFor="o-desc" className="label">Description <span className="font-normal text-charcoal/50">(optional)</span></label>
        <textarea id="o-desc" className="field min-h-[88px]" maxLength={400} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="o-start" className="label">Starts on <span className="font-normal text-charcoal/50">(optional)</span></label>
          <input id="o-start" type="date" className="field" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        </div>
        <div>
          <label htmlFor="o-end" className="label">Ends on <span className="font-normal text-charcoal/50">(optional)</span></label>
          <input id="o-end" type="date" className="field" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </div>
      </div>

      <div>
        <span className="label">Picture <span className="font-normal text-charcoal/50">(optional, JPG, PNG or WebP, up to 2 MB)</span></span>
        {shownImage && (
          <img src={shownImage} alt="Offer preview" className="mb-3 h-40 w-full rounded-2xl object-cover sm:w-72" />
        )}
        <div className="flex flex-wrap items-center gap-3">
          <label className="btn-secondary cursor-pointer">
            <ImagePlus size={16} /> {shownImage ? 'Change picture' : 'Add picture'}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handleFile} />
          </label>
          {shownImage && (
            <button
              type="button"
              className="text-sm text-red-700 underline"
              onClick={() => {
                setFile(null)
                setExistingImage(null)
              }}
            >
              Remove picture
            </button>
          )}
        </div>
      </div>

      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-0.5 h-4 w-4 accent-coffee-600" checked={published} onChange={(e) => setPublished(e.target.checked)} />
        <span>Publish this offer so customers can see it (within its dates).</span>
      </label>

      {problem && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{problem}</p>}

      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? (
            <>
              <Loader2 size={16} className="animate-spin" /> Saving…
            </>
          ) : (
            'Save offer'
          )}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export default function OwnerOffers() {
  const { cafe } = useOwner()
  const [offers, setOffers] = useState<OwnerOffer[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [editing, setEditing] = useState<'new' | OwnerOffer | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetchOwnerOffers(cafe.id)
      .then((data) => {
        if (!cancelled) {
          setOffers(data)
          setFailed(false)
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [cafe.id, reloadKey])

  const reload = () => setReloadKey((k) => k + 1)

  async function togglePublished(offer: OwnerOffer) {
    setNotice(null)
    try {
      const ok = await setOfferPublished(offer.id, !offer.is_published)
      if (!ok) setNotice("That change wasn't saved. You may not have permission.")
      reload()
    } catch {
      setNotice('Something went wrong. Please try again.')
    }
  }

  async function handleDelete(offer: OwnerOffer) {
    if (!window.confirm(`Delete the offer "${offer.title}"? This cannot be undone.`)) return
    setNotice(null)
    try {
      const ok = await deleteOffer(offer.id)
      if (ok) {
        await removeOfferImage(offer.image_url)
        setNotice('Offer deleted.')
      } else {
        setNotice("That offer couldn't be deleted.")
      }
      reload()
    } catch {
      setNotice('Something went wrong. Please try again.')
    }
  }

  if (failed) return <p className="surface text-sm text-red-800">We couldn't load your offers. Please refresh.</p>
  if (!offers) return <Spinner />

  if (editing) {
    return (
      <OfferForm
        cafeId={cafe.id}
        initial={editing === 'new' ? null : editing}
        onSaved={() => {
          setEditing(null)
          setNotice('Offer saved.')
          reload()
        }}
        onCancel={() => setEditing(null)}
      />
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Offers and promotions</h2>
          <p className="text-sm text-charcoal/65">Customers see an offer only while it is published and inside its dates.</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => { setNotice(null); setEditing('new') }}>
          <Plus size={16} /> New offer
        </button>
      </div>

      {notice && <p role="status" className="rounded-2xl bg-beige px-4 py-3 text-sm text-coffee-700">{notice}</p>}

      {offers.length === 0 ? (
        <p className="surface text-sm text-charcoal/65">No offers yet. Create your first one with "New offer".</p>
      ) : (
        <ul className="space-y-4">
          {offers.map((offer) => {
            const status = offerStatus(offer)
            return (
              <li key={offer.id} className="surface !p-0 overflow-hidden">
                {offer.image_url && (
                  <img src={offer.image_url} alt="" loading="lazy" className="h-40 w-full object-cover" />
                )}
                <div className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="font-display text-lg font-semibold text-coffee-900">{offer.title}</p>
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${badgeStyle[status]}`}>{status}</span>
                  </div>
                  {offer.description && <p className="mt-1 text-sm text-charcoal/70">{offer.description}</p>}
                  {(offer.starts_at || offer.ends_at) && (
                    <p className="mt-2 text-xs text-charcoal/55">
                      {offer.starts_at ? `From ${formatDate(offer.starts_at)}` : 'Starts immediately'}
                      {offer.ends_at ? ` · until ${formatDate(offer.ends_at)}` : ' · no end date'}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" className="btn-secondary !px-4 !py-2" onClick={() => togglePublished(offer)}>
                      {offer.is_published ? 'Unpublish' : 'Publish'}
                    </button>
                    <button type="button" className="btn-secondary !px-4 !py-2" onClick={() => { setNotice(null); setEditing(offer) }}>
                      <Pencil size={14} /> Edit
                    </button>
                    <button type="button" className="btn-secondary !px-4 !py-2 !text-red-700" onClick={() => handleDelete(offer)}>
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
