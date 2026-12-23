/**
 * Client-portal wire-fraud warning.
 * The phone number is the firm's published demo number, not a number from an email.
 */

export function portalWireFraudWarningText(firmPhone: string | null | undefined): string {
  const phone = (firmPhone || '').trim()
  const callLine = phone
    ? `Before you send a wire, call the firm at ${phone}.`
    : 'Before you send a wire, call the firm at a phone number you already know.'
  return `${callLine} Do not use a phone number from an email. Wire instructions sent by email can be fake. This notice is not legal advice.`
}
