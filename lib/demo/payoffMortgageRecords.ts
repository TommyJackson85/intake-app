/**
 * Staff records for payoff sent and mortgage recorded.
 * Each record keeps a date and the staff initial. These records do not change
 * the cleared-to-close checklist.
 */
import type { DemoMatter } from '@/lib/demo/types'

const YMD = /^\d{4}-\d{2}-\d{2}$/

export function staffInitials(fullName: string): string {
  const cleaned = fullName.replace(/,.*$/, '').trim()
  const parts = cleaned.split(/\s+/).filter(Boolean)
  return parts
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
    .slice(0, 3)
}

export function isRecordDate(value: string | null | undefined): boolean {
  return YMD.test((value || '').trim())
}

export function payoffSentRecorded(
  matter: Pick<DemoMatter, 'payoffSentDate' | 'payoffSentByStaffId' | 'payoffSentByInitial'>,
): boolean {
  return (
    isRecordDate(matter.payoffSentDate) &&
    Boolean((matter.payoffSentByStaffId || '').trim()) &&
    Boolean((matter.payoffSentByInitial || '').trim())
  )
}

export function mortgageRecorded(
  matter: Pick<DemoMatter, 'mortgageRecordedDate' | 'mortgageRecordedByStaffId' | 'mortgageRecordedByInitial'>,
): boolean {
  return (
    isRecordDate(matter.mortgageRecordedDate) &&
    Boolean((matter.mortgageRecordedByStaffId || '').trim()) &&
    Boolean((matter.mortgageRecordedByInitial || '').trim())
  )
}
