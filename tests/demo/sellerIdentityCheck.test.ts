import { describe, expect, it } from 'vitest'
import { getDemoMatterById } from '@/lib/demo/demoMatters'
import { buildMatterClosingReadiness } from '@/lib/demo/matterReadiness'
import { buildMatterNextAction } from '@/lib/demo/matterNextAction'
import { buildPortalStatusMessage } from '@/lib/demo/portalStatusMessage'
import {
  sellerIdentityCheckBlocksClose,
  sellerIdentityCheckRequired,
  sellerIdentityChecked,
} from '@/lib/demo/sellerIdentityCheck'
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

function readyMatter(overrides: Partial<DemoMatter>): DemoMatter {
  const seed = getDemoMatterById('matter-001')
  if (!seed) throw new Error('missing seed matter')
  return {
    ...seed,
    status: 'Title Search',
    tasks: completedTasks(),
    wireInstructionPhoneVerifiedAt: '2026-12-23T15:30:00.000Z',
    wireInstructionPhoneVerifiedByStaffId: 'staff-katherine-ruiz',
    ...overrides,
  }
}

describe('seller identity check', () => {
  it('requires a check for vacant land and non-owner-occupied sellers', () => {
    const seed = getDemoMatterById('matter-001')
    expect(seed).not.toBeNull()
    if (!seed) return
    expect(sellerIdentityCheckRequired(seed)).toBe(false)
    expect(
      sellerIdentityCheckRequired({
        ...seed,
        property: { ...seed.property, property_type: 'Land' },
      }),
    ).toBe(true)
    expect(
      sellerIdentityCheckRequired({
        ...seed,
        transactionContext: {
          matterKind: 'purchase',
          clientRole: 'buyer',
          propertyKind: 'vacant_land',
          transactionStage: 'under_contract',
          primaryConcern: 'title',
          notes: '',
        },
      }),
    ).toBe(true)
    expect(sellerIdentityCheckRequired({ ...seed, sellerOccupancy: 'non_owner_occupied' })).toBe(true)
    expect(sellerIdentityCheckRequired({ ...seed, sellerOccupancy: 'owner_occupied' })).toBe(false)
  })

  it('treats a missing or partial check record as unchecked', () => {
    expect(sellerIdentityChecked({})).toBe(false)
    expect(sellerIdentityChecked({ sellerIdentityCheckedAt: '2026-12-23T15:30:00.000Z' })).toBe(false)
    expect(
      sellerIdentityChecked({
        sellerIdentityCheckedAt: '2026-12-23T15:30:00.000Z',
        sellerIdentityCheckedByStaffId: 'staff-katherine-ruiz',
      }),
    ).toBe(true)
  })

  it('keeps cleared to close blocked until a required seller identity check is recorded', () => {
    const land = getDemoMatterById('matter-001')
    expect(land).not.toBeNull()
    if (!land) return
    const vacant = readyMatter({
      property: { ...land.property, property_type: 'Land' },
    })
    expect(buildMatterClosingReadiness(vacant, []).why).toContain('Seller identity has not been checked')

    const unchecked = readyMatter({ sellerOccupancy: 'non_owner_occupied' })
    expect(sellerIdentityCheckBlocksClose(unchecked)).toBe(true)
    const blocked = buildMatterClosingReadiness(unchecked, [])
    expect(blocked.clearedToClose).toBe(false)
    expect(blocked.why).toContain('Seller identity has not been checked')

    const checked = readyMatter({
      sellerOccupancy: 'non_owner_occupied',
      sellerIdentityCheckedAt: '2026-12-23T15:40:00.000Z',
      sellerIdentityCheckedByStaffId: 'staff-katherine-ruiz',
    })
    expect(buildMatterClosingReadiness(checked, []).clearedToClose).toBe(true)
    expect(buildMatterNextAction(unchecked, []).label).toBe('Check seller identity')
  })

  it('seeds the trust seller file as non-owner-occupied', () => {
    const matter = getDemoMatterById('matter-003')
    expect(matter?.sellerOccupancy).toBe('non_owner_occupied')
    expect(matter && sellerIdentityCheckRequired(matter)).toBe(true)
  })

  it('keeps the portal identity line free of tax-id wording', () => {
    const matter = readyMatter({
      sellerOccupancy: 'non_owner_occupied',
      wireInstructionPhoneVerifiedAt: null,
      wireInstructionPhoneVerifiedByStaffId: null,
    })
    const message = buildPortalStatusMessage(matter, [])
    expect(message.clientFacingSummary).toContain("Your firm is still confirming the seller's identity.")
    expect(message.clientFacingSummary).not.toMatch(/ssn|itin|tax id/i)
    expect(message.pendingItems.join(' ')).not.toMatch(/ssn|itin|tax id/i)
  })
})
