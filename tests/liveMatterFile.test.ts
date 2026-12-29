import { describe, expect, it } from 'vitest'
import {
  matterFileSeedFromIntake,
  noteBodyError,
  parseMatterFilePatch,
  taskTitleError,
  transactionTypeFromMatterType,
} from '@/lib/liveMatterFile'

describe('live matter file', () => {
  it('accepts working-file fields and rejects a bad closing date', () => {
    const ok = parseMatterFilePatch({
      property_county: ' Miami-Dade ',
      purchase_price: '450000',
      expected_closing_date: '2026-04-15',
      hoa_flag: true,
      status: 'open',
    })
    expect(ok.error).toBeNull()
    expect(ok.patch.property_county).toBe('Miami-Dade')
    expect(ok.patch.purchase_price).toBe(450000)

    const bad = parseMatterFilePatch({ expected_closing_date: 'April 15' })
    expect(bad.error).toMatch(/date/)
  })

  it('seeds buyer or seller parties from the intake', () => {
    expect(transactionTypeFromMatterType('real_estate_purchase')).toBe('Purchase')
    expect(
      matterFileSeedFromIntake({
        matterType: 'real_estate_purchase',
        clientName: 'Buyer Slice',
        clientEmail: 'buyer@example.com',
        clientPhone: '3055550100',
        intakeData: { matterDescription: 'Condo purchase' },
      })
    ).toMatchObject({
      transaction_type: 'Purchase',
      buyer_name: 'Buyer Slice',
      special_notes: 'Condo purchase',
    })
  })

  it('requires note and task text', () => {
    expect(noteBodyError('')).toMatch(/note/)
    expect(noteBodyError('Called the lender')).toBeNull()
    expect(taskTitleError('')).toMatch(/task/)
    expect(taskTitleError('Order title search')).toBeNull()
  })
})
