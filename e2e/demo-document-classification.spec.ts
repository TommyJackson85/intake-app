import { expect, test } from '@playwright/test'

test.describe('Demo document classification', () => {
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

  test('flags a portal upload whose file name does not match the request', async ({ page }) => {
    await page.goto('/demo/portal/demo-portal-matter-001')
    await page.getByRole('button', { name: 'Upload document' }).click()
    const dialog = page.getByRole('dialog', { name: 'Simulate document upload' })
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('File name').fill('Executed Purchase Contract.pdf')
    await expect(page.getByTestId('demo-upload-classification')).toContainText('Purchase contract')
    await expect(page.getByTestId('demo-upload-classification')).toContainText('Photo ID')
    await dialog.getByRole('button', { name: 'Submit upload' }).click()
    await expect(page.getByRole('status')).toContainText('Executed Purchase Contract.pdf')
    await expect(page.getByText('Received').first()).toBeVisible()
    await expect
      .poll(async () => page.evaluate(() => localStorage.getItem('lawintake-demo-documents-v1') ?? ''))
      .toContain('Executed Purchase Contract.pdf')

    await page.goto('/demo/documents')
    await expect(page.getByTestId('demo-upload-match-docreq-001')).toContainText('Purchase contract')
    await expect(page.getByTestId('demo-document-classification-doc-005')).toContainText('Proof of funds')
  })
})
