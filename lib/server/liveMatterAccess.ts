import { getServerSupabase } from '@/lib/serverSupabase'

export const LIVE_MATTER_SELECT = [
  'id',
  'firm_id',
  'client_id',
  'file_id',
  'source_lead_id',
  'matter_type',
  'status',
  'property_address',
  'expected_closing_date',
  'counterparty_name',
  'opened_at',
  'closed_at',
  'archived_at',
  'created_at',
  'updated_at',
  'client:clients(id, full_name, email, phone)',
].join(', ')

export const LIVE_MATTER_DETAIL_FIELDS = [
  'property_county',
  'property_type',
  'transaction_type',
  'purchase_price',
  'financing_type',
  'lender_name',
  'lender_email',
  'loan_number',
  'buyer_name',
  'buyer_email',
  'buyer_phone',
  'seller_name',
  'seller_email',
  'seller_phone',
  'buyer_agent',
  'listing_agent',
  'assigned_attorney',
  'assigned_paralegal',
  'contract_date',
  'inspection_deadline',
  'financing_deadline',
  'title_commitment_deadline',
  'possession_date',
  'hoa_flag',
  'referral_source',
  'special_notes',
] as const

export type LoadedMatterFile = {
  id: string
  firm_id: string
  archived_at: string | null
  closed_at: string | null
  [key: string]: unknown
}

export function splitMatterFilePatch(patch: Record<string, string | number | boolean | null>) {
  const matterPatch: Record<string, string | number | boolean | null> = {}
  const detailPatch: Record<string, string | number | boolean | null> = {}
  for (const [key, value] of Object.entries(patch)) {
    if ((LIVE_MATTER_DETAIL_FIELDS as readonly string[]).includes(key)) detailPatch[key] = value
    else matterPatch[key] = value
  }
  return { matterPatch, detailPatch }
}

export async function loadFirmMatter(firmId: string, matterId: string) {
  const supabase = await getServerSupabase()
  const { data, error } = await supabase
    .from('matters')
    .select(LIVE_MATTER_SELECT)
    .eq('id', matterId)
    .eq('firm_id', firmId)
    .maybeSingle()

  if (error || !data) {
    return { supabase, matter: null, error }
  }

  const { data: details, error: detailsError } = await supabase
    .from('matter_file_details')
    .select(LIVE_MATTER_DETAIL_FIELDS.join(', '))
    .eq('matter_id', matterId)
    .eq('firm_id', firmId)
    .maybeSingle()

  if (detailsError) {
    return { supabase, matter: null, error: detailsError }
  }

  const matter = {
    ...(data as unknown as LoadedMatterFile),
    property_county: null,
    property_type: null,
    transaction_type: null,
    purchase_price: null,
    financing_type: null,
    lender_name: null,
    lender_email: null,
    loan_number: null,
    buyer_name: null,
    buyer_email: null,
    buyer_phone: null,
    seller_name: null,
    seller_email: null,
    seller_phone: null,
    buyer_agent: null,
    listing_agent: null,
    assigned_attorney: null,
    assigned_paralegal: null,
    contract_date: null,
    inspection_deadline: null,
    financing_deadline: null,
    title_commitment_deadline: null,
    possession_date: null,
    hoa_flag: false,
    referral_source: null,
    special_notes: null,
    ...((details as unknown as Record<string, unknown> | null) ?? {}),
  } as LoadedMatterFile

  return { supabase, matter, error: null }
}
