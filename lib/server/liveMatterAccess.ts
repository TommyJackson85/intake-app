import { getServerSupabase } from '@/lib/serverSupabase'

export const LIVE_MATTER_FILE_SELECT = [
  'id',
  'firm_id',
  'client_id',
  'file_id',
  'source_lead_id',
  'matter_type',
  'status',
  'property_address',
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
  'expected_closing_date',
  'contract_date',
  'inspection_deadline',
  'financing_deadline',
  'title_commitment_deadline',
  'possession_date',
  'hoa_flag',
  'referral_source',
  'special_notes',
  'counterparty_name',
  'opened_at',
  'closed_at',
  'archived_at',
  'created_at',
  'updated_at',
  'client:clients(id, full_name, email, phone)',
].join(', ')

export type LoadedMatterFile = {
  id: string
  firm_id: string
  archived_at: string | null
  closed_at: string | null
  [key: string]: unknown
}

export async function loadFirmMatter(firmId: string, matterId: string) {
  const supabase = await getServerSupabase()
  const { data, error } = await supabase
    .from('matters')
    .select(LIVE_MATTER_FILE_SELECT)
    .eq('id', matterId)
    .eq('firm_id', firmId)
    .maybeSingle()
  return { supabase, matter: (data as LoadedMatterFile | null) ?? null, error }
}
