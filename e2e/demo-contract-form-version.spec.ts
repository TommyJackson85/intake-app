import { expect, test } from '@playwright/test'
import { getDemoMatterById } from '../lib/demo/demoMatters'
import { contractFormVersionLabel } from '../lib/demo/contractFormVersion'

test.describe('Demo contract form version', () => {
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

  test('staff can record the contract form version and it survives reload', async ({ page }) => {
    const seeded = getDemoMatterById('FL-2026-001')
    await page.goto('/demo/matters/FL-2026-001')
    await expect(page.getByTestId('demo-matter-detail-dialog')).toBeVisible({ timeout: 20_000 })
    const card = page.getByTestId('demo-contract-form-version')
    await expect(card).toBeVisible()
    await expect(page.getByTestId('demo-contract-form-version-recorded')).toHaveText(
      contractFormVersionLabel(seeded?.contractFormVersion),
    )

    await page.getByTestId('demo-contract-form-version-select').selectOption('fr_bar_asis_8_rev_12_26')
    await expect(page.getByTestId('demo-contract-form-version-recorded')).toHaveText(
      'FloridaRealtors/FloridaBar-ASIS-8 Rev. 12/26',
    )
    await expect(page.getByTestId('demo-contract-form-version-note')).toContainText('Paragraph 3')

    await expect
      .poll(async () =>
        page.evaluate(() => {
          const raw = localStorage.getItem('lawintake-demo-matters-v1')
          if (!raw) return ''
          const parsed = JSON.parse(raw) as { data?: Array<{ id?: string; contractFormVersion?: string }> }
          return parsed.data?.find((matter) => matter.id === 'matter-001')?.contractFormVersion ?? ''
        }),
      )
      .toBe('fr_bar_asis_8_rev_12_26')

    await page.reload()
    await expect(page.getByTestId('demo-contract-form-version-select')).toHaveValue('fr_bar_asis_8_rev_12_26')
  })

  test('a new matter opens on the current form and the portal hides the staff card', async ({ page }) => {
    await page.goto('/demo/matters')
    await page.getByRole('button', { name: 'Create new matter' }).click()
    const dialog = page.getByTestId('demo-new-matter-dialog')
    await expect(dialog).toBeVisible()
    await dialog.locator('#new-matter-property-address').fill('100 Demo Create Ave, Orlando, FL 32801')
    await dialog.locator('#new-matter-county').fill('Orange')
    await dialog.locator('#new-matter-closing-date').fill('2027-03-15')
    await dialog.locator('#new-matter-buyer-name').fill('Demo Buyer')
    await dialog.locator('#new-matter-seller-name').fill('Demo Seller')
    await dialog.getByRole('button', { name: 'Create Matter (Demo)' }).click()
    await expect(dialog).toHaveCount(0)
    await expect
      .poll(async () => page.evaluate(() => localStorage.getItem('lawintake-demo-matters-v1') ?? ''))
      .toContain('FL-2026-010')

    await page.goto('/demo/matters/FL-2026-010')
    await expect(page.getByTestId('demo-matter-detail-dialog')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByTestId('demo-contract-form-version-select')).toHaveValue('fr_bar_8_rev_12_26')

    await page.goto('/demo/portal/demo-portal-matter-001')
    await expect(page.getByTestId('demo-portal-status-message')).toBeVisible()
    await expect(page.getByTestId('demo-contract-form-version')).toHaveCount(0)
    await expect(page.getByTestId('demo-staff-shell')).toHaveCount(0)
    await expect(page.getByTestId('demo-portal-status-message')).not.toContainText('FloridaBar')
  })
})
