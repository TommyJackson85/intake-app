import { describe, expect, it } from 'vitest'
import {
  MATTER_STAGE_VALUES,
  closingReadinessLabel,
  matterStage,
} from '@/lib/demo/matterStatus'

describe('matter stage labels', () => {
  it('keeps Cleared to Close off the stored stage list', () => {
    expect(MATTER_STAGE_VALUES).not.toContain('Cleared to Close')
    expect(MATTER_STAGE_VALUES).toEqual([
      'Intake',
      'Title Search',
      'Scheduled for Closing',
      'Closed/Post-Closing',
    ])
  })

  it('maps a legacy Cleared to Close claim to Title Search', () => {
    expect(matterStage('Cleared to Close')).toBe('Title Search')
    expect(matterStage('Scheduled for Closing')).toBe('Scheduled for Closing')
  })

  it('names closing readiness separately from matter stage', () => {
    expect(closingReadinessLabel(true)).toBe('Cleared to close')
    expect(closingReadinessLabel(false)).toBe('Not cleared to close')
  })
})
