import { describe, expect, it } from 'vitest'
import { mockDemoAiDraft } from '@/lib/demo/demoAiDraft'
import { demoSeedData } from '@/lib/demo/demoData'
import { getDemoMatterById } from '@/lib/demo/demoMatters'
import { portalStatusDraftSchema } from '@/lib/demo/demoAiShared'
import {
  buildPortalStatusMessage,
  buildPortalStatusPayload,
  portalStatusTextIsClientSafe,
} from '@/lib/demo/portalStatusMessage'

const STAFF_LEAKS = ['AML', 'FinCEN', 'ALTA', 'payoff', 'Cleared to Close', 'checklist']

describe('demo portal status message', () => {
  it('builds a client-safe line for the open matter-001 file from readiness', () => {
    const matter = getDemoMatterById('matter-001')
    expect(matter).not.toBeNull()
    if (!matter) return

    const message = buildPortalStatusMessage(matter, demoSeedData.documentRequests)
    expect(message.statusLabel).toBe('Closing date confirmed')
    expect(message.clientFacingSummary).toContain('Your closing date is confirmed.')
    expect(message.clientFacingSummary).toContain('lender figure')
    expect(message.clientFacingSummary).toContain('Closing documents are still being prepared.')
    expect(message.pendingItems).toContain('Your firm is waiting on 1 requested document.')
    expect(message.clientFacingSummary).not.toContain('requested document')
    for (const leak of STAFF_LEAKS) {
      expect(message.clientFacingSummary).not.toContain(leak)
      expect(message.pendingItems.join(' ')).not.toContain(leak)
    }
    expect(portalStatusTextIsClientSafe(message.clientFacingSummary)).toBe(true)
  })

  it('keeps closed and intake portal lines free of staff checklist language', () => {
    const closed = getDemoMatterById('matter-004')
    const intake = getDemoMatterById('matter-007')
    expect(closed && intake).toBeTruthy()
    if (!closed || !intake) return

    const closedMessage = buildPortalStatusMessage(closed, demoSeedData.documentRequests)
    const intakeMessage = buildPortalStatusMessage(intake, demoSeedData.documentRequests)
    expect(closedMessage.clientFacingSummary).toContain('This transaction is closed.')
    expect(intakeMessage.clientFacingSummary).toContain('Your file is open.')
    expect(intakeMessage.clientFacingSummary).not.toContain('lender figure')
    expect(intakeMessage.clientFacingSummary).not.toContain('Closing documents are still being prepared.')
    expect(closedMessage.clientFacingSummary).not.toContain('AML')
    expect(intakeMessage.clientFacingSummary).not.toContain('AML')
  })

  it('grounds the portalStatus mock on the client-safe payload', () => {
    const matter = getDemoMatterById('matter-001')
    expect(matter).not.toBeNull()
    if (!matter) return

    const payload = buildPortalStatusPayload(matter, demoSeedData.documentRequests)
    const draft = mockDemoAiDraft('portalStatus', payload)
    expect(portalStatusDraftSchema.safeParse(draft).success).toBe(true)
    if (!('clientFacingSummary' in draft)) return
    expect(draft.clientFacingSummary).toBe(payload.clientFacingSummary)
    expect(draft.statusLabel).toBe('Closing date confirmed')
    expect(draft.clientFacingSummary).not.toContain('ALTA')
  })
})
