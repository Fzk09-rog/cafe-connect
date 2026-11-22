import { useState } from 'react'
import { Clock, Copy, CreditCard, Loader2, MapPin, Phone, Trash2 } from 'lucide-react'
import { deleteMyMembership, forgetToken, setMarketingConsent } from '../lib/api'
import type { MemberCard } from '../lib/api'
import { deactivateGoogleWalletPass } from '../lib/wallet'
import PushControl from './PushControl'

interface CardToolsProps {
  card: MemberCard
  token: string | null
  address: string | null
  phone: string | null
  hours: string | null
  onConsentChanged: (value: boolean) => void
  onDeleted: () => void
}

export default function CardTools({
  card,
  token,
  address,
  phone,
  hours,
  onConsentChanged,
  onDeleted,
}: CardToolsProps) {
  const [linkMessage, setLinkMessage] = useState<string | null>(null)
  const [shownLink, setShownLink] = useState<string | null>(null)
  const [consentBusy, setConsentBusy] = useState(false)
  const [consentError, setConsentError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  async function copyPrivateLink() {
    if (!token) return
    const link = `${window.location.origin}/card/${token}`
    try {
      await navigator.clipboard.writeText(link)
      setLinkMessage('Private link copied. Keep it safe, it opens your card on any phone.')
      setShownLink(null)
    } catch {
      setShownLink(link)
      setLinkMessage('Copy this private link and keep it safe:')
    }
  }

  async function changeConsent(value: boolean) {
    if (!token) return
    setConsentBusy(true)
    setConsentError(null)
    try {
      const ok = await setMarketingConsent(token, value)
      if (ok) onConsentChanged(value)
      else setConsentError('We could not update this. Please recover your card and try again.')
    } catch {
      setConsentError('Something went wrong. Please try again.')
    } finally {
      setConsentBusy(false)
    }
  }

  async function confirmDelete() {
    if (!token) return
    setDeleting(true)
    setDeleteError(null)
    try {
      // If the card was saved to Google Wallet, mark that pass inactive first.
      await deactivateGoogleWalletPass(token)
      const ok = await deleteMyMembership(token)
      if (ok) {
        forgetToken(card.cafe_slug)
        onDeleted()
        return
      }
      setDeleteError('We could not find this membership. Try recovering your card first.')
    } catch {
      setDeleteError('Something went wrong. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  const info = [
    { icon: MapPin, text: address },
    { icon: Phone, text: phone },
    { icon: Clock, text: hours },
  ].filter((item) => item.text)

  return (
    <section className="surface space-y-5">
      <div>
        <h2 className="flex items-center gap-3 text-xl font-semibold">
          <CreditCard size={26} className="text-navy-700" aria-hidden="true" /> Manage my card
        </h2>
        <p className="mt-1 text-sm text-ink/70">
          Send me offers and updates from {card.cafe_name}. You can unselect this at any time.
        </p>
      </div>

      <div>
        <label className="flex items-center gap-3 text-sm font-medium text-navy-900">
          <input
            type="checkbox"
            className="h-5 w-5 rounded accent-navy-700"
            checked={card.marketing_consent}
            disabled={consentBusy || !token}
            onChange={(e) => changeConsent(e.target.checked)}
          />
          Send me offers and updates
        </label>
        {consentError && <p className="mt-2 text-sm text-red-700">{consentError}</p>}
      </div>

      <PushControl token={token} marketingConsent={card.marketing_consent} onConsentChanged={onConsentChanged} />

      <div>
        <button type="button" className="btn-secondary" onClick={copyPrivateLink} disabled={!token}>
          <Copy size={16} /> Copy my private card link
        </button>
        {linkMessage && <p className="mt-2 text-sm text-ink/70">{linkMessage}</p>}
        {shownLink && (
          <input
            readOnly
            value={shownLink}
            className="field mt-2 font-mono text-xs"
            onFocus={(e) => e.currentTarget.select()}
          />
        )}
        <p className="mt-2 text-xs text-ink/55">
          Anyone with this link can open your card, so don't post it publicly.
        </p>
      </div>

      <div className="border-t border-frost pt-4">
        {!confirming ? (
          <button
            type="button"
            className="inline-flex items-center gap-2 text-sm font-medium text-red-700 underline"
            onClick={() => setConfirming(true)}
          >
            <Trash2 size={16} /> Delete my membership and data
          </button>
        ) : (
          <div className="rounded-2xl bg-red-50 p-4">
            <p className="text-sm text-red-900">
              Delete your {card.cafe_name} membership and your stamps? This cannot be undone.
            </p>
            {deleteError && <p className="mt-2 text-sm text-red-800">{deleteError}</p>}
            <div className="mt-3 flex flex-wrap gap-3">
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-red-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? <Loader2 size={16} className="animate-spin" /> : null}
                Yes, delete everything
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setConfirming(false)}
                disabled={deleting}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {info.length > 0 && (
        <div className="grid gap-4 border-t border-frost pt-4 text-sm text-navy-900 sm:grid-cols-3 sm:gap-0">
          {info.map(({ icon: Icon, text }, index) => (
            <div
              key={index}
              className={`flex items-start gap-3 sm:px-4 ${index > 0 ? 'sm:border-l sm:border-frost' : 'sm:pl-0'}`}
            >
              <Icon size={22} className="mt-0.5 shrink-0 text-navy-700" aria-hidden="true" />
              <span>{text}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
