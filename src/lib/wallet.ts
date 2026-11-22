import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from './supabase'

// Turned on with the VITE_GOOGLE_WALLET_ENABLED build variable once Google Wallet is set up.
export const isGoogleWalletEnabled = import.meta.env.VITE_GOOGLE_WALLET_ENABLED === 'true'

async function errorCode(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    try {
      const details = (await error.context.json()) as { error?: string }
      return details.error ?? ''
    } catch {
      return ''
    }
  }
  return ''
}

function friendlyMessage(code: string): string {
  if (code === 'not_found') {
    return 'We could not find your card. Please recover your card and try again.'
  }
  return 'Google Wallet is not available right now. Please try again later.'
}

export type WalletLinkResult = { ok: true; url: string } | { ok: false; message: string }

export async function createGoogleWalletLink(cardToken: string): Promise<WalletLinkResult> {
  try {
    const { data, error } = await supabase.functions.invoke('google-wallet', {
      body: { action: 'save', token: cardToken },
    })
    if (error) return { ok: false, message: friendlyMessage(await errorCode(error)) }
    const url = (data as { url?: string } | null)?.url
    // Only ever send people to Google's own save page.
    if (!url || !url.startsWith('https://pay.google.com/')) {
      return { ok: false, message: friendlyMessage('') }
    }
    return { ok: true, url }
  } catch {
    return { ok: false, message: 'Something went wrong. Please check your connection and try again.' }
  }
}

// Staff side: keeps the stamps shown in the customer's wallet up to date. Never blocks the stamp desk.
export async function updateGoogleWalletPass(cafeId: string, code: string): Promise<void> {
  if (!isGoogleWalletEnabled) return
  try {
    await supabase.functions.invoke('google-wallet', { body: { action: 'update', cafe_id: cafeId, code } })
  } catch {
    // The stamp is already saved. The wallet pass will catch up on the next stamp.
  }
}

// Customer side: marks the wallet pass inactive just before the customer deletes their data.
export async function deactivateGoogleWalletPass(cardToken: string): Promise<void> {
  if (!isGoogleWalletEnabled) return
  try {
    await supabase.functions.invoke('google-wallet', { body: { action: 'deactivate', token: cardToken } })
  } catch {
    // Deleting the data must never be blocked by this.
  }
}
