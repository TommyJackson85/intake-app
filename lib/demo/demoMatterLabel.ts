/**
 * Staff-facing matter labels for the demo.
 * Look up open and archived matters so screens show the file id, not a raw matter id.
 */
import type { DemoMatter } from '@/lib/demo/types'

export const DEMO_UNKNOWN_MATTER_LABEL = 'Unknown matter'

function matterKey(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim() : ''
}

function matchesMatterRef(matter: DemoMatter, ref: string): boolean {
  return matter.id === ref || matter.file_id === ref
}

/** Find a matter by id or file id in the open list, then the archive. */
export function findDemoMatterByRef(
  ref: string | null | undefined,
  openMatters: readonly DemoMatter[] = [],
  archivedMatters: readonly DemoMatter[] = [],
): { matter: DemoMatter; archived: boolean } | null {
  const key = matterKey(ref)
  if (!key) return null
  const open = openMatters.find((matter) => matter != null && matchesMatterRef(matter, key))
  if (open) return { matter: open, archived: false }
  const archived = archivedMatters.find((matter) => matter != null && matchesMatterRef(matter, key))
  if (archived) return { matter: archived, archived: true }
  return null
}

/**
 * File id for staff display.
 * Archived matters keep the file id and add an Archived marker.
 * Missing matters use a plain label instead of the internal id.
 */
export function demoMatterDisplayLabel(
  ref: string | null | undefined,
  openMatters: readonly DemoMatter[] = [],
  archivedMatters: readonly DemoMatter[] = [],
): string {
  const found = findDemoMatterByRef(ref, openMatters, archivedMatters)
  const fileId = found?.matter.file_id?.trim()
  if (!found || !fileId) return DEMO_UNKNOWN_MATTER_LABEL
  return found.archived ? `${fileId} (Archived)` : fileId
}
