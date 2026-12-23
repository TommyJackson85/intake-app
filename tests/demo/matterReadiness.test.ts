import { describe, expect, it } from 'vitest'
import { demoSeedData } from '@/lib/demo/demoData'
import { getDemoMatters } from '@/lib/demo/demoMatters'
import { buildMatterClosingReadiness } from '@/lib/demo/matterReadiness'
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
  it('does not label matter-001 Cleared to Close and lists the open reasons', () => {
    const readiness = buildMatterClosingReadiness(matterById('matter-001'), demoSeedData.documentRequests)
    expect(readiness.clearedToClose).toBe(false)
    expect(readiness.status).toBe('Title Search')
    expect(readiness.status).not.toBe('Cleared to Close')
    expect(readiness.why.join(' ')).toMatch(/Request payoff from seller lender is in progress/)
    expect(readiness.why.join(' ')).toMatch(/Prepare Closing Disclosure\/ALTA is in progress/)
    expect(readiness.why.join(' ')).toMatch(/1 client document request still open/)
    expect(readiness.message).toMatch(/not cleared to close/i)
  })

  it('returns Cleared to Close only when the checklist, date, and requests agree', () => {
    const matter: DemoMatter = {
      ...matterById('matter-001'),
      status: 'Title Search',
      tasks: completedTasks(),
    }
    const readiness = buildMatterClosingReadiness(matter, [])
    expect(readiness.status).toBe('Cleared to Close')
    expect(readiness.clearedToClose).toBe(true)
    expect(readiness.why).toEqual([])
  })

  it('keeps Cleared to Close off while a client document request is still open', () => {
    const matter: DemoMatter = {
      ...matterById('matter-001'),
      status: 'Cleared to Close',
      tasks: completedTasks(),
    }
    const openRequest = demoSeedData.documentRequests.find((request) => request.id === 'docreq-001') as DemoDocumentRequest
    const readiness = buildMatterClosingReadiness(matter, [openRequest])
    expect(readiness.clearedToClose).toBe(false)
    expect(readiness.status).toBe('Title Search')
    expect(readiness.why).toContain('1 client document request still open')
  })

  it('keeps seeded Title Search labels that are not claiming Cleared to Close', () => {
    expect(buildMatterClosingReadiness(matterById('matter-005'), []).status).toBe('Title Search')
    expect(buildMatterClosingReadiness(matterById('matter-003'), []).status).toBe('Title Search')
    expect(buildMatterClosingReadiness(matterById('matter-002'), []).status).toBe('Scheduled for Closing')
    expect(buildMatterClosingReadiness(matterById('matter-004'), []).status).toBe('Closed/Post-Closing')
  })
})
