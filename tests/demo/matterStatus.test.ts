import { describe, expect, it } from 'vitest'
import {
  MATTER_STAGE_VALUES,
  closingReadinessLabel,
  matterStage,
  matterStageSelectValue,
} from '@/lib/status'

describe('matter stage labels', () => {
  it('keeps Cleared to Close on the stored stage list', () => {
    expect(MATTER_STAGE_VALUES).toContain('Cleared to Close')
    expect(MATTER_STAGE_VALUES).toEqual([
      'Intake',
      'Title Search',
      'Cleared to Close',
      'Scheduled for Closing',
      'Closed/Post-Closing',
    ])
  })

  it('keeps a stored Cleared to Close stage', () => {
    expect(matterStage('Cleared to Close')).toBe('Cleared to Close')
    expect(matterStage('Scheduled for Closing')).toBe('Scheduled for Closing')
  })

  it('names closing readiness separately from matter stage', () => {
    expect(closingReadinessLabel(true)).toBe('Cleared to close')
    expect(closingReadinessLabel(false)).toBe('Not cleared to close')
  })

  it('shows the chosen Cleared to Close value in the dashboard select', () => {
    expect(matterStageSelectValue('Cleared to Close')).toBe('Cleared to Close')
    expect(MATTER_STAGE_VALUES).toContain(matterStageSelectValue('Cleared to Close'))
  })
})
