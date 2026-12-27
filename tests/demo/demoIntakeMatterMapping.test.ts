import { describe, expect, it } from 'vitest'
import { mapIntakeLeadToNewMatterInitialValues, upsertIntakeLeadByToken } from '@/lib/demo/demoIntakeFlow'
import type { DemoIntakeLead } from '@/lib/demo/types'

function lead(role: DemoIntakeLead['intake']['transactionRole']): DemoIntakeLead {
  return {
    id: 'lead-1',
    token: 'token-1',
    createdAt: '2026-12-01T00:00:00.000Z',
    fileReference: 'FL-2026-010',
    emailRecipientName: 'Client',
    emailRecipientEmail: 'client@example.com',
    emailSubject: 'Intake',
    emailBody: 'Please complete',
    intakeUrl: '/demo/intake/token-1',
    demoDelivery: 'link_saved',
    status: 'submitted',
    clientSubmittedAt: '2026-12-02T00:00:00.000Z',
    intake: {
      clientName: 'Seller Map Client',
      clientEmail: 'seller.map@example.com',
      clientPhone: '3055554200',
      transactionRole: role,
      matterType: 'Financed Residential Purchase',
      propertyAddress: '18 Seller Map Ln, Miami, FL 33101',
      propertyType: 'Single-Family Home',
      county: 'Miami-Dade',
      targetClosingDate: '2027-05-01',
      notes: '',
    },
    submittedIntake: null,
  }
}

describe('intake lead to new matter mapping', () => {
  it('keeps buyer contact on buyer and both roles', () => {
    const buyer = mapIntakeLeadToNewMatterInitialValues(lead('buyer'))
    expect(buyer.buyerName).toBe('Seller Map Client')
    expect(buyer.buyerEmail).toBe('seller.map@example.com')
    expect(buyer.buyerPhone).toBe('3055554200')

    const both = mapIntakeLeadToNewMatterInitialValues(lead('both'))
    expect(both.buyerEmail).toBe('seller.map@example.com')
    expect(both.buyerPhone).toBe('3055554200')
  })

  it('updates an existing lead when the same intake token is saved again', () => {
    const first = lead('seller')
    const edited = { ...first, id: 'lead-2', intake: { ...first.intake, clientName: 'Edited Seller' } }
    const next = upsertIntakeLeadByToken([first], edited)
    expect(next).toHaveLength(1)
    expect(next[0].id).toBe('lead-1')
    expect(next[0].intake.clientName).toBe('Edited Seller')
  })

  it('does not copy seller or other contact onto the buyer', () => {
    const seller = mapIntakeLeadToNewMatterInitialValues(lead('seller'))
    expect(seller.sellerName).toBe('Seller Map Client')
    expect(seller.buyerName).toBe('')
    expect(seller.buyerEmail).toBe('')
    expect(seller.buyerPhone).toBe('')
    expect(seller.transactionType).toBe('Sale')

    const other = mapIntakeLeadToNewMatterInitialValues(lead('other'))
    expect(other.buyerEmail).toBe('')
    expect(other.buyerPhone).toBe('')
    expect(other.contactName).toBe('Seller Map Client')
  })
})
