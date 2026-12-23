import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  approvePortalStatusDraft,
  getApprovedPortalStatus,
  portalStatusPayloadKey,
  readPortalStatusApprovals,
} from '@/lib/demo/demoPortalStatusReview'
import { DEMO_PORTAL_STATUS_APPROVALS_STORAGE_KEY } from '@/lib/demo/demoPersistence'

const draft = {
  statusLabel: 'Closing date confirmed',
  clientFacingSummary: 'Your closing date is confirmed. Closing documents are still being prepared.',
  pendingItems: ['Closing documents are still being prepared.'],
}

describe('demoPortalStatusReview', () => {
  const memory = new Map<string, string>()

  beforeEach(() => {
    memory.clear()
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => memory.get(key) ?? null,
        setItem: (key: string, value: string) => {
          memory.set(key, value)
        },
        removeItem: (key: string) => {
          memory.delete(key)
        },
      },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('keeps an unapproved draft off the approved portal status', () => {
    const payloadKey = portalStatusPayloadKey({ fileId: 'FL-2026-001' })
    expect(getApprovedPortalStatus('matter-001', payloadKey)).toBeNull()
    expect(readPortalStatusApprovals()).toEqual({})
  })

  it('returns approved text only for the same matter and payload', () => {
    const payloadKey = portalStatusPayloadKey({ fileId: 'FL-2026-001', statusLabel: 'Closing date confirmed' })
    const saved = approvePortalStatusDraft({
      matterId: 'matter-001',
      payloadKey,
      draft,
      staffId: 'staff-emma-kline',
      approvedAt: '2026-12-23T15:00:00.000Z',
    })
    expect(saved?.draft.clientFacingSummary).toBe(draft.clientFacingSummary)
    expect(getApprovedPortalStatus('matter-001', payloadKey)?.clientFacingSummary).toBe(draft.clientFacingSummary)
    expect(getApprovedPortalStatus('matter-001', portalStatusPayloadKey({ fileId: 'FL-2026-001' }))).toBeNull()
    expect(memory.get(DEMO_PORTAL_STATUS_APPROVALS_STORAGE_KEY)).toContain('matter-001')
  })

  it('rejects staff-only wording', () => {
    expect(
      approvePortalStatusDraft({
        matterId: 'matter-001',
        payloadKey: 'payload',
        draft: { ...draft, clientFacingSummary: 'AML review is still open.' },
        staffId: 'staff-emma-kline',
      }),
    ).toBeNull()
  })
})
