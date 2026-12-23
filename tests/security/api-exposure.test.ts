/**
 * Unauthenticated callers must not read debug env, firm leads, or external API data.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GET as getDebugEnv } from '@/app/api/debug/env/route'
import { GET as getDebugSupabase } from '@/app/api/debug/supabase/route'
import { GET as getLeads } from '@/app/api/leads/route'
import { GET as getExternalLeads, POST as postExternalLeads } from '@/app/api/external/leads/route'
import { GET as getExternalClients, POST as postExternalClients } from '@/app/api/external/clients/route'
import { GET as getExternalMatters, POST as postExternalMatters } from '@/app/api/external/matters/route'
import { GET as getExternalAml, POST as postExternalAml } from '@/app/api/external/aml/checks/route'
import { GET as getExternalGdpr } from '@/app/api/external/gdpr/export/route'
import { POST as postExternalExportAml } from '@/app/api/external/export/aml-checks/route'
import { POST as postExternalExportAudit } from '@/app/api/external/export/audit-events/route'
import { POST as postExternalExportClients } from '@/app/api/external/export/clients/route'
import { POST as postExternalExportMatters } from '@/app/api/external/export/matters/route'

const getCurrentUserServer = vi.fn()
const from = vi.fn()

vi.mock('@/lib/server/current-user', () => ({
  getCurrentUserServer: () => getCurrentUserServer(),
}))

vi.mock('@/lib/serverSupabase', () => ({
  getServerSupabase: vi.fn(async () => ({ from })),
}))

vi.mock('@/lib/rate-limit', () => ({
  rateLimit: vi.fn(async () => ({
    isLimited: false,
    remaining: 49,
    resetTime: Date.now() + 60_000,
  })),
}))

function leadsQuery() {
  const query = {
    select: vi.fn(() => query),
    eq: vi.fn(() => query),
    order: vi.fn(() => query),
    range: vi.fn(() => Promise.resolve({ data: [{ id: 'lead-1' }], count: 1, error: null })),
  }
  return query
}

describe('live API exposure', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.unstubAllEnvs()
    getCurrentUserServer.mockResolvedValue(null)
  })

  it('returns 404 for debug routes outside development', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    expect((await getDebugEnv()).status).toBe(404)
    expect((await getDebugSupabase()).status).toBe(404)

    vi.stubEnv('NODE_ENV', 'test')
    expect((await getDebugEnv()).status).toBe(404)
    expect((await getDebugSupabase()).status).toBe(404)
  })

  it('returns 401 for unauthenticated GET /api/leads', async () => {
    const response = await getLeads(new Request('http://localhost/api/leads'))
    expect(response.status).toBe(401)
    expect(from).not.toHaveBeenCalled()
  })

  it('filters authenticated GET /api/leads to the signed-in firm', async () => {
    const query = leadsQuery()
    from.mockReturnValue(query)
    getCurrentUserServer.mockResolvedValue({
      profile: { id: 'user-a', firm_id: 'firm-a', role: 'lawyer' },
    })

    const response = await getLeads(new Request('http://localhost/api/leads?status=new'))
    expect(response.status).toBe(200)
    expect(from).toHaveBeenCalledWith('leads')
    expect(query.eq).toHaveBeenCalledWith('firm_id', 'firm-a')
    expect(query.eq).toHaveBeenCalledWith('status', 'new')
    const body = await response.json()
    expect(body.leads).toEqual([{ id: 'lead-1' }])
  })

  it('returns 501 for unauthenticated external API requests', async () => {
    const handlers = [
      getExternalLeads,
      postExternalLeads,
      getExternalClients,
      postExternalClients,
      getExternalMatters,
      postExternalMatters,
      getExternalAml,
      postExternalAml,
      getExternalGdpr,
      postExternalExportAml,
      postExternalExportAudit,
      postExternalExportClients,
      postExternalExportMatters,
    ]

    for (const handler of handlers) {
      const response = await handler()
      expect(response.status).toBe(501)
    }
  })
})
