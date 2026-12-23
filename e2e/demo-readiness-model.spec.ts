import { expect, test } from '@playwright/test'

test.describe('Demo single readiness model', () => {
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

  test('FL-2026-001 uses the same readiness status on the label and Overview', async ({ page }) => {
    await page.goto('/demo/matters?matter=FL-2026-001')
    const dialog = page.getByTestId('demo-matter-detail-dialog')
    await expect(dialog).toBeVisible()
    await expect(page.getByTestId('matter-detail-status')).toHaveText('Title Search')

    const overviewStatus = page.getByTestId('matter-readiness-status')
    await expect(overviewStatus).toHaveText('Title Search')
    await expect(page.getByTestId('matter-detail-status')).toHaveText(await overviewStatus.innerText())
    await expect(page.getByTestId('matter-readiness-message')).toContainText('not cleared to close')
    await expect(page.getByTestId('matter-readiness-items')).toContainText('Request payoff from seller lender is in progress')
    await expect(page.getByTestId('matter-readiness-items')).toContainText('Prepare Closing Disclosure/ALTA is in progress')
    await expect(page.getByTestId('matter-readiness-items')).toContainText('1 client document request still open')
    await expect(page.getByTestId('matter-readiness-status')).not.toHaveText('Information incomplete')
  })

  test('matters list label matches the Overview readiness status', async ({ page }) => {
    await page.goto('/demo/matters')
    await page.getByTestId('demo-matters-search').fill('FL-2026-001')
    const row = page.getByTestId('demo-matters-row-FL-2026-001')
    await expect(row).toBeVisible()
    await expect(row).toContainText('Title Search')
    await expect(row).not.toContainText('Cleared to Close')
  })
})
