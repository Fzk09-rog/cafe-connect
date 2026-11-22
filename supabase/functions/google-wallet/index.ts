// CafeConnect | Edge Function "google-wallet"
// Creates the "Save to Google Wallet" link for a member's card and keeps the
// pass up to date. Runs on Supabase's servers; secret keys never reach the website.

import { createClient } from 'npm:@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const SITE_URL = (Deno.env.get('SITE_URL') ?? '').replace(/\/+$/, '')
const ISSUER_ID = (Deno.env.get('GOOGLE_WALLET_ISSUER_ID') ?? '').trim()
// Uses its own key if you add one, otherwise the same Firebase key file.
const ACCOUNT_JSON =
  Deno.env.get('GOOGLE_WALLET_SERVICE_ACCOUNT') ?? Deno.env.get('FIREBASE_SERVICE_ACCOUNT') ?? ''

const WALLET_API = 'https://walletobjects.googleapis.com/walletobjects/v1'
const WALLET_SCOPE = 'https://www.googleapis.com/auth/wallet_object.issuer'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const CODE = /^CC-[A-Z0-9]{8}$/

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

// Reads the service-account secret, even if pasting turned "\n" into real line breaks.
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
  if (client_email && private_key && project_id) return { client_email, private_key, project_id }
  return null
}

async function signRs256(account: ServiceAccount, signingInput: string): Promise<string> {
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
    new TextEncoder().encode(signingInput),
  )
  return base64url(signature)
}

async function signJwt(account: ServiceAccount, claims: Record<string, unknown>): Promise<string> {
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const body = base64url(JSON.stringify(claims))
  return `${header}.${body}.${await signRs256(account, `${header}.${body}`)}`
}

