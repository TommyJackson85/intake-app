import { describe, expect, it } from 'vitest'
import {
  getDemoMatterById,
  getDemoMatterFileIds,
} from '@/lib/demo/demoMatters'
import {
  findArchivedDemoMatterDetailInStore,
  findDemoMatterByDetailParam,
  findDemoMatterDetailInStore,
  getDemoMatterDetailIds,
  getDemoMatterDetailStaticParams,
  getDemoMatterListDeepLink,
} from '@/lib/demo/demoMatterDetailRoutes'
import type { DemoMatter } from '@/lib/demo/types'

describe('demoMatterDetailRoutes', () => {
  it('generates static params from the canonical demoMatters module', () => {
    const ids = getDemoMatterDetailIds()
    const params = getDemoMatterDetailStaticParams()

    expect(ids).toEqual(getDemoMatterFileIds())
    expect(params).toEqual(ids.map((id) => ({ id })))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('resolves a known matter file_id and matter id via shared lookup', () => {
    const seed = getDemoMatterById('matter-001')
    expect(seed).not.toBeNull()
    const byFileId = findDemoMatterByDetailParam(seed!.file_id)
    const byMatterId = findDemoMatterByDetailParam(seed!.id)

    expect(byFileId).toMatchObject({
      id: seed!.id,
      file_id: seed!.file_id,
    })
    expect(byMatterId?.id).toBe(seed!.id)
    expect(getDemoMatterListDeepLink(seed!.file_id)).toBe(
      `/demo/matters?matter=${encodeURIComponent(seed!.file_id)}`,
    )
  })

  it('treats invalid or missing IDs as not found', () => {
    expect(findDemoMatterByDetailParam('not-a-real-matter')).toBeNull()
    expect(findDemoMatterByDetailParam('')).toBeNull()
    expect(findDemoMatterByDetailParam('   ')).toBeNull()
    expect(findDemoMatterByDetailParam(null)).toBeNull()
    expect(findDemoMatterByDetailParam(undefined)).toBeNull()
  })

  it('resolves a browser-created matter from the store by file id', () => {
    const seed = getDemoMatterById('matter-001')
    expect(seed).not.toBeNull()
    const created = {
      ...seed!,
      id: 'matter-created-010',
      file_id: 'FL-2026-010',
      deletedAt: null,
    } as DemoMatter

    expect(findDemoMatterByDetailParam('FL-2026-010')).toBeNull()
    expect(findDemoMatterDetailInStore('FL-2026-010', [created])).toMatchObject({
      id: 'matter-created-010',
      file_id: 'FL-2026-010',
    })
    expect(findDemoMatterDetailInStore('matter-created-010', [], [created])?.file_id).toBe('FL-2026-010')
  })

  it('does not open an archived browser-created matter', () => {
    const seed = getDemoMatterById('matter-001')
    const archived = {
      ...seed!,
      id: 'matter-created-010',
      file_id: 'FL-2026-010',
      deletedAt: '2026-12-23T12:00:00.000Z',
    } as DemoMatter

    expect(findDemoMatterDetailInStore('FL-2026-010', [archived])).toBeNull()
    expect(findArchivedDemoMatterDetailInStore('FL-2026-010', [archived])).toMatchObject({
      id: 'matter-created-010',
      file_id: 'FL-2026-010',
    })
    expect(findArchivedDemoMatterDetailInStore('matter-created-010', [], [archived])?.file_id).toBe(
      'FL-2026-010',
    )
  })
})
