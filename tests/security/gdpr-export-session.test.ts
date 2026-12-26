import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'

const getCurrentUserServer = vi.fn()
const from = vi.fn()

vi.mock('@/lib/server/current-user', () => ({
  getCurrentUserServer: () => getCurrentUserServer(),
}))

vi.mock('@/lib/serverSupabase', () => ({
  getServerSupabase: async () => ({ from }),
}))

vi.mock('@/lib/auditLog', () => ({
  logGDPRExport: vi.fn(async () => undefined),
}))

vi.mock('@/lib/session', () => ({
  getClientIp: () => '127.0.0.1',
  getFirmId: async () => 'cookie-firm',
  getUserId: async () => 'cookie-user',
}))

describe('GET /api/gdpr/export session auth', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('does not read the firm_id cookie', () => {
    const source = readFileSync('app/api/gdpr/export/route.ts', 'utf8')
    expect(source).toContain('getCurrentUserServer')
    expect(source).not.toContain('getFirmId')
    expect(source).not.toContain('createSupabaseServerClientStrict')
  })

  it('returns 401 when there is no Supabase session', async () => {
    getCurrentUserServer.mockResolvedValue(null)
    const { GET } = await import('@/app/api/gdpr/export/route')
    const response = await GET(new Request('http://localhost/api/gdpr/export') as never)
    expect(response.status).toBe(401)
    expect(from).not.toHaveBeenCalled()
  })
})