async function getAccessToken(account: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const assertion = await signJwt(account, {
    iss: account.client_email,
    scope: WALLET_SCOPE,
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })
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

async function walletRequest(
  method: string,
  path: string,
  accessToken: string,
  body?: unknown,
): Promise<Response> {
  return await fetch(`${WALLET_API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

async function briefText(response: Response): Promise<string> {
  try {
    return (await response.text()).replace(/\s+/g, ' ').slice(0, 300)
  } catch {
    return ''
  }
}

interface CafeRow {
  name: string
  slug: string
  stamps_required: number
  latitude: number | null
  longitude: number | null
  loyalty_reward: string | null
  is_active: boolean
}

// The database may return a joined row as an object or a one-item list.
function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

function classIdFor(cafe: CafeRow): string {
  return `${ISSUER_ID}.loyalty_${cafe.slug.replace(/[^a-z0-9-]/g, '')}`
}

function buildClass(cafe: CafeRow): Record<string, unknown> {
  const body: Record<string, unknown> = {
    issuerName: cafe.name,
    programName: `${cafe.name} Loyalty`,
    programLogo: {
      sourceUri: { uri: `${SITE_URL}/icon-512.png` },
      contentDescription: { defaultValue: { language: 'en-US', value: `${cafe.name} logo` } },
    },
    hexBackgroundColor: '#0D1B55',
    homepageUri: { uri: `${SITE_URL}/`, description: cafe.name },
  }
  if (cafe.latitude !== null && cafe.longitude !== null) {
    body.locations = [{ latitude: Number(cafe.latitude), longitude: Number(cafe.longitude) }]
  }
  return body
}

async function ensureClass(accessToken: string, cafe: CafeRow): Promise<void> {
  const classId = classIdFor(cafe)
  const base = buildClass(cafe)
  const patch = await walletRequest('PATCH', `/loyaltyClass/${encodeURIComponent(classId)}`, accessToken, base)
  if (patch.ok) return
  if (patch.status !== 404) {
    throw new Error(`class_update_failed: ${patch.status} ${await briefText(patch)}`)
  }
  const create = await walletRequest('POST', '/loyaltyClass', accessToken, {
    ...base,
    id: classId,
    reviewStatus: 'UNDER_REVIEW',
  })
  if (!create.ok) throw new Error(`class_create_failed: ${create.status} ${await briefText(create)}`)
}

function stampBalance(stamps: number, required: number): Record<string, unknown> {
  return { label: 'Stamps', balance: { string: `${stamps} / ${required}` } }
}

interface MemberRow {
  id: string
  membership_code: string
  stamps: number
  status: string
  customers: { name: string } | { name: string }[] | null
  cafes: CafeRow | CafeRow[] | null
}

const MEMBER_COLUMNS =
  'id,membership_code,stamps,status,customers(name),cafes(name,slug,stamps_required,latitude,longitude,loyalty_reward,is_active)'

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

// deno-lint-ignore no-explicit-any
type Admin = any

async function handle(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders() })
  if (req.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405)
  if (!SUPABASE_URL || !SERVICE_KEY || !SITE_URL || !ISSUER_ID || !ACCOUNT_JSON) {
    return reply({ error: 'not_configured' }, 500)
  }

  let payload: { action?: unknown; token?: unknown; cafe_id?: unknown; code?: unknown }
  try {
    payload = await req.json()
  } catch {
    return reply({ error: 'invalid_input' }, 400)
  }
  const action = typeof payload.action === 'string' ? payload.action : ''
  if (!['save', 'deactivate', 'update'].includes(action)) return reply({ error: 'invalid_input' }, 400)

  const account = parseServiceAccount(ACCOUNT_JSON)
  if (!account) {
    console.error('bad_service_account: the key file secret could not be read')
    return reply({ error: 'bad_service_account' }, 500)
  }

  const admin: Admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // ---------- SAVE: the customer taps "Save to Google Wallet" ----------
  if (action === 'save') {
    const token = typeof payload.token === 'string' ? payload.token : ''
    if (!UUID.test(token)) return reply({ error: 'not_found' }, 404)
    const hash = await sha256Hex(token)
    const { data, error } = await admin
      .from('memberships')
      .select(MEMBER_COLUMNS)
      .eq('access_token_hash', hash)
      .maybeSingle()
    if (error) {
      console.error('database_error: member lookup:', error.message)
      return reply({ error: 'database_error' }, 500)
    }
    const member = data as MemberRow | null
    const cafe = one(member?.cafes)
    const customer = one(member?.customers)
    if (!member || member.status !== 'active' || !cafe || !cafe.is_active || !customer) {
      return reply({ error: 'not_found' }, 404)
    }

    let accessToken: string
    try {
      accessToken = await getAccessToken(account)
      await ensureClass(accessToken, cafe)
    } catch (err) {
      console.error('wallet_setup_failed:', err instanceof Error ? err.message : 'unknown')
      return reply({ error: 'wallet_setup_failed' }, 500)
    }

    const objectId = `${ISSUER_ID}.${member.membership_code}`
    const object: Record<string, unknown> = {
      id: objectId,
      classId: classIdFor(cafe),
      state: 'ACTIVE',
      accountId: member.membership_code,
      accountName: customer.name,
      barcode: { type: 'QR_CODE', value: member.membership_code, alternateText: member.membership_code },
      loyaltyPoints: stampBalance(member.stamps, cafe.stamps_required),
    }
    if (cafe.loyalty_reward) {
      object.textModulesData = [{ id: 'reward', header: 'Reward', body: cafe.loyalty_reward }]
    }

    const now = Math.floor(Date.now() / 1000)
    const jwt = await signJwt(account, {
      iss: account.client_email,
      aud: 'google',
      typ: 'savetowallet',
      iat: now,
      origins: [SITE_URL],
      payload: { loyaltyObjects: [object] },
    })

    const { error: recordError } = await admin.from('wallet_passes').upsert(
      { membership_id: member.id, provider: 'google', pass_identifier: objectId, status: 'issued' },
      { onConflict: 'membership_id,provider' },
    )
    if (recordError) console.error('record_failed:', recordError.message)

    return reply({ url: `https://pay.google.com/gp/v/save/${jwt}` }, 200)
  }

  // ---------- DEACTIVATE: the customer deletes their data ----------
  if (action === 'deactivate') {
    const token = typeof payload.token === 'string' ? payload.token : ''
    if (!UUID.test(token)) return reply({ ok: true }, 200)
    const hash = await sha256Hex(token)
    const { data: member } = await admin
      .from('memberships')
      .select('id')
      .eq('access_token_hash', hash)
      .maybeSingle()
    if (!member) return reply({ ok: true }, 200)
    const { data: pass } = await admin
      .from('wallet_passes')
      .select('pass_identifier')
      .eq('membership_id', member.id)
      .eq('provider', 'google')
      .maybeSingle()
    if (pass?.pass_identifier) {
      try {
        const accessToken = await getAccessToken(account)
        const response = await walletRequest(
          'PATCH',
          `/loyaltyObject/${encodeURIComponent(pass.pass_identifier)}`,
          accessToken,
          { state: 'INACTIVE' },
        )
        if (!response.ok) console.error('deactivate_failed:', response.status, await briefText(response))
      } catch (err) {
        console.error('deactivate_failed:', err instanceof Error ? err.message : 'unknown')
      }
    }
    return reply({ ok: true }, 200)
  }

  // ---------- UPDATE: staff added stamps or redeemed a reward ----------
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim()
  if (!jwt) return reply({ error: 'unauthorized' }, 401)
  const { data: userData, error: userError } = await admin.auth.getUser(jwt)
  if (userError || !userData?.user) return reply({ error: 'unauthorized' }, 401)

  const cafeId = typeof payload.cafe_id === 'string' ? payload.cafe_id : ''
  const code = typeof payload.code === 'string' ? payload.code.trim().toUpperCase() : ''
  if (!UUID.test(cafeId) || !CODE.test(code)) return reply({ error: 'invalid_input' }, 400)

  const { data: roles, error: rolesError } = await admin
    .from('cafe_admins')
    .select('role,cafe_id')
    .eq('user_id', userData.user.id)
  if (rolesError) {
    console.error('database_error: roles query:', rolesError.message)
    return reply({ error: 'database_error' }, 500)
  }
  const allowed = (roles ?? []).some(
    (r: { role: string; cafe_id: string | null }) =>
      r.role === 'super_admin' || (r.role === 'cafe_owner' && r.cafe_id === cafeId),
  )
  if (!allowed) return reply({ error: 'forbidden' }, 403)

  const { data: row, error: rowError } = await admin
    .from('memberships')
    .select(MEMBER_COLUMNS)
    .eq('cafe_id', cafeId)
    .eq('membership_code', code)
    .maybeSingle()
  if (rowError) {
    console.error('database_error: member lookup:', rowError.message)
    return reply({ error: 'database_error' }, 500)
  }
  const member = row as MemberRow | null
  const cafe = one(member?.cafes)
  if (!member || !cafe) return reply({ updated: false }, 200)

  const { data: pass } = await admin
    .from('wallet_passes')
    .select('pass_identifier')
    .eq('membership_id', member.id)
    .eq('provider', 'google')
    .maybeSingle()
  if (!pass?.pass_identifier) return reply({ updated: false }, 200)

  try {
    const accessToken = await getAccessToken(account)
    const response = await walletRequest(
      'PATCH',
      `/loyaltyObject/${encodeURIComponent(pass.pass_identifier)}`,
      accessToken,
      { loyaltyPoints: stampBalance(member.stamps, cafe.stamps_required) },
    )
    if (!response.ok) {
      console.error('update_failed:', response.status, await briefText(response))
      return reply({ updated: false }, 200)
    }
    return reply({ updated: true }, 200)
  } catch (err) {
    console.error('update_failed:', err instanceof Error ? err.message : 'unknown')
    return reply({ updated: false }, 200)
  }
}

Deno.serve(async (req: Request): Promise<Response> => {
  try {
    return await handle(req)
  } catch (error) {
    console.error('unexpected_error:', error instanceof Error ? error.message : 'unknown')
    return reply({ error: 'send_failed' }, 500)
  }
})
