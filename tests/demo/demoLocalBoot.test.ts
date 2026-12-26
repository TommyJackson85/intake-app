import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isSentryExampleEnabled } from '@/lib/sentryExample'

function read(path: string): string {
  return readFileSync(path, 'utf8')
}

describe('demo local boot', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('lets the browser Supabase client return null when env vars are missing', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '')
    const { createSupabaseBrowserClient } = await import('@/lib/browserClient')
    expect(createSupabaseBrowserClient()).toBeNull()
  })

  it('does not create a Supabase client while rendering AuthProvider', () => {
    const source = read('lib/auth-context.tsx')
    expect(source).toContain("pathname?.startsWith('/demo')")
    expect(source).not.toMatch(/export function AuthProvider[\s\S]*const supabase = createSupabaseBrowserClient\(\)\n\n  useEffect/)
    expect(source).toContain('if (!supabase)')
  })

  it('replaces the GDPR-compliant metadata claim', () => {
    const layout = read('app/layout.tsx')
    expect(layout).not.toContain('GDPR-compliant')
    expect(layout).toContain('Client intake and matter workspace for Florida real estate lawyers.')
  })

  it('keeps the Sentry example gated off by default', () => {
    vi.stubEnv('ENABLE_SENTRY_EXAMPLE', '')
    expect(isSentryExampleEnabled()).toBe(false)
    vi.stubEnv('ENABLE_SENTRY_EXAMPLE', 'true')
    expect(isSentryExampleEnabled()).toBe(true)
    expect(read('app/sentry-example-page/layout.tsx')).toContain('notFound()')
    expect(read('app/api/sentry-example-api/route.ts')).toContain('status: 404')
  })
})
