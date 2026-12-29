import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isDevSignupAllowed } from '@/lib/env'

const signUp = vi.fn()
const from = vi.fn()

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: () => undefined,
    set: () => undefined,
  }),
  headers: async () => ({
    get: () => null,
  }),
}))

vi.mock('@supabase/ssr', () => ({
  createServerClient: () => ({
    auth: { signUp },
  }),
}))

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ from }),
}))

describe('developer signup flag', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key')
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-key')
    signUp.mockResolvedValue({ data: { user: { id: 'user-1' }, session: { access_token: 'token' } }, error: null })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('is disabled in production even when the public flag is on', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_ALLOW_DEV_SIGNUP', 'true')
    expect(isDevSignupAllowed()).toBe(false)
  })

  it('rejects developer signup in production before creating a user', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_ALLOW_DEV_SIGNUP', 'true')
    const { signUpAction } = await import('@/app/auth/signup/signupAction')

    await expect(
      signUpAction({
        email: 'dev@example.com',
        password: 'password123',
        asDeveloper: true,
        termsAccepted: true,
      }),
    ).rejects.toThrow('Developer signup is disabled')
    expect(signUp).not.toHaveBeenCalled()
  })

  it('rejects developer signup when the public flag is off', async () => {
    vi.stubEnv('NODE_ENV', 'test')
    vi.stubEnv('NEXT_PUBLIC_ALLOW_DEV_SIGNUP', '')
    const { signUpAction } = await import('@/app/auth/signup/signupAction')

    await expect(
      signUpAction({
        email: 'dev@example.com',
        password: 'password123',
        asDeveloper: true,
        termsAccepted: true,
      }),
    ).rejects.toThrow('Developer signup is disabled')
    expect(signUp).not.toHaveBeenCalled()
  })
})
