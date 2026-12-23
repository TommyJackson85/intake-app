import { expect, test } from '@playwright/test'

async function clearDemoStorage(page: import('@playwright/test').Page) {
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
}

test.describe('Demo stale persistence copy', () => {
  test.beforeEach(async ({ page }) => {
    await clearDemoStorage(page)
  })

  test('clients, intakes, and archive pages describe localStorage and Reset', async ({ page }) => {
    await page.goto('/demo/clients')
    const clientsCopy = page.getByTestId('demo-clients-persistence-copy')
    await expect(clientsCopy).toContainText('localStorage')
    await expect(clientsCopy).toContainText('Reset demo data')
    await expect(page.getByText(/session-only/i)).toHaveCount(0)

    await page.goto('/demo/intakes')
    const intakesCopy = page.getByTestId('demo-intakes-persistence-copy')
    await expect(intakesCopy).toContainText('localStorage')
    await expect(intakesCopy).toContainText('Reset demo data')
    await expect(page.getByText(/browser session/i)).toHaveCount(0)

    await page.goto('/demo/archive/clients')
    const archiveClientsCopy = page.getByTestId('demo-archive-clients-persistence-copy')
    await expect(archiveClientsCopy).toContainText('localStorage')
    await expect(archiveClientsCopy).toContainText('Reset demo data')
    await expect(page.getByText(/session-only/i)).toHaveCount(0)

    await page.goto('/demo/archive/matters')
    const archiveMattersCopy = page.getByTestId('demo-archive-matters-persistence-copy')
    await expect(archiveMattersCopy).toContainText('localStorage')
    await expect(archiveMattersCopy).toContainText('Reset demo data')
    await expect(page.getByText(/session-only/i)).toHaveCount(0)
  })

  test('archived clients stay archived after refresh', async ({ page }) => {
    page.on('dialog', (dialog) => dialog.accept())
    await page.goto('/demo/clients')
    const row = page.locator('#client-row-client-001, tr').filter({ hasText: 'Noah Carter' }).first()
    await expect(row).toBeVisible()
    await row.getByRole('button', { name: 'Archive' }).click()
    await expect(page.getByText('Noah Carter')).toHaveCount(0)
    await expect.poll(async () => {
      return page.evaluate(() => localStorage.getItem('lawintake-demo-clients-v1') ?? '')
    }).toContain('deletedAt')

    await page.reload()
    await expect(page.getByRole('heading', { name: 'Clients', exact: true })).toBeVisible()
    await expect(page.locator('table').getByText('Noah Carter')).toHaveCount(0)
    await page.goto('/demo/archive/clients')
    await expect(page.getByText('Noah Carter')).toBeVisible()
  })
})
