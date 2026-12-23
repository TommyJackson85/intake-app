import { describe, expect, it } from 'vitest'
import { getDemoMatterById } from '@/lib/demo/demoMatters'
import {
  DEMO_UNKNOWN_MATTER_LABEL,
  demoMatterDisplayLabel,
  findDemoMatterByRef,
} from '@/lib/demo/demoMatterLabel'
import type { DemoMatter } from '@/lib/demo/types'

const seed = getDemoMatterById('matter-001') as DemoMatter

const archived = {
  ...seed,
  deletedAt: '2026-12-23T12:00:00.000Z',
} as DemoMatter

describe('demoMatterDisplayLabel', () => {
  it('returns the file id for an open matter', () => {
    expect(demoMatterDisplayLabel('matter-001', [seed], [])).toBe('FL-2026-001')
    expect(demoMatterDisplayLabel('FL-2026-001', [seed], [])).toBe('FL-2026-001')
  })

  it('looks up an archived matter and marks the file id', () => {
    expect(demoMatterDisplayLabel('matter-001', [], [archived])).toBe('FL-2026-001 (Archived)')
    expect(findDemoMatterByRef('matter-001', [], [archived])).toMatchObject({
      archived: true,
      matter: { file_id: 'FL-2026-001' },
    })
  })

  it('uses a plain label when the matter is missing', () => {
    expect(demoMatterDisplayLabel('matter-001', [], [])).toBe(DEMO_UNKNOWN_MATTER_LABEL)
    expect(demoMatterDisplayLabel('matter-missing', [seed], [archived])).toBe(DEMO_UNKNOWN_MATTER_LABEL)
    expect(demoMatterDisplayLabel('', [seed], [])).toBe(DEMO_UNKNOWN_MATTER_LABEL)
    expect(demoMatterDisplayLabel(null, [seed], [])).toBe(DEMO_UNKNOWN_MATTER_LABEL)
  })
})
