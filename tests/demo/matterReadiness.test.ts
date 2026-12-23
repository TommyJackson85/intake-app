import { describe, expect, it } from 'vitest'
import { demoSeedData } from '@/lib/demo/demoData'
import { getDemoMatters } from '@/lib/demo/demoMatters'
import { buildMatterClosingReadiness } from '@/lib/demo/matterReadiness'
import { buildPortalMilestoneView } from '@/lib/demo/portalMilestones'
import type { DemoDocumentRequest, DemoMatter, DemoTask } from '@/lib/demo/types'

function matterById(id: string): DemoMatter {
  const matter = getDemoMatters().find((row) => row.id === id)
  if (!matter) throw new Error(`missing seed matter ${id}`)
  return matter
}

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

describe('matter closing readiness', () => {
  it('keeps matter-001 on Title Search and not cleared to close', () => {
    const matter = matterById('matter-001')
    const readiness = buildMatterClosingReadiness(matter, demoSeedData.documentRequests)
    expect(readiness.stage).toBe('Title Search')
    expect(readiness.clearedToClose).toBe(false)
    expect(readiness.label).toBe('Not cleared to close')
    expect(readiness.why.join(' ')).toMatch(/Request payoff from seller lender is in progress/)
    expect(readiness.why.join(' ')).toMatch(/Prepare Closing Disclosure\/ALTA is in progress/)
    expect(readiness.why.join(' ')).toMatch(/1 client document request still open/)
    expect(readiness.why).toContain('Wire instructions have not been verified by phone')
    expect(readiness.message).toMatch(/not cleared to close/i)
  })

  it('names the client portal label separately from the staff stage', () => {
    const matter = matterById('matter-001')
    const portal = buildPortalMilestoneView({
      matter,
      documentRequests: demoSeedData.documentRequests,
    })
    expect(matter.status).toBe('Title Search')
    expect(portal.currentLabel).toBe('Closing date confirmed')
    expect(portal.currentLabel).not.toBe(matter.status)
  })

  it('returns cleared to close only when the checklist, date, requests, and phone verification agree', () => {
    const matter: DemoMatter = {
      ...matterById('matter-001'),
      status: 'Title Search',
      tasks: completedTasks(),
      wireInstructionPhoneVerifiedAt: '2026-12-23T15:30:00.000Z',
      wireInstructionPhoneVerifiedByStaffId: 'staff-katherine-ruiz',
    }
    const readiness = buildMatterClosingReadiness(matter, [])
    expect(readiness.stage).toBe('Title Search')
    expect(readiness.clearedToClose).toBe(true)
    expect(readiness.label).toBe('Cleared to close')
    expect(readiness.why).toEqual([])
  })

  it('keeps Cleared to Close off until wire instructions are verified by phone', () => {
    const matter: DemoMatter = {
      ...matterById('matter-001'),
      status: 'Title Search',
      tasks: completedTasks(),
    }
    const readiness = buildMatterClosingReadiness(matter, [])
    expect(readiness.clearedToClose).toBe(false)
    expect(readiness.label).toBe('Not cleared to close')
    expect(readiness.why).toEqual(['Wire instructions have not been verified by phone'])
  })

  it('keeps Cleared to Close off while a client document request is still open', () => {
    const matter: DemoMatter = {
      ...matterById('matter-001'),
      status: 'Cleared to Close',
      tasks: completedTasks(),
      wireInstructionPhoneVerifiedAt: '2026-12-23T15:30:00.000Z',
      wireInstructionPhoneVerifiedByStaffId: 'staff-katherine-ruiz',
    }
    const openRequest = demoSeedData.documentRequests.find((request) => request.id === 'docreq-001') as DemoDocumentRequest
    const readiness = buildMatterClosingReadiness(matter, [openRequest])
    expect(readiness.stage).toBe('Cleared to Close')
    expect(readiness.clearedToClose).toBe(false)
    expect(readiness.label).toBe('Not cleared to close')
    expect(readiness.why).toContain('1 client document request still open')
  })

  it('keeps seeded matter stages that are not claiming Cleared to Close', () => {
    expect(buildMatterClosingReadiness(matterById('matter-005'), []).stage).toBe('Title Search')
    expect(buildMatterClosingReadiness(matterById('matter-003'), []).stage).toBe('Title Search')
    expect(buildMatterClosingReadiness(matterById('matter-002'), []).stage).toBe('Scheduled for Closing')
    expect(buildMatterClosingReadiness(matterById('matter-004'), []).stage).toBe('Closed/Post-Closing')
  })
})
