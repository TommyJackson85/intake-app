import { describe, expect, it } from 'vitest'
import {
  contractFormVersionNote,
  defaultContractFormVersionForNewMatter,
  seedContractFormVersion,
} from '@/lib/demo/contractFormVersion'
import { getDemoMatterById } from '@/lib/demo/demoMatters'
import { buildEngagementLetterDescription } from '@/lib/demo/engagementLetterPreview'
import { buildMatterClosingReadiness } from '@/lib/demo/matterReadiness'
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

describe('contract form version', () => {
  it('uses the December 7 footer only when the contract date is on or after that day', () => {
    expect(
      seedContractFormVersion({
        contractDate: '2026-12-06',
        property: { address: '', county: '', property_type: 'Single-Family Home' },
      }),
    ).toBe('fr_bar_7x_rev_2_26')
    expect(
      seedContractFormVersion({
        contractDate: '2026-12-07',
        property: { address: '', county: '', property_type: 'Condo' },
      }),
    ).toBe('fr_bar_8_rev_12_26')
    expect(
      seedContractFormVersion({
        contractDate: '2026-12-08',
        property: { address: '', county: '', property_type: 'Land' },
      }),
    ).toBe('vac_16')
    expect(
      seedContractFormVersion({
        contractDate: '',
        property: { address: '', county: '', property_type: 'Land' },
      }),
    ).toBe('unknown')
  })

  it('opens a new file on the form current that day', () => {
    expect(defaultContractFormVersionForNewMatter('Single-Family Home', '2026-12-06')).toBe('fr_bar_7x_rev_2_26')
    expect(defaultContractFormVersionForNewMatter('Townhouse', '2026-12-23')).toBe('fr_bar_8_rev_12_26')
    expect(defaultContractFormVersionForNewMatter('Land', '2026-12-23')).toBe('vac_16')
  })

  it('seeds each demo matter from the contract date staff sees', () => {
    const matter = getDemoMatterById('matter-001')
    expect(matter?.contractFormVersion).toBe(
      seedContractFormVersion({
        contractDate: matter?.contractDate ?? '',
        property: matter?.property ?? { address: '', county: '', property_type: 'Single-Family Home' },
      }),
    )
    const taxDeed = getDemoMatterById('matter-007')
    expect(taxDeed?.contractDate).toBe('')
    expect(taxDeed?.contractFormVersion).toBe('unknown')
  })

  it('describes the December 7 residential changes without treating them as legal advice', () => {
    expect(contractFormVersionNote('fr_bar_8_rev_12_26')).toContain('Paragraph 3')
    expect(contractFormVersionNote('fr_bar_asis_8_rev_12_26')).toContain('arising out of or related to')
    expect(contractFormVersionNote('vac_16')).toContain('seller’s brokerage')
  })

  it('leaves the engagement letter template unchanged because it does not quote the contract form', () => {
    const description = buildEngagementLetterDescription({
      clientName: 'Noah Carter',
      scopeSummary: 'Residential closing',
    })
    expect(description).toContain('Client: Noah Carter')
    expect(description).not.toContain('Paragraph 3')
    expect(description).not.toContain('FloridaRealtors/FloridaBar')
  })

  it('does not change cleared-to-close readiness when the form version is missing', () => {
    const matter = {
      status: 'Scheduled for Closing',
      tasks: completedTasks(),
      key_dates: { closing_date: '2026-12-23' },
      wireInstructionPhoneVerifiedAt: '2026-12-22T15:00:00.000Z',
      wireInstructionPhoneVerifiedByStaffId: 'staff-katherine-ruiz',
    } as Pick<
      DemoMatter,
      | 'status'
      | 'tasks'
      | 'key_dates'
      | 'wireInstructionPhoneVerifiedAt'
      | 'wireInstructionPhoneVerifiedByStaffId'
      | 'contractFormVersion'
    >
    expect(buildMatterClosingReadiness(matter).label).toBe('Cleared to close')
  })
})
