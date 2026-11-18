// CafeConnect | Edge Function "send-push"
// Sends a push notification from the cafe team to customers who opted in.
// Runs on Supabase's servers. The secret keys it uses never reach the website.

import { createClient } from 'npm:@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const SITE_URL = (Deno.env.get('SITE_URL') ?? '').replace(/\/+$/, '')
const SERVICE_ACCOUNT_JSON = Deno.env.get('FIREBASE_SERVICE_ACCOUNT') ?? ''

const MAX_RECIPIENTS = 500
const MAX_CAMPAIGNS_PER_DAY = 3
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': SITE_URL,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

function reply(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(), 'Content-Type': 'application/json' },
  })
}

function base64url(input: ArrayBuffer | string): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : new Uint8Array(input)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

interface ServiceAccount {
  client_email: string
  private_key: string
  project_id: string
}

// Reads the service-account secret. It also copes with the common case where
// pasting turned the "\n" markers inside the private key into real line breaks.
function parseServiceAccount(raw: string): ServiceAccount | null {
  const text = raw.trim()
  try {
    const parsed = JSON.parse(text)
    if (parsed && parsed.client_email && parsed.private_key && parsed.project_id) {
      return parsed as ServiceAccount
    }
  } catch {
    // fall through to the forgiving reader below
  }
  const pick = (name: string): string | null => {
    const match = text.match(new RegExp(`"${name}"\\s*:\\s*"([^"]*)"`))
    return match ? match[1] : null
  }
  const client_email = pick('client_email')
  const private_key = pick('private_key')
  const project_id = pick('project_id')
  if (client_email && private_key && project_id) {
    return { client_email, private_key, project_id }
  }
  return null
}

async function getAccessToken(account: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claims = base64url(
    JSON.stringify({
      iss: account.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    }),
  )
  const pem = account.private_key
    .replace(/\\n/g, '')
    .replace(/-----BEGIN PRIVATE KEY-----/, '')
    .replace(/-----END PRIVATE KEY-----/, '')
    .replace(/\s+/g, '')
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0))
  const key = await crypto.subtle.importKey(
    'pkcs8',
    der,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(`${header}.${claims}`),
  )
  const assertion = `${header}.${claims}.${base64url(signature)}`

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  })
  if (!response.ok) {
    let reason = ''
    try {
      const failure = await response.json()
      reason = `${failure.error ?? ''} ${failure.error_description ?? ''}`.trim()
    } catch {
      reason = ''
    }
    throw new Error(`google_rejected: ${reason}`)
  }
  const json = await response.json()
  if (!json.access_token) throw new Error('google_rejected: no access token')
  return json.access_token as string
}

type SendOutcome = 'delivered' | 'invalid' | 'failed'

