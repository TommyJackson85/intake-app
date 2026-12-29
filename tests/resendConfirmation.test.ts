import { describe, expect, it } from 'vitest'
import {
  confirmationResendMessage,
  confirmationResendStatus,
  findAuthUserByEmail,
  normalizeConfirmationEmail,
} from '@/lib/resendConfirmation'

describe('confirmation email resend status', () => {
  it('rejects an invalid email', () => {
    expect(normalizeConfirmationEmail('not-an-email')).toBeNull()
    expect(normalizeConfirmationEmail('  Buyer@Example.com ')).toBe('buyer@example.com')
  })

  it('reports a missing account instead of claiming the email was sent', () => {
    expect(confirmationResendStatus(null)).toBe('not_found')
    expect(confirmationResendMessage('not_found')).toBe('No account found for that email.')
  })

  it('reports an already confirmed account', () => {
    expect(confirmationResendStatus({ email: 'a@example.com', email_confirmed_at: '2026-12-29T12:00:00Z' })).toBe(
      'already_confirmed',
    )
    expect(confirmationResendMessage('already_confirmed')).toMatch(/already confirmed/)
  })

  it('sends only when the account exists and is still unconfirmed', () => {
    expect(confirmationResendStatus({ email: 'a@example.com', email_confirmed_at: null })).toBe('send')
  })

  it('finds an account across user pages', async () => {
    const result = await findAuthUserByEmail(async (page) => {
      if (page === 1) {
        return {
          users: Array.from({ length: 200 }, (_, index) => ({ email: `user${index}@example.com` })),
          error: null,
        }
      }
      return { users: [{ email: 'Buyer@Example.com', email_confirmed_at: null }], error: null }
    }, 'buyer@example.com')

    expect(result.error).toBeNull()
    expect(result.user?.email).toBe('Buyer@Example.com')
  })
})
