import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_FINCEN_STATUS_DATE,
  fincenFirmStatusBanner,
  readDemoFincenFirmSettings,
  setDemoFincenStatusDate,
  setDemoFincenWorkflowEnabled,
} from '@/lib/demo/demoFincenFirmSettings'
import {
  DEMO_FINCEN_FIRM_SETTINGS_STORAGE_KEY,
  DEMO_LOCAL_STORAGE_KEYS,
  clearAllDemoPersistedState,
} from '@/lib/demo/demoPersistence'
import { getDemoMatterById } from '@/lib/demo/demoMatters'
import { intakeSummaryFactsFromMatter } from '@/lib/demo/intakeSummaryFacts'
import { demoSeedData } from '@/lib/demo/demoData'

describe('demo FinCEN firm settings', () => {
  const memory = new Map<string, string>()

  beforeEach(() => {
    memory.clear()
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => memory.get(key) ?? null,
        setItem: (key: string, value: string) => {
          memory.set(key, value)
        },
        removeItem: (key: string) => {
          memory.delete(key)
        },
      },
      dispatchEvent: () => true,
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('starts with the workflow on and the March 2026 vacatur status date', () => {
    expect(readDemoFincenFirmSettings()).toEqual({
      workflowEnabled: true,
      statusDate: DEFAULT_FINCEN_STATUS_DATE,
    })
    expect(fincenFirmStatusBanner(DEFAULT_FINCEN_STATUS_DATE)).toContain('not currently required to file Real Estate Reports')
    expect(fincenFirmStatusBanner('2026-12-23')).toContain('Firm FinCEN status date: 2026-12-23')
  })

  it('persists the firm toggle and an edited status date', () => {
    setDemoFincenWorkflowEnabled(false)
    setDemoFincenStatusDate('2026-12-23')
    expect(readDemoFincenFirmSettings()).toEqual({ workflowEnabled: false, statusDate: '2026-12-23' })
    expect(memory.get(DEMO_FINCEN_FIRM_SETTINGS_STORAGE_KEY)).toContain('2026-12-23')
    setDemoFincenStatusDate('not-a-date')
    expect(readDemoFincenFirmSettings().statusDate).toBe('2026-12-23')
  })

  it('clears firm settings with the other demo storage keys', () => {
    expect(DEMO_LOCAL_STORAGE_KEYS).toContain(DEMO_FINCEN_FIRM_SETTINGS_STORAGE_KEY)
    setDemoFincenWorkflowEnabled(false)
    clearAllDemoPersistedState()
    expect(readDemoFincenFirmSettings().workflowEnabled).toBe(true)
  })

  it('drops the FinCEN review flag when the firm workflow is off', () => {
    const matter = getDemoMatterById('matter-002')
    expect(matter).not.toBeNull()
    if (!matter) return
    expect(intakeSummaryFactsFromMatter(matter, demoSeedData.documentRequests).flags).toContain(
      'Cash purchase by an entity or trust. FinCEN review applies on this file.',
    )
    expect(intakeSummaryFactsFromMatter(matter, demoSeedData.documentRequests, false).flags).not.toContain(
      'Cash purchase by an entity or trust. FinCEN review applies on this file.',
    )
  })
})
