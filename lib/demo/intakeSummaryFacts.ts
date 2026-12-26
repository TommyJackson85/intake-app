/**
 * Grounded intake-summary facts for the demo AI card.
 * Missing info comes from intake validation and the closing-readiness why-list.
 * Flags are staff attention items, not legal conclusions.
 */
import { validateDemoClientIntake } from '@/lib/demo/demoIntakeValidation'
import { isFincenEligibleMatter } from '@/lib/demo/fincenEligibility'
import { buildMatterClosingReadiness } from '@/lib/demo/matterReadiness'
import type { DemoDocumentRequest, DemoMatter, DemoPartyType, DemoTransactionRole } from '@/lib/demo/types'

export type IntakeSummaryFacts = {
  missingInfo: string[]
  flags: string[]
}

const MAX_ITEMS = 8

function clip(items: string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of items) {
    const text = item.trim()
    if (!text || seen.has(text)) continue
    seen.add(text)
    out.push(text.length > 240 ? `${text.slice(0, 237)}...` : text)
    if (out.length >= MAX_ITEMS) break
  }
  return out
}

function blank(value: string | null | undefined): boolean {
  return !(value || '').trim()
}

export function intakeSummaryFactsFromMatter(
  matter: DemoMatter,
  documentRequests: readonly DemoDocumentRequest[] = [],
  fincenWorkflowEnabled = true,
): IntakeSummaryFacts {
  const missingInfo: string[] = []
  if (blank(matter.buyer.name)) missingInfo.push('Buyer name is missing.')
  if (blank(matter.buyerEmail)) missingInfo.push('Buyer email is missing.')
  if (blank(matter.buyerPhone)) missingInfo.push('Buyer phone is missing.')
  if (blank(matter.seller.name)) missingInfo.push('Seller name is missing.')
  if (blank(matter.property.address)) missingInfo.push('Property address is missing.')
  if (blank(matter.key_dates.closing_date)) missingInfo.push('Closing date is missing.')

  const readiness = buildMatterClosingReadiness(matter, documentRequests)
  missingInfo.push(...readiness.why)

  const flags: string[] = []
  if (fincenWorkflowEnabled && isFincenEligibleMatter(matter)) {
    flags.push('Cash purchase by an entity or trust. FinCEN review applies on this file.')
  }
  if (matter.property.property_type === 'Condo') {
    flags.push('Condo property. Diligence review may apply.')
  }
  if (matter.hoaFlag) {
    flags.push('HOA is marked on this file.')
  }
  if (matter.propertyTaxIssue?.enabled) {
    flags.push('Property-tax issue is marked for staff review.')
  }
  const notes = matter.specialNotes.trim()
  if (notes) {
    flags.push(`Special notes: ${notes}`)
  }

  return { missingInfo: clip(missingInfo), flags: clip(flags) }
}

export type IntakeSummaryFormFactsInput = {
  clientName: string
  clientEmail: string
  clientPhone: string
  transactionRole: string
  buyerType?: string
  matterType: string
  propertyAddress: string
  propertyType: string
  targetClosingDate: string
  notes: string
  propertyTaxEnabled?: boolean
  fincenWorkflowEnabled?: boolean
}

export function intakeSummaryFactsFromIntakeForm(values: IntakeSummaryFormFactsInput): IntakeSummaryFacts {
  const role = values.transactionRole as DemoTransactionRole
  const buyerType = values.buyerType as DemoPartyType | undefined
  const errors = validateDemoClientIntake({
    clientName: values.clientName,
    clientEmail: values.clientEmail,
    clientPhone: values.clientPhone,
    propertyAddress: values.propertyAddress,
    transactionRole: role,
    buyerType,
  })

  const missingInfo = Object.values(errors).filter((message): message is string => Boolean(message))
  if (blank(values.targetClosingDate)) {
    missingInfo.push('Target closing date is blank.')
  }

  const flags: string[] = []
  const cash = values.matterType.toLowerCase().includes('cash')
  if (values.fincenWorkflowEnabled !== false && cash && buyerType === 'entity') {
    flags.push('Cash purchase by an entity or trust. FinCEN review may apply after the file is opened.')
  }
  if (values.propertyType === 'Condo') {
    flags.push('Condo property. Diligence review may apply.')
  }
  if (values.propertyTaxEnabled) {
    flags.push('Property-tax issue is marked for staff review.')
  }
  const notes = values.notes.trim()
  if (notes) {
    flags.push(`Notes: ${notes}`)
  }

  return { missingInfo: clip(missingInfo), flags: clip(flags) }
}

export function stringListFromPayload(payload: Record<string, unknown>, key: string): string[] | null {
  const value = payload[key]
  if (!Array.isArray(value)) return null
  return clip(value.filter((item): item is string => typeof item === 'string'))
}
