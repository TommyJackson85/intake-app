/** Intake links expire 14 days after the token is created. */
export const INTAKE_TOKEN_TTL_MS = 14 * 24 * 60 * 60 * 1000

export const INTAKE_LINK_EXPIRED_ERROR = 'This intake link is invalid or expired.'

/** Live intake page copy shown after a successful submit. */
export const INTAKE_ALREADY_SUBMITTED_ERROR = 'Thanks — we’ve received your intake'

export function intakeTokenExpiresAt(from: Date = new Date()): string {
  return new Date(from.getTime() + INTAKE_TOKEN_TTL_MS).toISOString()
}

export function intakeTokenIsExpired(expiresAt: string | null | undefined, now: Date = new Date()): boolean {
  if (!expiresAt) return false
  const expires = new Date(expiresAt).getTime()
  return Number.isFinite(expires) && expires <= now.getTime()
}
