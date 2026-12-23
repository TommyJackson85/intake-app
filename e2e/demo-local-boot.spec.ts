import { expect, test } from '@playwright/test'

test.describe('Demo local boot surfaces', () => {
  test('demo dashboard loads and the public metadata is not GDPR-compliant', async ({ page }) => {
    await page.goto('/demo')
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible()
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      'Client intake and matter workspace for Florida real estate lawyers.',
    )
    await expect(page.locator('meta[name="description"]')).not.toHaveAttribute('content', /GDPR-compliant/)
  })

  test('Sentry example routes stay unavailable by default', async ({ page, request }) => {
    const pageResponse = await page.goto('/sentry-example-page')
    expect(pageResponse?.status()).toBe(404)
    await expect(page.getByRole('heading', { name: 'sentry-example-page' })).toHaveCount(0)

    const apiResponse = await request.get('/api/sentry-example-api')
    expect(apiResponse.status()).toBe(404)
  })
})
