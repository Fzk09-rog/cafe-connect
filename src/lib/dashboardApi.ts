import { supabase } from './supabase'

// ---------- Owner: customers ----------
export interface OwnerCustomer {
  membership_id: string
  membership_code: string
  customer_name: string
  status: string
  stamps: number
  marketing_consent: boolean
  joined_at: string
  phone: string | null
  email: string | null
}

export async function fetchOwnerCustomers(cafeId: string): Promise<OwnerCustomer[]> {
  const { data, error } = await supabase.rpc('owner_customers', { p_cafe_id: cafeId })
  if (error) throw error
  return (data as unknown as OwnerCustomer[] | null) ?? []
}

export interface VisitRow {
  id: string
  visited_at: string
  stamps_added: number
  note: string | null
}

export async function fetchVisits(membershipId: string): Promise<VisitRow[]> {
  const { data, error } = await supabase
    .from('visits')
    .select('id,visited_at,stamps_added,note')
    .eq('membership_id', membershipId)
    .order('visited_at', { ascending: false })
    .limit(10)
  if (error) throw error
  return (data as unknown as VisitRow[] | null) ?? []
}

export async function fetchPublishedOfferCount(cafeId: string): Promise<number> {
  const { count, error } = await supabase
    .from('offers')
    .select('id', { count: 'exact', head: true })
    .eq('cafe_id', cafeId)
    .eq('is_published', true)
  if (error) throw error
  return count ?? 0
}

// ---------- Owner: stamp desk ----------
export interface MemberStatus {
  customer_name: string
  membership_code?: string
  stamps: number
  stamps_required: number
  reward_ready: boolean
  added?: number
}

export type StampResult =
  | ({ status: 'found' | 'ok' } & MemberStatus)
  | { status: 'error'; code: string }

export async function lookupMember(cafeId: string, code: string): Promise<StampResult> {
  const { data, error } = await supabase.rpc('lookup_member', { p_cafe_id: cafeId, p_code: code })
  if (error) throw error
  return data as unknown as StampResult
}

export async function addStamp(cafeId: string, code: string, count: number): Promise<StampResult> {
  const { data, error } = await supabase.rpc('add_stamp', {
    p_cafe_id: cafeId,
    p_code: code,
    p_count: count,
  })
  if (error) throw error
  return data as unknown as StampResult
}

export async function redeemReward(cafeId: string, code: string): Promise<StampResult> {
  const { data, error } = await supabase.rpc('redeem_reward', { p_cafe_id: cafeId, p_code: code })
  if (error) throw error
  return data as unknown as StampResult
}

export function stampErrorMessage(code: string): string {
  switch (code) {
    case 'not_allowed':
      return "You don't have access to this café."
    case 'invalid_code':
      return 'Enter a valid membership ID, like CC-ABCD2345.'
    case 'not_found':
      return 'No active member with that ID at this café.'
    case 'reward_pending':
      return 'This card is full. Redeem the reward first.'
    case 'reward_not_ready':
      return 'This card does not have enough stamps for a reward yet.'
    case 'too_soon':
      return 'A stamp was just added. Wait a few seconds before adding another.'
    case 'invalid_count':
      return 'Choose between 1 and 5 stamps.'
    default:
      return 'Something went wrong. Please try again.'
  }
}

// ---------- Owner: café profile ----------
export interface CafeFull {
  id: string
  slug: string
  name: string
  tagline: string | null
  welcome_message: string | null
  address: string | null
  phone: string | null
  website: string | null
  opening_hours: string | null
  latitude: number | null
  longitude: number | null
  loyalty_title: string
  loyalty_description: string | null
  stamps_required: number
  loyalty_reward: string | null
}

export async function fetchCafeForEdit(cafeId: string): Promise<CafeFull | null> {
  const { data, error } = await supabase
    .from('cafes')
    .select(
      'id,slug,name,tagline,welcome_message,address,phone,website,opening_hours,latitude,longitude,loyalty_title,loyalty_description,stamps_required,loyalty_reward',
    )
    .eq('id', cafeId)
    .maybeSingle()
  if (error) throw error
  return (data as unknown as CafeFull | null) ?? null
}

