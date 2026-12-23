/**
 * Client-portal milestone progress derived from live matter, task, and document-request state.
 * Replaces the static DEMO_MILESTONE_LOGS narrative on the portal so staff checklist
 * and request updates move the client timeline. AML steps are omitted from the client view.
 */
import { isActiveClientDocumentRequest } from '@/lib/demo/staffCancelClientDocumentRequest'
import { matterStage, type MatterStage } from '@/lib/demo/matterStatus'
import type { DemoDocumentRequest, DemoMatter, DemoTask } from '@/lib/demo/types'

export type PortalMilestoneId =
  | 'instruction_received'
  | 'title_search_started'
  | 'title_search_complete'
  | 'contracts_received'
  | 'closing_date_set'
  | 'contracts_signed'
  | 'closed'

export type PortalMilestoneStep = {
  id: PortalMilestoneId
  label: string
  completed: boolean
  note?: string
  at?: string
}

export type PortalMilestoneView = {
  steps: PortalMilestoneStep[]
  history: PortalMilestoneStep[]
  nextId: PortalMilestoneId | null
  currentLabel: string
  openDocumentRequestCount: number
  waitingOnDocuments: boolean
}

export const PORTAL_MILESTONE_LABELS: Record<PortalMilestoneId, string> = {
  instruction_received: 'Instruction received',
  title_search_started: 'Title search started',
  title_search_complete: 'Title search complete',
  contracts_received: 'Contracts received',
  closing_date_set: 'Closing date confirmed',
  contracts_signed: 'Contracts signed',
  closed: 'Transaction closed',
}

const PIPELINE_ORDER: PortalMilestoneId[] = [
  'instruction_received',
  'title_search_started',
  'title_search_complete',
  'contracts_received',
  'closing_date_set',
  'contracts_signed',
  'closed',
]

const STAGE_RANK: Record<MatterStage, number> = {
  Intake: 0,
  'Title Search': 1,
  'Scheduled for Closing': 3,
  'Closed/Post-Closing': 4,
}

function activeTasks(matter: DemoMatter): DemoTask[] {
  return (matter.tasks || []).filter((task) => task != null && !task.deletedAt)
}

function findTask(tasks: DemoTask[], pattern: RegExp): DemoTask | undefined {
  return tasks.find((task) => pattern.test(task.title || ''))
}

function taskStarted(task: DemoTask | undefined): boolean {
  return task?.status === 'in_progress' || task?.status === 'completed'
}

function taskCompleted(task: DemoTask | undefined): boolean {
  return task?.status === 'completed'
}

function stageRank(status: string): number {
  return STAGE_RANK[matterStage(status)] ?? 0
}

function closingDate(matter: DemoMatter): string {
  return (matter.key_dates?.closing_date || '').trim()
}

function matterRequests(
  matterId: string,
  documentRequests: readonly DemoDocumentRequest[],
): DemoDocumentRequest[] {
  return documentRequests.filter(
    (request) => request.matter_id === matterId && isActiveClientDocumentRequest(request),
  )
}

function dateOnlyAt(value: string | undefined): string | undefined {
  const trimmed = (value || '').trim()
  if (!trimmed) return undefined
  if (trimmed.includes('T') || trimmed.includes(' ')) {
    return trimmed.includes('T') ? trimmed : trimmed.replace(' ', 'T')
  }
  return `${trimmed}T12:00:00`
}

