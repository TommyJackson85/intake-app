/**
 * Demo seed dates are authored against a fixed anchor day, then shifted so
 * closings and deadlines stay near "today" whenever the demo is opened.
 */

export const DEMO_SEED_ANCHOR_YMD = '2026-03-22'

const DATE_ONLY = /^(\d{4}-\d{2}-\d{2})$/
const DATE_TIME = /^(\d{4}-\d{2}-\d{2})([ T].*)$/
const SKIP_DATE_KEYS = new Set(['dob'])

/** Legacy frozen closings from the pre-refresh fixtures. Used to upgrade stored seed rows. */
export const LEGACY_SEED_MATTER_CLOSINGS: Record<string, string> = {
  'matter-001': '2026-03-28',
  'matter-002': '2026-03-26',
  'matter-003': '2026-04-15',
  'matter-004': '2026-03-19',
  'matter-005': '2026-09-15',
  'matter-006': '2026-04-30',
  'matter-007': '',
}

export const LEGACY_SEED_CALENDAR_DATES: Record<string, string> = {
  'evt-001': '2026-03-26T14:00:00',
  'evt-002': '2026-03-18T17:00:00',
  'evt-003': '2026-03-25T10:30:00',
  'evt-004': '2026-03-27T09:00:00',
}

export function localYmd(now: Date = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function ymdToUtcMs(ymd: string): number {
  const [year, month, day] = ymd.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

export function daysBetweenYmd(fromYmd: string, toYmd: string): number {
  return Math.round((ymdToUtcMs(toYmd) - ymdToUtcMs(fromYmd)) / 86_400_000)
}

export function addDaysYmd(ymd: string, days: number): string {
  const shifted = new Date(ymdToUtcMs(ymd) + days * 86_400_000)
  return shifted.toISOString().slice(0, 10)
}

export function demoSeedDayOffset(now: Date = new Date()): number {
  return daysBetweenYmd(DEMO_SEED_ANCHOR_YMD, localYmd(now))
}

export function shiftDemoSeedDateString(value: string, dayOffset: number = demoSeedDayOffset()): string {
  const dateOnly = DATE_ONLY.exec(value)
  if (dateOnly) return addDaysYmd(dateOnly[1], dayOffset)
  const dateTime = DATE_TIME.exec(value)
  if (dateTime) return `${addDaysYmd(dateTime[1], dayOffset)}${dateTime[2]}`
  return value
}

export function shiftDemoSeedDates<T>(value: T, dayOffset: number = demoSeedDayOffset()): T {
  return shiftValue(value, dayOffset, undefined) as T
}

function shiftValue(value: unknown, dayOffset: number, key: string | undefined): unknown {
  if (typeof value === 'string') {
    if (key && SKIP_DATE_KEYS.has(key)) return value
    return shiftDemoSeedDateString(value, dayOffset)
  }
  if (Array.isArray(value)) return value.map((item) => shiftValue(item, dayOffset, key))
  if (value && typeof value === 'object') {
    const next: Record<string, unknown> = {}
    for (const [childKey, child] of Object.entries(value)) {
      next[childKey] = shiftValue(child, dayOffset, childKey)
    }
    return next
  }
  return value
}

export function formatDemoClosingDate(
  value: string | null | undefined,
  locales?: Intl.LocalesArgument,
  options?: Intl.DateTimeFormatOptions,
): string {
  const raw = value?.trim() ?? ''
  if (!raw) return '—'
  const parsed = new Date(raw.includes('T') || raw.includes(' ') ? raw : `${raw}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return '—'
  return parsed.toLocaleDateString(locales, options)
}

/** Inclusive window from local today through `days` days ahead. Empty or invalid dates are excluded. */
export function isClosingWithinNextDays(closingDate: string | null | undefined, now: Date, days: number): boolean {
  const raw = closingDate?.trim() ?? ''
  const ymd = raw.slice(0, 10)
  if (!DATE_ONLY.test(ymd)) return false
  const diff = daysBetweenYmd(localYmd(now), ymd)
  return diff >= 0 && diff <= days
}

export function countClosingsWithinNextDays(
  matters: Array<{ key_dates?: { closing_date?: string | null } | null }>,
  now: Date = new Date(),
  days = 7,
): number {
  return matters.filter((matter) => isClosingWithinNextDays(matter.key_dates?.closing_date, now, days)).length
}

type SeedMatterDates = {
  id: string
  contractDate?: string | null
  inspectionDeadline?: string | null
  financingDeadline?: string | null
  titleCommitmentDeadline?: string | null
  possessionDate?: string | null
  fileOpenedDate?: string | null
  key_dates?: {
    effective_date?: string | null
    inspection_deadline?: string | null
    loan_approval_deadline?: string | null
    closing_date?: string | null
  } | null
  timeline?: unknown
  propertyTaxIssue?: unknown
  fincen?: {
    retentionDeadline?: string | null
    beneficialOwners?: ReadonlyArray<{ certifiedAt?: string | null }> | null
  } | null
}

export function refreshLegacySeedMatterDates<T extends SeedMatterDates>(stored: T, fresh: T | undefined): T {
  if (!fresh) return stored
  const legacyClosing = LEGACY_SEED_MATTER_CLOSINGS[stored.id]
  if (legacyClosing === undefined) return stored
  const storedClosing = stored.key_dates?.closing_date ?? ''
  if (storedClosing !== legacyClosing) return stored
  return {
    ...stored,
    contractDate: fresh.contractDate,
    inspectionDeadline: fresh.inspectionDeadline,
    financingDeadline: fresh.financingDeadline,
    titleCommitmentDeadline: fresh.titleCommitmentDeadline,
    possessionDate: fresh.possessionDate,
    fileOpenedDate: fresh.fileOpenedDate,
    key_dates: fresh.key_dates ? { ...stored.key_dates, ...fresh.key_dates } : stored.key_dates,
    timeline: fresh.timeline ?? stored.timeline,
    propertyTaxIssue: fresh.propertyTaxIssue ?? stored.propertyTaxIssue,
    fincen: fresh.fincen
      ? {
          ...stored.fincen,
          ...fresh.fincen,
          beneficialOwners: fresh.fincen.beneficialOwners ?? stored.fincen?.beneficialOwners,
        }
      : stored.fincen,
  } as T
}

export function refreshLegacySeedCalendarDate<T extends { id: string; date: string }>(stored: T, fresh: T | undefined): T {
  if (!fresh) return stored
  const legacy = LEGACY_SEED_CALENDAR_DATES[stored.id]
  if (!legacy || stored.date !== legacy) return stored
  return { ...stored, date: fresh.date } as T
}
