import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import GoogleG from './GoogleG'
import { createGoogleWalletLink, isGoogleWalletEnabled } from '../lib/wallet'

export default function GoogleWalletButton({ token }: { token: string | null }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  // Until Google Wallet is switched on, show an honest, inactive button.
  if (!isGoogleWalletEnabled) {
    return (
      <span
        aria-disabled="true"
        className="inline-flex cursor-not-allowed items-center gap-2 rounded-full border border-dashed border-gold/70 bg-white/90 px-5 py-2.5 text-sm font-medium text-navy-700/70"
      >
        <GoogleG className="h-4 w-4 opacity-60" /> Google Wallet
        <span className="rounded-full bg-frost px-2 py-0.5 text-xs">Coming soon</span>
      </span>
    )
  }

  async function save() {
    if (!token || busy) return
    setBusy(true)
    setProblem(null)
    const result = await createGoogleWalletLink(token)
    setBusy(false)
    if (result.ok) window.location.assign(result.url)
    else setProblem(result.message)
  }

  return (
    <div>
      <button
        type="button"
        onClick={save}
        disabled={busy || !token}
        className="inline-flex items-center gap-2 rounded-full border-2 border-gold bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 shadow-soft transition hover:bg-gold/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-navy-900 disabled:opacity-60"
      >
        {busy ? <Loader2 size={18} className="animate-spin" /> : <GoogleG className="h-5 w-5" />}
        Save to Google Wallet
      </button>
      {problem && <p role="alert" className="mt-2 text-sm text-red-200">{problem}</p>}
    </div>
  )
}
