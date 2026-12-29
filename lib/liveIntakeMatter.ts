/**
 * Live intake → matter rules. Mirrors the demo gate without using browser storage.
 * Conflict check is an operational staff record, not a legal clearance determination.
 */

export const LIVE_CONFLICT_CHECK_STATUSES = [
  'pending',
  'clear',
  'flagged',
  'confirmed_no_conflict',
] as const

export type LiveConflictCheckStatus = (typeof LIVE_CONFLICT_CHECK_STATUSES)[number]

export const LIVE_CONFLICT_CHECK_OUTCOMES = ['clear', 'flagged', 'confirmed_no_conflict'] as const

export type LiveConflictCheckOutcome = (typeof LIVE_CONFLICT_CHECK_OUTCOMES)[number]

export type LiveIntakeLeadGate = {
  status: string | null
  submitted_at: string | null
  conflict_check_status: string | null
  linked_matter_id: string | null
  archived_at?: string | null
  client_email: string | null
  client_full_name: string | null
  matter_type: string | null
  property_address: string | null
  intake_data: Record<string, unknown> | null
}

export function isLiveConflictCheckStatus(value: string | null | undefined): value is LiveConflictCheckStatus {
  return LIVE_CONFLICT_CHECK_STATUSES.includes(value as LiveConflictCheckStatus)
}

export function isLiveConflictCheckOutcome(value: string | null | undefined): value is LiveConflictCheckOutcome {
  return LIVE_CONFLICT_CHECK_OUTCOMES.includes(value as LiveConflictCheckOutcome)
}

export function leadIsSubmitted(lead: Pick<LiveIntakeLeadGate, 'status' | 'submitted_at'>): boolean {
  return lead.status === 'submitted' || lead.status === 'converted' || Boolean(lead.submitted_at)
}

export function conflictCheckAllowsMatterOpen(status: string | null | undefined): boolean {
  return status === 'clear' || status === 'confirmed_no_conflict'
}

export function liveConflictCheckLabel(status: string | null | undefined): string {
  if (status === 'clear') return 'Conflict check clear'
  if (status === 'flagged') return 'Conflict flagged'
  if (status === 'confirmed_no_conflict') return 'Confirmed no conflict'
  return 'Conflict check pending'
}

export function openMatterBlockReason(lead: LiveIntakeLeadGate): string | null {
  if (lead.archived_at) return 'This intake is archived and cannot be opened as a matter.'
  if (!leadIsSubmitted(lead)) return 'The client must submit the intake before a matter can be opened.'
  if (lead.linked_matter_id || lead.status === 'converted') return 'This intake is already linked to a matter.'
  if (lead.conflict_check_status === 'flagged') {
    return 'This intake is flagged for conflict review and cannot be opened as a matter yet.'
  }
  if (!conflictCheckAllowsMatterOpen(lead.conflict_check_status)) {
    return 'Record a clear conflict check before opening a matter.'
  }
  if (!lead.client_email?.trim()) return 'The intake needs a client email before a matter can be opened.'
  if (!lead.matter_type?.trim()) return 'The intake needs a matter type before a matter can be opened.'
  return null
}

export function conflictCheckBlockReason(
  lead: Pick<LiveIntakeLeadGate, 'status' | 'submitted_at' | 'linked_matter_id' | 'archived_at'>
): string | null {
  if (lead.archived_at) return 'This intake is archived.'
  if (!leadIsSubmitted(lead)) return 'The client must submit the intake before the conflict check can be recorded.'
  if (lead.linked_matter_id || lead.status === 'converted') return 'This intake is already linked to a matter.'
  return null
}

export function conflictCheckWriteError(input: {
  currentStatus: string | null | undefined
  nextStatus: string | null | undefined
  note: string | null | undefined
}): string | null {
  if (!isLiveConflictCheckOutcome(input.nextStatus)) {
    return 'Choose clear, flagged, or confirmed no conflict.'
  }
  const note = input.note?.trim() ?? ''
  if ((input.nextStatus === 'flagged' || input.nextStatus === 'confirmed_no_conflict') && !note) {
    return 'Add a note when flagging a conflict or confirming there is no conflict.'
  }
  if (input.nextStatus === 'confirmed_no_conflict' && input.currentStatus !== 'flagged') {
    return 'Confirm no conflict only after the intake has been flagged.'
  }
  return null
}

function intakeString(data: Record<string, unknown> | null, key: string): string | null {
  const value = data?.[key]
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

export function expectedClosingDateFromIntake(data: Record<string, unknown> | null): string | null {
  const value = intakeString(data, 'targetClosingDate')
  if (!value) return null
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null
}

export function asIntakeDataRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

export function buildLiveFileId(now: Date, sequence: number): string {
  const year = now.getUTCFullYear()
  const suffix = String(sequence).padStart(3, '0')
  return `LI-${year}-${suffix}`
}

export function nextLiveFileSequence(fileIds: Array<string | null | undefined>, now: Date): number {
  const prefix = `LI-${now.getUTCFullYear()}-`
  let max = 0
  for (const fileId of fileIds) {
    if (!fileId || !fileId.startsWith(prefix)) continue
    const parsed = Number(fileId.slice(prefix.length))
    if (Number.isInteger(parsed) && parsed > max) max = parsed
  }
  return max + 1
}

export function clientNameFromLead(lead: Pick<LiveIntakeLeadGate, 'client_full_name' | 'client_email'>): string {
  return lead.client_full_name?.trim() || lead.client_email?.trim() || 'Client'
}

export function escapeIlikeExact(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_')
}
