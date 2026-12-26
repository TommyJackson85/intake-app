/**
 * Demo matter detail route helpers for `/demo/matters/[id]`.
 *
 * Seeded file ids stay aligned with `demoMatters`. Browser-created matters are
 * resolved from the live store / localStorage, not from the seed fixtures alone.
 * The dynamic segment is the matter **file_id** (e.g. `FL-2026-001`).
 */
import {
  DEMO_MATTERS,
  getDemoMatterById,
  getDemoMatterFileIds,
} from '@/lib/demo/demoMatters'
import type { DemoMatter } from '@/lib/demo/types'

/** Canonical demo matter detail path params (file_id values from seed data). */
export function getDemoMatterDetailIds(): string[] {
  return getDemoMatterFileIds()
}

/** App Router `generateStaticParams` payload for every seeded demo matter. */
export function getDemoMatterDetailStaticParams(): Array<{ id: string }> {
  return getDemoMatterDetailIds().map((id) => ({ id }))
}

/** Resolve a seeded matter by detail-route param (file_id or matter id). */
export function findDemoMatterByDetailParam(
  id: string | null | undefined,
): DemoMatter | null {
  return getDemoMatterById(id)
}

function detailKey(id: string | null | undefined): string {
  return typeof id === 'string' ? id.trim() : ''
}

function isOpenMatter(matter: DemoMatter | null | undefined): matter is DemoMatter {
  return Boolean(matter && typeof matter.id === 'string' && !matter.deletedAt)
}

/**
 * Merge seed fixtures with stored and live store rows.
 * Later sources win on id, so a browser-created matter stays visible after refresh.
 */
export function mergeDemoMattersForDetailLookup(
  stored: readonly DemoMatter[] = [],
  live: readonly DemoMatter[] = [],
  seed: readonly DemoMatter[] = DEMO_MATTERS,
): DemoMatter[] {
  const map = new Map<string, DemoMatter>()
  for (const matter of seed) {
    if (matter != null && typeof matter.id === 'string') map.set(matter.id, matter)
  }
  for (const matter of stored) {
    if (matter != null && typeof matter.id === 'string') map.set(matter.id, matter)
  }
  for (const matter of live) {
    if (matter != null && typeof matter.id === 'string') map.set(matter.id, matter)
  }
  return Array.from(map.values())
}

function findDemoMatterDetailMatch(
  id: string | null | undefined,
  stored: readonly DemoMatter[] = [],
  live: readonly DemoMatter[] = [],
): DemoMatter | null {
  const key = detailKey(id)
  if (!key) return null
  return (
    mergeDemoMattersForDetailLookup(stored, live).find(
      (matter) => matter.id === key || matter.file_id === key,
    ) ?? null
  )
}

/**
 * Resolve a detail-route param against seed data and the browser store.
 * Open matters match by file_id or matter id. Archived rows do not open.
 */
export function findDemoMatterDetailInStore(
  id: string | null | undefined,
  stored: readonly DemoMatter[] = [],
  live: readonly DemoMatter[] = [],
): DemoMatter | null {
  const match = findDemoMatterDetailMatch(id, stored, live)
  return isOpenMatter(match) ? match : null
}

/** Archived matter for a detail-route param. Callers show the archive label instead of opening it. */
export function findArchivedDemoMatterDetailInStore(
  id: string | null | undefined,
  stored: readonly DemoMatter[] = [],
  live: readonly DemoMatter[] = [],
): DemoMatter | null {
  const match = findDemoMatterDetailMatch(id, stored, live)
  if (!match?.deletedAt) return null
  return match
}

/** Matters-list deep link that opens the detail modal for a known file_id. */
export function getDemoMatterListDeepLink(fileId: string): string {
  return `/demo/matters?matter=${encodeURIComponent(fileId.trim())}`
}

/** Detail path for a seeded matter file_id (basePath-safe via next/link). */
export function getDemoMatterDetailPath(fileId: string): string {
  return `/demo/matters/${encodeURIComponent(fileId.trim())}`
}
