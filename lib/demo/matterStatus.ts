/**
 * Demo matter-stage helpers. The shared model lives in `@/lib/status`.
 * Closing readiness is derived separately and is not stored as the matter stage.
 */

export {
  MATTER_STAGE_VALUES,
  CLOSING_READINESS_CLEARED,
  CLOSING_READINESS_NOT_CLEARED,
  closingReadinessLabel,
  isMatterStage,
  matterStage,
  matterStageColor,
  matterStageSelectValue,
  type ClosingReadinessLabel,
  type MatterStage,
} from '@/lib/status'

import { MATTER_STAGE_VALUES, type MatterStage } from '@/lib/status'

/** Stored demo matter status values. */
export const DEMO_MATTER_STATUS_VALUES = MATTER_STAGE_VALUES

export type DemoMatterStatus = MatterStage
