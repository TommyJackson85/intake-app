/**
 * Single closing-readiness model for the demo matter workspace.
 * The Cleared to Close label and the Overview readiness card both read this result.
 */
import { deriveMatterStatus, type DerivedDemoMatterStatus } from '@/lib/demo-utils'
import { isActiveClientDocumentRequest } from '@/lib/demo/staffCancelClientDocumentRequest'
import type { DemoDocumentRequest, DemoMatter, DemoTask } from '@/lib/demo/types'

export const CLEARED_TO_CLOSE_TASKS = [
  'Receive executed contract',
  'Order title search',
  'Order municipal lien/search',
  'Request payoff from seller lender',
  'Prepare Closing Disclosure/ALTA',
] as const

export type MatterClosingReadiness = {
  status: DerivedDemoMatterStatus
  clearedToClose: boolean
  why: string[]
  message: string
}

function activeTasks(matter: Pick<DemoMatter, 'tasks'>): DemoTask[] {
  return (matter.tasks || []).filter((task) => task != null && !task.deletedAt)
}

function taskByTitle(tasks: DemoTask[], title: string): DemoTask | undefined {
  return tasks.find((task) => task.title === title)
}

function openRequestCount(matterId: string, documentRequests: readonly DemoDocumentRequest[]): number {
  return documentRequests.filter(
    (request) =>
      request.matter_id === matterId &&
      request.status === 'open' &&
      !request.fulfilled_document_id &&
      isActiveClientDocumentRequest(request),
  ).length
}

function incompleteTaskWhy(task: DemoTask | undefined, title: string): string | null {
  if (!task) return `${title} is missing from the checklist`
  if (task.status === 'completed') return null
  if (task.status === 'in_progress') return `${title} is in progress`
  return `${title} is not completed`
}

/**
 * Display status for staff labels. A Cleared to Close claim is kept only when
 * the checklist, closing date, and open document requests all agree.
 * Other stored pipeline labels stay in place so seeded Title Search files do not
 * collapse back to Intake.
 */
export function buildMatterClosingReadiness(
  matter: Pick<DemoMatter, 'id' | 'status' | 'tasks' | 'key_dates'>,
  documentRequests: readonly DemoDocumentRequest[] = [],
  now: Date = new Date(),
): MatterClosingReadiness {
  const tasks = activeTasks(matter)
  const derived = deriveMatterStatus(tasks, matter.key_dates?.closing_date, now)
  const why: string[] = []

  for (const title of CLEARED_TO_CLOSE_TASKS) {
    const reason = incompleteTaskWhy(taskByTitle(tasks, title), title)
    if (reason) why.push(reason)
  }

  const signing = taskByTitle(tasks, 'Schedule signing')
  if (signing?.status === 'completed') {
    why.push('Schedule signing is already completed')
  }

  if (!(matter.key_dates?.closing_date || '').trim()) {
    why.push('Closing date is not set')
  }

  const openCount = openRequestCount(matter.id, documentRequests)
  if (openCount > 0) {
    why.push(
      `${openCount} client document request${openCount === 1 ? '' : 's'} still open`,
    )
  }

  const checklistClear =
    CLEARED_TO_CLOSE_TASKS.every((title) => taskByTitle(tasks, title)?.status === 'completed') &&
    signing?.status !== 'completed' &&
    Boolean((matter.key_dates?.closing_date || '').trim()) &&
    openCount === 0

  let status: DerivedDemoMatterStatus = matter.status
  if (checklistClear) {
    status = 'Cleared to Close'
  } else if (matter.status === 'Cleared to Close' || derived === 'Cleared to Close') {
    status = derived === 'Cleared to Close' ? 'Title Search' : derived
  }

  const clearedToClose = status === 'Cleared to Close'
  const message = clearedToClose
    ? 'Cleared-to-close checklist conditions are met, the closing date is set, and no client document requests remain open.'
    : status === 'Scheduled for Closing' || status === 'Closed/Post-Closing'
      ? 'Signing is already scheduled or the file has moved past closing. This is not a Cleared to Close label.'
      : 'This matter is not cleared to close.'

  return {
    status,
    clearedToClose,
    why: clearedToClose ? [] : why,
    message,
  }
}

export function matterStatusFromReadiness(
  matter: Pick<DemoMatter, 'id' | 'status' | 'tasks' | 'key_dates'>,
  documentRequests: readonly DemoDocumentRequest[] = [],
  now: Date = new Date(),
): DerivedDemoMatterStatus {
  return buildMatterClosingReadiness(matter, documentRequests, now).status
}
