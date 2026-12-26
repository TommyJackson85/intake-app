import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  INTAKE_STATUS_VALUES,
  INTAKE_STATUS_WAITING_ON_CLIENT,
  MATTER_PROGRESS_LABELS,
  MATTER_STAGE_VALUES,
  closingReadinessLabel,
  intakeStatusLabel,
  liveMatterStatusLabel,
  matterProgressLabel,
  matterStage,
  matterStageSelectValue,
} from '@/lib/status'
import { buildMatterClosingReadiness } from '@/lib/demo/matterReadiness'
import { demoSeedData } from '@/lib/demo/demoData'
import type { DemoMatter } from '@/lib/demo/types'

describe('shared status mapping', () => {
  it('maps stored matter stages without rewriting Cleared to Close', () => {
    expect(matterStage('Intake')).toBe('Intake')
    expect(matterStage('Title Search')).toBe('Title Search')
    expect(matterStage('Cleared to Close')).toBe('Cleared to Close')
    expect(matterStage('unknown')).toBe('Intake')
  })

  it('keeps closing readiness separate from the stored stage', () => {
    const seed = demoSeedData.matters.find((matter) => matter.id === 'matter-001') as DemoMatter
    const matter: DemoMatter = { ...seed, status: 'Cleared to Close' }
    const readiness = buildMatterClosingReadiness(matter, demoSeedData.documentRequests)
    expect(readiness.stage).toBe('Cleared to Close')
    expect(readiness.label).toBe(closingReadinessLabel(readiness.clearedToClose))
    expect(readiness.label).not.toBe(matter.status)
  })

  it('includes waiting_on_client in the intake status enum', () => {
    expect(INTAKE_STATUS_VALUES).toContain('waiting_on_client')
    expect(INTAKE_STATUS_WAITING_ON_CLIENT).toBe('waiting_on_client')
    expect(intakeStatusLabel('waiting_on_client')).toBe('Waiting on client')
    expect(intakeStatusLabel('pending_client')).toBe('Pending client')
    expect(intakeStatusLabel('submitted')).toBe('Submitted')
  })

  it('uses the same progress labels for staff and portal', () => {
    expect(matterProgressLabel('closing_date_set')).toBe('Closing date confirmed')
    expect(MATTER_PROGRESS_LABELS.closed).toBe('Transaction closed')
    const portalSource = readFileSync('lib/demo/portalMilestones.ts', 'utf8')
    expect(portalSource).toContain('MATTER_PROGRESS_LABELS')
  })

  it('labels signed-in matter statuses from the shared module', () => {
    expect(liveMatterStatusLabel('open')).toBe('Open')
    expect(liveMatterStatusLabel('on_hold')).toBe('On hold')
  })
})

describe('dashboard stage select regression', () => {
  it('persists Cleared to Close and shows that value in the select', () => {
    const chosen = 'Cleared to Close'
    const stored = matterStage(chosen)
    expect(stored).toBe('Cleared to Close')
    expect(matterStageSelectValue(stored)).toBe('Cleared to Close')
    expect(MATTER_STAGE_VALUES.includes(matterStageSelectValue(stored))).toBe(true)

    const dashboard = readFileSync('app/demo/(staff)/page.tsx', 'utf8')
    expect(dashboard).toContain('matterStageSelectValue(selectedMatter.status)')
    expect(dashboard).toContain('MATTER_STAGE_VALUES.map')

    const store = readFileSync('lib/demo/store.tsx', 'utf8')
    expect(store).toContain('status: matterStage(status)')
    expect(store).not.toContain("status === 'Cleared to Close') return 'Title Search'")
  })
})
