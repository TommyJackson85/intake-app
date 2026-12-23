/**
 * Contract-form version stored on each demo matter.
 * Labels match the Florida Realtors footers checked against the December 3, 2026 release.
 * Forms were available December 7, 2026. A signed contract stays on the form that was used.
 */

import type { DemoMatter } from '@/lib/demo/types'

export const DECEMBER_2026_FORMS_AVAILABLE = '2026-12-07'

export type DemoContractFormVersion =
  | 'unknown'
  | 'fr_bar_7x_rev_2_26'
  | 'fr_bar_asis_7x_rev_2_26'
  | 'fr_bar_8_rev_12_26'
  | 'fr_bar_asis_8_rev_12_26'
  | 'vac_15'
  | 'vac_16'

export const CONTRACT_FORM_VERSION_OPTIONS: { value: DemoContractFormVersion; label: string }[] = [
  { value: 'unknown', label: 'Not recorded' },
  { value: 'fr_bar_7x_rev_2_26', label: 'FloridaRealtors/FloridaBar-7x Rev. 2/26' },
  { value: 'fr_bar_asis_7x_rev_2_26', label: 'FloridaRealtors/FloridaBar-ASIS-7x Rev. 2/26' },
  { value: 'fr_bar_8_rev_12_26', label: 'FloridaRealtors/FloridaBar-8 Rev. 12/26' },
  { value: 'fr_bar_asis_8_rev_12_26', label: 'FloridaRealtors/FloridaBar-ASIS-8 Rev. 12/26' },
  { value: 'vac_15', label: 'Vacant Land Contract VAC-15' },
  { value: 'vac_16', label: 'Vacant Land Contract VAC-16' },
]

const KNOWN = new Set<DemoContractFormVersion>(CONTRACT_FORM_VERSION_OPTIONS.map((option) => option.value))

export function isContractFormVersion(value: unknown): value is DemoContractFormVersion {
  return typeof value === 'string' && KNOWN.has(value as DemoContractFormVersion)
}

export function contractFormVersionLabel(value: unknown): string {
  const version = isContractFormVersion(value) ? value : 'unknown'
  return CONTRACT_FORM_VERSION_OPTIONS.find((option) => option.value === version)?.label ?? 'Not recorded'
}

export function contractFormVersionOf(
  matter: Pick<DemoMatter, 'contractFormVersion'>,
): DemoContractFormVersion {
  return isContractFormVersion(matter.contractFormVersion) ? matter.contractFormVersion : 'unknown'
}

function isYmd(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function formForDate(propertyType: DemoMatter['property']['property_type'], ymd: string): DemoContractFormVersion {
  const current = ymd >= DECEMBER_2026_FORMS_AVAILABLE
  if (propertyType === 'Land') return current ? 'vac_16' : 'vac_15'
  return current ? 'fr_bar_8_rev_12_26' : 'fr_bar_7x_rev_2_26'
}

/** Seeded files get a version from the shifted contract date staff actually sees. */
export function seedContractFormVersion(
  matter: Pick<DemoMatter, 'contractDate' | 'property' | 'contractFormVersion'>,
): DemoContractFormVersion {
  if (isContractFormVersion(matter.contractFormVersion) && matter.contractFormVersion !== 'unknown') {
    return matter.contractFormVersion
  }
  const date = matter.contractDate.trim()
  if (!isYmd(date)) return 'unknown'
  return formForDate(matter.property.property_type, date)
}

/** New demo matters use the form current on the day the file is opened. */
export function defaultContractFormVersionForNewMatter(
  propertyType: DemoMatter['property']['property_type'],
  openedOn: string,
): DemoContractFormVersion {
  if (!isYmd(openedOn)) return 'unknown'
  return formForDate(propertyType, openedOn)
}

export function contractFormVersionNote(version: DemoContractFormVersion): string {
  if (version === 'fr_bar_8_rev_12_26' || version === 'fr_bar_asis_8_rev_12_26') {
    return 'On the December 7, 2026 Florida Realtors/Florida Bar contracts, Paragraph 3 dates, including offers and counteroffers, are not extended just because they fall on a Saturday, Sunday, or holiday. STANDARD F defines calendar days and how other deadlines are counted. Paragraph 17 says a prevailing party may recover fees in litigation arising out of or related to the contract. Addenda and riders were not changed in that release.'
  }
  if (version === 'vac_16') {
    return 'VAC-16 changes “listing brokerage” to “seller’s brokerage.”'
  }
  if (version === 'unknown') {
    return 'Confirm the footer on the executed contract and record that version. A contract already signed stays on the form that was used.'
  }
  return 'This file is on a form from before the December 7, 2026 release. Do not apply the later form’s wording to a contract signed on this version.'
}
