/**
 * One suggested staff next step per demo matter, derived from readiness.
 */
import { isActiveClientDocumentRequest } from '@/lib/demo/staffCancelClientDocumentRequest'
import { buildMatterClosingReadiness, CLEARED_TO_CLOSE_TASKS } from '@/lib/demo/matterReadiness'
import type { DemoDocumentRequest, DemoMatter, DemoTask } from '@/lib/demo/types'
import { sellerIdentityCheckBlocksClose } from '@/lib/demo/sellerIdentityCheck'
import { wireInstructionPhoneVerified } from '@/lib/demo/wireInstructionVerification'

export type MatterNextAction = {
  label: string
  reason: string
}

function activeTasks(matter: Pick<DemoMatter, 'tasks'>): DemoTask[] {
  return (matter.tasks || []).filter((task) => task != null && !task.deletedAt)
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

function taskAction(title: string, status: DemoTask['status'] | 'missing'): string {
  if (status === 'in_progress') return `Finish: ${title}`
  if (status === 'missing') return `Add checklist item: ${title}`
  return `Start: ${title}`
}

export function buildMatterNextAction(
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
  now: Date = new Date(),
): MatterNextAction {
  const readiness = buildMatterClosingReadiness(matter, documentRequests, now)
  const tasks = activeTasks(matter)

  if (readiness.stage === 'Closed/Post-Closing') {
    const openPostClosing = tasks.find((task) => task.status !== 'completed')
    if (openPostClosing) {
      return {
        label: taskAction(openPostClosing.title, openPostClosing.status),
        reason: 'The file is in post-closing and this checklist item is still open.',
      }
    }
    return {
      label: 'Review post-closing items',
      reason: 'The file is closed. Confirm post-closing items are complete.',
    }
  }

  const openCount = openRequestCount(matter.id, documentRequests)
  if (openCount > 0) {
    return {
      label: `Follow up on ${openCount} open document request${openCount === 1 ? '' : 's'}`,
      reason: 'A client upload is still outstanding.',
    }
  }

  if (!(matter.key_dates?.closing_date || '').trim()) {
    return {
      label: 'Set the closing date',
      reason: 'The matter has no target closing date.',
    }
  }

  for (const title of CLEARED_TO_CLOSE_TASKS) {
    const task = tasks.find((item) => item.title === title)
    if (!task) {
      return { label: taskAction(title, 'missing'), reason: `${title} is missing from the checklist.` }
    }
    if (task.status !== 'completed') {
      return { label: taskAction(title, task.status), reason: `${title} is not completed.` }
    }
  }

  if (readiness.stage !== 'Scheduled for Closing' && sellerIdentityCheckBlocksClose(matter)) {
    return {
      label: 'Check seller identity',
      reason: 'Confirm the seller from a known contact. Do not use a contact from an email.',
    }
  }

  if (readiness.stage !== 'Scheduled for Closing' && !wireInstructionPhoneVerified(matter)) {
    return {
      label: 'Verify wire instructions by phone',
      reason: 'Call a known phone number. Do not use a number from an email.',
    }
  }

  if (readiness.clearedToClose) {
    const signing = tasks.find((task) => task.title === 'Schedule signing')
    if (!signing || signing.status !== 'completed') {
      return {
        label: 'Schedule signing',
        reason: 'Cleared-to-close conditions are met.',
      }
    }
  }

  if (readiness.stage === 'Scheduled for Closing') {
    return {
      label: 'Confirm closing logistics',
      reason: 'Signing is scheduled.',
    }
  }

  const nextOpen = tasks.find((task) => task.status !== 'completed')
  if (nextOpen) {
    return {
      label: taskAction(nextOpen.title, nextOpen.status),
      reason: `${nextOpen.title} is still open.`,
    }
  }

  return {
    label: 'Review the matter checklist',
    reason: readiness.message,
  }
}
