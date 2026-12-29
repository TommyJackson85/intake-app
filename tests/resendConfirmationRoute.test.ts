import { beforeEach, describe, expect, it, vi } from 'vitest'

const listUsers = vi.fn()
const resend = vi.fn()

vi.mock('@/lib/rate-limit', () => ({
  rateLimit: vi.fn(async () => ({ isLimited: false, remaining: 4, resetTime: Date.now() + 1000 })),
}))

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn((_url: string, key: string) => {
    if (key === 'service-role') {
      return { auth: { admin: { listUsers } } }
    }
    return { auth: { resend } }
  }),
}))

describe('POST /api/auth/resend-confirmation', () => {
  beforeEach(() => {
    vi.resetModules()
    listUsers.mockReset()
    resend.mockReset()
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key')
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-role')
  })

  it('returns email not found and does not claim a send', async () => {
    listUsers.mockResolvedValue({ data: { users: [] }, error: null })
    const { POST } = await import('@/app/api/auth/resend-confirmation/route')

    const response = await POST(
      new Request('http://localhost/api/auth/resend-confirmation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'missing@example.com' }),
      }),
    )

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toEqual({ error: 'No account found for that email.' })
    expect(resend).not.toHaveBeenCalled()
  })

  it('resends only for an unconfirmed account', async () => {
    listUsers.mockResolvedValue({
      data: { users: [{ email: 'pending@example.com', email_confirmed_at: null }] },
      error: null,
    })
    resend.mockResolvedValue({ error: null })
    const { POST } = await import('@/app/api/auth/resend-confirmation/route')

    const response = await POST(
      new Request('http://localhost/api/auth/resend-confirmation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'pending@example.com' }),
      }),
    )

    expect(response.status).toBe(200)
    expect(resend).toHaveBeenCalledWith({
      type: 'signup',
      email: 'pending@example.com',
      options: { emailRedirectTo: 'http://localhost/auth/signin' },
    })
  })
})
