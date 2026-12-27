import { expect, test, type Page } from '@playwright/test'

const FILE_ID = 'FL-2026-001'
const RAW_MATTER_ID = 'matter-001'

async function clearDemoStorage(page: Page) {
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

async function archiveSeedMatter(page: Page) {
  await page.goto('/demo/matters')
  await expect(page.getByTestId('demo-matters-page')).toBeVisible()
  await page.getByTestId(`demo-matters-actions-${FILE_ID}`).click()
  await page.getByTestId('demo-matters-action-archive').click()
  await expect(page.getByTestId('demo-confirm-dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Archive matter' }).click()
  await expect(page.getByTestId(`demo-matters-row-${FILE_ID}`)).toHaveCount(0)
  const deletedAt = await page.evaluate(() => {
    const raw = localStorage.getItem('lawintake-demo-matters-v1')
    if (!raw) return ''
    const parsed = JSON.parse(raw) as { data?: Array<{ id?: string; deletedAt?: string | null }> }
    const rows = Array.isArray(parsed.data) ? parsed.data : []
    return rows.find((row) => row.id === 'matter-001')?.deletedAt ?? ''
  })
  expect(deletedAt).not.toBe('')
}

test.describe('Demo archived matter labels', () => {
  test.beforeEach(async ({ page }) => {
    await clearDemoStorage(page)
  })

  test('clients and document requests label an archived matter by file id', async ({ page }) => {
    await archiveSeedMatter(page)

    await page.goto('/demo/clients')
    const linked = page.getByTestId('demo-client-linked-matters-client-001')
    await expect(linked).toHaveText(`${FILE_ID} (Archived)`)
    await expect(linked).not.toContainText(RAW_MATTER_ID)

    await page.goto('/demo/documents')
    const requestMatter = page.getByTestId('demo-document-request-matter-docreq-001')
    await expect(requestMatter).toHaveText(`${FILE_ID} (Archived)`)
    await expect(requestMatter).not.toContainText(RAW_MATTER_ID)
  })

  test('an archived matter deep link shows the file id and archive recovery', async ({ page }) => {
    await archiveSeedMatter(page)
    await page.reload()
    await expect(page.getByTestId(`demo-matters-row-${FILE_ID}`)).toHaveCount(0)

    await page.goto(`/demo/matters?matter=${FILE_ID}`)
    await expect(page.getByTestId('demo-matters-page')).toBeVisible()
    await expect(page.getByTestId(`demo-matters-row-${FILE_ID}`)).toHaveCount(0)
    await expect(page.getByTestId('demo-matters-archived')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Matter archived' })).toBeVisible()
    await expect(page.getByTestId('demo-matters-archived')).toContainText(FILE_ID)
    await expect(page.getByRole('heading', { name: 'Matter not found' })).toHaveCount(0)
    await expect(page.getByTestId('demo-matter-detail-dialog')).toHaveCount(0)
    await page.getByTestId('demo-matters-recovery-link').click()
    await expect(page).toHaveURL(/\/demo\/archive\/matters/)
    await expect(page.getByText(FILE_ID)).toBeVisible()
  })
})
