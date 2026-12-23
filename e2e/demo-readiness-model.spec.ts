import { expect, test } from '@playwright/test'

test.describe('Demo matter stage and closing readiness', () => {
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

  test('FL-2026-001 shows matter stage, closing readiness, and the client portal label', async ({ page }) => {
    await page.goto('/demo/matters?matter=FL-2026-001')
    const dialog = page.getByTestId('demo-matter-detail-dialog')
    await expect(dialog).toBeVisible()
    await expect(page.getByTestId('matter-detail-status')).toHaveText('Title Search')
    await expect(page.getByTestId('matter-detail-portal-progress')).toHaveText('Client portal: Closing date confirmed')

    const overviewStatus = page.getByTestId('matter-readiness-status')
    await expect(overviewStatus).toHaveText('Not cleared to close')
    await expect(page.getByTestId('matter-readiness-message')).toContainText('not cleared to close')
    await expect(page.getByTestId('matter-readiness-items')).toContainText('Request payoff from seller lender is in progress')
    await expect(page.getByTestId('matter-readiness-items')).toContainText('Prepare Closing Disclosure/ALTA is in progress')
    await expect(page.getByTestId('matter-readiness-items')).toContainText('1 client document request still open')
    await expect(page.getByTestId('matter-readiness-items')).toContainText(
      'Wire instructions have not been verified by phone',
    )
    await expect(page.getByTestId('matter-readiness-status')).not.toHaveText('Information incomplete')
  })

  test('matters list shows Title Search stage and not-cleared readiness', async ({ page }) => {
    await page.goto('/demo/matters')
    await page.getByTestId('demo-matters-search').fill('FL-2026-001')
    const row = page.getByTestId('demo-matters-row-FL-2026-001')
    await expect(row).toBeVisible()
    await expect(row).toContainText('Title Search')
    await expect(page.getByTestId('demo-matters-readiness-FL-2026-001')).toHaveText('Not cleared to close')
  })

  test('dashboard matter stage select keeps the chosen stage', async ({ page }) => {
    await page.goto('/demo?matter=FL-2026-001')
    const select = page.getByTestId('demo-matter-stage-select')
    await expect(select).toHaveValue('Title Search')
    await expect(page.getByTestId('demo-matter-closing-readiness')).toContainText('Not cleared to close')
    await expect(page.getByTestId('demo-matter-portal-progress')).toHaveText('Client portal: Closing date confirmed')

    await select.selectOption('Scheduled for Closing')
    await expect(select).toHaveValue('Scheduled for Closing')
    await expect(page.getByTestId('demo-matter-closing-readiness')).toContainText('Not cleared to close')

    await expect
      .poll(async () =>
        page.evaluate(() => {
          const raw = localStorage.getItem('lawintake-demo-matters-v1')
          if (!raw) return ''
          const parsed = JSON.parse(raw) as { data?: Array<{ id: string; status: string }> } | Array<{ id: string; status: string }>
          const rows = Array.isArray(parsed) ? parsed : parsed.data ?? []
          return rows.find((row) => row.id === 'matter-001')?.status ?? ''
        }),
      )
      .toBe('Scheduled for Closing')

    await page.reload()
    await expect(page.getByTestId('demo-matter-stage-select')).toHaveValue('Scheduled for Closing')
  })
})
