import { describe, expect, it } from 'vitest'
import { DEMO_MATTERS } from '@/lib/demo/demoMatters'
import { demoSeedData } from '@/lib/demo/demoData'
import {
  addDaysYmd,
  countClosingsWithinNextDays,
  demoSeedDayOffset,
  formatDemoClosingDate,
  isClosingWithinNextDays,
  localYmd,
  refreshStaleSeedDates,
  shiftDemoSeedDateString,
  shiftDemoSeedDates,
} from '@/lib/demo/demoSeedDates'

describe('demo seed dates', () => {
  it('shifts fixture dates by the offset from the seed anchor to today', () => {
    const now = new Date(2026, 11, 23)
    const offset = demoSeedDayOffset(now)
    expect(shiftDemoSeedDateString('2026-03-28', offset)).toBe(addDaysYmd(localYmd(now), 6))
    expect(shiftDemoSeedDateString('2026-03-26T14:00:00', offset)).toBe(`${addDaysYmd(localYmd(now), 4)}T14:00:00`)
  })

  it('does not shift dates of birth', () => {
    const shifted = shiftDemoSeedDates({ dob: '1978-06-14', closing_date: '2026-03-26' }, 10)
    expect(shifted.dob).toBe('1978-06-14')
    expect(shifted.closing_date).toBe('2026-04-05')
  })

  it('keeps seeded closings near today and leaves the empty tax-deed closing blank', () => {
    const today = localYmd()
    const first = DEMO_MATTERS.find((matter) => matter.id === 'matter-001')
    const taxDeed = DEMO_MATTERS.find((matter) => matter.id === 'matter-007')
    expect(first?.key_dates.closing_date).toBe(shiftDemoSeedDateString('2026-03-28'))
    expect(daysBetweenSafe(today, first?.key_dates.closing_date ?? '')).toBeGreaterThanOrEqual(0)
    expect(taxDeed?.key_dates.closing_date).toBe('')
    expect(demoSeedData.matters.find((matter) => matter.id === 'matter-002')?.key_dates.closing_date).toBe(
      shiftDemoSeedDateString('2026-03-26'),
    )
  })

  it('counts closings from today through the next 7 days and ignores empty dates', () => {
    const now = new Date(2026, 11, 23, 15, 0, 0)
    expect(isClosingWithinNextDays('2026-12-23', now, 7)).toBe(true)
    expect(isClosingWithinNextDays('2026-12-30', now, 7)).toBe(true)
    expect(isClosingWithinNextDays('2026-12-31', now, 7)).toBe(false)
    expect(isClosingWithinNextDays('2026-12-22', now, 7)).toBe(false)
    expect(isClosingWithinNextDays('', now, 7)).toBe(false)
    expect(
      countClosingsWithinNextDays(
        DEMO_MATTERS.map((matter) => ({ key_dates: matter.key_dates })),
        new Date(),
        7,
      ),
    ).toBeGreaterThan(0)
  })

  it('renders a blank closing date as a dash', () => {
    expect(formatDemoClosingDate('')).toBe('—')
    expect(formatDemoClosingDate('   ')).toBe('—')
    expect(formatDemoClosingDate('not-a-date')).toBe('—')
    expect(formatDemoClosingDate('2026-12-23')).not.toBe('Invalid Date')
  })

  it('refreshes a stored seed matter that still has the legacy frozen closing date', () => {
    const fresh = DEMO_MATTERS.find((matter) => matter.id === 'matter-001')!
    const stored = shiftDemoSeedDates(fresh, -demoSeedDayOffset())
    expect(stored.key_dates.closing_date).toBe('2026-03-28')
    const refreshed = refreshStaleSeedDates(stored, fresh)
    expect(refreshed.key_dates?.closing_date).toBe(fresh.key_dates.closing_date)
    expect(refreshed.fileOpenedDate).toBe(fresh.fileOpenedDate)

    const edited = {
      ...fresh,
      key_dates: { ...fresh.key_dates, closing_date: '2026-12-01' },
    }
    expect(refreshStaleSeedDates(edited, fresh).key_dates?.closing_date).toBe('2026-12-01')
  })

  it('refreshes seed dates that were saved on the previous day', () => {
    const fresh = DEMO_MATTERS.find((matter) => matter.id === 'matter-001')!
    const storedYesterday = shiftDemoSeedDates(fresh, -1)
    const refreshed = refreshStaleSeedDates(storedYesterday, fresh)
    expect(refreshed.key_dates.closing_date).toBe(fresh.key_dates.closing_date)
    expect(refreshed.fileOpenedDate).toBe(fresh.fileOpenedDate)
    expect(refreshStaleSeedDates(fresh, fresh).key_dates.closing_date).toBe(fresh.key_dates.closing_date)
  })
})

function daysBetweenSafe(from: string, to: string): number {
  const start = Date.parse(`${from}T00:00:00Z`)
  const end = Date.parse(`${to}T00:00:00Z`)
  return Math.round((end - start) / 86_400_000)
}
