import { expect, test } from '@playwright/test'

test.describe('Demo portal status message', () => {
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

  test('matter-001 portal shows a client-safe readiness status line', async ({ page }) => {
    await page.goto('/demo/portal/demo-portal-matter-001')
    const message = page.getByTestId('demo-portal-status-message')
    await expect(message).toBeVisible()
    await expect(message).toContainText('Your closing date is confirmed.')
    await expect(message).toContainText('Closing documents are still being prepared.')
    await expect(message).not.toContainText('requested document')
    await expect(page.getByTestId('demo-portal-waiting-documents')).toContainText('1 requested document')
    await expect(message).not.toContainText('AML')
    await expect(message).not.toContainText('ALTA')
    await expect(message).not.toContainText('payoff')
    await expect(message).not.toContainText('Cleared to Close')
    await expect(page.getByText('AI draft - staff to review')).toHaveCount(0)
  })

  test('closed and intake portals show plain-language status lines', async ({ page }) => {
    await page.goto('/demo/portal/demo-portal-matter-004')
    await expect(page.getByTestId('demo-portal-status-message')).toContainText('This transaction is closed.')

    await page.goto('/demo/portal/demo-portal-matter-007')
    await expect(page.getByTestId('demo-portal-status-message')).toContainText('Your file is open.')
    await expect(page.getByTestId('demo-portal-status-message')).not.toContainText('lender figure')
    await expect(page.getByTestId('demo-portal-status-message')).not.toContainText('AML')
  })
})
