import { expect, test } from '@playwright/test'
import { DEMO_SEED_INTAKE_TOKENS } from '../lib/demo/demoData'

test.describe('Demo AI-use and recording consent notice', () => {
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

  test('keeps the optional notice off until staff turn the demo flag on', async ({ page }) => {
    await page.goto(`/demo/intake/${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    await expect(page.getByTestId('demo-intake-form')).toBeVisible()
    await expect(page.getByTestId('demo-ai-consent-notice')).toHaveCount(0)
    await expect(page.getByTestId('demo-intake-ai-notice')).toBeVisible()

    await page.goto('/demo/portal/demo-portal-matter-001')
    await expect(page.getByTestId('demo-portal-status-message')).toBeVisible()
    await expect(page.getByTestId('demo-ai-consent-notice')).toHaveCount(0)

    await page.goto('/demo')
    const flag = page.getByTestId('demo-ai-consent-flag')
    await expect(flag).toContainText('Off')
    await expect(flag).toContainText('not adopted')
    await flag.getByTestId('demo-ai-consent-flag-toggle').click()
    await expect(flag).toContainText('On')

    await page.goto(`/demo/intake/${DEMO_SEED_INTAKE_TOKENS.pendingClient}`)
    const intakeNotice = page.getByTestId('demo-ai-consent-notice')
    await expect(intakeNotice).toBeVisible()
    await expect(intakeNotice).toContainText('AI tools')
    await expect(intakeNotice).toContainText('consent before it is recorded')
    await expect(intakeNotice).toContainText('This demo does not record calls')
    await expect(page.getByTestId('demo-ai-consent-flag')).toHaveCount(0)
    await expect(page.getByText('AI draft - staff to review')).toHaveCount(0)

    await page.goto('/demo/portal/demo-portal-matter-001')
    const portalNotice = page.getByTestId('demo-ai-consent-notice')
    await expect(portalNotice).toBeVisible()
    await expect(portalNotice).toContainText('not a lawyer')
    await expect(page.getByTestId('demo-ai-consent-flag')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Reset demo data' })).toHaveCount(0)

    await page.goto('/demo/fincen-cert/does-not-exist')
    await expect(page.getByTestId('demo-ai-consent-notice')).toBeVisible()
    await expect(page.getByTestId('demo-ai-consent-flag')).toHaveCount(0)

    await page.goto('/demo')
    page.once('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: 'Reset demo data' }).first().click()
    await expect(page.getByTestId('demo-ai-consent-flag')).toContainText('Off')

    await page.goto('/demo/portal/demo-portal-matter-001')
    await expect(page.getByTestId('demo-portal-status-message')).toBeVisible()
    await expect(page.getByTestId('demo-ai-consent-notice')).toHaveCount(0)
  })
})