async function sendOne(
  account: ServiceAccount,
  accessToken: string,
  token: string,
  title: string,
  body: string,
): Promise<SendOutcome> {
  try {
    const response = await fetch(
      `https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: {
            token,
            notification: { title, body },
            webpush: {
              fcm_options: { link: `${SITE_URL}/` },
              notification: { icon: `${SITE_URL}/icon-192.png` },
            },
          },
        }),
      },
    )
    if (response.ok) return 'delivered'
    // 404 / UNREGISTERED means the phone no longer wants messages.
    let detail = ''
    try {
      detail = JSON.stringify(await response.json())
    } catch {
      detail = ''
    }
    if (response.status === 404 || detail.includes('UNREGISTERED') || detail.includes('INVALID_ARGUMENT')) {
      return 'invalid'
    }
    return 'failed'
  } catch {
    return 'failed'
  }
}

async function handle(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders() })
  if (req.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405)
  if (!SUPABASE_URL || !SERVICE_KEY || !SITE_URL || !SERVICE_ACCOUNT_JSON) {
    return reply({ error: 'not_configured' }, 500)
  }

  // 1. Who is calling?
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim()
  if (!jwt) return reply({ error: 'unauthorized' }, 401)

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data: userData, error: userError } = await admin.auth.getUser(jwt)
  if (userError || !userData?.user) return reply({ error: 'unauthorized' }, 401)
  const userId = userData.user.id

  // 2. What do they want to send?
  let payload: { cafe_id?: unknown; title?: unknown; body?: unknown }
  try {
    payload = await req.json()
  } catch {
    return reply({ error: 'invalid_input' }, 400)
  }
  const cafeId = typeof payload.cafe_id === 'string' ? payload.cafe_id : ''
  const title = typeof payload.title === 'string' ? payload.title.trim() : ''
  const body = typeof payload.body === 'string' ? payload.body.trim() : ''
  if (
    !UUID.test(cafeId) ||
    title.length < 1 || title.length > 60 ||
    body.length < 1 || body.length > 180
  ) {
    return reply({ error: 'invalid_input' }, 400)
  }

  // 3. Are they allowed to send for this cafe?
  const { data: roles, error: rolesError } = await admin
    .from('cafe_admins')
    .select('role,cafe_id')
    .eq('user_id', userId)
  if (rolesError) {
    console.error('database_error: roles query:', rolesError.message)
    return reply({ error: 'database_error' }, 500)
  }
  const allowed = (roles ?? []).some(
    (r: { role: string; cafe_id: string | null }) =>
      r.role === 'super_admin' || (r.role === 'cafe_owner' && r.cafe_id === cafeId),
  )
  if (!allowed) return reply({ error: 'forbidden' }, 403)

  // 4. Not too many messages per day
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const { count, error: countError } = await admin
    .from('push_campaigns')
    .select('id', { count: 'exact', head: true })
    .eq('cafe_id', cafeId)
    .gte('created_at', since)
  if (countError) {
    console.error('database_error: campaigns query:', countError.message)
    return reply({ error: 'database_error' }, 500)
  }
  if ((count ?? 0) >= MAX_CAMPAIGNS_PER_DAY) return reply({ error: 'daily_limit' }, 429)

  // 5. Who has opted in? (notifications ON and still accepting offers)
  const { data: subs, error: subsError } = await admin
    .from('notification_subscriptions')
    .select('id,fcm_token,memberships!inner(marketing_consent,status)')
    .eq('cafe_id', cafeId)
    .eq('is_active', true)
    .eq('memberships.marketing_consent', true)
    .eq('memberships.status', 'active')
    .limit(MAX_RECIPIENTS)
  if (subsError) {
    console.error('database_error: subscribers query:', subsError.message)
    return reply({ error: 'database_error' }, 500)
  }
  const recipients = (subs ?? []) as { id: string; fcm_token: string }[]
  if (recipients.length === 0) return reply({ total: 0, delivered: 0, failed: 0 }, 200)

  // 6. Send through Firebase
  const account = parseServiceAccount(SERVICE_ACCOUNT_JSON)
  if (!account) {
    console.error('bad_service_account: could not find client_email, private_key and project_id in the secret')
    return reply({ error: 'bad_service_account' }, 500)
  }
  let accessToken: string
  try {
    accessToken = await getAccessToken(account)
  } catch (error) {
    console.error('google_auth_failed:', error instanceof Error ? error.message : 'unknown')
    return reply({ error: 'google_auth_failed' }, 500)
  }

  let delivered = 0
  let failed = 0
  const invalidIds: string[] = []
  for (let i = 0; i < recipients.length; i += 10) {
    const batch = recipients.slice(i, i + 10)
    const results = await Promise.all(
      batch.map((r) => sendOne(account, accessToken, r.fcm_token, title, body)),
    )
    results.forEach((outcome, index) => {
      if (outcome === 'delivered') delivered += 1
      else {
        failed += 1
        if (outcome === 'invalid') invalidIds.push(batch[index].id)
      }
    })
  }

  // 7. Tidy up dead phones and keep a record (without any tokens)
  if (invalidIds.length > 0) {
    await admin.from('notification_subscriptions').delete().in('id', invalidIds)
  }
  await admin.from('push_campaigns').insert({
    cafe_id: cafeId,
    sent_by: userId,
    title,
    body,
    recipients: recipients.length,
    delivered,
    failed,
  })

  return reply({ total: recipients.length, delivered, failed }, 200)
}

Deno.serve(async (req: Request): Promise<Response> => {
  try {
    return await handle(req)
  } catch (error) {
    console.error('unexpected_error:', error instanceof Error ? error.message : 'unknown')
    return reply({ error: 'send_failed' }, 500)
  }
})
