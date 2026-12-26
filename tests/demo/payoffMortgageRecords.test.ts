import { describe, expect, it } from 'vitest'
import { getDemoMatterById } from '@/lib/demo/demoMatters'
import { buildMatterClosingReadiness } from '@/lib/demo/matterReadiness'
import {
  mortgageRecorded,
  payoffSentRecorded,
  staffInitials,
} from '@/lib/demo/payoffMortgageRecords'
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

describe('payoff sent and mortgage recorded', () => {
  it('builds staff initials from the demo staff names', () => {
    expect(staffInitials('Katherine Ruiz, Esq.')).toBe('KR')
    expect(staffInitials('Emma Kline')).toBe('EK')
  })

  it('treats a missing date or initial as not recorded', () => {
    expect(payoffSentRecorded({})).toBe(false)
    expect(payoffSentRecorded({ payoffSentDate: '2026-12-23', payoffSentByStaffId: 'staff-katherine-ruiz' })).toBe(false)
    expect(
      payoffSentRecorded({
        payoffSentDate: '2026-12-23',
        payoffSentByStaffId: 'staff-katherine-ruiz',
        payoffSentByInitial: 'KR',
      }),
    ).toBe(true)
    expect(mortgageRecorded({ mortgageRecordedDate: '21 Mar 2026' })).toBe(false)
  })

  it('seeds the closed file with payoff sent and mortgage recorded dates and initials', () => {
    const matter = getDemoMatterById('matter-004')
    expect(matter && payoffSentRecorded(matter)).toBe(true)
    expect(matter && mortgageRecorded(matter)).toBe(true)
    expect(matter?.payoffSentByInitial).toBe('EK')
    expect(matter?.mortgageRecordedByInitial).toBe('EK')
  })

  it('does not add these records to the cleared-to-close checklist', () => {
    const seed = getDemoMatterById('matter-001')
    expect(seed).not.toBeNull()
    if (!seed) return
    const matter: DemoMatter = {
      ...seed,
      status: 'Title Search',
      tasks: completedTasks(),
      wireInstructionPhoneVerifiedAt: '2026-12-23T15:30:00.000Z',
      wireInstructionPhoneVerifiedByStaffId: 'staff-katherine-ruiz',
    }
    const readiness = buildMatterClosingReadiness(matter, [])
    expect(readiness.clearedToClose).toBe(true)
    expect(readiness.why.join(' ')).not.toMatch(/payoff sent|mortgage recorded/i)
  })
})
