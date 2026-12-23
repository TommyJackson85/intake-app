import { describe, expect, it } from 'vitest'
import { mockDemoAiDraft } from '@/lib/demo/demoAiDraft'
import { intakeFollowupsDraftSchema } from '@/lib/demo/demoAiShared'
import {
  buildIntakeFollowups,
  buildIntakeFollowupsPayload,
} from '@/lib/demo/intakeFollowups'
import type { DemoIntakeSnapshot } from '@/lib/demo/types'

const BASE: DemoIntakeSnapshot = {
  clientName: 'Noah Carter',
  clientEmail: 'noah.carter+new@example.com',
  clientPhone: '(321) 555-0199',
  transactionRole: 'buyer',
  transactionRoleOther: '',
  buyerType: 'individual',
  matterType: 'Financed Residential Purchase',
  propertyAddress: '7 Pine Road, Orlando, FL 32801',
  propertyType: 'Single-Family Home',
  county: 'Orange County',
  targetClosingDate: '2026-06-01',
  notes: '',
}

describe('demo intake follow-ups', () => {
  it('asks for a lender on a financed buyer intake and stays client-safe', () => {
    const questions = buildIntakeFollowups(BASE)
    expect(questions.map((item) => item.id)).toContain('lender')
    expect(questions.map((item) => item.id)).not.toContain('entity-name')
    expect(questions.map((item) => item.id)).not.toContain('condo-unit')
    expect(JSON.stringify(questions)).not.toMatch(/ssn|itin|aml|fincen/i)
  })

  it('adds entity and condo questions when those answers change', () => {
    const questions = buildIntakeFollowups({
      ...BASE,
      buyerType: 'entity',
      matterType: 'Cash Residential Purchase',
      propertyType: 'Condo',
    })
    expect(questions.map((item) => item.id)).toEqual(
      expect.arrayContaining(['funds-source', 'entity-name', 'entity-signer', 'condo-unit', 'condo-association']),
    )
    expect(questions.map((item) => item.id)).not.toContain('lender')
  })

  it('asks for a closing window when the target date is blank', () => {
    const questions = buildIntakeFollowups({ ...BASE, targetClosingDate: '' })
    expect(questions.map((item) => item.id)).toContain('closing-preference')
  })

  it('grounds the follow-up mock on the form payload', () => {
    const payload = buildIntakeFollowupsPayload({
      ...BASE,
      propertyType: 'Condo',
    })
    const draft = mockDemoAiDraft('intakeFollowups', payload)
    expect(intakeFollowupsDraftSchema.safeParse(draft).success).toBe(true)
    if (!('followups' in draft)) return
    expect(draft.followups.map((item) => item.question)).toContain('What is the condominium unit number?')
    expect(draft.followups.map((item) => item.question)).toContain('Who is your lender, if you already have one?')
  })
})
