import { describe, expect, it } from 'vitest'
import { getDemoMatterById } from '@/lib/demo/demoMatters'
import { buildPortalStatusMessage } from '@/lib/demo/portalStatusMessage'
import { wireInstructionPhoneVerified } from '@/lib/demo/wireInstructionVerification'
import type { DemoMatter, DemoTask } from '@/lib/demo/types'

function completedTasks(): DemoTask[] {
  return [
    { id: 't1', title: 'Receive executed contract', status: 'completed', deletedAt: null },
    { id: 't2', title: 'Order title search', status: 'completed', deletedAt: null },
    { id: 't3', title: 'Order municipal lien/search', status: 'completed', deletedAt: null },
    { id: 't4', title: 'Request payoff from seller lender', status: 'completed', deletedAt: null },
    { id: 't5', title: 'Prepare Closing Disclosure/ALTA', status: 'completed', deletedAt: null },
    { id: 't6', title: 'Schedule signing', status: 'not_started', deletedAt: null },
  ]
}

describe('wire instruction phone verification', () => {
  it('treats a missing or partial record as unverified', () => {
    expect(wireInstructionPhoneVerified({})).toBe(false)
    expect(wireInstructionPhoneVerified({ wireInstructionPhoneVerifiedAt: '2026-12-23T15:30:00.000Z' })).toBe(false)
    expect(
      wireInstructionPhoneVerified({
        wireInstructionPhoneVerifiedAt: '2026-12-23T15:30:00.000Z',
        wireInstructionPhoneVerifiedByStaffId: 'staff-katherine-ruiz',
      }),
    ).toBe(true)
  })

  it('keeps the portal payment-instruction line free of staff wire wording', () => {
    const seed = getDemoMatterById('matter-001')
    expect(seed).not.toBeNull()
    if (!seed) return
    const matter: DemoMatter = {
      ...seed,
      tasks: completedTasks(),
    }
    const message = buildPortalStatusMessage(matter, [])
    expect(message.clientFacingSummary).toContain('Your firm is still confirming closing payment instructions.')
    expect(message.clientFacingSummary).not.toMatch(/wire/i)
    expect(message.pendingItems.join(' ')).not.toMatch(/wire/i)
  })
})