function formatPortalDate(value: string): string {
  const parsed = new Date(value.includes('T') ? value : `${value}T12:00:00`)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function noteFor(id: PortalMilestoneId, matter: DemoMatter): string | undefined {
  switch (id) {
    case 'instruction_received':
      return 'Your file is open.'
    case 'title_search_started':
      return 'Title search is underway.'
    case 'title_search_complete':
      return 'Title search is complete.'
    case 'contracts_received':
      return 'Closing documents are being prepared.'
    case 'contracts_signed':
      return 'Signing is scheduled or complete.'
    case 'closing_date_set': {
      const date = closingDate(matter)
      return date ? `Closing date confirmed for ${formatPortalDate(date)}.` : 'Closing date confirmed.'
    }
    case 'closed':
      return 'This transaction is closed.'
    default:
      return undefined
  }
}

function atFor(id: PortalMilestoneId, matter: DemoMatter): string | undefined {
  if (id === 'instruction_received') {
    const opened = dateOnlyAt(matter.fileOpenedDate)
    if (opened) return opened
    const firstEvent = (matter.timeline || []).find((event) => event && !event.deletedAt)
    return dateOnlyAt(firstEvent?.at)
  }
  if (id === 'closing_date_set' || id === 'closed') {
    return dateOnlyAt(closingDate(matter))
  }
  return undefined
}

/**
 * Build the client-safe portal progress view from live matter and request state.
 */
export function buildPortalMilestoneView(input: {
  matter: DemoMatter
  documentRequests: readonly DemoDocumentRequest[]
}): PortalMilestoneView {
  const { matter } = input
  const tasks = activeTasks(matter)
  const rank = stageRank(matter.status)
  const date = closingDate(matter)
  const requests = matterRequests(matter.id, input.documentRequests)
  const openDocumentRequestCount = requests.filter((request) => request.status === 'open').length
  const waitingOnDocuments = openDocumentRequestCount > 0

  const titleSearch = findTask(tasks, /title search/i)
  const closingPackage = findTask(tasks, /closing disclosure|alta|closing package/i)
  const scheduleSigning = findTask(tasks, /schedule signing/i)
  const receiveContract = findTask(tasks, /receive executed contract|executed contract/i)
  const openFile = findTask(tasks, /open file|open intake|welcome/i)
  const hasTimeline = (matter.timeline || []).some((event) => event && !event.deletedAt)

  const titleSearchComplete = taskCompleted(titleSearch) || rank >= 2
  const contractsReceived = taskStarted(closingPackage) || rank >= 2
  const flags: Record<PortalMilestoneId, boolean> = {
    instruction_received:
      taskCompleted(receiveContract) ||
      taskCompleted(openFile) ||
      Boolean((matter.fileOpenedDate || '').trim()) ||
      hasTimeline ||
      tasks.length > 0,
    title_search_started: taskStarted(titleSearch) || rank >= 1,
    title_search_complete: titleSearchComplete,
    contracts_received: contractsReceived,
    // A confirmed closing date stays visible from live task state.
    // Closing readiness is a separate staff result and is not a portal label.
    closing_date_set: Boolean(date) && (contractsReceived || rank >= 2),
    contracts_signed: taskCompleted(scheduleSigning) || rank >= 3,
    closed: rank >= 4,
  }

  // A completed later task still implies the earlier title-search steps.
  if (flags.title_search_complete) flags.title_search_started = true
  if (flags.contracts_signed) flags.closing_date_set = flags.closing_date_set || Boolean(date)
  if (flags.closed) {
    flags.instruction_received = true
    flags.title_search_started = true
    flags.title_search_complete = true
    flags.contracts_received = true
    flags.contracts_signed = true
    if (date) flags.closing_date_set = true
  }

  const steps: PortalMilestoneStep[] = PIPELINE_ORDER.map((id) => ({
    id,
    label: PORTAL_MILESTONE_LABELS[id],
    completed: flags[id],
    note: flags[id] ? noteFor(id, matter) : undefined,
    at: flags[id] ? atFor(id, matter) : undefined,
  }))

  const nextId = steps.find((step) => !step.completed)?.id ?? null
  const lastCompleted = [...steps].reverse().find((step) => step.completed)
  const currentLabel = lastCompleted ? lastCompleted.label : 'Pending'

  return {
    steps,
    history: steps.filter((step) => step.completed).slice().reverse(),
    nextId,
    currentLabel,
    openDocumentRequestCount,
    waitingOnDocuments,
  }
}
