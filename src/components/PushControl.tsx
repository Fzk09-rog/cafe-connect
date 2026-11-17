import { useEffect, useState } from 'react'
import { Bell, BellOff, Loader2, Share, X } from 'lucide-react'
import {
  checkPushSupport,
  disablePush,
  enablePush,
  hasStoredPushToken,
  listenForeground,
  notificationPermission,
  refreshPushRegistration,
} from '../lib/push'
import type { ForegroundMessage } from '../lib/push'
import { setMarketingConsent } from '../lib/api'
import { SITE_NAME } from '../lib/config'

interface PushControlProps {
  token: string | null
  marketingConsent: boolean
  onConsentChanged: (value: boolean) => void
}

export default function PushControl({ token, marketingConsent, onConsentChanged }: PushControlProps) {
  const support = checkPushSupport()
  const [enabled, setEnabled] = useState(() => support === 'ok' && hasStoredPushToken())
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [incoming, setIncoming] = useState<ForegroundMessage | null>(null)

  useEffect(() => {
    if (!enabled || !token) return
    let cancelled = false
    refreshPushRegistration(token).then((ok) => {
      if (!ok && !cancelled) setEnabled(false)
    })
    return () => {
      cancelled = true
    }
  }, [enabled, token])

  useEffect(() => {
    if (!enabled) return
    let stop: (() => void) | null = null
    let cancelled = false
    listenForeground((incomingMessage) => setIncoming(incomingMessage)).then((unsubscribe) => {
      if (cancelled) unsubscribe()
      else stop = unsubscribe
    })
    return () => {
      cancelled = true
      if (stop) stop()
    }
  }, [enabled])

  // Nothing is shown when notifications are not set up for this website.
  if (support === 'not-configured') return null

  if (support === 'ios-install') {
    return (
      <div className="rounded-2xl bg-beige/60 p-4 text-sm text-charcoal/80">
        <p className="flex items-center gap-2 font-medium text-coffee-900">
          <Bell size={16} /> Notifications on iPhone
        </p>
        <p className="mt-1">
          First tap <Share size={14} className="inline align-text-bottom" /> <strong>Share</strong>, then{' '}
          <strong>Add to Home Screen</strong>. Open {SITE_NAME} from your Home Screen and come back to this
          card to turn notifications on.
        </p>
      </div>
    )
  }

  if (support === 'unsupported') {
    return (
      <p className="rounded-2xl bg-beige/60 p-4 text-sm text-charcoal/75">
        This browser can't receive {SITE_NAME} notifications. They work in Chrome on Android, and on
        iPhones once {SITE_NAME} is added to the Home Screen.
      </p>
    )
  }

  const blocked = notificationPermission() === 'denied' && !enabled

  async function turnOn() {
    if (!token || busy) return
    setBusy(true)
    setMessage(null)
    setProblem(null)
    try {
      if (!marketingConsent) {
        const ok = await setMarketingConsent(token, true)
        if (!ok) {
          setProblem('We could not update your offers choice. Please try again.')
          return
        }
        onConsentChanged(true)
      }
      const result = await enablePush(token)
      if (result.ok) {
        setEnabled(true)
        setMessage(`Notifications are on. ${SITE_NAME} can now send you offers on this phone.`)
      } else if (result.reason === 'denied') {
        setProblem('Notifications are blocked for this site. Allow them in your browser settings, then try again.')
      } else if (result.reason === 'dismissed') {
        setProblem('No problem. You can turn notifications on whenever you like.')
      } else if (result.reason === 'unsupported') {
        setProblem("This phone or browser can't receive notifications here.")
      } else {
        setProblem('Something went wrong. Please try again.')
      }
    } catch {
      setProblem('Something went wrong. Please check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  async function turnOff() {
    if (!token || busy) return
    setBusy(true)
    setMessage(null)
    setProblem(null)
    await disablePush(token)
    setEnabled(false)
    setMessage('Notifications are off on this phone.')
    setBusy(false)
  }

  return (
    <div className="space-y-3">
      {incoming && (
        <div role="status" className="flex items-start justify-between gap-3 rounded-2xl bg-coffee-600 p-4 text-cream">
          <div>
            <p className="font-medium">{incoming.title}</p>
            <p className="mt-0.5 text-sm text-cream/85">{incoming.body}</p>
          </div>
          <button type="button" aria-label="Dismiss message" onClick={() => setIncoming(null)}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {enabled ? (
          <button type="button" className="btn-secondary" onClick={turnOff} disabled={busy || !token}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : <BellOff size={16} />}
            Turn off notifications on this phone
          </button>
        ) : (
          <button type="button" className="btn-secondary" onClick={turnOn} disabled={busy || !token || blocked}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Bell size={16} />}
            Turn on notifications
          </button>
        )}
      </div>

      {!enabled && !blocked && (
        <p className="text-xs text-charcoal/55">
          Turning notifications on also turns on offers from {SITE_NAME}. You can switch both off any time.
        </p>
      )}
      {blocked && (
        <p className="text-sm text-red-800">
          Notifications are blocked for this site. Allow them in your browser settings to turn them on.
        </p>
      )}
      {message && <p role="status" className="text-sm text-coffee-700">{message}</p>}
      {problem && <p role="alert" className="text-sm text-red-800">{problem}</p>}
    </div>
  )
}
