import { describe, expect, it } from 'vitest'
import { demoNewMatterIsValid, validateDemoNewMatter } from '@/lib/demo/demoMatterValidation'

const complete = {
  propertyAddress: '1427 Orange Blossom Dr, Winter Garden, FL 34787',
  county: 'Orange',
  closingDate: '2027-01-15',
  buyerName: 'Noah Carter',
  sellerName: 'Avery Bennett',
  buyerEmail: 'noah.carter@example.com',
  buyerPhone: '(321) 555-0199',
  purchasePrice: 425000,
}

describe('demo create-matter validation', () => {
  it('requires address, county, closing date, and at least one party name', () => {
    const errors = validateDemoNewMatter({
      ...complete,
      propertyAddress: '  ',
      county: '',
      closingDate: '',
      buyerName: ' ',
      sellerName: '',
    })
    expect(errors.propertyAddress).toBe('Enter the property address.')
    expect(errors.county).toBe('Enter the county.')
    expect(errors.closingDate).toBe('Enter the closing date.')
    expect(errors.party).toBe('Enter a buyer name, a seller name, or the other contact name.')
    expect(demoNewMatterIsValid({ ...complete, buyerName: '', sellerName: '' })).toBe(false)
  })

  it('accepts a seller-only or other-contact matter', () => {
    expect(
      demoNewMatterIsValid({
        ...complete,
        buyerName: '',
        sellerName: 'Avery Bennett',
      }),
    ).toBe(true)
    expect(
      demoNewMatterIsValid({
        ...complete,
        buyerName: '',
        sellerName: '',
        transactionRole: 'other',
        titleName: 'Jordan Hale',
      }),
    ).toBe(true)
  })

  it('rejects an invalid optional email, a short phone, a negative price, and a bad date', () => {
    expect(validateDemoNewMatter({ ...complete, buyerEmail: 'not-an-email' }).buyerEmail).toBe(
      'Enter a valid buyer email address.',
    )
    expect(validateDemoNewMatter({ ...complete, buyerPhone: '123' }).buyerPhone).toBe(
      'Enter a buyer phone number with at least 10 digits.',
    )
    expect(validateDemoNewMatter({ ...complete, purchasePrice: -50 }).purchasePrice).toBe(
      'Enter a purchase price of 0 or more.',
    )
    expect(validateDemoNewMatter({ ...complete, closingDate: '2027-02-31' }).closingDate).toBe(
      'Enter a valid closing date.',
    )
    expect(demoNewMatterIsValid({ ...complete, buyerEmail: '', buyerPhone: '' })).toBe(true)
  })

  it('keeps refinance matter type and transaction type aligned', () => {
    expect(
      validateDemoNewMatter({
        ...complete,
        matterType: 'Refinance',
        transactionType: 'Purchase',
      }).transactionType,
    ).toBe('Refinance matters must use the Refinance transaction type.')
    expect(
      validateDemoNewMatter({
        ...complete,
        matterType: 'Financed Residential Purchase',
        transactionType: 'Refinance',
      }).transactionType,
    ).toBe('Refinance transaction type requires a Refinance matter type.')
    expect(
      demoNewMatterIsValid({
        ...complete,
        matterType: 'Refinance',
        transactionType: 'Refinance',
      }),
    ).toBe(true)
  })
})
