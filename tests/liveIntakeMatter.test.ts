import { describe, expect, it } from 'vitest'
import {
  buildLiveFileId,
  conflictCheckBlockReason,
  conflictCheckWriteError,
  expectedClosingDateFromIntake,
  nextLiveFileSequence,
  openMatterBlockReason,
  type LiveIntakeLeadGate,
} from '@/lib/liveIntakeMatter'
import { intakeStatusLabel } from '@/lib/status'

const submitted: LiveIntakeLeadGate = {
  status: 'submitted',
  submitted_at: '2026-12-29T12:00:00.000Z',
  conflict_check_status: 'clear',
  linked_matter_id: null,
  client_email: 'buyer@example.com',
  client_full_name: 'Buyer One',
  matter_type: 'real_estate_purchase',
  property_address: '1 Main St',
  intake_data: { targetClosingDate: '2026-04-15' },
}

describe('live intake to matter gate', () => {
  it('blocks conflict check until the client submits', () => {
    expect(conflictCheckBlockReason({ ...submitted, status: 'draft', submitted_at: null })).toMatch(/submit/)
  })

  it('allows opening only after a clear conflict check', () => {
    expect(openMatterBlockReason(submitted)).toBeNull()
    expect(openMatterBlockReason({ ...submitted, conflict_check_status: 'pending' })).toMatch(/conflict check/)
    expect(openMatterBlockReason({ ...submitted, conflict_check_status: 'flagged' })).toMatch(/flagged/)
    expect(openMatterBlockReason({ ...submitted, linked_matter_id: 'matter-1' })).toMatch(/already linked/)
    expect(openMatterBlockReason({ ...submitted, status: 'converted' })).toMatch(/already linked/)
  })

  it('requires a note for a flagged conflict and for confirming no conflict', () => {
    expect(conflictCheckWriteError({ currentStatus: 'pending', nextStatus: 'clear', note: '' })).toBeNull()
    expect(conflictCheckWriteError({ currentStatus: 'pending', nextStatus: 'flagged', note: '' })).toMatch(/note/)
    expect(
      conflictCheckWriteError({ currentStatus: 'pending', nextStatus: 'confirmed_no_conflict', note: 'Reviewed' })
    ).toMatch(/flagged/)
    expect(
      conflictCheckWriteError({ currentStatus: 'flagged', nextStatus: 'confirmed_no_conflict', note: 'No match' })
    ).toBeNull()
  })

  it('reads a closing date and builds a firm file id', () => {
    expect(expectedClosingDateFromIntake(submitted.intake_data)).toBe('2026-04-15')
    expect(expectedClosingDateFromIntake({ targetClosingDate: 'April 15' })).toBeNull()
    expect(buildLiveFileId(new Date('2026-12-29T00:00:00.000Z'), 4)).toBe('LI-2026-004')
    expect(nextLiveFileSequence(['LI-2026-002', 'LI-2025-009', null], new Date('2026-12-29T00:00:00.000Z'))).toBe(3)
    expect(intakeStatusLabel('converted')).toBe('Matter opened')
  })
})
