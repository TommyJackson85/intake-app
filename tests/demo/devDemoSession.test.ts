import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET } from '@/app/api/dev/demo-session/route'
import { DEV_DEMO_SESSION_COOKIE, DEV_DEMO_STAFF_ID, isDevDemoSessionEnabled } from '@/lib/demo/devDemoSession'

describe('isDevDemoSessionEnabled', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('requires a non-production build and ENABLE_DEV_DEMO_SESSION=true', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('ENABLE_DEV_DEMO_SESSION', 'true')
    expect(isDevDemoSessionEnabled()).toBe(false)

    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('ENABLE_DEV_DEMO_SESSION', 'true')
    expect(isDevDemoSessionEnabled()).toBe(true)

    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('ENABLE_DEV_DEMO_SESSION', 'false')
    expect(isDevDemoSessionEnabled()).toBe(false)

    vi.stubEnv('NODE_ENV', 'test')
    vi.stubEnv('ENABLE_DEV_DEMO_SESSION', 'true')
    expect(isDevDemoSessionEnabled()).toBe(true)
  })
})

describe('GET /api/dev/demo-session', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('returns 404 in production even when the flag is set', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('ENABLE_DEV_DEMO_SESSION', 'true')
    const response = await GET()
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ active: false })
    expect(response.cookies.get(DEV_DEMO_SESSION_COOKIE)).toBeUndefined()
  })

  it('returns 404 when the flag is off', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('ENABLE_DEV_DEMO_SESSION', 'false')
    const response = await GET()
    expect(response.status).toBe(404)
  })

  it('starts a demo staff session outside production when the flag is on', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('ENABLE_DEV_DEMO_SESSION', 'true')
    const response = await GET()
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.active).toBe(true)
    expect(body.staffId).toBe(DEV_DEMO_STAFF_ID)
    expect(body.staffName).toBe('Emma Kline')
    expect(body.label).toMatch(/Dev sign-in: signed in as Emma Kline/)
    expect(response.cookies.get(DEV_DEMO_SESSION_COOKIE)?.value).toBe('1')
  })
})
