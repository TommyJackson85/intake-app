/**
 * Shared matter-stage, closing-readiness, and intake-status model.
 * Used by the demo and the signed-in app.
 *
 * Stored matter stage is the pipeline value saved on the matter.
 * Closing readiness is derived separately and is not a stored stage.
 */

export const MATTER_STAGE_VALUES = [
  'Intake',
  'Title Search',
  'Cleared to Close',
  'Scheduled for Closing',
  'Closed/Post-Closing',
] as const

export type MatterStage = (typeof MATTER_STAGE_VALUES)[number]

export const CLOSING_READINESS_CLEARED = 'Cleared to close'
export const CLOSING_READINESS_NOT_CLEARED = 'Not cleared to close'

export const CLOSING_READINESS_VALUES = [
  CLOSING_READINESS_CLEARED,
  CLOSING_READINESS_NOT_CLEARED,
] as const

export type ClosingReadinessLabel = (typeof CLOSING_READINESS_VALUES)[number]

export const INTAKE_STATUS_VALUES = [
  'new',
  'draft',
  'pending_client',
  'waiting_on_client',
  'submitted',
] as const

export type IntakeStatus = (typeof INTAKE_STATUS_VALUES)[number]

export const INTAKE_STATUS_WAITING_ON_CLIENT = 'waiting_on_client' satisfies IntakeStatus
export const INTAKE_STATUS_SUBMITTED = 'submitted' satisfies IntakeStatus

export const LIVE_MATTER_STATUS_VALUES = ['open', 'closed', 'pending', 'on_hold'] as const

export type LiveMatterStatus = (typeof LIVE_MATTER_STATUS_VALUES)[number]

/** Client-safe progress labels shared by staff and the portal. */
export const MATTER_PROGRESS_LABELS = {
  instruction_received: 'Instruction received',
  title_search_started: 'Title search started',
  title_search_complete: 'Title search complete',
  contracts_received: 'Contracts received',
  closing_date_set: 'Closing date confirmed',
  contracts_signed: 'Contracts signed',
  closed: 'Transaction closed',
} as const

export type MatterProgressId = keyof typeof MATTER_PROGRESS_LABELS

const INTAKE_STATUS_LABELS: Record<IntakeStatus, string> = {
  new: 'New',
  draft: 'Draft',
  pending_client: 'Pending client',
  waiting_on_client: 'Waiting on client',
  submitted: 'Submitted',
}

const LIVE_MATTER_STATUS_LABELS: Record<LiveMatterStatus, string> = {
  open: 'Open',
  closed: 'Closed',
  pending: 'Pending',
  on_hold: 'On hold',
}

export function isMatterStage(value: string | null | undefined): value is MatterStage {
  return MATTER_STAGE_VALUES.includes(value as MatterStage)
}

export function isIntakeStatus(value: string | null | undefined): value is IntakeStatus {
  return INTAKE_STATUS_VALUES.includes(value as IntakeStatus)
}

/** Stored stage for display and edits. Cleared to Close stays the chosen stage. */
export function matterStage(status: string | null | undefined): MatterStage {
  if (isMatterStage(status)) return status
  return 'Intake'
}

/** Value shown by the demo dashboard stage select. */
export function matterStageSelectValue(status: string | null | undefined): MatterStage {
  return matterStage(status)
}

export function closingReadinessLabel(clearedToClose: boolean): ClosingReadinessLabel {
  return clearedToClose ? CLOSING_READINESS_CLEARED : CLOSING_READINESS_NOT_CLEARED
}

export function matterStageColor(status: string | null | undefined): string {
  const stage = matterStage(status)
  if (stage === 'Closed/Post-Closing') return '#2f855a'
  if (stage === 'Scheduled for Closing') return '#805ad5'
  if (stage === 'Cleared to Close') return '#208096'
  if (stage === 'Title Search') return '#975a16'
  return '#627c71'
}

export function intakeStatusLabel(status: string | null | undefined): string {
  if (status === 'converted') return 'Matter opened'
  if (isIntakeStatus(status)) return INTAKE_STATUS_LABELS[status]
  return status?.trim() || INTAKE_STATUS_LABELS.new
}

export function liveMatterStatusLabel(status: string | null | undefined): string {
  if (status && LIVE_MATTER_STATUS_VALUES.includes(status as LiveMatterStatus)) {
    return LIVE_MATTER_STATUS_LABELS[status as LiveMatterStatus]
  }
  if (isMatterStage(status)) return status
  return status?.trim() || LIVE_MATTER_STATUS_LABELS.open
}

export function matterProgressLabel(id: MatterProgressId): string {
  return MATTER_PROGRESS_LABELS[id]
}
