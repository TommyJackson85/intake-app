/**
 * Staff approval gate for demo portal AI status text.
 * Unapproved drafts stay off the client portal. An approval applies only
 * while the portal status payload is unchanged.
 */
import {
  DEMO_PORTAL_STATUS_APPROVALS_STORAGE_KEY,
  readDemoPersistedData,
  safeLocalStorageGet,
  writeDemoPersistedData,
} from '@/lib/demo/demoPersistence'
import { portalStatusDraftSchema, type PortalStatusDraft } from '@/lib/demo/demoAiShared'
import { portalStatusTextIsClientSafe } from '@/lib/demo/portalStatusMessage'
import {
  demoAiAuditFieldNamesFromPayloadKey,
  recordDemoAiAuditApproval,
} from '@/lib/demo/demoAiAuditLog'

export type DemoPortalStatusApproval = {
  matterId: string
  payloadKey: string
  draft: PortalStatusDraft
  approvedAt: string
  approvedByStaffId: string
}

export function portalStatusPayloadKey(payload: Record<string, unknown> | null | undefined): string {
  if (!payload) return ''
  return JSON.stringify(payload)
}

function isApproval(value: unknown): value is DemoPortalStatusApproval {
  if (!value || typeof value !== 'object') return false
  const row = value as Partial<DemoPortalStatusApproval>
  if (typeof row.matterId !== 'string' || !row.matterId.trim()) return false
  if (typeof row.payloadKey !== 'string' || !row.payloadKey.trim()) return false
  if (typeof row.approvedAt !== 'string' || !row.approvedAt.trim()) return false
  if (typeof row.approvedByStaffId !== 'string' || !row.approvedByStaffId.trim()) return false
  const draft = portalStatusDraftSchema.safeParse(row.draft)
  if (!draft.success) return false
  return (
    portalStatusTextIsClientSafe(draft.data.statusLabel) &&
    portalStatusTextIsClientSafe(draft.data.clientFacingSummary) &&
    draft.data.pendingItems.every(portalStatusTextIsClientSafe)
  )
}

export function readPortalStatusApprovals(): Record<string, DemoPortalStatusApproval> {
  const raw = safeLocalStorageGet(DEMO_PORTAL_STATUS_APPROVALS_STORAGE_KEY)
  const parsed = readDemoPersistedData(raw, (data) => (data && typeof data === 'object' && !Array.isArray(data) ? data : null))
  if (!parsed || typeof parsed !== 'object') return {}
  const out: Record<string, DemoPortalStatusApproval> = {}
  for (const [matterId, row] of Object.entries(parsed as Record<string, unknown>)) {
    if (isApproval(row) && row.matterId === matterId) out[matterId] = row
  }
  return out
}

export function writePortalStatusApprovals(approvals: Record<string, DemoPortalStatusApproval>): void {
  writeDemoPersistedData(DEMO_PORTAL_STATUS_APPROVALS_STORAGE_KEY, approvals)
}

export function getApprovedPortalStatus(
  matterId: string,
  payloadKey: string,
  approvals: Record<string, DemoPortalStatusApproval> = readPortalStatusApprovals(),
): PortalStatusDraft | null {
  const id = matterId.trim()
  const key = payloadKey.trim()
  if (!id || !key) return null
  const approval = approvals[id]
  if (!approval || approval.payloadKey !== key) return null
  return approval.draft
}

export function approvePortalStatusDraft(input: {
  matterId: string
  payloadKey: string
  draft: PortalStatusDraft
  staffId: string
  approvedAt?: string
}): DemoPortalStatusApproval | null {
  const matterId = input.matterId.trim()
  const payloadKey = input.payloadKey.trim()
  const staffId = input.staffId.trim()
  const draft = portalStatusDraftSchema.safeParse(input.draft)
  if (!matterId || !payloadKey || !staffId || !draft.success) return null
  if (
    !portalStatusTextIsClientSafe(draft.data.statusLabel) ||
    !portalStatusTextIsClientSafe(draft.data.clientFacingSummary) ||
    draft.data.pendingItems.some((item) => !portalStatusTextIsClientSafe(item))
  ) {
    return null
  }
  const approval: DemoPortalStatusApproval = {
    matterId,
    payloadKey,
    draft: draft.data,
    approvedAt: input.approvedAt ?? new Date().toISOString(),
    approvedByStaffId: staffId,
  }
  const next = { ...readPortalStatusApprovals(), [matterId]: approval }
  writePortalStatusApprovals(next)
  recordDemoAiAuditApproval({
    feature: 'portalStatus',
    fields: demoAiAuditFieldNamesFromPayloadKey(payloadKey),
    staffId,
    at: approval.approvedAt,
    matterId,
  })
  return approval
}
