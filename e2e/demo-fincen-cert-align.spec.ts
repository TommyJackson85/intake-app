import { expect, test } from '@playwright/test'

const TOKEN = 'fincen-cert-align-token'

test.describe('Demo FinCEN cert alignment', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((token) => {
      const flag = 'lawintake-demo-fincen-cert-align-cleared'
      try {
        if (!sessionStorage.getItem(flag)) {
          for (const key of Object.keys(localStorage).filter((x) => x.startsWith('lawintake-demo-'))) {
            localStorage.removeItem(key)
          }
          sessionStorage.setItem(flag, '1')
        }
        const request = {
          id: 'fincen-cert-req-align',
          token,
          matterId: 'matter-002',
          createdAt: '2026-12-23T10:00:00.000Z',
          recipientName: 'Marcus Delgado',
          recipientEmail: 'marcus@example.com',
          certUrl: `/demo/fincen-cert/${token}`,
          status: 'pending',
          submittedAt: null,
          submittedOwners: null,
        }
        const existing = localStorage.getItem('lawintake-demo-fincen-cert-requests-v1')
        if (!existing) {
          localStorage.setItem(
            'lawintake-demo-fincen-cert-requests-v1',
            JSON.stringify({ v: 1, data: [request] }),
          )
        }
      } catch {
        /* ignore */
      }
    }, TOKEN)
  })

  test('cert page matches the vacatur banner and rejects a full SSN', async ({ page }) => {
    await page.goto(`/demo/fincen-cert/${TOKEN}`)
    await expect(page.getByRole('heading', { name: 'Certify beneficial ownership' })).toBeVisible()
    await expect(page.getByText('without legal effect during the March 2026 vacatur period').first()).toBeVisible()
    await expect(page.getByText('not currently required to file Real Estate Reports')).toBeVisible()
    await expect(page.getByText('not a FinCEN filing')).toBeVisible()
    await expect(page.getByText('legal obligation')).toHaveCount(0)
    await expect(page.getByText('will be filed with')).toHaveCount(0)
    await expect(page.getByLabel('TIN last four digits')).toBeVisible()
    await expect(page.getByText('Enter your full SSN/ITIN')).toHaveCount(0)
    await expect(page.getByText('Do not enter a full SSN or ITIN in this sandbox.')).toBeVisible()

    await page.getByLabel('Full legal name').fill('Marcus Delgado')
    await page.getByLabel('Date of birth').fill('1984-06-12')
    await page.getByLabel('Complete residential street address').fill('88 Harbor Ave, Tampa, FL 33602')
    await page.getByLabel('TIN last four digits').fill('123-45-6789')
    await page.getByLabel('Document type').selectOption('Passport')
    await page.getByLabel('Document number').fill('P1234567')
    await page.getByLabel('Issuing country').fill('United States')
    await page.getByRole('button', { name: 'Submit certification' }).click()

    await expect(page.getByText('Enter the last four digits only')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Thank you — your certification has been received.' })).toHaveCount(0)

    await page.getByLabel('TIN last four digits').fill('4421')
    await page.getByRole('button', { name: 'Submit certification' }).click()
    await expect(page.getByRole('heading', { name: 'Thank you — your certification has been received.' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Open matter (Matters list)' })).toHaveCount(0)

    const storedTin = await page.evaluate(() => {
      const raw = localStorage.getItem('lawintake-demo-fincen-cert-requests-v1')
      if (!raw) return null
      const parsed = JSON.parse(raw) as {
        data?: Array<{ token?: string; submittedOwners?: Array<{ tin?: string }> }>
      }
      return parsed.data?.find((request) => request.token === 'fincen-cert-align-token')?.submittedOwners?.[0]?.tin ?? null
    })
    expect(storedTin).toBe('4421')
  })
})
