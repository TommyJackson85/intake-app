import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PATCH } from '@/app/api/intake/[token]/route'
import {
  INTAKE_ALREADY_SUBMITTED_ERROR,
  INTAKE_LINK_EXPIRED_ERROR,
} from '@/lib/intakeTokenExpiry'

const maybeSingle = vi.fn()
const updateEq = vi.fn()
const update = vi.fn(() => ({ eq: updateEq }))

vi.mock('@/lib/serverClientStrict', () => ({
  createSupabaseServerClientStrict: () => ({
    from: (table: string) => {
      if (table !== 'leads') throw new Error(`unexpected table ${table}`)
      return {
        select: () => ({
          eq: () => ({
            maybeSingle,
          }),
        }),
        update,
      }
    },
  }),
}))

function patch(token: string) {
  return PATCH(
    new Request(`http://localhost/api/intake/${token}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientFullName: 'Jane Doe', intakeDataPatch: { progressStep: 'contact' } }),
    }),
    { params: Promise.resolve({ token }) },
  )
}

describe('PATCH /api/intake/[token]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    updateEq.mockResolvedValue({ error: null })
  })

  it('saves an update before the lead is submitted', async () => {
    maybeSingle.mockResolvedValue({
      data: {
        id: 'lead-1',
        firm_id: 'firm-1',
        status: 'draft',
        intake_data: {},
        submitted_at: null,
        expires_at: new Date(Date.now() + 60_000).toISOString(),
      },
      error: null,
    })

    const response = await patch('open-token')
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ success: true })
    expect(update).toHaveBeenCalled()
    expect(updateEq).toHaveBeenCalledWith('id', 'lead-1')
  })

  it('refuses an update after the lead is submitted', async () => {
    maybeSingle.mockResolvedValue({
      data: {
        id: 'lead-1',
        firm_id: 'firm-1',
        status: 'submitted',
        intake_data: {},
        submitted_at: '2026-12-01T00:00:00.000Z',
        expires_at: new Date(Date.now() + 60_000).toISOString(),
      },
      error: null,
    })

    const response = await patch('submitted-token')
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({ error: INTAKE_ALREADY_SUBMITTED_ERROR })
    expect(update).not.toHaveBeenCalled()
  })

  it('refuses an update when the token is expired', async () => {
    maybeSingle.mockResolvedValue({
      data: {
        id: 'lead-1',
        firm_id: 'firm-1',
        status: 'draft',
        intake_data: {},
        submitted_at: null,
        expires_at: '2026-01-01T00:00:00.000Z',
      },
      error: null,
    })

    const response = await patch('expired-token')
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: INTAKE_LINK_EXPIRED_ERROR })
    expect(update).not.toHaveBeenCalled()
  })
})
