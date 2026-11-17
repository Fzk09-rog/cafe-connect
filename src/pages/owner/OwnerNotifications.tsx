import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { BellRing, Loader2, Send } from 'lucide-react'
import {
  fetchCampaigns,
  fetchPushSubscriberCount,
  sendCampaign,
} from '../../lib/dashboardApi'
import type { CampaignRow } from '../../lib/dashboardApi'
import { formatDateTime } from '../../lib/format'
import { isPushConfigured } from '../../lib/push'
import { SITE_NAME } from '../../lib/config'
import Spinner from '../../components/Spinner'
import { useOwner } from './OwnerLayout'

const TITLE_MAX = 60
const BODY_MAX = 180

export default function OwnerNotifications() {
  const { cafe } = useOwner()
  const [subscribers, setSubscribers] = useState<number | null>(null)
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([])
  const [failed, setFailed] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchPushSubscriberCount(cafe.id), fetchCampaigns(cafe.id)])
      .then(([count, list]) => {
        if (cancelled) return
        setSubscribers(count)
        setCampaigns(list)
        setFailed(false)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [cafe.id, reloadKey])

  async function handleSend(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setMessage(null)
    setProblem(null)

    const cleanTitle = title.trim()
    const cleanBody = body.trim()
    if (cleanTitle.length < 1 || cleanTitle.length > TITLE_MAX) {
      setProblem(`The title must be 1 to ${TITLE_MAX} characters.`)
      return
    }
    if (cleanBody.length < 1 || cleanBody.length > BODY_MAX) {
      setProblem(`The message must be 1 to ${BODY_MAX} characters.`)
      return
    }
    if (!subscribers) {
      setProblem('Nobody has turned on notifications yet, so there is no one to send to.')
      return
    }
    const sure = window.confirm(
      `Send this message to ${subscribers} customer${subscribers === 1 ? '' : 's'} now? It cannot be taken back.`,
    )
    if (!sure) return

    setBusy(true)
    try {
      const result = await sendCampaign(cafe.id, cleanTitle, cleanBody)
      if (result.ok) {
        if (result.total === 0) {
          setProblem('Nobody has turned on notifications yet, so nothing was sent.')
        } else {
          setMessage(
            `Sent to ${result.total}: ${result.delivered} delivered${
              result.failed > 0 ? `, ${result.failed} could not be reached` : ''
            }.`,
          )
          setTitle('')
          setBody('')
        }
        setReloadKey((k) => k + 1)
      } else {
        setProblem(result.message)
      }
    } catch {
      setProblem('Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (failed) {
    return <p className="surface text-sm text-red-800">We couldn't load this page. Please refresh.</p>
  }
  if (subscribers === null) return <Spinner />

  return (
    <div className="space-y-5">
      <section className="surface">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Send a notification</h2>
            <p className="mt-1 max-w-xl text-sm text-charcoal/70">
              Messages go only to customers who turned notifications on and still accept offers. They
              appear on the customer's phone even when the website is closed.
            </p>
          </div>
          <div className="rounded-2xl bg-beige px-4 py-3 text-center">
            <p className="font-display text-3xl font-bold text-coffee-900">{subscribers}</p>
            <p className="text-xs text-charcoal/65">can receive messages</p>
          </div>
        </div>

        {!isPushConfigured && (
          <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Notifications are not switched on for this website yet, so customers cannot subscribe. The
            website administrator needs to finish the Firebase setup.
          </p>
        )}

        <form onSubmit={handleSend} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="n-title" className="label">
              Title <span className="font-normal text-charcoal/50">({title.length}/{TITLE_MAX})</span>
            </label>
            <input
              id="n-title"
              className="field"
              maxLength={TITLE_MAX}
              placeholder="Your favourite coffee is waiting!"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="n-body" className="label">
              Message <span className="font-normal text-charcoal/50">({body.length}/{BODY_MAX})</span>
            </label>
            <textarea
              id="n-body"
              className="field min-h-[96px]"
              maxLength={BODY_MAX}
              placeholder={`Visit ${SITE_NAME} today and enjoy our weekend offer.`}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>

          {(title.trim() !== '' || body.trim() !== '') && (
            <div className="flex items-start gap-3 rounded-2xl border border-sand bg-white p-4 shadow-soft">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-coffee-600 text-cream">
                <BellRing size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-charcoal/50">{SITE_NAME} · now</p>
                <p className="break-words text-sm font-semibold text-coffee-900">{title.trim() || 'Title'}</p>
                <p className="break-words text-sm text-charcoal/75">{body.trim() || 'Message'}</p>
              </div>
            </div>
          )}

          {message && <p role="status" className="rounded-xl bg-beige px-4 py-3 text-sm text-coffee-700">{message}</p>}
          {problem && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{problem}</p>}

          <button type="submit" className="btn-primary" disabled={busy || subscribers === 0}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            Send to {subscribers} customer{subscribers === 1 ? '' : 's'}
          </button>
          <p className="text-xs text-charcoal/55">You can send up to 3 messages in any 24 hours.</p>
        </form>
      </section>

      <section className="surface">
        <h2 className="text-lg font-semibold">Recent messages</h2>
        {campaigns.length === 0 ? (
          <p className="mt-3 text-sm text-charcoal/65">You haven't sent any messages yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-sand/60">
            {campaigns.map((c) => (
              <li key={c.id} className="py-3 text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-medium text-coffee-900">{c.title}</p>
                  <p className="text-xs text-charcoal/55">{formatDateTime(c.created_at)}</p>
                </div>
                <p className="mt-0.5 text-charcoal/70">{c.body}</p>
                <p className="mt-1 text-xs text-charcoal/55">
                  {c.delivered} of {c.recipients} delivered
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
