import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { demoAddClientIsValid, validateDemoAddClient } from '@/lib/demo/demoAddClient'

function read(path: string): string {
  return readFileSync(path, 'utf8')
}

describe('demo add client', () => {
  it('requires name, email, and a 10-digit phone', () => {
    expect(validateDemoAddClient({ fullName: '', email: '', phone: '' })).toEqual({
      fullName: 'Enter the client name.',
      email: 'Enter an email address.',
      phone: 'Enter a phone number.',
    })
    expect(
      validateDemoAddClient({
        fullName: 'Avery Chen',
        email: 'not-an-email',
        phone: '555',
      }),
    ).toEqual({
      email: 'Enter a valid email address.',
      phone: 'Enter a phone number with at least 10 digits.',
    })
    expect(
      demoAddClientIsValid({
        fullName: 'Avery Chen',
        email: 'avery.chen+demo@example.com',
        phone: '(305) 555-0199',
      }),
    ).toBe(true)
  })

  it('removes the demo KYC column and opens Add Client in a modal', () => {
    const clientsPage = read('app/demo/(staff)/clients/page.tsx')
    expect(clientsPage).not.toContain('KYC Status')
    expect(clientsPage).not.toContain('kyc_status')
    expect(clientsPage).toContain('AddClientDemoModal')
    expect(clientsPage).toContain('demo-add-client-button')
    expect(clientsPage).not.toMatch(/href="\/demo"/)

    const dashboard = read('app/demo/(staff)/page.tsx')
    expect(dashboard).toContain('shouldShowDemoContractMap')
    expect(dashboard.match(/<SystemContractMapCard \/>/g)?.length).toBe(2)
  })
})
