/**
 * Demo seed dates are authored against a fixed anchor day, then shifted so
 * closings and deadlines stay near "today" whenever the demo is opened.
 */

export const DEMO_SEED_ANCHOR_YMD = '2026-03-22'

const DATE_ONLY = /^(\d{4}-\d{2}-\d{2})$/
const DATE_TIME = /^(\d{4}-\d{2}-\d{2})([ T].*)$/
const SKIP_DATE_KEYS = new Set(['dob'])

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

function isSeedDateString(value: string, key: string | undefined): boolean {
  if (key && SKIP_DATE_KEYS.has(key)) return false
  return DATE_ONLY.test(value) || DATE_TIME.test(value)
}

function valueAtPath(root: unknown, path: Array<string | number>): unknown {
  let current = root
  for (const step of path) {
    if (current == null || typeof current !== 'object') return undefined
    current = (current as Record<string | number, unknown>)[step]
  }
  return current
}

function collectSeedDatePaths(
  value: unknown,
  path: Array<string | number>,
  key: string | undefined,
  out: Array<Array<string | number>>,
): void {
  if (typeof value === 'string') {
    if (isSeedDateString(value, key)) out.push(path)
    return
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectSeedDatePaths(item, [...path, index], key, out))
    return
  }
  if (value && typeof value === 'object') {
    for (const [childKey, child] of Object.entries(value)) {
      collectSeedDatePaths(child, [...path, childKey], childKey, out)
    }
  }
}

/**
 * Day delta from today's seed dates to the stored dates, when every stored seed
 * date is the same whole-day shift. Null means the stored dates were edited or
 * cannot be compared.
 */
export function staleSeedDateDelta(stored: unknown, fresh: unknown): number | null {
  if (stored == null || fresh == null) return null
  const paths: Array<Array<string | number>> = []
  collectSeedDatePaths(stored, [], undefined, paths)
  let delta: number | null = null
  let compared = 0
  for (const path of paths) {
    const storedValue = valueAtPath(stored, path)
    const freshValue = valueAtPath(fresh, path)
    if (typeof storedValue !== 'string' || typeof freshValue !== 'string') continue
    const key = typeof path[path.length - 1] === 'string' ? String(path[path.length - 1]) : undefined
    if (!isSeedDateString(freshValue, key)) continue
    const nextDelta = daysBetweenYmd(freshValue.slice(0, 10), storedValue.slice(0, 10))
    if (delta == null) delta = nextDelta
    else if (delta !== nextDelta) return null
    compared += 1
  }
  return compared > 0 ? delta : null
}

/**
 * Move unedited seed dates forward after they were saved on an earlier day.
 * A single edited date keeps the stored values. Legacy frozen fixture dates
 * are included because they are a whole-day shift of today's seed dates.
 */
export function refreshStaleSeedDates<T>(stored: T, fresh: T | undefined): T {
  if (!fresh) return stored
  const delta = staleSeedDateDelta(stored, fresh)
  if (delta == null || delta === 0) return stored
  return shiftDemoSeedDates(stored, -delta)
}
