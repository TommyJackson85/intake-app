import { expect, test } from '@playwright/test'
import { DEMO_SEED_INTAKE_TOKENS } from '../lib/demo/demoData'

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

test.describe('Demo Give feedback entry', () => {
  test.beforeEach(async ({ page }) => {
    await clearDemoStorage(page)
  })

  test('staff pages show one Give feedback entry and no research questionnaires', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })

    for (const path of ['/demo', '/demo/matters', '/demo/intakes', '/demo/clients', '/demo/calendar']) {
      await page.goto(path)
      const entry = page.getByTestId('demo-give-feedback')
      await expect(entry).toHaveCount(1)
      await expect(entry.getByRole('heading', { name: 'Give feedback', exact: true })).toBeVisible()
      await expect(page.getByText('Research feedback')).toHaveCount(0)
      await expect(page.getByText('60-second questionnaire')).toHaveCount(0)
    }

    await page.goto('/demo')
    const entry = page.getByTestId('demo-give-feedback')
    await entry.getByRole('button', { name: 'Give feedback', exact: true }).click()
    await entry.getByLabel('Your feedback').fill('The dashboard worklist is clear.')
    await expect(entry.getByRole('button', { name: 'Copy feedback' })).toBeVisible()
  })

  test('client intake form has no questionnaire and no staff feedback entry', async ({ page }) => {
    await page.goto(`/demo/intake/${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    await expect(page.getByTestId('demo-intake-form')).toBeVisible()
    await expect(page.getByTestId('demo-give-feedback')).toHaveCount(0)
    await expect(page.getByText('Research feedback')).toHaveCount(0)
    await expect(page.getByText('60-second questionnaire')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Give feedback', exact: true })).toHaveCount(0)
  })
})
