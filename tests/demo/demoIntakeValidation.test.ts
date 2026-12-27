import { describe, expect, it } from 'vitest'
import { demoSeedData, DEMO_SEED_INTAKE_TOKENS } from '@/lib/demo/demoData'
import {
  demoClientIntakeIsValid,
  validateDemoClientIntake,
} from '@/lib/demo/demoIntakeValidation'

const complete = {
  clientName: 'Noah Carter',
  clientEmail: 'noah.carter+new@example.com',
  clientPhone: '(321) 555-0199',
  propertyAddress: '7 Pine Road, Orlando, FL 32801',
  transactionRole: 'buyer' as const,
  buyerType: 'individual' as const,
}

describe('demo client intake validation', () => {
  it('requires name, email, phone, and property address', () => {
    const errors = validateDemoClientIntake({
      ...complete,
      clientName: '  ',
      clientEmail: '',
      clientPhone: '',
      propertyAddress: ' ',
    })
    expect(errors.clientName).toBe('Enter your name.')
    expect(errors.clientEmail).toBe('Enter your email address.')
    expect(errors.clientPhone).toBe('Enter your phone number.')
    expect(errors.propertyAddress).toBe('Enter the property address.')
    expect(demoClientIntakeIsValid({ ...complete, clientName: '' })).toBe(false)
  })

  it('rejects an invalid email and a short phone number', () => {
    expect(validateDemoClientIntake({ ...complete, clientEmail: 'noah.carter' }).clientEmail).toBe(
      'Enter a valid email address.',
    )
    expect(validateDemoClientIntake({ ...complete, clientPhone: '555-0199' }).clientPhone).toBe(
      'Enter a phone number with at least 10 digits.',
    )
  })

  it('requires buyer type for buyer-side intakes', () => {
    const errors = validateDemoClientIntake({ ...complete, buyerType: undefined })
    expect(errors.buyerType).toMatch(/buyer type/i)
  })

  it('does not require buyer type for a seller-only intake', () => {
    expect(
      demoClientIntakeIsValid({
        ...complete,
        transactionRole: 'seller',
        buyerType: undefined,
      }),
    ).toBe(true)
  })

  it('requires a description when the role is Other', () => {
    expect(
      validateDemoClientIntake({
        ...complete,
        transactionRole: 'other',
        transactionRoleOther: '  ',
        buyerType: undefined,
      }).transactionRoleOther,
    ).toBe('Describe your role.')
    expect(
      demoClientIntakeIsValid({
        ...complete,
        transactionRole: 'other',
        transactionRoleOther: 'estate executor',
        buyerType: undefined,
      }),
    ).toBe(true)
  })

  it('uses staff wording when validating a new intake link', () => {
    const errors = validateDemoClientIntake(
      { ...complete, clientName: '', clientEmail: 'bad', clientPhone: '12', propertyAddress: '' },
      { audience: 'staff' },
    )
    expect(errors.clientName).toBe('Enter the client name.')
    expect(errors.clientEmail).toBe('Enter a valid client email address.')
    expect(errors.clientPhone).toBe('Enter a client phone number with at least 10 digits.')
    expect(errors.propertyAddress).toBe('Enter the property address.')
  })

  it('accepts a complete buyer intake', () => {
    expect(validateDemoClientIntake(complete)).toEqual({})
    expect(demoClientIntakeIsValid(complete)).toBe(true)
  })

  it('accepts the seeded property-tax intake snapshots once buyer type is present', () => {
    const pending = demoSeedData.intakeLeads.filter((lead) => lead.status === 'pending_client')
    expect(pending.length).toBeGreaterThan(0)
    for (const lead of pending) {
      const snapshot = {
        ...lead.intake,
        buyerType: lead.intake.buyerType ?? 'individual',
      }
      expect(validateDemoClientIntake(snapshot)).toEqual({})
    }
    const seedPending = pending.find((lead) => lead.token === DEMO_SEED_INTAKE_TOKENS.pendingClient)
    expect(seedPending?.intake.clientName).toBeTruthy()
    expect(seedPending?.intake.propertyAddress).toBeTruthy()
  })
})
