import { describe, expect, it } from 'vitest'
import { demoSeedData } from '@/lib/demo/demoData'
import { getDemoMatters } from '@/lib/demo/demoMatters'
import { buildPortalMilestoneView, PORTAL_MILESTONE_LABELS } from '@/lib/demo/portalMilestones'
import type { DemoDocumentRequest, DemoMatter } from '@/lib/demo/types'

function matterById(id: string): DemoMatter {
  const matter = getDemoMatters().find((row) => row.id === id)
  if (!matter) throw new Error(`missing seed matter ${id}`)
  return matter
}

function viewFor(id: string, documentRequests = demoSeedData.documentRequests) {
  return buildPortalMilestoneView({
    matter: matterById(id),
    documentRequests,
  })
}

function completedIds(id: string) {
  return viewFor(id).steps.filter((step) => step.completed).map((step) => step.id)
}

describe('portal milestone progress', () => {
  it('omits AML labels from the client milestone vocabulary', () => {
    const labels = Object.values(PORTAL_MILESTONE_LABELS).join(' ')
    expect(labels).not.toMatch(/AML/i)
    for (const matter of getDemoMatters()) {
      const view = buildPortalMilestoneView({
        matter,
        documentRequests: demoSeedData.documentRequests,
      })
      expect(view.steps.map((step) => step.label).join(' ')).not.toMatch(/AML/i)
      expect(view.history.map((step) => step.label).join(' ')).not.toMatch(/AML/i)
    }
  })

  it('derives progress for every seeded matter instead of leaving later files pending', () => {
    for (const matter of getDemoMatters()) {
      const view = buildPortalMilestoneView({
        matter,
        documentRequests: demoSeedData.documentRequests,
      })
      expect(view.currentLabel).not.toBe('Pending')
      expect(view.steps.some((step) => step.completed)).toBe(true)
      expect(view.history.length).toBeGreaterThan(0)
    }
  })

  it('shows matter-001 as closing date confirmed while a document request is still open', () => {
    const view = viewFor('matter-001')
    expect(view.currentLabel).toBe('Closing date confirmed')
    expect(view.waitingOnDocuments).toBe(true)
    expect(view.openDocumentRequestCount).toBe(1)
    expect(view.nextId).toBe('contracts_signed')
    expect(completedIds('matter-001')).toEqual([
      'instruction_received',
      'title_search_started',
      'title_search_complete',
      'contracts_received',
      'closing_date_set',
    ])
    expect(completedIds('matter-001')).not.toContain('contracts_signed')
  })

  it('clears the waiting-on-documents flag after the open request is fulfilled', () => {
    const fulfilled = demoSeedData.documentRequests.map((request) =>
      request.id === 'docreq-001'
        ? { ...request, status: 'fulfilled' as const, fulfilled_document_id: 'doc-upload-001' }
        : request,
    )
    const view = viewFor('matter-001', fulfilled)
    expect(view.waitingOnDocuments).toBe(false)
    expect(view.openDocumentRequestCount).toBe(0)
    expect(view.currentLabel).toBe('Closing date confirmed')
  })

  it('ignores cancelled document requests when deriving portal progress', () => {
    const cancelled: DemoDocumentRequest[] = demoSeedData.documentRequests.map((request) =>
      request.id === 'docreq-001'
        ? {
            ...request,
            lifecycle: {
              status: 'cancelled',
              cancelledAt: '2026-12-23T10:00:00.000Z',
              cancelledById: 'staff-emma-kline',
              cancelledByName: 'Emma Kline',
            },
          }
        : request,
    )
    const view = viewFor('matter-001', cancelled)
    expect(view.waitingOnDocuments).toBe(false)
    expect(view.openDocumentRequestCount).toBe(0)
  })

  it('shows matter-002 as contracts signed after the closing date is confirmed', () => {
    const view = viewFor('matter-002')
    expect(view.currentLabel).toBe('Contracts signed')
    expect(view.nextId).toBe('closed')
    expect(completedIds('matter-002')).toContain('closing_date_set')
    expect(completedIds('matter-002')).toContain('contracts_signed')
  })

  it('shows matter-003 title search in progress', () => {
    const view = viewFor('matter-003')
    expect(view.currentLabel).toBe('Title search started')
    expect(view.nextId).toBe('title_search_complete')
    expect(completedIds('matter-003')).toEqual(['instruction_received', 'title_search_started'])
  })

  it('shows matter-004 as closed', () => {
    const view = viewFor('matter-004')
    expect(view.currentLabel).toBe('Transaction closed')
    expect(view.nextId).toBeNull()
    expect(view.steps.every((step) => step.completed)).toBe(true)
  })

  it('shows property-tax title-search matters as title search started', () => {
    expect(viewFor('matter-005').currentLabel).toBe('Title search started')
    expect(viewFor('matter-006').currentLabel).toBe('Title search started')
  })

  it('shows the tax-deed intake matter as instruction received', () => {
    const view = viewFor('matter-007')
    expect(view.currentLabel).toBe('Instruction received')
    expect(view.nextId).toBe('title_search_started')
    expect(completedIds('matter-007')).toEqual(['instruction_received'])
  })

  it('moves title search complete when the checklist task is completed', () => {
    const matter = matterById('matter-003')
    const updated: DemoMatter = {
      ...matter,
      tasks: matter.tasks.map((task) =>
        /title search/i.test(task.title) ? { ...task, status: 'completed' } : task,
      ),
    }
    const view = buildPortalMilestoneView({ matter: updated, documentRequests: [] })
    expect(view.currentLabel).toBe('Title search complete')
    expect(view.nextId).toBe('contracts_received')
  })
})
