import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEMO_AI_AUDIT_LOG_MAX,
  demoAiAuditFieldNames,
  readDemoAiAuditLog,
  recordDemoAiAuditApproval,
  recordDemoAiAuditRequest,
} from '@/lib/demo/demoAiAuditLog'
import {
  DEMO_AI_AUDIT_LOG_STORAGE_KEY,
  DEMO_LOCAL_STORAGE_KEYS,
  clearAllDemoPersistedState,
  serializeDemoPersistedData,
} from '@/lib/demo/demoPersistence'
import { approvePortalStatusDraft, portalStatusPayloadKey } from '@/lib/demo/demoPortalStatusReview'

describe('demoAiAuditLog', () => {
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

  it('records field names, time, and source without payload values', () => {
    const saved = recordDemoAiAuditRequest({
      feature: 'intakeSummary',
      payload: {
        fileId: 'FL-2026-001',
        buyerName: 'Noah Carter',
        ssn: '123-45-6789',
        nested: { itin: '900-70-0000', county: 'Orange' },
      },
      source: 'mock',
      at: '2026-12-23T15:20:00.000Z',
    })

    expect(saved?.fields).toEqual(['buyerName', 'fileId', 'nested'])
    expect(saved?.at).toBe('2026-12-23T15:20:00.000Z')
    expect(saved?.source).toBe('mock')
    expect(saved?.approvedByStaffId).toBeUndefined()

    const raw = memory.get(DEMO_AI_AUDIT_LOG_STORAGE_KEY) ?? ''
    expect(raw).toContain('fileId')
    expect(raw).not.toContain('Noah Carter')
    expect(raw).not.toContain('123-45-6789')
    expect(raw).not.toContain('ssn')
    expect(raw).not.toContain('itin')
    expect(demoAiAuditFieldNames({ ssnNumber: 'x', fileId: 'FL-1' })).toEqual(['fileId'])
  })

  it('records who approved portal status and when', () => {
    const payloadKey = portalStatusPayloadKey({
      fileId: 'FL-2026-001',
      clientName: 'Noah Carter',
      ssn: 'should-not-store',
    })
    const saved = approvePortalStatusDraft({
      matterId: 'matter-001',
      payloadKey,
      draft: {
        statusLabel: 'Closing date confirmed',
        clientFacingSummary: 'Your closing date is confirmed. Closing documents are still being prepared.',
        pendingItems: ['Closing documents are still being prepared.'],
      },
      staffId: 'staff-katherine-ruiz',
      approvedAt: '2026-12-23T15:21:00.000Z',
    })

    expect(saved?.approvedByStaffId).toBe('staff-katherine-ruiz')
    const log = readDemoAiAuditLog()
    expect(log).toHaveLength(1)
    expect(log[0]?.kind).toBe('approved')
    expect(log[0]?.feature).toBe('portalStatus')
    expect(log[0]?.at).toBe('2026-12-23T15:21:00.000Z')
    expect(log[0]?.approvedByStaffId).toBe('staff-katherine-ruiz')
    expect(log[0]?.fields).toEqual(['clientName', 'fileId'])
    expect(memory.get(DEMO_AI_AUDIT_LOG_STORAGE_KEY)).not.toContain('Noah Carter')
    expect(memory.get(DEMO_AI_AUDIT_LOG_STORAGE_KEY)).not.toContain('should-not-store')
  })

  it('keeps the newest entries when the log is capped', () => {
    for (let i = 0; i < DEMO_AI_AUDIT_LOG_MAX + 3; i += 1) {
      recordDemoAiAuditRequest({
        feature: 'intakeFollowups',
        payload: { clientName: `Person ${i}` },
        source: 'cache',
        at: `2026-12-23T15:${String(i).padStart(2, '0')}:00.000Z`,
      })
    }
    const log = readDemoAiAuditLog()
    expect(log).toHaveLength(DEMO_AI_AUDIT_LOG_MAX)
    expect(log[0]?.at).toBe('2026-12-23T15:03:00.000Z')
    expect(log[log.length - 1]?.at).toBe(`2026-12-23T15:${String(DEMO_AI_AUDIT_LOG_MAX + 2).padStart(2, '0')}:00.000Z`)
  })

  it('drops invalid stored rows and sensitive field names on read', () => {
    memory.set(
      DEMO_AI_AUDIT_LOG_STORAGE_KEY,
      serializeDemoPersistedData([
        {
          id: 'ok',
          kind: 'requested',
          at: '2026-12-23T15:22:00.000Z',
          feature: 'portalStatus',
          fields: ['fileId', 'ssn', 'itinNumber'],
          source: 'model',
        },
        { id: 'bad', kind: 'requested' },
      ]),
    )
    const log = readDemoAiAuditLog()
    expect(log).toHaveLength(1)
    expect(log[0]?.fields).toEqual(['fileId'])
  })

  it('is cleared with the rest of demo storage', () => {
    recordDemoAiAuditApproval({
      feature: 'portalStatus',
      fields: ['fileId'],
      staffId: 'staff-emma-kline',
      at: '2026-12-23T15:23:00.000Z',
    })
    expect(DEMO_LOCAL_STORAGE_KEYS).toContain(DEMO_AI_AUDIT_LOG_STORAGE_KEY)
    expect(readDemoAiAuditLog()).toHaveLength(1)
    clearAllDemoPersistedState()
    expect(readDemoAiAuditLog()).toEqual([])
    expect(memory.get(DEMO_AI_AUDIT_LOG_STORAGE_KEY)).toBeUndefined()
  })
})
