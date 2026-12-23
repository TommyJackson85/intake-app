import { describe, expect, it } from 'vitest'
import { demoSeedData } from '@/lib/demo/demoData'
import { portalWireFraudWarningText } from '@/lib/demo/portalWireFraudWarning'

describe('portal wire-fraud warning', () => {
  it('tells the client to call the firm phone already on file', () => {
    const text = portalWireFraudWarningText(demoSeedData.demoFirm.phone)
    expect(text).toContain(demoSeedData.demoFirm.phone)
    expect(text).toContain('Do not use a phone number from an email')
    expect(text).toContain('Wire instructions sent by email can be fake')
    expect(text).not.toMatch(/ssn|itin|tax id/i)
  })

  it('does not invent a phone number when the firm phone is blank', () => {
    const text = portalWireFraudWarningText('  ')
    expect(text).toContain('a phone number you already know')
    expect(text).not.toContain('555-')
  })
})
