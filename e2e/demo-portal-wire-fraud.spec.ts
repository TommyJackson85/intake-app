import { expect, test } from '@playwright/test'

test.describe('Demo portal wire-fraud warning', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      try {
        if (sessionStorage.getItem('lawintake-demo-e2e-ready') === '1') return
        for (const key of Object.keys(localStorage).filter((x) => x.startsWith('lawintake-demo-'))) {
          localStorage.removeItem(key)
        }
        for (const key of Object.keys(sessionStorage).filter((x) => x.startsWith('lawintake-demo-'))) {
          sessionStorage.removeItem(key)
        }
        sessionStorage.setItem('lawintake-demo-e2e-ready', '1')
      } catch {
        /* ignore */
      }
    })
  })

  test('portal shows the firm phone and tells the client not to trust an emailed number', async ({ page }) => {
    await page.goto('/demo/portal/demo-portal-matter-001')
    const warning = page.getByTestId('demo-portal-wire-fraud-warning')
    await expect(warning).toBeVisible()
    await expect(warning).toContainText('Wire-fraud warning')
    await expect(warning).toContainText('(407) 555-0112')
    await expect(warning).toContainText('Do not use a phone number from an email')
    await expect(page.getByTestId('demo-staff-shell')).toHaveCount(0)
    await expect(page.getByTestId('demo-wire-instruction-verification')).toHaveCount(0)
  })

  test('closed portal still shows the wire-fraud warning', async ({ page }) => {
    await page.goto('/demo/portal/demo-portal-matter-004')
    await expect(page.getByTestId('demo-portal-status-message')).toContainText('This transaction is closed.')
    await expect(page.getByTestId('demo-portal-wire-fraud-warning')).toContainText('(407) 555-0112')
  })
})