export interface CafeProfileInput {
  tagline: string
  welcome_message: string
  address: string
  phone: string
  website: string
  opening_hours: string
  latitude: number | null
  longitude: number | null
  loyalty_title: string
  loyalty_description: string
  loyalty_reward: string
}

export async function updateMyCafe(
  cafeId: string,
  input: CafeProfileInput,
): Promise<{ status: 'ok' } | { status: 'error'; code: string }> {
  const { data, error } = await supabase.rpc('update_my_cafe', {
    p_cafe_id: cafeId,
    p_tagline: input.tagline,
    p_welcome_message: input.welcome_message,
    p_address: input.address,
    p_phone: input.phone,
    p_website: input.website,
    p_opening_hours: input.opening_hours,
    p_latitude: input.latitude,
    p_longitude: input.longitude,
    p_loyalty_title: input.loyalty_title,
    p_loyalty_description: input.loyalty_description,
    p_loyalty_reward: input.loyalty_reward,
  })
  if (error) throw error
  return data as unknown as { status: 'ok' } | { status: 'error'; code: string }
}

// ---------- Super admin ----------
export interface AdminCafe {
  cafe_id: string
  slug: string
  name: string
  is_active: boolean
  is_demo: boolean
  setup_status: string
  stamps_required: number
  members: number
  new_30d: number
  owners: number
}

export interface AdminOwner {
  admin_id: string
  email: string
}

export async function fetchAdminCafes(): Promise<AdminCafe[]> {
  const { data, error } = await supabase.rpc('admin_cafe_overview')
  if (error) throw error
  return (data as unknown as AdminCafe[] | null) ?? []
}

export async function fetchAdminOwners(cafeId: string): Promise<AdminOwner[]> {
  const { data, error } = await supabase.rpc('admin_list_owners', { p_cafe_id: cafeId })
  if (error) throw error
  return (data as unknown as AdminOwner[] | null) ?? []
}

export async function linkCafeOwner(
  cafeId: string,
  email: string,
): Promise<'linked' | 'already_linked' | 'user_not_found' | 'error'> {
  const { data, error } = await supabase.rpc('link_cafe_owner', { p_cafe_id: cafeId, p_email: email })
  if (error) throw error
  const status = (data as unknown as { status: string }).status
  if (status === 'linked' || status === 'already_linked' || status === 'user_not_found') return status
  return 'error'
}

export async function unlinkCafeOwner(adminId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('unlink_cafe_owner', { p_admin_id: adminId })
  if (error) throw error
  return data === true
}

export interface NewCafeInput {
  slug: string
  name: string
  stamps_required: number
  loyalty_title: string
  loyalty_reward: string
}

// Returns an error message, or null when the café was created.
export async function createCafe(input: NewCafeInput): Promise<string | null> {
  const { error } = await supabase.from('cafes').insert({
    slug: input.slug,
    name: input.name,
    stamps_required: input.stamps_required,
    loyalty_title: input.loyalty_title,
    loyalty_reward: input.loyalty_reward === '' ? null : input.loyalty_reward,
    setup_status: 'trial',
  })
  if (!error) return null
  if (error.code === '23505') return 'That web address is already used. Choose another.'
  if (error.code === '23514') {
    return 'Please check the details. The name, web address and stamp count must fit the limits.'
  }
  if (error.code === '42501') return 'Only the platform administrator can add cafés.'
  return 'Something went wrong. Please try again.'
}

export async function updateCafeFlags(
  cafeId: string,
  changes: { is_active?: boolean; setup_status?: string },
): Promise<boolean> {
  const { data, error } = await supabase
    .from('cafes')
    .update(changes)
    .eq('id', cafeId)
    .select('id')
  if (error) throw error
  return (data ?? []).length > 0
}
