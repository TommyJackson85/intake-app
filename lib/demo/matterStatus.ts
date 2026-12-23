/**
 * Shared demo matter-stage labels.
 *
 * Matter stage is the stored pipeline position on `DemoMatter.status`.
 * Closing readiness is a separate derived result and is not stored here.
 * `Cleared to Close` remains a legacy stored value so older sessions still parse;
 * it is normalized to `Title Search` because it is a readiness claim, not a stage.
 */

export const MATTER_STAGE_VALUES = [
  'Intake',
  'Title Search',
  'Scheduled for Closing',
  'Closed/Post-Closing',
] as const

export type MatterStage = (typeof MATTER_STAGE_VALUES)[number]

/** Stored `DemoMatter.status` values, including the legacy Cleared to Close claim. */
export const DEMO_MATTER_STATUS_VALUES = [
  'Intake',
  'Title Search',
  'Cleared to Close',
  'Scheduled for Closing',
  'Closed/Post-Closing',
] as const

export type DemoMatterStatus = (typeof DEMO_MATTER_STATUS_VALUES)[number]

export const CLOSING_READINESS_CLEARED = 'Cleared to close'
export const CLOSING_READINESS_NOT_CLEARED = 'Not cleared to close'

export type ClosingReadinessLabel =
  | typeof CLOSING_READINESS_CLEARED
  | typeof CLOSING_READINESS_NOT_CLEARED

export function isMatterStage(value: string | null | undefined): value is MatterStage {
  return MATTER_STAGE_VALUES.includes(value as MatterStage)
}

/** Stored stage for display and edits. Legacy Cleared to Close maps to Title Search. */
export function matterStage(status: string | null | undefined): MatterStage {
  if (status === 'Cleared to Close') return 'Title Search'
  if (isMatterStage(status)) return status
  return 'Intake'
}

export function closingReadinessLabel(clearedToClose: boolean): ClosingReadinessLabel {
  return clearedToClose ? CLOSING_READINESS_CLEARED : CLOSING_READINESS_NOT_CLEARED
}

export function matterStageColor(status: string | null | undefined): string {
  const stage = matterStage(status)
  if (stage === 'Closed/Post-Closing') return '#2f855a'
  if (stage === 'Scheduled for Closing') return '#805ad5'
  if (stage === 'Title Search') return '#975a16'
  return '#627c71'
}
