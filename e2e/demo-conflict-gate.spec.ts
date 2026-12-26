import { expect, test } from '@playwright/test'
import { DEMO_SEED_INTAKE_TOKENS } from '../lib/demo/demoData'

test.describe('Demo create client conflict gate', () => {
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

  test('Create client record stays blocked until the conflict check is clear', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/demo/intakes')

    const row = page.getByTestId(`demo-intake-row-${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    await expect(row).toBeVisible()
    const createClient = row.getByRole('button', { name: 'Create client record' })
    const openMatter = row.getByRole('button', { name: 'Open as matter' })
    await expect(createClient).toBeDisabled()
    await expect(openMatter).toBeDisabled()
    await expect(row.getByText('Complete conflict check first')).toHaveCount(2)

    await row.getByRole('button', { name: 'Run Conflict Check' }).click()
    const dialog = page.getByTestId('demo-conflict-check-dialog')
    await expect(dialog).toBeVisible()
    if (await dialog.getByRole('button', { name: 'Mark as Clear' }).count()) {
      await dialog.getByRole('button', { name: 'Mark as Clear' }).click()
    } else {
      await dialog.getByRole('button', { name: 'Confirm No Conflict' }).click()
    }

    await expect(dialog).toHaveCount(0)
    await expect(createClient).toBeEnabled()
    await expect(openMatter).toBeEnabled()
    await createClient.click()
    await expect(page.getByText('Client record created')).toBeVisible()
    await expect(row.getByRole('link', { name: 'View record' })).toBeVisible()
  })
})
