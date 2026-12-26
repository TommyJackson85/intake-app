import { expect, test } from '@playwright/test'

test.describe('Demo FinCEN firm toggle and status date', () => {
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

  test('staff can edit the status date and turn the firm workflow off', async ({ page }) => {
    await page.goto('/demo')
    const settings = page.getByTestId('demo-fincen-firm-settings')
    await expect(settings).toContainText('FinCEN workflow:')
    await expect(settings).toContainText('On')
    await expect(settings).toContainText('not currently required to file Real Estate Reports')
    await expect(page.getByTestId('demo-fincen-status-date')).toHaveValue('2026-03-19')

    await page.getByTestId('demo-fincen-status-date').fill('2026-12-23')
    await expect
      .poll(async () =>
        page.evaluate(() => localStorage.getItem('lawintake-demo-fincen-firm-settings-v1') ?? ''),
      )
      .toContain('2026-12-23')

    await page.goto('/demo/matters?matter=FL-2026-002')
    const dialog = page.getByTestId('demo-matter-detail-dialog')
    await expect(dialog).toBeVisible({ timeout: 20_000 })
    await expect(dialog.getByRole('button', { name: 'FinCEN / AML' })).toBeVisible()
    await dialog.getByRole('button', { name: 'FinCEN / AML' }).click()
    await expect(page.locator('#fincen-regulatory-note')).toContainText('Firm FinCEN status date: 2026-12-23')
    await expect(page.locator('#fincen-regulatory-note')).toContainText('not currently required to file Real Estate Reports')

    await page.goto('/demo')
    await page.getByTestId('demo-fincen-workflow-toggle').click()
    await expect(page.getByTestId('demo-fincen-firm-settings')).toContainText('Off')

    await page.reload()
    await expect(page.getByTestId('demo-fincen-firm-settings')).toContainText('Off')
    await expect(page.getByTestId('demo-fincen-status-date')).toHaveValue('2026-12-23')

    await page.goto('/demo/matters?matter=FL-2026-002')
    await expect(page.getByTestId('demo-matter-detail-dialog')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByTestId('demo-matter-detail-dialog').getByRole('button', { name: 'FinCEN / AML' })).toHaveCount(0)

    await page.goto('/demo/portal/demo-portal-matter-002')
    await expect(page.getByTestId('demo-portal-status-message')).toBeVisible()
    await expect(page.getByTestId('demo-fincen-firm-settings')).toHaveCount(0)
    await expect(page.getByTestId('demo-staff-shell')).toHaveCount(0)
  })
})
