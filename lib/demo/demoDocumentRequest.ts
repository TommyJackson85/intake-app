/**
 * Build/merge/fulfillment helpers for `DemoDocumentRequest`. Conceptual home: `systemContract.domains.documentRequests`.
 */
import { appendDemoDocumentIfValid, type BuildDemoDocumentOptions } from '@/lib/demo/demoDocument'
import { classifyDemoDocumentFileName } from '@/lib/demo/documentClassification'
import type { DemoDocument, DemoMatter, DemoDocumentRequest, DemoDocumentRequestStatus } from '@/lib/demo/types'
import { normalizeDocumentRequestFollowUp } from '@/lib/demo/staffDocumentRequestFollowUp'
import {
  isActiveClientDocumentRequest,
  normalizeClientDocumentRequestLifecycle,
} from '@/lib/demo/staffCancelClientDocumentRequest'

export type AddDemoDocumentRequestInput = {
  matter_id: string
  title: string
  /** Empty or whitespace-only becomes null on the record */
  description?: string | null
  category: DemoDocument['category']
  requested_by_staff_id: string
  /** Defaults to `open` for new lawyer-side requests */
  status?: DemoDocumentRequestStatus
  requested_at?: string
  id?: string
}

export type BuildDemoDocumentRequestOptions = {
  idFactory?: () => string
  nowIso?: () => string
}

export function buildDemoDocumentRequest(
  input: AddDemoDocumentRequestInput,
  options?: BuildDemoDocumentRequestOptions
): DemoDocumentRequest | null {
  const matter_id = input.matter_id.trim()
  const title = input.title.trim()
  const requested_by_staff_id = input.requested_by_staff_id.trim()
  if (!matter_id || !title || !requested_by_staff_id) return null

  const descRaw = input.description?.trim() ?? ''
  const description = descRaw.length > 0 ? descRaw : null

  const idFactory = options?.idFactory ?? (() => `docreq-${Date.now()}`)
  const requested_at =
    input.requested_at ?? options?.nowIso?.() ?? new Date().toISOString()

  const status: DemoDocumentRequestStatus = input.status === 'fulfilled' ? 'fulfilled' : 'open'

  return {
    id: input.id ?? idFactory(),
    matter_id,
    title,
    description,
    category: input.category,
    requested_at,
    requested_by_staff_id,
    status,
    fulfilled_document_id: null,
    staff_receipt_acknowledged_at: null,
    staff_receipt_reviewed_by_staff_id: null,
    staff_receipt_reviewed_document_id: null,
    staff_follow_up: { status: 'none' as const, note: '', markedById: null, markedByName: null, markedAt: null },
    lifecycle: normalizeClientDocumentRequestLifecycle({ status: 'active' }),
  }
}

/** Coerce persisted JSON (e.g. legacy rows without `status`) to the current union. */
export function coerceDemoDocumentRequestStatus(raw: unknown): DemoDocumentRequestStatus {
  return raw === 'fulfilled' ? 'fulfilled' : 'open'
}

/** Ensures `status` / fulfillment / receipt fields are set after reading from localStorage. */
export function withCoercedDocumentRequestStatus(
  r: DemoDocumentRequest & {
    status?: unknown
    fulfilled_document_id?: unknown
    staff_receipt_acknowledged_at?: unknown
    staff_receipt_reviewed_by_staff_id?: unknown
    staff_receipt_reviewed_document_id?: unknown
    staff_follow_up?: unknown
    lifecycle?: unknown
  }
): DemoDocumentRequest {
  const fulfilled =
    typeof r.fulfilled_document_id === 'string' && r.fulfilled_document_id.length > 0
      ? r.fulfilled_document_id
      : null
  const staff_receipt_acknowledged_at =
    typeof r.staff_receipt_acknowledged_at === 'string' && r.staff_receipt_acknowledged_at.trim().length > 0
      ? r.staff_receipt_acknowledged_at
      : null
  const staff_receipt_reviewed_by_staff_id =
    typeof r.staff_receipt_reviewed_by_staff_id === 'string' &&
    r.staff_receipt_reviewed_by_staff_id.trim().length > 0
      ? r.staff_receipt_reviewed_by_staff_id
      : null
  const staff_receipt_reviewed_document_id =
    typeof r.staff_receipt_reviewed_document_id === 'string' &&
    r.staff_receipt_reviewed_document_id.trim().length > 0
      ? r.staff_receipt_reviewed_document_id
      : null
  return {
    ...r,
    status: coerceDemoDocumentRequestStatus(r.status),
    fulfilled_document_id: fulfilled,
    staff_receipt_acknowledged_at,
    staff_receipt_reviewed_by_staff_id,
    staff_receipt_reviewed_document_id,
    staff_follow_up: normalizeDocumentRequestFollowUp(r.staff_follow_up),
    lifecycle: normalizeClientDocumentRequestLifecycle(r.lifecycle),
  }
}

/** Stable source tag for documents created by the client portal upload action. */
export const CLIENT_PORTAL_DOCUMENT_SOURCE = 'client_portal'

