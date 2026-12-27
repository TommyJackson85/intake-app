import { expect, test } from '@playwright/test'
import { DEMO_MATTERS } from '../lib/demo/demoMatters'

test.describe('Demo critical paths', () => {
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

  test('reset restores fixture matter stage after a staff edit', async ({ page }) => {
    await page.goto('/demo?matter=FL-2026-001')
    const select = page.getByTestId('demo-matter-stage-select')
    await expect(select).toHaveValue('Title Search')

    await select.selectOption('Scheduled for Closing')
    await expect(select).toHaveValue('Scheduled for Closing')
    await page.reload()
    await expect(page.getByTestId('demo-matter-stage-select')).toHaveValue('Scheduled for Closing')

    page.once('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: 'Reset demo data' }).first().click()

    await expect(page.getByTestId('demo-matter-stage-select')).toHaveValue('Title Search')
    await page.goto('/demo/matters')
    await expect(page.getByTestId('demo-matters-row-FL-2026-001')).toContainText('Title Search')
    await expect(page.getByTestId('demo-matters-row-FL-2026-002')).toBeVisible()
  })

  test('reset stays reset when another demo tab is open', async ({ page, context }) => {
    await page.goto('/demo/clients')
    await expect(page.getByRole('heading', { name: 'Clients', exact: true })).toBeVisible()
    const other = await context.newPage()
    await other.goto('/demo/clients')
    await expect(other.getByRole('heading', { name: 'Clients', exact: true })).toBeVisible()

    await page.getByTestId('demo-add-client-button').click()
    await page.locator('#demo-add-client-name').fill('Cross Tab Client')
    await page.locator('#demo-add-client-email').fill('cross-tab@example.com')
    await page.locator('#demo-add-client-phone').fill('3055550133')
    await page.getByRole('button', { name: 'Save client' }).click()
    await expect(page.getByRole('cell', { name: 'Cross Tab Client' })).toBeVisible()
    await expect(other.getByRole('cell', { name: 'Cross Tab Client' })).toBeVisible()

    page.once('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: 'Reset demo data' }).first().click()
    await expect(page.getByRole('cell', { name: 'Cross Tab Client' })).toHaveCount(0)
    await expect(other.getByRole('cell', { name: 'Cross Tab Client' })).toHaveCount(0)
    await expect(page.getByRole('cell', { name: 'Noah Carter' })).toBeVisible()
    await other.close()
  })

  test('loads legacy unversioned matter storage and keeps the stored stage', async ({ page }) => {
    await page.goto('/demo/matters')
    await expect(page.getByTestId('demo-matters-page')).toBeVisible()

    const legacyMatters = DEMO_MATTERS.map((matter) =>
      matter.id === 'matter-001' ? { ...matter, status: 'Scheduled for Closing' } : matter,
    )
    await page.evaluate((payload) => {
      localStorage.setItem('lawintake-demo-matters-v1', JSON.stringify(payload))
    }, legacyMatters)

    await page.reload()
    const row = page.getByTestId('demo-matters-row-FL-2026-001')
    await expect(row).toBeVisible()
    await expect(row).toContainText('Scheduled for Closing')
    await expect(page.getByTestId('demo-matters-row-FL-2026-002')).toBeVisible()

    await expect
      .poll(async () =>
        page.evaluate(() => {
          const raw = localStorage.getItem('lawintake-demo-matters-v1')
          if (!raw) return ''
          const parsed = JSON.parse(raw) as { v?: number; data?: Array<{ id: string; status: string }> }
          if (parsed.v !== 1 || !Array.isArray(parsed.data)) return ''
          return parsed.data.find((item) => item.id === 'matter-001')?.status ?? ''
        }),
      )
      .toBe('Scheduled for Closing')
  })
})
