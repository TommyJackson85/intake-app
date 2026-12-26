import { expect, test } from '@playwright/test'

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

test.describe('Demo positioning and mobile', () => {
  test.beforeEach(async ({ page }) => {
    await clearDemoStorage(page)
  })

  test('landing strip and dashboard use the quieter positioning', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('CLIENT PORTAL', { exact: true })).toBeVisible()
    await expect(page.getByText('AML WORKFLOWS')).toHaveCount(0)

    await page.goto('/demo')
    await expect(page.getByText('Harbor Point Closings, P.A.')).toBeVisible()
    await expect(page.getByText('Sunshine Title & Closings')).toHaveCount(0)
  })

  test('FinCEN tab appears only for an eligible matter', async ({ page }) => {
    await page.goto('/demo/matters?matter=FL-2026-001')
    const individualDialog = page.getByTestId('demo-matter-detail-dialog')
    await expect(individualDialog).toBeVisible()
    await expect(individualDialog.getByRole('button', { name: 'FinCEN / AML' })).toHaveCount(0)

    await page.goto('/demo/matters?matter=FL-2026-002')
    const entityDialog = page.getByTestId('demo-matter-detail-dialog')
    await expect(entityDialog).toBeVisible()
    await expect(entityDialog.getByRole('button', { name: 'FinCEN / AML' })).toBeVisible()
  })

  test('mobile worklist stacks and the Docs label stays on one line', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/demo')

    const docsLabel = page.getByTestId('mobile-bottom-nav-label-docs')
    await expect(docsLabel).toHaveText('Docs')
    const docsBox = await docsLabel.boundingBox()
    expect(docsBox).not.toBeNull()
    expect(docsBox!.height).toBeLessThan(16)

    const worklist = page.getByRole('heading', { name: 'Matter worklist' })
    const detail = page.getByTestId('demo-worklist-grid').locator('aside h2').first()
    await expect(worklist).toBeVisible()
    await expect(detail).toBeVisible()
    const worklistBox = await worklist.boundingBox()
    const detailBox = await detail.boundingBox()
    expect(worklistBox).not.toBeNull()
    expect(detailBox).not.toBeNull()
    expect(detailBox!.y).toBeGreaterThan(worklistBox!.y + worklistBox!.height)
  })
})
