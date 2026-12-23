import { describe, expect, it } from 'vitest'
import { demoSeedData } from '@/lib/demo/demoData'
import { getDemoMatters } from '@/lib/demo/demoMatters'
import { buildMatterNextAction } from '@/lib/demo/matterNextAction'
import type { DemoMatter, DemoTask } from '@/lib/demo/types'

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

describe('matter next action', () => {
  it('asks staff to follow up on the open matter-001 document request', () => {
    const action = buildMatterNextAction(matterById('matter-001'), demoSeedData.documentRequests)
    expect(action.label).toBe('Follow up on 1 open document request')
  })

  it('asks staff to verify wire instructions by phone before scheduling signing', () => {
    const matter: DemoMatter = {
      ...matterById('matter-001'),
      status: 'Title Search',
      tasks: completedTasks(),
    }
    const action = buildMatterNextAction(matter, [])
    expect(action.label).toBe('Verify wire instructions by phone')
  })

  it('asks staff to schedule signing when the file is cleared to close', () => {
    const matter: DemoMatter = {
      ...matterById('matter-001'),
      status: 'Title Search',
      tasks: completedTasks(),
      wireInstructionPhoneVerifiedAt: '2026-12-23T15:30:00.000Z',
      wireInstructionPhoneVerifiedByStaffId: 'staff-katherine-ruiz',
    }
    const action = buildMatterNextAction(matter, [])
    expect(action.label).toBe('Schedule signing')
  })

  it('asks staff to set a missing closing date before later checklist work', () => {
    const matter: DemoMatter = {
      ...matterById('matter-001'),
      key_dates: { ...matterById('matter-001').key_dates, closing_date: '' },
      tasks: completedTasks(),
    }
    const action = buildMatterNextAction(matter, [])
    expect(action.label).toBe('Set the closing date')
  })
})
