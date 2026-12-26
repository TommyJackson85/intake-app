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

test.describe('Demo dashboard and clients polish', () => {
  test.beforeEach(async ({ page }) => {
    await clearDemoStorage(page)
  })

  test('dashboard hides the system contract map by default', async ({ page }) => {
    await page.goto('/demo')
    await expect(page.getByRole('heading', { name: 'System Contract Map' })).toHaveCount(0)
    await expect(page.getByLabel('System contract map (demo reference only)')).toHaveCount(0)
  })

  test('clients page has no KYC column and Add Client creates a persisted client', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/demo/clients')
    await expect(page.getByRole('heading', { name: 'Clients', exact: true })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'KYC Status' })).toHaveCount(0)

    await page.getByTestId('demo-add-client-button').click()
    const dialog = page.getByTestId('demo-add-client-dialog')
    await expect(dialog).toBeVisible()

    await dialog.getByRole('button', { name: 'Save client' }).click()
    await expect(dialog.getByText('Enter the client name.')).toBeVisible()
    await expect(dialog.getByText('Enter an email address.')).toBeVisible()
    await expect(dialog.getByText('Enter a phone number.')).toBeVisible()

    await page.locator('#demo-add-client-name').fill('Avery Chen')
    await page.locator('#demo-add-client-email').fill('avery.chen+demo@example.com')
    await page.locator('#demo-add-client-phone').fill('(305) 555-0199')
    await dialog.getByRole('button', { name: 'Save client' }).click()

    await expect(dialog).toHaveCount(0)
    await expect(page.getByTestId('demo-add-client-success')).toContainText('Avery Chen')
    await expect(page.getByRole('cell', { name: 'Avery Chen' })).toBeVisible()

    await expect.poll(async () => {
      return page.evaluate(() => localStorage.getItem('lawintake-demo-clients-v1') ?? '')
    }).toContain('avery.chen+demo@example.com')

    await page.reload()
    await expect(page.getByRole('cell', { name: 'Avery Chen' })).toBeVisible()
  })
})
