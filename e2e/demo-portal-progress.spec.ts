import { expect, test } from '@playwright/test'

test.describe('Demo portal progress from live matter state', () => {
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

  test('matter-001 portal shows live progress without AML labels', async ({ page }) => {
    await page.goto('/demo/portal/demo-portal-matter-001')
    await expect(page.getByTestId('demo-portal-current-status')).toHaveText('Closing date confirmed')
    await expect(page.getByTestId('demo-portal-waiting-documents')).toContainText('1 requested document')
    await expect(page.getByTestId('demo-portal-milestone-contracts_signed')).toContainText('Next step')
    await expect(page.getByTestId('demo-portal-progress')).not.toContainText('AML')
    await expect(page.getByTestId('demo-portal-history')).not.toContainText('AML')
    await expect(page.getByText('Pending')).toHaveCount(0)
  })

  test('matter-003 portal is no longer an empty pending timeline', async ({ page }) => {
    await page.goto('/demo/portal/demo-portal-matter-003')
    await expect(page.getByRole('heading', { name: /3109 Cypress Hammock/ })).toBeVisible()
    await expect(page.getByTestId('demo-portal-current-status')).toHaveText('Title search started')
    await expect(page.getByTestId('demo-portal-progress')).toContainText('Title search started')
    await expect(page.getByTestId('demo-portal-progress')).not.toContainText('AML')
    await expect(page.getByTestId('demo-portal-current-status')).not.toHaveText('Pending')
  })

  test('matter-004 and matter-007 portals reflect closed and intake state', async ({ page }) => {
    await page.goto('/demo/portal/demo-portal-matter-004')
    await expect(page.getByTestId('demo-portal-current-status')).toHaveText('Transaction closed')

    await page.goto('/demo/portal/demo-portal-matter-007')
    await expect(page.getByTestId('demo-portal-current-status')).toHaveText('Instruction received')
    await expect(page.getByTestId('demo-portal-progress')).not.toContainText('AML')
  })

  test('completing the title search task updates the matter-003 portal', async ({ page }) => {
    await page.goto('/demo')
    await page.getByText('FL-2026-003').first().click()
    await expect(page.locator('aside h2').first()).toHaveText('FL-2026-003')
    const titleSearch = page.locator('div').filter({ hasText: /^Order title search/ }).locator('select')
    await expect(titleSearch).toHaveValue('in_progress')
    await titleSearch.selectOption('completed')
    await expect(titleSearch).toHaveValue('completed')
    await expect.poll(async () => {
      return page.evaluate(() => {
        const raw = localStorage.getItem('lawintake-demo-matters-v1')
        if (!raw) return null
        const parsed = JSON.parse(raw) as { data?: Array<{ id: string; tasks: Array<{ title: string; status: string }> }> } | Array<{ id: string; tasks: Array<{ title: string; status: string }> }>
        const matters = Array.isArray(parsed) ? parsed : parsed.data
        const matter = matters?.find((row) => row.id === 'matter-003')
        return matter?.tasks.find((task) => /title search/i.test(task.title))?.status ?? null
      })
    }).toBe('completed')

    await page.goto('/demo/portal/demo-portal-matter-003')
    await expect(page.getByTestId('demo-portal-current-status')).toHaveText('Title search complete')
  })
})
