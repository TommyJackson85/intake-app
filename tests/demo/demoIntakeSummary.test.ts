import { describe, expect, it } from 'vitest'
import { buildIntakeSummaryPayloadFromIntakeForm, buildIntakeSummaryPayloadFromMatter } from '@/lib/demo/ai'
import { mockDemoAiDraft } from '@/lib/demo/demoAiDraft'
import { demoSeedData } from '@/lib/demo/demoData'
import { getDemoMatterById } from '@/lib/demo/demoMatters'
import { intakeSummaryDraftSchema } from '@/lib/demo/demoAiShared'
import {
  intakeSummaryFactsFromIntakeForm,
  intakeSummaryFactsFromMatter,
} from '@/lib/demo/intakeSummaryFacts'

describe('demo intake summary facts', () => {
  it('reads missing info from the readiness why-list and open document requests', () => {
    const matter = getDemoMatterById('matter-001')
    expect(matter).not.toBeNull()
    if (!matter) return

    const facts = intakeSummaryFactsFromMatter(matter, demoSeedData.documentRequests)
    expect(facts.missingInfo).toContain('Request payoff from seller lender is in progress')
    expect(facts.missingInfo).toContain('Prepare Closing Disclosure/ALTA is in progress')
    expect(facts.missingInfo).toContain('1 client document request still open')
    expect(facts.flags).not.toContain('Cash purchase by an entity or trust. FinCEN review applies on this file.')
  })

  it('flags the cash entity condo file for FinCEN and HOA review', () => {
    const matter = getDemoMatterById('matter-002')
    expect(matter).not.toBeNull()
    if (!matter) return

    const facts = intakeSummaryFactsFromMatter(matter, demoSeedData.documentRequests)
    expect(facts.flags).toContain('Cash purchase by an entity or trust. FinCEN review applies on this file.')
    expect(facts.flags).toContain('Condo property. Diligence review may apply.')
    expect(facts.flags).toContain('HOA is marked on this file.')
    expect(facts.flags.some((flag) => flag.startsWith('Special notes:'))).toBe(true)
  })

  it('reads missing intake fields from client intake validation', () => {
    const facts = intakeSummaryFactsFromIntakeForm({
      clientName: '',
      clientEmail: 'not-an-email',
      clientPhone: '555',
      transactionRole: 'buyer',
      buyerType: 'individual',
      matterType: 'Financed Residential Purchase',
      propertyAddress: '',
      propertyType: 'Single-Family Home',
      targetClosingDate: '',
      notes: '',
    })

    expect(facts.missingInfo).toEqual([
      'Enter your name.',
      'Enter a valid email address.',
      'Enter a phone number with at least 10 digits.',
      'Enter the property address.',
      'Target closing date is blank.',
    ])
  })

  it('puts grounded missing info and flags on the summary payload and mock draft', () => {
    const matter = getDemoMatterById('matter-001')
    expect(matter).not.toBeNull()
    if (!matter) return

    const payload = buildIntakeSummaryPayloadFromMatter(matter, demoSeedData.documentRequests)
    expect(payload.missingInfo).toEqual(intakeSummaryFactsFromMatter(matter, demoSeedData.documentRequests).missingInfo)

    const draft = mockDemoAiDraft('intakeSummary', payload)
    expect(intakeSummaryDraftSchema.safeParse(draft).success).toBe(true)
    if (!('missingInfo' in draft)) return
    expect(draft.missingInfo).toContain('1 client document request still open')
    expect(draft.summary).toContain(matter.buyer.name)
  })

  it('puts intake validation gaps on the new-intake summary payload', () => {
    const payload = buildIntakeSummaryPayloadFromIntakeForm({
      clientName: '',
      clientEmail: '',
      clientPhone: '',
      transactionRole: 'buyer',
      transactionRoleOther: '',
      buyerType: 'individual',
      matterType: 'Cash Residential Purchase',
      propertyAddress: '',
      propertyType: 'Condo',
      county: '',
      targetClosingDate: '',
      notes: '',
    })
    expect(payload.missingInfo).toContain('Enter your name.')
    expect(payload.missingInfo).toContain('Enter your email address.')
    expect(payload.flags).toContain('Condo property. Diligence review may apply.')
  })
})
