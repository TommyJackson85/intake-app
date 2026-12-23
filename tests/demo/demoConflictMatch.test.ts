import { describe, expect, it } from 'vitest'
import {
  emailMatch,
  personNameMatch,
  personNameMatchKind,
  phoneMatch,
  propertyMatch,
} from '@/lib/demo/conflictMatch'
import { runConflictCheckScreening } from '@/lib/demo/conflictCheckReview'
import type { DemoClient, DemoIntakeLead } from '@/lib/demo/types'

describe('deterministic conflict matching', () => {
  it('matches close name variants and ignores a shared last name alone', () => {
    expect(personNameMatchKind('Noah Carter', 'N. Carter')).toBe('close')
    expect(personNameMatchKind('Noah Carter', 'Carter, Noah')).toBe('exact')
    expect(personNameMatch("Sarah O'Brien", 'Sarah OBrien')).toBe(true)
    expect(personNameMatch('Palm Harbor Ventures LLC', 'Palm Harbor Ventures, L.L.C.')).toBe(true)
    expect(personNameMatch('Mia Delgado', 'Mia Delgato')).toBe(true)
    expect(personNameMatch('Noah Carter', 'Avery Carter')).toBe(false)
    expect(personNameMatch('Noah Carter', 'Carter')).toBe(false)
  })

  it('matches street-suffix and unit variants without matching a different house number', () => {
    expect(propertyMatch('7 Pine Road, Orlando, FL 32801', '7 Pine Rd, Orlando, FL 32801')).toBe(true)
    expect(propertyMatch('1427 Orange Blossom Drive, Winter Garden, FL 34787', '1427 Orange Blossom Dr')).toBe(true)
    expect(propertyMatch('22 Maple Ave, Winter Park, FL 32789', '122 Maple Ave, Winter Park, FL 32789')).toBe(false)
  })

  it('matches email plus-tags and phone punctuation', () => {
    expect(emailMatch('noah.carter+new@example.com', 'noah.carter+demo@example.com')).toBe(true)
    expect(emailMatch('noah.carter@example.com', 'mia.delgado@example.com')).toBe(false)
    expect(phoneMatch('(321) 555-0144', '3215550144')).toBe(true)
    expect(phoneMatch('(321) 555-0144', '(321) 555-0199')).toBe(false)
  })

  it('flags a close client name during screening', () => {
    const lead = {
      id: 'lead-close',
      intake: {
        clientName: 'N. Carter',
        clientEmail: 'unique@example.com',
        clientPhone: '(407) 555-0101',
        propertyAddress: '9 Unique Street, Orlando, FL 32801',
      },
    } as DemoIntakeLead
    const client = {
      id: 'client-001',
      full_name: 'Noah Carter',
      email: 'noah.carter+demo@example.com',
      phone: '(321) 555-0144',
      deletedAt: null,
    } as DemoClient
    const result = runConflictCheckScreening({
      lead,
      matters: [],
      clients: [client],
      intakeLeads: [],
    })
    expect(result.status).toBe('flagged')
    expect(result.hits[0]?.detail).toMatch(/close match/)
  })
})
