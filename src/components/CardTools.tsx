import { useState } from 'react'
import { Link2, Trash2, BellRing, Loader2 } from 'lucide-react'
import { deleteMyMembership, forgetToken, setMarketingConsent } from '../lib/api'
import type { MemberCard } from '../lib/api'
import PushControl from './PushControl'

interface CardToolsProps {
  card: MemberCard
  token: string | null
  onConsentChanged: (value: boolean) => void
  onDeleted: () => void
}

export default function CardTools({ card, token, onConsentChanged, onDeleted }: CardToolsProps) {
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

  return (
    <section className="surface space-y-5">
      <h2 className="text-xl font-semibold">Manage my card</h2>

      <div>
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-coffee-600"
            checked={card.marketing_consent}
            disabled={consentBusy || !token}
            onChange={(e) => changeConsent(e.target.checked)}
          />
          <span className="flex items-start gap-2">
            <BellRing size={16} className="mt-0.5 shrink-0 text-coffee-500" />
            <span>
              Send me offers and updates from {card.cafe_name}. You can switch this off any time.
            </span>
          </span>
        </label>
        {consentError && <p className="mt-2 text-sm text-red-700">{consentError}</p>}
      </div>

      <PushControl token={token} marketingConsent={card.marketing_consent} onConsentChanged={onConsentChanged} />

      <div>
        <button type="button" className="btn-secondary" onClick={copyPrivateLink} disabled={!token}>
          <Link2 size={16} /> Copy my private card link
        </button>
        {linkMessage && <p className="mt-2 text-sm text-charcoal/70">{linkMessage}</p>}
        {shownLink && (
          <input
            readOnly
            value={shownLink}
            className="field mt-2 font-mono text-xs"
            onFocus={(e) => e.currentTarget.select()}
          />
        )}
        <p className="mt-2 text-xs text-charcoal/55">
          Anyone with this link can open your card, so don't post it publicly.
        </p>
      </div>

      <div className="border-t border-sand/70 pt-4">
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
    </section>
  )
}
