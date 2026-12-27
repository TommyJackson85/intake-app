/**
 * Client-side validation for the demo client intake form.
 * Name, email, phone, and property address are required before submit.
 */
import type { DemoIntakeSnapshot, DemoPartyType } from '@/lib/demo/types'

export type DemoIntakeRequiredField =
  | 'clientName'
  | 'clientEmail'
  | 'clientPhone'
  | 'propertyAddress'
  | 'buyerType'
  | 'transactionRoleOther'

export type DemoIntakeFieldErrors = Partial<Record<DemoIntakeRequiredField, string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}

function needsBuyerType(snapshot: Pick<DemoIntakeSnapshot, 'transactionRole'>): boolean {
  return snapshot.transactionRole === 'buyer' || snapshot.transactionRole === 'both'
}

export function validateDemoClientIntake(
  snapshot: Pick<
    DemoIntakeSnapshot,
    | 'clientName'
    | 'clientEmail'
    | 'clientPhone'
    | 'propertyAddress'
    | 'transactionRole'
    | 'buyerType'
  > &
    Partial<Pick<DemoIntakeSnapshot, 'transactionRoleOther'>>,
  options?: { audience?: 'client' | 'staff' },
): DemoIntakeFieldErrors {
  const errors: DemoIntakeFieldErrors = {}
  const staff = options?.audience === 'staff'
  const name = snapshot.clientName.trim()
  const email = snapshot.clientEmail.trim()
  const phone = snapshot.clientPhone.trim()
  const address = snapshot.propertyAddress.trim()
  const roleOther = (snapshot.transactionRoleOther ?? '').trim()

  if (!name) errors.clientName = staff ? 'Enter the client name.' : 'Enter your name.'
  if (!email) errors.clientEmail = staff ? 'Enter the client email address.' : 'Enter your email address.'
  else if (!EMAIL_PATTERN.test(email)) {
    errors.clientEmail = staff ? 'Enter a valid client email address.' : 'Enter a valid email address.'
  }
  if (!phone) errors.clientPhone = staff ? 'Enter the client phone number.' : 'Enter your phone number.'
  else if (digitsOnly(phone).length < 10) {
    errors.clientPhone = staff
      ? 'Enter a client phone number with at least 10 digits.'
      : 'Enter a phone number with at least 10 digits.'
  }
  if (!address) errors.propertyAddress = staff ? 'Enter the property address.' : 'Enter the property address.'

  if (needsBuyerType(snapshot)) {
    const buyerType = snapshot.buyerType as DemoPartyType | undefined
    if (buyerType !== 'individual' && buyerType !== 'entity') {
      errors.buyerType = 'Select buyer type: Individual or Legal entity / trust.'
    }
  }

  if (snapshot.transactionRole === 'other' && !roleOther) {
    errors.transactionRoleOther = staff ? 'Describe the other role.' : 'Describe your role.'
  }

  return errors
}

export function demoClientIntakeIsValid(
  snapshot: Pick<
    DemoIntakeSnapshot,
    | 'clientName'
    | 'clientEmail'
    | 'clientPhone'
    | 'propertyAddress'
    | 'transactionRole'
    | 'buyerType'
  > &
    Partial<Pick<DemoIntakeSnapshot, 'transactionRoleOther'>>,
): boolean {
  return Object.keys(validateDemoClientIntake(snapshot)).length === 0
}

export function isValidDemoEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim())
}
