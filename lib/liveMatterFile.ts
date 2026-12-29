/**
 * Live matter file fields. Keeps the demo working-file shape on server-backed rows.
 */

import { LIVE_MATTER_STATUS_VALUES, type LiveMatterStatus } from '@/lib/status'

export const LIVE_MATTER_TASK_STATUSES = ['not_started', 'in_progress', 'completed'] as const
export type LiveMatterTaskStatus = (typeof LIVE_MATTER_TASK_STATUSES)[number]

export const LIVE_PROPERTY_TYPES = [
  'Single-Family Home',
  'Condo',
  'Townhouse',
  'Commercial',
  'Land',
] as const

const TEXT_FIELDS = [
  'property_address',
  'property_county',
  'property_type',
  'transaction_type',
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
  'referral_source',
  'special_notes',
  'counterparty_name',
  'matter_type',
] as const

const DATE_FIELDS = [
  'expected_closing_date',
  'contract_date',
  'inspection_deadline',
  'financing_deadline',
  'title_commitment_deadline',
  'possession_date',
] as const

export type LiveMatterFilePatch = Record<string, string | number | boolean | null>

function trimOrNull(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

export function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

export function parseMatterFilePatch(body: unknown): { patch: LiveMatterFilePatch; error: string | null } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { patch: {}, error: 'Matter file update is required.' }
  }
  const input = body as Record<string, unknown>
  const patch: LiveMatterFilePatch = {}

  for (const field of TEXT_FIELDS) {
    if (!(field in input)) continue
    if (input[field] == null || input[field] === '') {
      patch[field] = null
      continue
    }
    if (typeof input[field] !== 'string') return { patch: {}, error: `${field} must be text.` }
    patch[field] = trimOrNull(input[field])
  }

  if ('matter_type' in patch && !patch.matter_type) {
    return { patch: {}, error: 'Matter type is required.' }
  }

  for (const field of DATE_FIELDS) {
    if (!(field in input)) continue
    if (input[field] == null || input[field] === '') {
      patch[field] = null
      continue
    }
    if (typeof input[field] !== 'string' || !isIsoDate(input[field])) {
      return { patch: {}, error: `${field} must be a date.` }
    }
    patch[field] = input[field]
  }

  if ('purchase_price' in input) {
    if (input.purchase_price == null || input.purchase_price === '') {
      patch.purchase_price = null
    } else {
      const amount = typeof input.purchase_price === 'number' ? input.purchase_price : Number(input.purchase_price)
      if (!Number.isFinite(amount) || amount < 0) return { patch: {}, error: 'Purchase price must be zero or more.' }
      patch.purchase_price = amount
    }
  }

  if ('hoa_flag' in input) {
    if (typeof input.hoa_flag !== 'boolean') return { patch: {}, error: 'HOA flag must be true or false.' }
    patch.hoa_flag = input.hoa_flag
  }

  if ('status' in input) {
    if (typeof input.status !== 'string' || !LIVE_MATTER_STATUS_VALUES.includes(input.status as LiveMatterStatus)) {
      return { patch: {}, error: 'Choose a valid matter status.' }
    }
    patch.status = input.status
  }

  if (Object.keys(patch).length === 0) return { patch: {}, error: 'No matter file fields were provided.' }
  return { patch, error: null }
}

/** Keeps the original close time on later saves, and clears it when the matter is reopened. */
export function closedAtForStatus(status: unknown, currentClosedAt: string | null, now: Date): string | null {
  if (status !== 'closed') return null
  return currentClosedAt ?? now.toISOString()
}

export function transactionTypeFromMatterType(matterType: string | null | undefined): string | null {
  const value = matterType?.toLowerCase() ?? ''
  if (!value) return null
  if (value.includes('refinance')) return 'Refinance'
  if (value.includes('sale')) return 'Sale'
  if (value.includes('purchase')) return 'Purchase'
  return null
}

export function matterFileSeedFromIntake(input: {
  matterType: string | null
  clientName: string | null
  clientEmail: string | null
  clientPhone: string | null
  intakeData: Record<string, unknown> | null
}): LiveMatterFilePatch {
  const transactionType = transactionTypeFromMatterType(input.matterType)
  const description =
    typeof input.intakeData?.matterDescription === 'string' ? input.intakeData.matterDescription.trim() : ''
  const seed: LiveMatterFilePatch = {
    transaction_type: transactionType,
    special_notes: description || null,
  }
  if (transactionType === 'Purchase' || transactionType === 'Refinance') {
    seed.buyer_name = input.clientName
    seed.buyer_email = input.clientEmail
    seed.buyer_phone = input.clientPhone
  }
  if (transactionType === 'Sale') {
    seed.seller_name = input.clientName
    seed.seller_email = input.clientEmail
    seed.seller_phone = input.clientPhone
  }
  return seed
}

export function isLiveMatterTaskStatus(value: string | null | undefined): value is LiveMatterTaskStatus {
  return LIVE_MATTER_TASK_STATUSES.includes(value as LiveMatterTaskStatus)
}

export function noteBodyError(body: unknown): string | null {
  if (typeof body !== 'string' || !body.trim()) return 'Enter a note.'
  if (body.trim().length > 4000) return 'Notes must be 4000 characters or fewer.'
  return null
}

export function taskTitleError(title: unknown): string | null {
  if (typeof title !== 'string' || !title.trim()) return 'Enter a task title.'
  if (title.trim().length > 200) return 'Task titles must be 200 characters or fewer.'
  return null
}
