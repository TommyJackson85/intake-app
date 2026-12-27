/**
 * Staff-side validation for the demo create-matter form.
 * Address, county, closing date, and at least one party name are required.
 * Buyer email and phone stay optional, but must be valid when filled in.
 */
import type { DemoTransactionRole } from '@/lib/demo/types'

export type DemoNewMatterField =
  | 'propertyAddress'
  | 'county'
  | 'closingDate'
  | 'buyerName'
  | 'sellerName'
  | 'party'
  | 'buyerEmail'
  | 'buyerPhone'
  | 'purchasePrice'
  | 'transactionType'

export type DemoNewMatterFieldErrors = Partial<Record<DemoNewMatterField, string>>

export type DemoNewMatterValidationInput = {
  propertyAddress: string
  county: string
  closingDate: string
  buyerName: string
  sellerName: string
  buyerEmail: string
  buyerPhone: string
  purchasePrice: number
  matterType?: string
  transactionType?: string
  transactionRole?: DemoTransactionRole | null
  titleName?: string
}

function isRefinanceMatterType(matterType: string | undefined): boolean {
  return (matterType ?? '').toLowerCase().includes('refinance')
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ISO_DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}

function isValidIsoDateOnly(value: string): boolean {
  if (!ISO_DATE_ONLY.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const parsed = new Date(Date.UTC(year, month - 1, day))
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  )
}

export function validateDemoNewMatter(input: DemoNewMatterValidationInput): DemoNewMatterFieldErrors {
  const errors: DemoNewMatterFieldErrors = {}
  const propertyAddress = input.propertyAddress.trim()
  const county = input.county.trim()
  const closingDate = input.closingDate.trim()
  const buyerName = input.buyerName.trim()
  const sellerName = input.sellerName.trim()
  const buyerEmail = input.buyerEmail.trim()
  const buyerPhone = input.buyerPhone.trim()
  const titleName = (input.titleName ?? '').trim()
  const otherContact = input.transactionRole === 'other' ? titleName : ''

  if (!propertyAddress) errors.propertyAddress = 'Enter the property address.'
  if (!county) errors.county = 'Enter the county.'
  if (!closingDate) errors.closingDate = 'Enter the closing date.'
  else if (!isValidIsoDateOnly(closingDate)) errors.closingDate = 'Enter a valid closing date.'

  if (!buyerName && !sellerName && !otherContact) {
    errors.party = 'Enter a buyer name, a seller name, or the other contact name.'
    if (!buyerName) errors.buyerName = 'Enter a buyer name or a seller name.'
    if (!sellerName) errors.sellerName = 'Enter a buyer name or a seller name.'
  }

  if (buyerEmail && !EMAIL_PATTERN.test(buyerEmail)) {
    errors.buyerEmail = 'Enter a valid buyer email address.'
  }
  if (buyerPhone && digitsOnly(buyerPhone).length < 10) {
    errors.buyerPhone = 'Enter a buyer phone number with at least 10 digits.'
  }
  if (!Number.isFinite(input.purchasePrice) || input.purchasePrice < 0) {
    errors.purchasePrice = 'Enter a purchase price of 0 or more.'
  }

  const transactionType = (input.transactionType ?? '').trim()
  if (isRefinanceMatterType(input.matterType) && transactionType !== 'Refinance') {
    errors.transactionType = 'Refinance matters must use the Refinance transaction type.'
  } else if (!isRefinanceMatterType(input.matterType) && transactionType === 'Refinance') {
    errors.transactionType = 'Refinance transaction type requires a Refinance matter type.'
  }

  return errors
}

export function demoNewMatterIsValid(input: DemoNewMatterValidationInput): boolean {
  return Object.keys(validateDemoNewMatter(input)).length === 0
}
