import { describe, expect, it } from 'vitest'
import { demoSeedData } from '@/lib/demo/demoData'
import { mergeStoredIntakeLeadsWithSeed } from '@/lib/demo/demoIntakeFlow'
import { refreshStaleSeedDates, shiftDemoSeedDates } from '@/lib/demo/demoSeedDates'
import type { DemoIntakeLead } from '@/lib/demo/types'

describe('mergeStoredIntakeLeadsWithSeed', () => {
  it('keeps stored lead edits and restores seed leads missing from storage', () => {
    const seed = demoSeedData.intakeLeads
    const storedSeed = {
      ...seed[0]!,
      emailRecipientName: 'Stored recipient',
    }
    const created: DemoIntakeLead = {
      ...seed[1]!,
      id: 'intake-lead-created-010',
      token: 'demo-token-created-010',
      fileReference: 'FL-2026-010',
    }

    const merged = mergeStoredIntakeLeadsWithSeed([storedSeed, created], seed)
    expect(merged.find((lead) => lead.id === storedSeed.id)?.emailRecipientName).toBe('Stored recipient')
    expect(merged.map((lead) => lead.id)).toEqual(expect.arrayContaining(seed.map((lead) => lead.id)))
    expect(merged.some((lead) => lead.id === created.id)).toBe(true)
  })

  it('refreshes unedited seed lead dates saved on the previous day', () => {
    const fresh = demoSeedData.intakeLeads.find((lead) => lead.id === 'intake-lead-seed-002')!
    const stored = shiftDemoSeedDates(fresh, -1)
    const refreshed = refreshStaleSeedDates(stored, fresh)
    expect(refreshed.createdAt).toBe(fresh.createdAt)
    expect(refreshed.intake.targetClosingDate).toBe(fresh.intake.targetClosingDate)

    const edited = {
      ...stored,
      intake: { ...stored.intake, targetClosingDate: '2026-12-01' },
    }
    expect(refreshStaleSeedDates(edited, fresh).intake.targetClosingDate).toBe('2026-12-01')
  })
})
