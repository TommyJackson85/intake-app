/**
 * Closing-readiness model for the demo matter workspace.
 * Readiness is derived from the checklist, closing date, and open document requests.
 * It does not rewrite the stored matter stage.
 */
import {
  closingReadinessLabel,
  matterStage,
  type ClosingReadinessLabel,
  type MatterStage,
} from '@/lib/demo/matterStatus'
import { isActiveClientDocumentRequest } from '@/lib/demo/staffCancelClientDocumentRequest'
import type { DemoDocumentRequest, DemoMatter, DemoTask } from '@/lib/demo/types'
import {
  WIRE_INSTRUCTION_PHONE_UNVERIFIED,
  wireInstructionPhoneVerified,
} from '@/lib/demo/wireInstructionVerification'
import {
  SELLER_IDENTITY_UNCHECKED,
  sellerIdentityCheckBlocksClose,
} from '@/lib/demo/sellerIdentityCheck'

export const CLEARED_TO_CLOSE_TASKS = [
  'Receive executed contract',
  'Order title search',
  'Order municipal lien/search',
  'Request payoff from seller lender',
  'Prepare Closing Disclosure/ALTA',
] as const

export type MatterClosingReadiness = {
  stage: MatterStage
  clearedToClose: boolean
  label: ClosingReadinessLabel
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
 * Closing readiness for staff labels. Cleared to close is kept only when
 * the checklist, closing date, and open document requests all agree.
 */
export function buildMatterClosingReadiness(
  matter: Pick<
    DemoMatter,
    | 'id'
    | 'status'
    | 'tasks'
    | 'key_dates'
    | 'wireInstructionPhoneVerifiedAt'
    | 'wireInstructionPhoneVerifiedByStaffId'
    | 'property'
    | 'transactionContext'
    | 'sellerOccupancy'
    | 'sellerIdentityCheckedAt'
    | 'sellerIdentityCheckedByStaffId'
  >,
  documentRequests: readonly DemoDocumentRequest[] = [],
  _now: Date = new Date(),
): MatterClosingReadiness {
  const tasks = activeTasks(matter)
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

  const wireVerified = wireInstructionPhoneVerified(matter)
  if (!wireVerified) {
    why.push(WIRE_INSTRUCTION_PHONE_UNVERIFIED)
  }

  const identityBlocked = sellerIdentityCheckBlocksClose(matter)
  if (identityBlocked) {
    why.push(SELLER_IDENTITY_UNCHECKED)
  }

  const clearedToClose =
    CLEARED_TO_CLOSE_TASKS.every((title) => taskByTitle(tasks, title)?.status === 'completed') &&
    signing?.status !== 'completed' &&
    Boolean((matter.key_dates?.closing_date || '').trim()) &&
    openCount === 0 &&
    wireVerified &&
    !identityBlocked

  const stage = matterStage(matter.status)
  const message = clearedToClose
    ? 'Cleared-to-close checklist conditions are met, the closing date is set, and no client document requests remain open.'
    : stage === 'Scheduled for Closing' || stage === 'Closed/Post-Closing'
      ? 'Signing is already scheduled or the file has moved past closing. This is not a cleared-to-close result.'
      : 'This matter is not cleared to close.'

  return {
    stage,
    clearedToClose,
    label: closingReadinessLabel(clearedToClose),
    why: clearedToClose ? [] : why,
    message,
  }
}
