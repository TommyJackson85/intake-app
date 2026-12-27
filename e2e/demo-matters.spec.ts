import { expect, test, type Page } from '@playwright/test'

const KNOWN_FILE_ID = 'FL-2026-001'
const INVALID_FILE_ID = 'NOT-A-REAL-MATTER'

async function openMatters(page: Page) {
  await page.goto('/demo/matters')
  await expect(page.getByTestId('demo-matters-page')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Matters', exact: true })).toBeVisible()
}

test.describe('Demo matters journey', () => {
  test.beforeEach(async ({ page }) => {
    // Clear demo localStorage so list starts from seed fixtures.
    await page.addInitScript(() => {
      try {
        if (sessionStorage.getItem('lawintake-demo-e2e-ready') === '1') return
        const keys = Object.keys(localStorage).filter((k) => k.startsWith('lawintake-demo-'))
        for (const key of keys) localStorage.removeItem(key)
        const sessionKeys = Object.keys(sessionStorage).filter((k) => k.startsWith('lawintake-demo-'))
        for (const key of sessionKeys) sessionStorage.removeItem(key)
        sessionStorage.setItem('lawintake-demo-e2e-ready', '1')
      } catch {
        /* ignore */
      }
    })
  })

  test('loads the initial matters list', async ({ page }) => {
    await openMatters(page)
    await expect(page.getByTestId('demo-matters-table')).toBeVisible()
    await expect(page.getByTestId(`demo-matters-row-${KNOWN_FILE_ID}`)).toBeVisible()
    await expect(page.getByTestId('demo-matters-count')).toContainText('matter')
  })

  test('search finds a known matter and clear restores the list', async ({ page }) => {
    await openMatters(page)
    const search = page.getByTestId('demo-matters-search')
    await search.fill(KNOWN_FILE_ID)
    await expect(page.getByTestId(`demo-matters-row-${KNOWN_FILE_ID}`)).toBeVisible()
    await expect(page.getByTestId('demo-matters-count')).toContainText('1 matter')

    await search.fill('zzz-no-such-matter')
    await expect(page.getByText('No matters match your search or filters.')).toBeVisible()

    await page.getByTestId('demo-matters-clear-filters').click()
    await expect(page.getByTestId('demo-matters-table')).toBeVisible()
    await expect(page.getByTestId(`demo-matters-row-${KNOWN_FILE_ID}`)).toBeVisible()
  })

  test('applies and clears a status filter', async ({ page }) => {
    await openMatters(page)
    const status = page.getByTestId('demo-matters-status-filter')
    await status.selectOption({ label: 'Title Search' })
    await expect(page.getByTestId('demo-matters-count')).toContainText('matching filters')
    await expect(page.getByTestId('demo-matters-clear-filters')).toBeVisible()

    await page.getByTestId('demo-matters-clear-filters').click()
    await expect(page.getByTestId('demo-matters-clear-filters')).toHaveCount(0)
    await expect(page.getByTestId(`demo-matters-row-${KNOWN_FILE_ID}`)).toBeVisible()
  })

  test('opens a known matter detail from the list', async ({ page }) => {
    await openMatters(page)
    await page.getByTestId(`demo-matters-file-link-${KNOWN_FILE_ID}`).click()
    await expect(page.getByTestId('demo-matter-detail-dialog')).toBeVisible()
    await expect(page.getByTestId('demo-matter-detail-dialog')).toContainText(KNOWN_FILE_ID)
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('demo-matter-detail-dialog')).toHaveCount(0)
  })

  test('loads a known matter detail URL directly', async ({ page }) => {
    await page.goto(`/demo/matters/${KNOWN_FILE_ID}`)
    // Detail route redirects into the list deep-link + opens the modal.
    await expect(page).toHaveURL(new RegExp(`/demo/matters\\?matter=${KNOWN_FILE_ID}`))
    await expect(page.getByTestId('demo-matters-page')).toBeVisible()
    await expect(page.getByTestId('demo-matter-detail-dialog')).toBeVisible({ timeout: 20_000 })
  })

  test('loads an invalid matter detail URL with not-found recovery', async ({ page }) => {
    await page.goto(`/demo/matters/${INVALID_FILE_ID}`)
    await expect(page.getByTestId('demo-matters-not-found')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Matter not found' })).toBeVisible()
    await page.getByTestId('demo-matters-recovery-link').click()
    await expect(page).toHaveURL(/\/demo\/matters/)
    await expect(page.getByTestId('demo-matters-page')).toBeVisible()
  })

  test('blocks creating a matter until required fields and contact values are valid', async ({ page }) => {
    await page.goto('/demo/matters')
    await expect(page.getByTestId('demo-matters-page')).toBeVisible()
    await page.getByRole('button', { name: 'Create new matter' }).click()
    const dialog = page.getByTestId('demo-new-matter-dialog')
    await expect(dialog).toBeVisible()

    await dialog.getByRole('button', { name: 'Create Matter (Demo)' }).click()
    await expect(dialog).toBeVisible()
    await expect(page.getByTestId('demo-new-matter-error-propertyAddress')).toHaveText('Enter the property address.')
    await expect(page.getByTestId('demo-new-matter-error-county')).toHaveText('Enter the county.')
    await expect(page.getByTestId('demo-new-matter-error-closingDate')).toHaveText('Enter the closing date.')
    await expect(page.getByTestId('demo-new-matter-error-party')).toHaveText(
      'Enter a buyer name, a seller name, or the other contact name.',
    )

    await dialog.locator('#new-matter-property-address').fill('100 Demo Create Ave, Orlando, FL 32801')
    await dialog.locator('#new-matter-county').fill('Orange')
    await dialog.locator('#new-matter-closing-date').fill('2027-03-15')
    await dialog.locator('#new-matter-buyer-name').fill('Demo Buyer')
    await dialog.locator('#new-matter-seller-name').fill('Demo Seller')
    await dialog.locator('#new-matter-buyer-email').fill('not-an-email')
    await dialog.locator('#new-matter-buyer-phone').fill('123')
    await dialog.locator('#new-matter-purchase-price').fill('-50')
    await dialog.getByRole('button', { name: 'Create Matter (Demo)' }).click()
    await expect(dialog).toBeVisible()
    await expect(page.getByTestId('demo-new-matter-error-buyerEmail')).toHaveText('Enter a valid buyer email address.')
    await expect(page.getByTestId('demo-new-matter-error-buyerPhone')).toHaveText(
      'Enter a buyer phone number with at least 10 digits.',
    )
    await expect(page.getByTestId('demo-new-matter-error-purchasePrice')).toHaveText('Enter a purchase price of 0 or more.')

    await dialog.locator('#new-matter-buyer-email').fill('demo.buyer@example.com')
    await dialog.locator('#new-matter-buyer-phone').fill('4075550100')
    await dialog.locator('#new-matter-purchase-price').fill('350000')
    await dialog.getByRole('button', { name: 'Create Matter (Demo)' }).click()
    await expect(dialog).toHaveCount(0)
    await page.getByTestId('demo-matters-search').fill('FL-2026-010')
    await expect(page.getByTestId('demo-matters-row-FL-2026-010')).toBeVisible()
  })

  test('blocks a refinance matter saved with a purchase transaction type', async ({ page }) => {
    await page.goto('/demo/matters')
    await expect(page.getByTestId('demo-matters-page')).toBeVisible()
    await page.getByRole('button', { name: 'Create new matter' }).click()
    const dialog = page.getByTestId('demo-new-matter-dialog')
    await expect(dialog).toBeVisible()
    await dialog.locator('#new-matter-property-address').fill('500 Refinance Align Ave, Miami, FL 33101')
    await dialog.locator('#new-matter-county').fill('Miami-Dade')
    await dialog.locator('#new-matter-closing-date').fill('2027-03-15')
    await dialog.locator('#new-matter-buyer-name').fill('Refinance Buyer')
    await dialog.locator('#new-matter-seller-name').fill('Refinance Seller')
    await dialog.locator('label').filter({ hasText: /^Matter type$/ }).locator('xpath=following-sibling::select').selectOption('Refinance')
    await expect(dialog.locator('#new-matter-transaction-type')).toHaveValue('Refinance')
    await dialog.locator('#new-matter-transaction-type').selectOption('Purchase')
    await dialog.getByRole('button', { name: 'Create Matter (Demo)' }).click()
    await expect(dialog).toBeVisible()
    await expect(page.getByTestId('demo-new-matter-error-transactionType')).toHaveText(
      'Refinance matters must use the Refinance transaction type.',
    )
    await dialog.locator('#new-matter-transaction-type').selectOption('Refinance')
    await dialog.getByRole('button', { name: 'Create Matter (Demo)' }).click()
    await expect(dialog).toHaveCount(0)
    await page.getByTestId('demo-matters-search').fill('FL-2026-010')
    await expect(page.getByTestId('demo-matters-row-FL-2026-010')).toBeVisible()
  })

  test('opens a browser-created matter detail URL from the store', async ({ page }) => {
    await page.goto('/demo/matters')
    await expect(page.getByTestId('demo-matters-page')).toBeVisible()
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
    await page.getByTestId('demo-matters-search').fill('FL-2026-010')
    await expect(page.getByTestId('demo-matters-row-FL-2026-010')).toBeVisible()
    await expect
      .poll(async () => page.evaluate(() => localStorage.getItem('lawintake-demo-matters-v1') ?? ''))
      .toContain('FL-2026-010')

    await page.goto('/demo/matters/FL-2026-010')
    await expect(page).toHaveURL(/\/demo\/matters\?matter=FL-2026-010/)
    await expect(page.getByTestId('demo-matter-detail-dialog')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByTestId('demo-matter-detail-dialog')).toContainText('FL-2026-010')
  })

  test('row actions menu and archive confirm close with Escape', async ({ page }) => {
    await openMatters(page)
    const actions = page.getByTestId(`demo-matters-actions-${KNOWN_FILE_ID}`)
    await actions.click()
    await expect(page.getByTestId(`demo-matters-actions-menu-${KNOWN_FILE_ID}`)).toBeVisible()

    // Non-destructive action: copy portal link
    await page.getByTestId('demo-matters-action-copy-portal').click()
    await expect(page.getByTestId(`demo-matters-actions-menu-${KNOWN_FILE_ID}`)).toHaveCount(0)

    // Re-open menu → archive → Escape cancels confirm (no mutation)
    await actions.click()
    await page.getByTestId('demo-matters-action-archive').click()
    await expect(page.getByTestId('demo-confirm-dialog')).toBeVisible()
    await expect(page.getByTestId('demo-confirm-dialog')).toContainText(KNOWN_FILE_ID)
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('demo-confirm-dialog')).toHaveCount(0)
    await expect(page.getByTestId(`demo-matters-row-${KNOWN_FILE_ID}`)).toBeVisible()
  })
})