export type FulfillDemoDocumentRequestInput = {
  /** Resolves the matter (e.g. client portal link); must match the request’s `matter_id`. */
  portal_token: string
  request_id: string
  file_name: string
  uploaded_by_staff_id: string
}

/**
 * Single-store fulfillment: appends via {@link appendDemoDocumentIfValid} (same `DemoDocument` path as
 * `addDemoDocument` in the demo store), then updates the matching `DemoDocumentRequest`. No separate document list.
 * Client-portal uploads are tagged `source: client_portal` and left unacknowledged for the staff receipt queue.
 * Returns null if validation fails or the document could not be built.
 */
export function tryFulfillDemoDocumentRequest(
  matters: DemoMatter[],
  documents: DemoDocument[],
  documentRequests: DemoDocumentRequest[],
  input: FulfillDemoDocumentRequestInput,
  options?: BuildDemoDocumentOptions
): { documents: DemoDocument[]; documentRequests: DemoDocumentRequest[] } | null {
  const token = input.portal_token.trim()
  const matter = matters.find((m) => m.portal_token === token && !m.deletedAt)
  if (!matter) return null

  const request = documentRequests.find((r) => r.id === input.request_id)
  if (
    !request ||
    request.matter_id !== matter.id ||
    request.status !== 'open' ||
    !isActiveClientDocumentRequest(request)
  ) {
    return null
  }

  const classification = classifyDemoDocumentFileName(input.file_name)
  const docInput = {
    matter_id: matter.id,
    name: input.file_name,
    category: request.category,
    document_subtype: classification.confidence === 'strong' ? classification.label : undefined,
    status: 'draft' as const,
    source: CLIENT_PORTAL_DOCUMENT_SOURCE,
    uploaded_by_staff_id: input.uploaded_by_staff_id,
    uploaded_at: new Date().toISOString(),
  }

  const documentsNext = appendDemoDocumentIfValid(documents, docInput, options)
  if (documentsNext === documents) return null

  const created = documentsNext[documentsNext.length - 1]

  const documentRequestsNext = documentRequests.map((r) =>
    r.id === request.id
      ? {
          ...r,
          status: 'fulfilled' as const,
          fulfilled_document_id: created.id,
          staff_receipt_acknowledged_at: null,
          staff_receipt_reviewed_by_staff_id: null,
          staff_receipt_reviewed_document_id: null,
          staff_follow_up: normalizeDocumentRequestFollowUp(r.staff_follow_up),
        }
      : r
  )

  return { documents: documentsNext, documentRequests: documentRequestsNext }
}

export function appendDemoDocumentRequestIfValid(
  rows: DemoDocumentRequest[],
  input: AddDemoDocumentRequestInput,
  options?: BuildDemoDocumentRequestOptions
): DemoDocumentRequest[] {
  const next = buildDemoDocumentRequest(input, options)
  if (!next) return rows
  return [...rows, next]
}

/** Resolve the linked fulfilled `DemoDocument` name for display in lawyer UI. */
export function getFulfilledRequestDocumentName(
  request: DemoDocumentRequest,
  documents: DemoDocument[]
): string | null {
  if (request.status !== 'fulfilled' || !request.fulfilled_document_id) return null
  return documents.find((d) => d.id === request.fulfilled_document_id)?.name ?? null
}

/**
 * Mark a fulfilled client-portal upload as staff-receipt-acknowledged.
 * Returns the same array reference when the request is missing or ineligible.
 */
export function acknowledgeClientUploadReceipt(
  documentRequests: DemoDocumentRequest[],
  requestId: string,
  options?: { nowIso?: () => string; staffId?: string },
): DemoDocumentRequest[] {
  const id = requestId.trim()
  if (!id) return documentRequests
  const nowIso = options?.nowIso ?? (() => new Date().toISOString())
  const staffId =
    typeof options?.staffId === 'string' && options.staffId.trim().length > 0
      ? options.staffId.trim()
      : null
  let changed = false
  const next = documentRequests.map((r) => {
    if (r.id !== id) return r
    if (r.status !== 'fulfilled' || !r.fulfilled_document_id) return r
    if (r.staff_receipt_acknowledged_at) return r
    changed = true
    return {
      ...r,
      staff_receipt_acknowledged_at: nowIso(),
      staff_receipt_reviewed_by_staff_id: staffId,
      staff_receipt_reviewed_document_id: r.fulfilled_document_id,
    }
  })
  return changed ? next : documentRequests
}

export function mergeStoredDocumentRequestsWithSeed(
  stored: DemoDocumentRequest[],
  seed: DemoDocumentRequest[]
): DemoDocumentRequest[] {
  const map = new Map<string, DemoDocumentRequest>()
  for (const r of seed) {
    if (r != null && typeof r.id === 'string') map.set(r.id, r)
  }
  for (const r of stored) {
    if (r != null && typeof r.id === 'string') map.set(r.id, r)
  }
  return Array.from(map.values())
}
