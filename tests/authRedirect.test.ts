import { describe, expect, it } from 'vitest'
import { authRedirectUrl, stableAuthOrigin } from '@/lib/authRedirect'

describe('auth email redirect origin', () => {
  it('keeps the public production site', () => {
    expect(stableAuthOrigin('https://intake-app-dun.vercel.app')).toBe('https://intake-app-dun.vercel.app')
  })

  it('replaces a unique Vercel deployment host with the public site', () => {
    expect(stableAuthOrigin('https://intake-cn2kpwk6a-tommyjackson85.vercel.app')).toBe(
      'https://intake-app-dun.vercel.app',
    )
    expect(authRedirectUrl('https://intake-e3gyllpvy-tommyjackson85.vercel.app', '/auth/reset-password')).toBe(
      'https://intake-app-dun.vercel.app/auth/reset-password',
    )
  })

  it('keeps local development origins', () => {
    expect(stableAuthOrigin('http://127.0.0.1:3000')).toBe('http://127.0.0.1:3000')
    expect(stableAuthOrigin('http://localhost:3000')).toBe('http://localhost:3000')
  })
})
