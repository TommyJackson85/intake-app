/**
 * Client-side validation for the demo client intake form.
 * Name, email, phone, and property address are required before submit.
 */
import type { DemoIntakeSnapshot, DemoPartyType } from '@/lib/demo/types'

export type DemoIntakeRequiredField = 'clientName' | 'clientEmail' | 'clientPhone' | 'propertyAddress' | 'buyerType'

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
    'clientName' | 'clientEmail' | 'clientPhone' | 'propertyAddress' | 'transactionRole' | 'buyerType'
  >,
): DemoIntakeFieldErrors {
  const errors: DemoIntakeFieldErrors = {}
  const name = snapshot.clientName.trim()
  const email = snapshot.clientEmail.trim()
  const phone = snapshot.clientPhone.trim()
  const address = snapshot.propertyAddress.trim()

  if (!name) errors.clientName = 'Enter your name.'
  if (!email) errors.clientEmail = 'Enter your email address.'
  else if (!EMAIL_PATTERN.test(email)) errors.clientEmail = 'Enter a valid email address.'
  if (!phone) errors.clientPhone = 'Enter your phone number.'
  else if (digitsOnly(phone).length < 10) errors.clientPhone = 'Enter a phone number with at least 10 digits.'
  if (!address) errors.propertyAddress = 'Enter the property address.'

  if (needsBuyerType(snapshot)) {
    const buyerType = snapshot.buyerType as DemoPartyType | undefined
    if (buyerType !== 'individual' && buyerType !== 'entity') {
      errors.buyerType = 'Select buyer type: Individual or Legal entity / trust.'
    }
  }

  return errors
}

export function demoClientIntakeIsValid(
  snapshot: Pick<
    DemoIntakeSnapshot,
    'clientName' | 'clientEmail' | 'clientPhone' | 'propertyAddress' | 'transactionRole' | 'buyerType'
  >,
): boolean {
  return Object.keys(validateDemoClientIntake(snapshot)).length === 0
}
