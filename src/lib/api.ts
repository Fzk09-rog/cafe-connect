import { supabase } from './supabase'

export interface Cafe {
  id: string
  slug: string
  name: string
  tagline: string | null
  welcome_message: string | null
  address: string | null
  phone: string | null
  website: string | null
  opening_hours: string | null
  loyalty_title: string
  loyalty_description: string | null
  stamps_required: number
  loyalty_reward: string | null
}

export interface CafeOffer {
  id: string
  title: string
  description: string | null
  ends_at: string | null
}

export interface MemberCard {
  membership_code: string
  customer_name: string
  cafe_name: string
  cafe_slug: string
  stamps: number
  stamps_required: number
  marketing_consent: boolean
}

export type RegisterResult =
  | {
      status: 'created'
      membership_code: string
      customer_name: string
      cafe_name: string
      stamps: number
      stamps_required: number
      access_token: string
    }
  | { status: 'already_registered'; cafe_name: string }
  | { status: 'error'; code: string }

export type RecoverResult =
  | ({ status: 'recovered'; access_token: string } & MemberCard)
  | { status: 'error'; code: string }

export interface RegisterParams {
  slug: string
  name: string
  phone: string
  email: string
  marketingConsent: boolean
  privacyConsent: boolean
}

const CAFE_COLUMNS =
  'id,slug,name,tagline,welcome_message,address,phone,website,opening_hours,loyalty_title,loyalty_description,stamps_required,loyalty_reward'

export async function fetchCafe(slug: string): Promise<Cafe | null> {
  const { data, error } = await supabase
    .from('cafes')
    .select(CAFE_COLUMNS)
    .eq('slug', slug.toLowerCase())
    .maybeSingle()
  if (error) throw error
  return (data as unknown as Cafe | null) ?? null
}

export async function fetchOffers(cafeId: string): Promise<CafeOffer[]> {
  const { data, error } = await supabase
    .from('offers')
    .select('id,title,description,ends_at')
    .eq('cafe_id', cafeId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as unknown as CafeOffer[] | null) ?? []
}

export async function listDemoCafes(): Promise<{ slug: string; name: string }[]> {
  const { data, error } = await supabase
    .from('cafes')
    .select('slug,name')
    .eq('is_demo', true)
    .order('name')
  if (error) throw error
  return (data as unknown as { slug: string; name: string }[] | null) ?? []
}

export async function registerMember(params: RegisterParams): Promise<RegisterResult> {
  const { data, error } = await supabase.rpc('register_member', {
    p_slug: params.slug,
    p_name: params.name,
    p_phone: params.phone === '' ? null : params.phone,
    p_email: params.email === '' ? null : params.email,
    p_marketing_consent: params.marketingConsent,
    p_privacy_consent: params.privacyConsent,
  })
  if (error) throw error
  return data as unknown as RegisterResult
}

export async function recoverCard(params: {
  slug: string
  code: string
  phone: string
  email: string
}): Promise<RecoverResult> {
  const { data, error } = await supabase.rpc('recover_card', {
    p_slug: params.slug,
    p_code: params.code,
    p_phone: params.phone === '' ? null : params.phone,
    p_email: params.email === '' ? null : params.email,
  })
  if (error) throw error
  return data as unknown as RecoverResult
}

export async function deleteMyMembership(token: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('delete_my_membership', { p_token: token })
  if (error) throw error
  return data === true
}

export async function setMarketingConsent(token: string, value: boolean): Promise<boolean> {
  const { data, error } = await supabase.rpc('set_marketing_consent', {
    p_token: token,
    p_value: value,
  })
  if (error) throw error
  return data === true
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function getMyCard(token: string): Promise<MemberCard | null> {
  if (!UUID_PATTERN.test(token)) return null
  const { data, error } = await supabase.rpc('get_my_card', { p_token: token })
  if (error) throw error
  return (data as unknown as MemberCard | null) ?? null
}

// ---- The card's secret key is kept in this browser only ----
function storageKey(slug: string): string {
  return `cafeconnect:card:${slug.toLowerCase()}`
}

export function loadSavedToken(slug: string): string | null {
  try {
    return window.localStorage.getItem(storageKey(slug))
  } catch {
    return null
  }
}

export function saveToken(slug: string, token: string): void {
  try {
    window.localStorage.setItem(storageKey(slug), token)
  } catch {
    // Private browsing may block storage. The card still shows for this visit.
  }
}

export function forgetToken(slug: string): void {
  try {
    window.localStorage.removeItem(storageKey(slug))
  } catch {
    // Nothing to do.
  }
}

export function messageForError(code: string): string {
  switch (code) {
    case 'invalid_name':
      return 'Please enter your name (2 to 60 characters).'
    case 'invalid_phone':
      return 'That mobile number does not look right. Use a 10-digit Indian number, or leave it empty.'
    case 'invalid_email':
      return 'That email address does not look right. Check it, or leave it empty.'
    case 'consent_required':
      return 'Please accept the privacy notice to continue.'
    case 'invalid_code':
      return 'Enter the membership ID shown on your card. It looks like CC-ABCD2345.'
    case 'contact_required':
      return 'Enter the mobile number or email you joined with.'
    case 'not_found':
      return 'We could not match those details. Check your membership ID and the phone or email you joined with.'
    case 'cafe_not_found':
      return 'This café could not be found.'
    case 'rate_limited':
      return 'Many people are joining right now. Please wait a few minutes and try again.'
    default:
      return 'Something went wrong. Please try again in a moment.'
  }
}
