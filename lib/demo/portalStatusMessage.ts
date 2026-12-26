/**
 * Client-safe portal status line derived from the closing-readiness model
 * and the portal milestone view. Staff checklist titles stay off the client page.
 */
import { buildMatterClosingReadiness } from '@/lib/demo/matterReadiness'
import { buildPortalMilestoneView } from '@/lib/demo/portalMilestones'
import type { DemoDocumentRequest, DemoMatter } from '@/lib/demo/types'

export type PortalStatusMessage = {
  statusLabel: string
  clientFacingSummary: string
  pendingItems: string[]
}

const STAFF_ONLY_PATTERN =
  /\b(AML|FinCEN|ALTA|SSN|ITIN|payoff|checklist|Cleared to Close|municipal lien)\b/i

function clip(text: string, max: number): string {
  const trimmed = text.trim().replace(/\s+/g, ' ')
  if (trimmed.length <= max) return trimmed
  return `${trimmed.slice(0, max - 3)}...`
}

function clientSafePendingItem(reason: string, openDocumentRequestCount: number): string | null {
  if (/document request/i.test(reason)) {
    if (openDocumentRequestCount <= 0) return null
    return openDocumentRequestCount === 1
      ? 'Your firm is waiting on 1 requested document.'
      : `Your firm is waiting on ${openDocumentRequestCount} requested documents.`
  }
  if (/closing date is not set/i.test(reason)) return 'A closing date has not been confirmed yet.'
  if (/payoff/i.test(reason)) return 'Your firm is still collecting a lender figure.'
  if (/closing disclosure|alta/i.test(reason)) return 'Closing documents are still being prepared.'
  if (/title search/i.test(reason)) return 'Title search is still in progress.'
  if (/municipal/i.test(reason)) return 'A local records search is still in progress.'
  if (/executed contract/i.test(reason)) return 'The signed contract is still being collected.'
  if (/wire instructions/i.test(reason)) return 'Your firm is still confirming closing payment instructions.'
  if (/seller identity/i.test(reason)) return "Your firm is still confirming the seller's identity."
  if (/schedule signing is already completed/i.test(reason)) return null
  return 'Your firm is still working through a closing step.'
}

function leadSentence(currentLabel: string, matterStage: string): string {
  if (matterStage === 'Closed/Post-Closing' || currentLabel === 'Transaction closed') {
    return 'This transaction is closed.'
  }
  if (matterStage === 'Scheduled for Closing' || currentLabel === 'Contracts signed') {
    return 'Signing is scheduled or complete.'
  }
  if (currentLabel === 'Closing date confirmed') {
    return 'Your closing date is confirmed.'
  }
  if (currentLabel === 'Title search complete') {
    return 'Title search is complete.'
  }
  if (currentLabel === 'Title search started') {
    return 'Title search is underway.'
  }
  if (currentLabel === 'Contracts received') {
    return 'Closing documents are being prepared.'
  }
  if (currentLabel === 'Instruction received') {
    return 'Your file is open.'
  }
  return 'Your firm is updating this file.'
}

export function portalStatusTextIsClientSafe(text: string): boolean {
  return !STAFF_ONLY_PATTERN.test(text)
}

export function buildPortalStatusMessage(
  matter: DemoMatter,
  documentRequests: readonly DemoDocumentRequest[] = [],
): PortalStatusMessage {
  const readiness = buildMatterClosingReadiness(matter, documentRequests)
  const milestones = buildPortalMilestoneView({ matter, documentRequests })
  const pendingItems: string[] = []

  if (readiness.stage !== 'Closed/Post-Closing') {
    for (const reason of readiness.why) {
      const upcoming = /is not completed|missing from the checklist/i.test(reason)
      if (upcoming && !/closing date is not set/i.test(reason)) continue
      const item = clientSafePendingItem(reason, milestones.openDocumentRequestCount)
      if (item && !pendingItems.includes(item)) pendingItems.push(item)
    }
    if (milestones.waitingOnDocuments) {
      const waiting =
        milestones.openDocumentRequestCount === 1
          ? 'Your firm is waiting on 1 requested document.'
          : `Your firm is waiting on ${milestones.openDocumentRequestCount} requested documents.`
      if (!pendingItems.includes(waiting)) pendingItems.push(waiting)
    }
  }

  const lead = leadSentence(milestones.currentLabel, readiness.stage)
  const summaryItems = pendingItems.filter((item) => !/requested document/.test(item))
  const detail =
    summaryItems.length === 0
      ? readiness.clearedToClose
        ? ' The current closing steps are complete, and signing has not been scheduled yet.'
        : ''
      : ` ${summaryItems.join(' ')}`

  const clientFacingSummary = clip(`${lead}${detail}`.trim(), 800)
  const statusLabel = clip(milestones.currentLabel || 'File update', 80)

  return {
    statusLabel: portalStatusTextIsClientSafe(statusLabel) ? statusLabel : 'File update',
    clientFacingSummary: portalStatusTextIsClientSafe(clientFacingSummary)
      ? clientFacingSummary
      : leadSentence(milestones.currentLabel, readiness.stage),
    pendingItems: pendingItems.filter(portalStatusTextIsClientSafe).slice(0, 8),
  }
}

export function buildPortalStatusPayload(
  matter: DemoMatter,
  documentRequests: readonly DemoDocumentRequest[] = [],
): Record<string, unknown> {
  const message = buildPortalStatusMessage(matter, documentRequests)
  return {
    fileId: matter.file_id,
    propertyAddress: matter.property.address,
    clientName: matter.buyer.name,
    statusLabel: message.statusLabel,
    clientFacingSummary: message.clientFacingSummary,
    pendingItems: message.pendingItems,
    openDocumentRequestCount: buildPortalMilestoneView({ matter, documentRequests }).openDocumentRequestCount,
  }
}
