/**
 * Sandbox TIN handling and client copy for the demo FinCEN certification form.
 * The March 2026 vacatur posture matches the staff FinCEN banner.
 */

export const FINCEN_CERT_VACATUR_COPY =
  'FinCEN residential Real Estate Report rule has been described as without legal effect during the March 2026 vacatur period; reporting persons are not currently required to file Real Estate Reports in that period. This sandbox form gathers facts for your law firm’s internal review. It is not a filing with FinCEN, and it is not a filing order. Verify current official guidance with your law firm before treating any of this information as a reporting requirement.'

export const FINCEN_CERT_ATTESTATION_COPY =
  'By submitting this form, I certify that the sandbox details above are true and correct to the best of my knowledge. This demo certification is for my law firm’s internal review. It is not a FinCEN filing, and the Residential Real Estate Report rule has been described as without legal effect during the March 2026 vacatur period.'

export const FINCEN_CERT_TIN_LABEL = 'TIN last four digits'

export const FINCEN_CERT_TIN_HELPER =
  'Enter the last four digits of the SSN/ITIN, or a placeholder such as 0000. Do not enter a full SSN or ITIN in this sandbox.'

export const FINCEN_CERT_TIN_ERROR =
  'Enter the last four digits only, or a placeholder such as 0000. Do not enter a full SSN or ITIN.'

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}

/** Last four digits, or a canonical placeholder. Null when the value is empty, short, or a full identifier. */
export function normalizeSandboxTin(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const compact = trimmed.replace(/\s/g, '').toLowerCase()
  if (compact === 'xxxx') return 'XXXX'
  if (compact === '----') return '----'
  if (compact === 'n/a') return 'N/A'

  const digits = digitsOnly(trimmed)
  if (digits.length !== 4) return null
  if (!/^[\d\s\-*xX]+$/.test(trimmed)) return null
  return digits
}

export function sandboxTinIsValid(value: string): boolean {
  return normalizeSandboxTin(value) !== null
}

const FINCEN_CERT_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Error copy when a certification link would be sent to a missing or invalid email. */
export function fincenCertRecipientEmailError(email: string): string | null {
  const trimmed = email.trim()
  if (!trimmed) return 'Enter an email address.'
  if (!FINCEN_CERT_EMAIL_PATTERN.test(trimmed)) return 'Enter a valid email address.'
  return null
}
