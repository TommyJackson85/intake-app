import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { demoSeedData } from '@/lib/demo/demoData'
import { DEMO_MATTERS } from '@/lib/demo/demoMatters'
import { LEGACY_DEMO_FIRM_NAME, refreshLegacyDemoFirmName } from '@/lib/demo/demoFirmIdentity'
import type { DemoMatter } from '@/lib/demo/types'

function read(path: string): string {
  return readFileSync(path, 'utf8')
}

describe('demo positioning and mobile polish', () => {
  it('renames the demo firm away from Sunshine Title & Closings', () => {
    expect(demoSeedData.demoFirm.name).toBe('Harbor Point Closings, P.A.')
    expect(demoSeedData.demoFirm.name).not.toContain('Sunshine Title')
    expect(JSON.stringify(DEMO_MATTERS)).not.toContain(LEGACY_DEMO_FIRM_NAME)
  })

  it('rewrites a stored legacy firm name on FinCEN reporting party', () => {
    const matter = {
      fincen: {
        reportingParty: { firmName: LEGACY_DEMO_FIRM_NAME },
      },
    } as DemoMatter
    expect(refreshLegacyDemoFirmName(matter).fincen?.reportingParty.firmName).toBe('Harbor Point Closings, P.A.')
  })

  it('tones down the landing AML strip and keeps FinCEN optional in the matter workspace', () => {
    const landing = read('components/marketing/LawIntakeLandingPage.tsx')
    expect(landing).toContain('CLIENT PORTAL')
    expect(landing).not.toContain('AML WORKFLOWS')

    const modal = read('components/demo/MatterDetailModal.tsx')
    expect(modal).toContain("...(fincenRequired ? (['FinCEN / AML'] as const) : [])")
    expect(modal).toContain("activeTab === 'FinCEN / AML' && fincenRequired")
  })

  it('keeps the bottom-nav Docs label on one line and stacks the worklist on small screens', () => {
    const nav = read('components/MobileNav.tsx')
    expect(nav).toContain("whiteSpace: 'nowrap'")
    expect(nav).toContain('mobile-bottom-nav-label-${link.label.toLowerCase()}')

    const dashboard = read('app/demo/(staff)/page.tsx')
    expect(dashboard).toContain('demo-worklist-grid')
    expect(dashboard).toContain('grid-cols-1')
    expect(dashboard).toContain('lg:grid-cols-[2fr_1.2fr]')
    expect(dashboard).not.toContain("gridTemplateColumns: '2fr 1.2fr'")
  })
})
