import { expect, test } from '@playwright/test'
import { DEMO_SEED_INTAKE_TOKENS } from '../lib/demo/demoData'

test.describe('Demo conflict matching and worklist next step', () => {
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

  test('dashboard worklist shows a suggested next step for each matter', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/demo')
    await expect(page.getByRole('heading', { name: 'Matter worklist' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Next step' })).toBeVisible()
    await expect(page.getByTestId('demo-worklist-next-action-FL-2026-001')).toHaveText(
      'Follow up on 1 open document request',
    )
    await expect(page.getByTestId('demo-matter-next-action')).toContainText('Follow up on 1 open document request')
  })

  test('conflict check lists the deterministic match details', async ({ page }) => {
    await page.goto('/demo/intakes')
    const row = page.getByTestId(`demo-intake-row-${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    await row.getByRole('button', { name: 'Run Conflict Check' }).click()
    const dialog = page.getByTestId('demo-conflict-check-dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('Possible Conflict Detected')).toBeVisible()
    await expect(page.getByTestId('demo-conflict-hit-details')).toContainText('Noah Carter')
  })
})
