import { expect, test } from '@playwright/test'

test.describe('Demo seller identity check', () => {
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

  test('staff can mark a non-owner-occupied seller and record the identity check', async ({ page }) => {
    await page.goto('/demo/matters/FL-2026-001')
    const dialog = page.getByTestId('demo-matter-detail-dialog')
    await expect(dialog).toBeVisible({ timeout: 20_000 })
    const card = page.getByTestId('demo-seller-identity-check')
    await expect(card).toBeVisible()
    await expect(page.getByTestId('demo-seller-identity-not-required')).toBeVisible()

    await page.getByTestId('demo-seller-occupancy').selectOption('non_owner_occupied')
    await expect(page.getByTestId('demo-seller-identity-reason')).toContainText('does not occupy')
    await expect(page.getByTestId('matter-readiness-items')).toContainText(
      'Seller identity has not been checked',
    )

    await page.getByTestId('demo-seller-identity-record').click()
    await expect(page.getByTestId('demo-seller-identity-checked')).toContainText('Katherine Ruiz, Esq.')
    await expect(page.getByTestId('matter-readiness-items')).not.toContainText(
      'Seller identity has not been checked',
    )

    await expect
      .poll(async () =>
        page.evaluate(() => {
          const raw = localStorage.getItem('lawintake-demo-matters-v1')
          if (!raw) return ''
          const parsed = JSON.parse(raw) as {
            data?: Array<{
              id: string
              sellerOccupancy?: string
              sellerIdentityCheckedByStaffId?: string
            }>
          }
          const row = parsed.data?.find((item) => item.id === 'matter-001')
          return `${row?.sellerOccupancy ?? ''}|${row?.sellerIdentityCheckedByStaffId ?? ''}`
        }),
      )
      .toBe('non_owner_occupied|staff-katherine-ruiz')

    await page.reload()
    await expect(page.getByTestId('demo-seller-occupancy')).toHaveValue('non_owner_occupied')
    await expect(page.getByTestId('demo-seller-identity-checked')).toContainText('Katherine Ruiz, Esq.')
  })

  test('a new Land matter requires the seller identity check', async ({ page }) => {
    await page.goto('/demo/matters')
    await page.getByRole('button', { name: 'Create new matter' }).click()
    const dialog = page.getByTestId('demo-new-matter-dialog')
    await expect(dialog).toBeVisible()
    await dialog.locator('label', { hasText: 'Property type' }).locator('xpath=following-sibling::select').selectOption('Land')
    await dialog.locator('#new-matter-property-address').fill('200 Vacant Land Rd, Ocala, FL 34470')
    await dialog.locator('#new-matter-county').fill('Marion')
    await dialog.locator('#new-matter-closing-date').fill('2027-04-20')
    await dialog.locator('#new-matter-buyer-name').fill('Land Buyer')
    await dialog.locator('#new-matter-seller-name').fill('Land Seller')
    await dialog.getByRole('button', { name: 'Create Matter (Demo)' }).click()
    await expect(dialog).toHaveCount(0)
    await expect
      .poll(async () => page.evaluate(() => localStorage.getItem('lawintake-demo-matters-v1') ?? ''))
      .toContain('FL-2026-010')
    await page.goto('/demo/matters/FL-2026-010')
    await expect(page.getByTestId('demo-matter-detail-dialog')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByTestId('demo-seller-identity-reason')).toContainText('vacant land')
    await expect(page.getByTestId('demo-seller-identity-record')).toBeVisible()
    await expect(page.getByTestId('matter-readiness-items')).toContainText(
      'Seller identity has not been checked',
    )
  })

  test('seeded non-owner-occupied file requires the check and the portal stays client-safe', async ({ page }) => {
    await page.goto('/demo/matters/FL-2026-003')
    await expect(page.getByTestId('demo-matter-detail-dialog')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByTestId('demo-seller-occupancy')).toHaveValue('non_owner_occupied')
    await expect(page.getByTestId('demo-seller-identity-record')).toBeVisible()
    await expect(page.getByTestId('matter-readiness-items')).toContainText(
      'Seller identity has not been checked',
    )

    await page.goto('/demo/portal/demo-portal-matter-003')
    await expect(page.getByTestId('demo-portal-status-message')).toBeVisible()
    await expect(page.getByTestId('demo-seller-identity-check')).toHaveCount(0)
    await expect(page.getByTestId('demo-staff-shell')).toHaveCount(0)
    await expect(page.getByTestId('demo-portal-status-message')).toContainText(
      "Your firm is still confirming the seller's identity.",
    )
    await expect(page.getByTestId('demo-portal-status-message')).not.toContainText(/ssn|itin|tax id/i)
  })
})
