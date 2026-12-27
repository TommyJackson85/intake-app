import { expect, test } from '@playwright/test'

test.describe('Public marketing and legal pages', () => {
  test('landing insights and sample workspace links open the static pages', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Insights', exact: true }).first().click()
    await expect(page).toHaveURL(/\/insights\/$/)
    await expect(page.getByRole('heading', { name: 'Practical insights for real-estate transaction teams' })).toBeVisible()

    await page.getByRole('link', { name: /Read Why Email-Based Client Intake Causes Avoidable Transaction Delays/i }).click()
    await expect(page).toHaveURL(/\/insights\/why-email-client-intake-causes-transaction-delays\/$/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Why Email-Based Client Intake')

    await page.goto('/')
    const popupPromise = page.waitForEvent('popup')
    await page.getByRole('link', { name: 'View sample data' }).click()
    const sample = await popupPromise
    await expect(sample).toHaveURL(/\/product\/sample-workspace\/$/)
    await expect(sample.getByRole('heading', { level: 1 })).toContainText('Make the next action')
    await sample.close()
  })

  test('terms and portal agreement show a fixed last-updated date', async ({ page }) => {
    await page.goto('/terms')
    await expect(page.getByRole('heading', { name: 'Terms of Use' })).toBeVisible()
    await expect(page.getByText('Last updated: February 16, 2026')).toBeVisible()

    await page.goto('/portal-agreement')
    await expect(page.getByRole('heading', { name: 'Client Portal Agreement' })).toBeVisible()
    await expect(page.getByText('Last updated: February 16, 2026')).toBeVisible()
    await page.getByRole('paragraph').filter({ hasText: 'Your data is handled in line' }).getByRole('link', { name: 'Privacy Policy' }).click()
    await expect(page.getByRole('heading', { name: 'Privacy Policy' })).toBeVisible()
  })
})
