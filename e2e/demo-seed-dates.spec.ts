import { expect, test } from '@playwright/test'

test.describe('Demo seed dates', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      try {
        for (const key of Object.keys(localStorage).filter((x) => x.startsWith('lawintake-demo-'))) {
          localStorage.removeItem(key)
        }
        for (const key of Object.keys(sessionStorage).filter((x) => x.startsWith('lawintake-demo-'))) {
          sessionStorage.removeItem(key)
        }
      } catch {
        /* ignore */
      }
    })
  })

  test('dashboard counts closings in the next 7 days', async ({ page }) => {
    await page.goto('/demo')
    const stat = page.getByTestId('demo-closings-next-7')
    await expect(stat).toBeVisible()
    const value = Number((await stat.locator('div').nth(1).innerText()).trim())
    expect(value).toBeGreaterThan(0)
  })

  test('matters list does not render Invalid Date for a blank closing date', async ({ page }) => {
    await page.goto('/demo/matters')
    await page.getByTestId('demo-matters-search').fill('FL-2026-009')
    const row = page.getByTestId('demo-matters-row-FL-2026-009')
    await expect(row).toBeVisible()
    await expect(row).not.toContainText('Invalid Date')
    await expect(row).toContainText('—')
  })
})
