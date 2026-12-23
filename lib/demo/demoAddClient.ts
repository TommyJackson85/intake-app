/**
 * Validation for the demo Add Client modal.
 * Name, email, and phone are required before a local client record is created.
 */

export type DemoAddClientField = 'fullName' | 'email' | 'phone'

export type DemoAddClientDraft = {
  fullName: string
  email: string
  phone: string
}

export type DemoAddClientFieldErrors = Partial<Record<DemoAddClientField, string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}

export function validateDemoAddClient(draft: DemoAddClientDraft): DemoAddClientFieldErrors {
  const errors: DemoAddClientFieldErrors = {}
  const name = draft.fullName.trim()
  const email = draft.email.trim()
  const phone = draft.phone.trim()

  if (!name) errors.fullName = 'Enter the client name.'
  if (!email) errors.email = 'Enter an email address.'
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.'
  if (!phone) errors.phone = 'Enter a phone number.'
  else if (digitsOnly(phone).length < 10) errors.phone = 'Enter a phone number with at least 10 digits.'

  return errors
}

export function demoAddClientIsValid(draft: DemoAddClientDraft): boolean {
  return Object.keys(validateDemoAddClient(draft)).length === 0
}
